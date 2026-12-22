import type { CiscoConfigOutput } from './cisco';
import { validateCliToken } from './cisco';
import { formatIpv4, parseIpv4, parseIpv4Cidr, prefixToMask } from './ipv4';
import { compressIpv6, expandIpv6, generateEui64, parseIpv6 } from './ipv6';
import type { ToolResult } from './types';

export type Rng = () => number;

function randInt(rng: Rng, min: number, maxInclusive: number): number {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

// ---- T43: IOS Config Secret Sanitizer & Diff -------------------------------

export interface SanitizeDiffInput {
  runningConfig: string;
  targetConfig?: string;
  redactPublicIps?: boolean;
}

export interface RedactionSummary {
  kind: string;
  count: number;
}

export interface DiffLine {
  kind: 'same' | 'add' | 'del';
  line: string;
}

export interface SanitizeDiffOutput {
  sanitizedRunning: string;
  sanitizedTarget: string;
  totalRedactions: number;
  redactionsByKind: RedactionSummary[];
  hasTargetDiff: boolean;
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  diffLines: DiffLine[];
}

function isDocOrRfc1918Ipv4(ipStr: string): boolean {
  const res = parseIpv4(ipStr);
  if (!res.ok) return true;
  const n = Number(res.data);
  const a = (n >>> 24) & 0xff;
  const b = (n >>> 16) & 0xff;
  const c = (n >>> 8) & 0xff;
  if (a === 10 || a === 127) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0 && c === 2) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a === 255 || a === 0) return true;
  // Exclude subnet masks / wildcards (255.* or 0.*)
  if (a === 255 || (a === 0 && b <= 127)) return true;
  return false;
}

const IOS_SECRET_RULES: Array<{ kind: string; pattern: RegExp; replacement: string }> = [
  {
    kind: 'Enable secret/password',
    pattern: /^(\s*enable\s+(?:algorithm-type\s+\S+\s+)?(?:secret|password)(?:\s+(?:level\s+\d+\s+)?\d+)?\s+)\S+.*$/gim,
    replacement: '$1<REDACTED_ENABLE_SECRET>',
  },
  {
    kind: 'Username credential',
    pattern: /^(\s*username\s+\S+\s+.*?\b(?:secret|password)(?:\s+\d+)?\s+)\S+.*$/gim,
    replacement: '$1<REDACTED_USER_SECRET>',
  },
  {
    kind: 'Line / service password',
    pattern: /^(\s*password(?:\s+\d+)?\s+)\S+.*$/gim,
    replacement: '$1<REDACTED_PASSWORD>',
  },
  {
    kind: 'SNMP community',
    pattern: /^(\s*snmp-server\s+community\s+).+$/gim,
    replacement: '$1<REDACTED_COMMUNITY>',
  },
  {
    kind: 'Pre-shared / crypto key',
    pattern:
      /^(\s*(?:crypto\s+isakmp\s+key|pre-shared-key|key-string|key|tacacs-server\s+key|radius-server\s+key|server-private.*key|wpa-psk|ip\s+ospf\s+(?:message-digest-key|authentication-key)|standby\s+\d+\s+authentication|neighbor\s+\S+\s+password)\s+).+$/gim,
    replacement: '$1<REDACTED_KEY>',
  },
  {
    kind: 'Key-chain / NTP auth key',
    pattern: /^(\s*ntp\s+authentication-key\s+\d+\s+).+$/gim,
    replacement: '$1<REDACTED_NTP_KEY>',
  },
  {
    kind: 'SNMP user or destination',
    pattern: /^(\s*snmp-server\s+(?:user|host)\s+).+$/gim,
    replacement: '$1<REDACTED_SNMP>',
  },
];

function sanitizeSingleConfig(raw: string, redactPublicIps: boolean, counts: Map<string, number>): string {
  let out = raw.replace(/\r\n?/g, '\n');
  for (const rule of IOS_SECRET_RULES) {
    // Match one physical line at a time. A missing value must never consume the next line.
    out = out
      .split('\n')
      .map((line) =>
        line.replace(rule.pattern, (...args: string[]) => {
          counts.set(rule.kind, (counts.get(rule.kind) ?? 0) + 1);
          const match = args[0];
          return match.replace(new RegExp(rule.pattern.source, 'i'), rule.replacement);
        }),
      )
      .join('\n');
  }
  if (redactPublicIps) {
    out = out.replace(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/g, (ipStr) => {
      const parsed = parseIpv4(ipStr);
      if (!parsed.ok || isDocOrRfc1918Ipv4(ipStr)) return ipStr;
      counts.set('Public IPv4 address', (counts.get('Public IPv4 address') ?? 0) + 1);
      return '<REDACTED_PUBLIC_IP>';
    });
  }
  return out;
}

function computeLineDiff(beforeText: string, afterText: string): DiffLine[] {
  const a = beforeText
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '');
  const b = afterText
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '');
  const m = a.length;
  const n = b.length;
  // Both dimensions are bounded by the 2,000-line input limit.
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ kind: 'same', line: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ kind: 'del', line: a[i++] });
    } else {
      lines.push({ kind: 'add', line: b[j++] });
    }
  }
  while (i < m) lines.push({ kind: 'del', line: a[i++] });
  while (j < n) lines.push({ kind: 'add', line: b[j++] });
  return lines;
}

export function sanitizeAndDiffIosConfig(input: SanitizeDiffInput): ToolResult<SanitizeDiffOutput> {
  const runningTrim = input.runningConfig.trim();
  if (!runningTrim) {
    return { ok: false, field: 'runningConfig', message: 'Paste a Cisco IOS configuration snippet to sanitize.' };
  }
  if ([input.runningConfig, input.targetConfig ?? ''].some((text) => text.split(/\r\n?|\n/).length > 2000))
    return { ok: false, message: 'Limit each snippet to 2,000 lines.' };
  if ((input.targetConfig ?? '').length > 25000)
    return { ok: false, field: 'targetConfig', message: 'Target snippet exceeds 25,000 characters.' };
  if (input.runningConfig.length > 25000) {
    return { ok: false, field: 'runningConfig', message: 'Configuration snippet exceeds 25,000 characters.' };
  }

  const counts = new Map<string, number>();
  const sanitizedRunning = sanitizeSingleConfig(runningTrim, Boolean(input.redactPublicIps), counts);
  const targetTrim = (input.targetConfig ?? '').trim();
  const sanitizedTarget = targetTrim ? sanitizeSingleConfig(targetTrim, Boolean(input.redactPublicIps), counts) : '';

  const diffLines = targetTrim ? computeLineDiff(sanitizedRunning, sanitizedTarget) : [];
  const addedCount = diffLines.filter((d) => d.kind === 'add').length;
  const removedCount = diffLines.filter((d) => d.kind === 'del').length;
  const unchangedCount = diffLines.filter((d) => d.kind === 'same').length;
  const redactionsByKind: RedactionSummary[] = [...counts.entries()].map(([kind, count]) => ({ kind, count }));
  const totalRedactions = redactionsByKind.reduce((s, r) => s + r.count, 0);

  return {
    ok: true,
    data: {
      sanitizedRunning,
      sanitizedTarget,
      totalRedactions,
      redactionsByKind,
      hasTargetDiff: Boolean(targetTrim),
      addedCount,
      removedCount,
      unchangedCount,
      diffLines,
    },
  };
}

// ---- T44: Switch Hardening & SSHv2 Baseline Generator ----------------------

export interface SwitchHardeningInput {
  hostname: string;
  domainName: string;
  adminUsername: string;
  managementVlan: number;
  managementIpCidr: string;
  defaultGateway: string;
  rsaModulus: 1024 | 2048 | 4096;
  execTimeoutMinutes: number;
  accessPortRange: string;
  accessVlan: number;
  enablePortSecurity: boolean;
  enableBpduGuard: boolean;
  unusedPortRange: string;
  bannerText: string;
}

function validatePortRange(raw: string, label: string): ToolResult<string> {
  const s = raw.trim();
  if (!/^[A-Za-z]+[0-9]+\/[0-9]+(?:-[0-9]+)?$/.test(s)) {
    return {
      ok: false,
      message: `${label} ("${s}") must match Cisco range syntax such as Fa0/1-12 or Gi0/1-2.`,
    };
  }
  const [start, end] = s.split('/')[1].split('-').map(Number);
  if (!start || !Number.isSafeInteger(start) || (end !== undefined && (!Number.isSafeInteger(end) || end < start)))
    return { ok: false, message: 'Use a positive ascending port range.' };
  return { ok: true, data: s.replace('-', ' - ') };
}

export function generateSwitchHardeningConfig(input: SwitchHardeningInput): ToolResult<CiscoConfigOutput> {
  const host = validateCliToken(input.hostname, 'Hostname', 32);
  if (!host.ok) return { ...host, field: 'hostname' };
  const domain = validateCliToken(input.domainName, 'IP domain name', 64);
  if (!domain.ok) return { ...domain, field: 'domainName' };
  if (!domain.data) return { ok: false, field: 'domainName', message: 'Supply the domain for the SSH key configuration.' };
  const user = validateCliToken(input.adminUsername, 'Admin username', 32);
  if (!user.ok) return { ...user, field: 'adminUsername' };

  if (!Number.isInteger(input.managementVlan) || input.managementVlan < 1 || input.managementVlan > 4094) {
    return { ok: false, field: 'managementVlan', message: 'Management VLAN must be 1–4094.' };
  }
  if (!Number.isInteger(input.accessVlan) || input.accessVlan < 1 || input.accessVlan > 4094) {
    return { ok: false, field: 'accessVlan', message: 'Access VLAN must be 1–4094.' };
  }
  if (!Number.isInteger(input.execTimeoutMinutes) || input.execTimeoutMinutes < 1 || input.execTimeoutMinutes > 60) {
    return { ok: false, field: 'execTimeoutMinutes', message: 'Exec timeout must be 1–60 minutes.' };
  }

  const mgmtCidr = parseIpv4Cidr(input.managementIpCidr);
  if (!mgmtCidr.ok) return { ...mgmtCidr, field: 'managementIpCidr' };
  if (mgmtCidr.data.prefix >= 31) {
    return {
      ok: false,
      field: 'managementIpCidr',
      message: 'Management SVI subnet must allow a gateway and switch IP (/30 or larger).',
    };
  }
  const gwRes = parseIpv4(input.defaultGateway);
  if (!gwRes.ok) return { ...gwRes, field: 'defaultGateway' };

  const accessRange = validatePortRange(input.accessPortRange, 'Access port range');
  if (!accessRange.ok) return { ...accessRange, field: 'accessPortRange' };

  const unusedTrim = input.unusedPortRange.trim();
  let unusedRange: string | null = null;
  if (unusedTrim) {
    const ur = validatePortRange(unusedTrim, 'Unused port range');
    if (!ur.ok) return { ...ur, field: 'unusedPortRange' };
    unusedRange = ur.data;
    const parse = (range: string) => {
      const [slot, ports] = range.toLowerCase().replace('fastethernet', 'fa').replace('gigabitethernet', 'gi').split('/');
      const [start, end = start] = ports.split('-').map(Number);
      return { slot, start, end };
    };
    const a = parse(accessRange.data),
      b = parse(unusedRange);
    if (a.slot === b.slot && a.start <= b.end && b.start <= a.end)
      return { ok: false, field: 'unusedPortRange', message: 'An access port cannot also be shut down as unused.' };
    if ([input.managementVlan, input.accessVlan].includes(999))
      return { ok: false, message: 'Choose a different VLAN. VLAN 999 is reserved for unused ports in this template.' };
  }

  if (/[\r\n]/.test(input.bannerText)) return { ok: false, message: 'Use a single-line banner.' };
  const bannerClean = input.bannerText.trim().replace(/#/g, '*') || 'Authorized Lab Access Only';
  const maskStr = formatIpv4(prefixToMask(mgmtCidr.data.prefix));
  const mgmtIpStr = formatIpv4(mgmtCidr.data.ip);
  const gwStr = formatIpv4(gwRes.data);
  const gwNet = gwRes.data & prefixToMask(mgmtCidr.data.prefix);

  const warnings: string[] = [
    'Replace <ENABLE_SECRET> and <ADMIN_SECRET> placeholders with lab-specific passwords before pasting.',
  ];
  const network = mgmtCidr.data.network,
    broadcast = network + (1n << BigInt(32 - mgmtCidr.data.prefix)) - 1n;
  if (
    gwNet !== network ||
    gwRes.data === mgmtCidr.data.ip ||
    [gwRes.data, mgmtCidr.data.ip].some((ip) => ip === network || ip === broadcast)
  )
    return { ok: false, message: 'Choose distinct usable switch and gateway addresses in the management subnet.' };
  if ([input.managementVlan, input.accessVlan].some((v) => v >= 1002 && v <= 1005))
    return { ok: false, message: 'VLANs 1002–1005 are reserved on Catalyst switches.' };
  if (input.managementVlan === 1) {
    warnings.push(
      'Management VLAN is set to VLAN 1; production campuses typically dedicate a non-default management VLAN (e.g. VLAN 99).',
    );
  }
  if (input.rsaModulus < 2048) {
    warnings.push('1024-bit RSA keys are legacy-only; prefer 2048 bits or higher where hardware supports SSHv2.');
  }

  const commands: string[] = [
    'configure terminal',
    `hostname ${host.data}`,
    'no ip domain-lookup',
    'service password-encryption',
    `ip domain-name ${domain.data}`,
    `enable secret <ENABLE_SECRET>`,
    `username ${user.data} privilege 15 secret <ADMIN_SECRET>`,
    `crypto key generate rsa modulus ${input.rsaModulus}`,
    'ip ssh version 2',
    'ip ssh time-out 60',
    'ip ssh authentication-retries 3',
    `banner motd #${bannerClean}#`,
    ...(input.managementVlan === 1 ? [] : [`vlan ${input.managementVlan}`, ' name MGMT', ' exit']),
    ...(input.accessVlan === 1 || input.accessVlan === input.managementVlan ? [] : [`vlan ${input.accessVlan}`, ' exit']),
    ...(unusedRange ? ['vlan 999', ' exit'] : []),
    `interface Vlan${input.managementVlan}`,
    ` ip address ${mgmtIpStr} ${maskStr}`,
    ' no shutdown',
    ' exit',
    `ip default-gateway ${gwStr}`,
    'line con 0',
    ' login local',
    ` exec-timeout ${input.execTimeoutMinutes} 0`,
    ' logging synchronous',
    ' exit',
    'line vty 0 15',
    ' login local',
    ' transport input ssh',
    ` exec-timeout ${input.execTimeoutMinutes} 0`,
    ' logging synchronous',
    ' exit',
    `interface range ${accessRange.data}`,
    ' switchport mode access',
    ` switchport access vlan ${input.accessVlan}`,
    ...(input.enableBpduGuard ? [' spanning-tree portfast', ' spanning-tree bpduguard enable'] : []),
    ...(input.enablePortSecurity
      ? [
          ' switchport port-security',
          ' switchport port-security maximum 2',
          ' switchport port-security mac-address sticky',
          ' switchport port-security violation restrict',
        ]
      : []),
    ' exit',
    ...(unusedRange
      ? [`interface range ${unusedRange}`, ' switchport mode access', ' switchport access vlan 999', ' shutdown']
      : []),
    'end',
    'write memory',
  ];

  return {
    ok: true,
    warnings,
    data: {
      assumptions: 'Assumes Cisco IOS 2960-series Layer 2 switch with K9 crypto image supporting SSHv2 and RSA >= 1024.',
      commands,
      commandNotes: [
        'transport input ssh blocks clear-text Telnet on VTY lines.',
        'login local authenticates against local usernames rather than shared line passwords.',
        'Restricting Port Security with maximum 2 + BPDU Guard limits rogue MAC flooding and unauthorized switches.',
      ],
      verificationCommands: [
        'show ip ssh',
        'show running-config | section line vty',
        'show port-security',
        'show spanning-tree summary',
        'show interfaces status',
      ],
      warnings,
    },
  };
}

// ---- T45: Wildcard & ACL Practice Drill ------------------------------------

export type WildcardDrillKind = 'mask-to-wildcard' | 'cidr-to-wildcard' | 'subnet-acl-match';

export interface WildcardQuestion {
  kind: WildcardDrillKind;
  prompt: string;
  givenLabel: string;
  expectedWildcard: string;
  expectedNetwork: string;
  hints: string[];
  explanation: string[];
}

export function generateWildcardAclDrill(difficulty: 'easy' | 'medium' | 'hard', rng: Rng = Math.random): WildcardQuestion {
  const prefixes =
    difficulty === 'easy' ? [24, 25, 26, 30] : difficulty === 'medium' ? [16, 20, 22, 23, 27, 28, 29] : [13, 14, 17, 18, 19, 21, 22, 27, 29];
  const prefix = pick(rng, prefixes);
  const maskBig = prefixToMask(prefix);
  const wildcardBig = 0xffff_ffffn ^ maskBig;
  const maskStr = formatIpv4(maskBig);
  const wildcardStr = formatIpv4(wildcardBig);

  const a = pick(rng, [10, 172, 192]);
  const b = a === 10 ? randInt(rng, 0, 255) : a === 172 ? randInt(rng, 16, 31) : 168;
  const c = randInt(rng, 0, 250);
  const d = randInt(rng, 1, 250);
  const hostBig = (BigInt(a) << 24n) | (BigInt(b) << 16n) | (BigInt(c) << 8n) | BigInt(d);
  const netBig = hostBig & maskBig;
  const netStr = formatIpv4(netBig);

  const kind: WildcardDrillKind = pick(rng, ['mask-to-wildcard', 'cidr-to-wildcard', 'subnet-acl-match']);
  const prompt =
    kind === 'mask-to-wildcard'
      ? `Convert dotted subnet mask ${maskStr} into its Cisco ACL wildcard mask.`
      : kind === 'cidr-to-wildcard'
        ? `Compute the Cisco OSPF / ACL wildcard mask for prefix /${prefix}.`
        : `Write the exact Cisco ACL match pair (network IP + wildcard) covering ${formatIpv4(hostBig)}/${prefix}.`;

  return {
    kind,
    prompt,
    givenLabel: kind === 'mask-to-wildcard' ? maskStr : `${netStr}/${prefix}`,
    expectedWildcard: wildcardStr,
    expectedNetwork: netStr,
    hints: [
      `Wildcard mask = 255.255.255.255 minus subnet mask (${maskStr}).`,
      `Bit count rule: /${prefix} leaves ${32 - prefix} wildcard host bits.`,
    ],
    explanation: [
      `Subnet mask for /${prefix}: ${maskStr}`,
      `255.255.255.255 - ${maskStr} = ${wildcardStr}`,
      `Base network for ${formatIpv4(hostBig)}/${prefix}: ${netStr}`,
    ],
  };
}

export function checkWildcardAclAnswer(
  q: WildcardQuestion,
  wildcardInput: string,
  networkInput?: string,
): { wildcardOk: boolean; networkOk: boolean; allCorrect: boolean } {
  const wRes = parseIpv4(wildcardInput.trim());
  const expW = parseIpv4(q.expectedWildcard);
  const wildcardOk = wRes.ok && expW.ok && wRes.data === expW.data;
  let networkOk = true;
  if (q.kind === 'subnet-acl-match') {
    const nRes = parseIpv4((networkInput ?? '').trim());
    const expN = parseIpv4(q.expectedNetwork);
    networkOk = nRes.ok && expN.ok && nRes.data === expN.data;
  }
  return { wildcardOk, networkOk, allCorrect: wildcardOk && networkOk };
}

// ---- T46: IPv6 Compression, Expansion & EUI-64 Drill ---------------------

export type Ipv6DrillKind = 'compress' | 'expand' | 'eui64' | 'scope';

export interface Ipv6DrillQuestion {
  kind: Ipv6DrillKind;
  prompt: string;
  expectedAnswer: string;
  hints: string[];
  explanation: string[];
}

export function generateIpv6Drill(rng: Rng = Math.random): Ipv6DrillQuestion {
  const kind: Ipv6DrillKind = pick(rng, ['compress', 'expand', 'eui64', 'scope']);

  if (kind === 'compress') {
    const templates = [
      '2001:0db8:0000:0000:0010:0000:0000:0001',
      'fe80:0000:0000:0000:0200:00ff:fe00:00a1',
      '2001:0db8:0a00:0000:0000:0000:0000:0050',
      'fd00:0010:0000:0000:0000:0001:0000:0025',
    ];
    const full = pick(rng, templates);
    const parsed = parseIpv6(full);
    const expected = parsed.ok ? compressIpv6(parsed.data) : full;
    return {
      kind,
      prompt: `Compress ${full} to canonical RFC 5952 IPv6 notation.`,
      expectedAnswer: expected,
      hints: ['Strip leading zeros in each hextet and use "::" once for the longest run of two or more zero hextets.'],
      explanation: [`Full: ${full}`, `RFC 5952 Canonical: ${expected}`],
    };
  }

  if (kind === 'expand') {
    const samples = ['2001:db8::1', 'fe80::10:1', 'fd12:3450::abcd', 'ff02::1:ff00:25'];
    const short = pick(rng, samples);
    const parsed = parseIpv6(short);
    const expected = parsed.ok ? expandIpv6(parsed.data) : short;
    return {
      kind,
      prompt: `Expand ${short} to full 32-hex-digit notation (4 digits per hextet, colons between groups).`,
      expectedAnswer: expected,
      hints: ['Count existing hextets, restore zero hextets represented by "::" up to 8 groups, then pad each hextet to 4 digits.'],
      explanation: [`Short: ${short}`, `Expanded 128-bit form: ${expected}`],
    };
  }

  if (kind === 'eui64') {
    const b1 = pick(rng, [0x00, 0x04, 0x08, 0x10, 0x20, 0x52]);
    const macHex = [b1, randInt(rng, 0x10, 0x99), randInt(rng, 0x10, 0x99), randInt(rng, 0x10, 0x99), randInt(rng, 0x10, 0x99), randInt(rng, 0x10, 0x99)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join(':');
    const eui = generateEui64(macHex, '2001:db8:10::/64');
    const expected = eui.ok && eui.data.fullAddress ? eui.data.fullAddress.replace('/64', '') : '2001:db8:10::1';
    return {
      kind,
      prompt: `Compute the full IPv6 Modified EUI-64 address for prefix 2001:db8:10::/64 and MAC ${macHex}.`,
      expectedAnswer: expected,
      hints: ['Split MAC in half, insert ff:fe in the middle, and invert the 7th bit (XOR first byte with 0x02).'],
      explanation: [
        `Original MAC: ${macHex}`,
        `First byte XOR 0x02 + FFFE insertion yields interface ID -> ${expected}`,
      ],
    };
  }

  const scopes: Array<{ addr: string; label: string }> = [
    { addr: 'fe80::200:ff:fe11:2233', label: 'link-local' },
    { addr: '2001:db8:acad::1', label: 'global-unicast' },
    { addr: 'fc00::/7 or fd12:34::1 (use fd12:34::1)', label: 'unique-local' },
    { addr: 'ff02::5', label: 'multicast' },
  ];
  const chosen = pick(rng, scopes);
  const shown = chosen.addr.includes('fd12') ? 'fd12:34::1' : chosen.addr;
  return {
    kind: 'scope',
    prompt: `Classify the IPv6 address scope of ${shown} (enter: global-unicast, link-local, unique-local, or multicast).`,
    expectedAnswer: chosen.label,
    hints: ['2000::/3 = Global Unicast, fe80::/10 = Link-Local, fc00::/7 (fd00::/8) = Unique Local, ff00::/8 = Multicast.'],
    explanation: [`${shown} belongs to ${chosen.label}.`],
  };
}

export function checkIpv6DrillAnswer(q: Ipv6DrillQuestion, userRaw: string): { correct: boolean; normalizedExpected: string } {
  const clean = userRaw.trim().toLowerCase();
  if (q.kind === 'scope') {
    const normalized = clean.replace(/\s+/g, '-');
    return { correct: normalized === q.expectedAnswer, normalizedExpected: q.expectedAnswer };
  }
  const uParsed = parseIpv6(clean);
  const eParsed = parseIpv6(q.expectedAnswer);
  if (!uParsed.ok || !eParsed.ok) {
    return { correct: false, normalizedExpected: q.expectedAnswer };
  }
  const exactFormatMatch = q.kind === 'compress' ? userRaw.trim() === q.expectedAnswer : q.kind !== 'expand' || clean === q.expectedAnswer.toLowerCase();
  return { correct: uParsed.data === eParsed.data && exactFormatMatch, normalizedExpected: q.expectedAnswer };
}

// ---- T47: Route Lookup & AD Tie-Breaker Practice --------------------------

export interface PracticeRouteRow {
  id: string;
  code: 'C' | 'S' | 'O' | 'D' | 'S*';
  prefixCidr: string;
  prefixLen: number;
  ad: number;
  metric: number;
  nextHop: string;
  exitInterface: string;
}

export interface RouteLookupQuestion {
  targetIp: string;
  routes: PracticeRouteRow[];
  winnerId: string;
  reason: string;
  hints: string[];
}

export function generateRouteLookupDrill(rng: Rng = Math.random): RouteLookupQuestion {
  const third = randInt(rng, 16, 48);
  const targetHost = randInt(rng, 10, 60);
  const targetIp = `10.${third}.10.${targetHost}`;

  const routes: PracticeRouteRow[] = [
    {
      id: 'R-DEFAULT',
      code: 'S*',
      prefixCidr: '0.0.0.0/0',
      prefixLen: 0,
      ad: 1,
      metric: 0,
      nextHop: '203.0.113.1',
      exitInterface: 'Gi0/2',
    },
    {
      id: 'R-SUM',
      code: 'O',
      prefixCidr: `10.${third}.0.0/16`,
      prefixLen: 16,
      ad: 110,
      metric: 20,
      nextHop: '172.16.0.2',
      exitInterface: 'Gi0/0',
    },
    {
      id: 'R-LAN-STATIC',
      code: 'S',
      prefixCidr: `10.${third}.10.0/24`,
      prefixLen: 24,
      ad: 5,
      metric: 0,
      nextHop: '172.16.1.2',
      exitInterface: 'Gi0/1',
    },
    {
      id: 'R-LAN-OSPF',
      code: 'O',
      prefixCidr: `10.${third}.10.0/24`,
      prefixLen: 24,
      ad: 110,
      metric: 15,
      nextHop: '172.16.2.2',
      exitInterface: 'Gi0/3',
    },
    {
      id: 'R-MORE-SPECIFIC',
      code: 'O',
      prefixCidr: `10.${third}.10.0/26`,
      prefixLen: 26,
      ad: 110,
      metric: 12,
      nextHop: '172.16.3.2',
      exitInterface: 'Gi0/0.10',
    },
  ];

  // Decide whether /26 matches targetHost (< 64 always true here!) or toggle /27 vs /26
  const use27Instead = randInt(rng, 0, 1) === 1;
  if (use27Instead) {
    // 10.x.10.0/27 covers .0-.31 while targetHost might be .33-.60
    routes[4] = {
      id: 'R-MORE-SPECIFIC',
      code: 'O',
      prefixCidr: `10.${third}.10.0/27`,
      prefixLen: 27,
      ad: 110,
      metric: 12,
      nextHop: '172.16.3.2',
      exitInterface: 'Gi0/0.10',
    };
  }

  const targetBig = parseIpv4(targetIp);
  const matching = routes.filter((r) => {
    const cidr = parseIpv4Cidr(r.prefixCidr);
    if (!targetBig.ok || !cidr.ok) return false;
    const mask = prefixToMask(cidr.data.prefix);
    return (targetBig.data & mask) === cidr.data.network;
  });

  matching.sort((x, y) => y.prefixLen - x.prefixLen || x.ad - y.ad || x.metric - y.metric);
  const winner = matching[0];
  const reason =
    winner.id === 'R-MORE-SPECIFIC'
      ? `Longest Prefix Match wins: ${winner.prefixCidr} (/${winner.prefixLen}) is more specific than /24 despite OSPF AD 110.`
      : `After /27 does not cover .${targetHost}, /24 matches best; static route (${winner.ad}) beats OSPF (110) on Administrative Distance.`;

  return {
    targetIp,
    routes,
    winnerId: winner.id,
    reason,
    hints: [
      'Always evaluate Longest Prefix Match (most bits matched) BEFORE comparing Administrative Distance.',
      `Only routes whose range covers ${targetIp} can win; check .${targetHost} boundaries carefully.`,
    ],
  };
}

// ---- T48: Cisco IOS CLI Recall Practice ------------------------------------

export type CliCategoryFilter = 'all' | 'switching' | 'routing' | 'security' | 'services' | 'ipv6';

export interface CliPracticeItem {
  id: string;
  category: Exclude<CliCategoryFilter, 'all'>;
  prompt: string;
  acceptedPatterns: string[];
  canonicalCommand: string;
  explanation: string;
}

export const CLI_PRACTICE_BANK: CliPracticeItem[] = [
  {
    id: 'cli-sw-1',
    category: 'switching',
    prompt: 'Configure interface Fa0/1 as an IEEE 802.1Q trunk carrying only VLANs 10 and 20.',
    acceptedPatterns: ['switchport trunk allowed vlan 10,20', 'switchport mode trunk'],
    canonicalCommand: 'switchport trunk allowed vlan 10,20',
    explanation: 'Use switchport trunk allowed vlan <list> on a trunk port (or add keyword "add" when appending to existing trunks).',
  },
  {
    id: 'cli-sw-2',
    category: 'switching',
    prompt: 'Append VLAN 30 to an existing trunk without overwriting already-permitted VLANs.',
    acceptedPatterns: ['switchport trunk allowed vlan add 30'],
    canonicalCommand: 'switchport trunk allowed vlan add 30',
    explanation: 'Omitting "add" replaces the entire allowed VLAN list and causes a live outage.',
  },
  {
    id: 'cli-sw-3',
    category: 'switching',
    prompt: 'Verify active 802.1Q trunks, native VLANs, and allowed/pruned VLAN lists on a Catalyst switch.',
    acceptedPatterns: ['show interfaces trunk', 'show int trunk'],
    canonicalCommand: 'show interfaces trunk',
    explanation: 'show interfaces trunk reveals encapsulation mode, native VLAN, and allowed VLANs.',
  },
  {
    id: 'cli-sw-4',
    category: 'switching',
    prompt: 'Assign native VLAN 99 on an 802.1Q switch trunk port.',
    acceptedPatterns: ['switchport trunk native vlan 99'],
    canonicalCommand: 'switchport trunk native vlan 99',
    explanation: 'Both ends of the trunk must configure identical native VLAN IDs to avoid CDP mismatch warnings.',
  },
  {
    id: 'cli-sw-5',
    category: 'switching',
    prompt: 'Set this switch as the Rapid-PVST+ root bridge primary for VLAN 10.',
    acceptedPatterns: ['spanning-tree vlan 10 root primary', 'spanning-tree vlan 10 priority 24576'],
    canonicalCommand: 'spanning-tree vlan 10 root primary',
    explanation: 'spanning-tree vlan 10 root primary lowers bridge priority below the current root.',
  },
  {
    id: 'cli-sw-6',
    category: 'switching',
    prompt: 'Bundle interfaces into LACP Port-Channel 1 actively negotiating.',
    acceptedPatterns: ['channel-group 1 mode active'],
    canonicalCommand: 'channel-group 1 mode active',
    explanation: 'LACP uses active or passive; at least one side must be active.',
  },
  {
    id: 'cli-rt-1',
    category: 'routing',
    prompt: 'Verify OSPF neighbor states (FULL/2WAY) and Dead timers on a router.',
    acceptedPatterns: ['show ip ospf neighbor', 'show ip ospf nei'],
    canonicalCommand: 'show ip ospf neighbor',
    explanation: 'show ip ospf neighbor confirms DR/BDR election and whether adjacencies reached FULL.',
  },
  {
    id: 'cli-rt-2',
    category: 'routing',
    prompt: 'Prevent OSPF Hello packets from leaving LAN access interface Gi0/1 while still advertising its subnet.',
    acceptedPatterns: ['passive-interface gi0/1', 'passive-interface gigabitethernet0/1', 'passive-interface gigabitethernet 0/1'],
    canonicalCommand: 'passive-interface GigabitEthernet0/1',
    explanation: 'Under router ospf <pid>, passive-interface stops Hello chatter toward hosts.',
  },
  {
    id: 'cli-rt-3',
    category: 'routing',
    prompt: 'Set OSPF reference bandwidth for 10 Gigabit links (10000 Mbps) under router ospf 1.',
    acceptedPatterns: ['auto-cost reference-bandwidth 10000'],
    canonicalCommand: 'auto-cost reference-bandwidth 10000',
    explanation: 'Must match across all OSPF routers so interface costs remain proportional.',
  },
  {
    id: 'cli-rt-4',
    category: 'routing',
    prompt: 'Inject a router default route into the OSPF domain from the edge router.',
    acceptedPatterns: ['default-information originate'],
    canonicalCommand: 'default-information originate',
    explanation: 'Requires an existing default route in the RIB unless "always" is appended.',
  },
  {
    id: 'cli-rt-5',
    category: 'routing',
    prompt: 'Configure a floating static IPv4 default route via 203.0.113.2 with Administrative Distance 5.',
    acceptedPatterns: ['ip route 0.0.0.0 0.0.0.0 203.0.113.2 5'],
    canonicalCommand: 'ip route 0.0.0.0 0.0.0.0 203.0.113.2 5',
    explanation: 'Appending AD 5 keeps this backup behind primary static (1) and below OSPF (110).',
  },
  {
    id: 'cli-sec-1',
    category: 'security',
    prompt: 'Enable PortFast BPDU Guard on an access switchport.',
    acceptedPatterns: ['spanning-tree bpduguard enable'],
    canonicalCommand: 'spanning-tree bpduguard enable',
    explanation: 'Places the port into err-disabled if a rogue switch sends BPDUs.',
  },
  {
    id: 'cli-sec-2',
    category: 'security',
    prompt: 'Mark switchport Gi0/1 as trusted for DHCP Snooping server replies.',
    acceptedPatterns: ['ip dhcp snooping trust'],
    canonicalCommand: 'ip dhcp snooping trust',
    explanation: 'By default all ports are untrusted; only legitimate uplink/server ports get ip dhcp snooping trust.',
  },
  {
    id: 'cli-sec-3',
    category: 'security',
    prompt: 'Restrict VTY lines 0 through 4 to accept SSH connections only.',
    acceptedPatterns: ['transport input ssh'],
    canonicalCommand: 'transport input ssh',
    explanation: 'Disables unencrypted Telnet on the specified VTY line block.',
  },
  {
    id: 'cli-sec-4',
    category: 'security',
    prompt: 'Enable global Dynamic ARP Inspection on VLAN 10.',
    acceptedPatterns: ['ip arp inspection vlan 10'],
    canonicalCommand: 'ip arp inspection vlan 10',
    explanation: 'DAI validates ARP packets against the DHCP Snooping binding table.',
  },
  {
    id: 'cli-srv-1',
    category: 'services',
    prompt: 'Forward client DHCP broadcasts on subinterface Gi0/0.10 to central DHCP server 10.0.50.5.',
    acceptedPatterns: ['ip helper-address 10.0.50.5'],
    canonicalCommand: 'ip helper-address 10.0.50.5',
    explanation: 'Applied on the client-facing gateway interface facing UDP 67/68 broadcasts.',
  },
  {
    id: 'cli-srv-2',
    category: 'services',
    prompt: 'Display active NAT/PAT address translations on an edge router.',
    acceptedPatterns: ['show ip nat translations', 'show ip nat trans'],
    canonicalCommand: 'show ip nat translations',
    explanation: 'Shows Inside Local, Inside Global, Outside Local, and Outside Global mappings.',
  },
  {
    id: 'cli-srv-3',
    category: 'services',
    prompt: 'Configure HSRPv2 on interface VLAN 10 group 10 with virtual IP 192.168.10.1.',
    acceptedPatterns: ['standby 10 ip 192.168.10.1'],
    canonicalCommand: 'standby 10 ip 192.168.10.1',
    explanation: 'Run standby version 2 first when using groups > 255 or IPv6.',
  },
  {
    id: 'cli-srv-4',
    category: 'services',
    prompt: 'Verify NTP clock synchronization status and current stratum reference.',
    acceptedPatterns: ['show ntp status'],
    canonicalCommand: 'show ntp status',
    explanation: 'Reports "Clock is synchronized" alongside stratum and reference IP.',
  },
  {
    id: 'cli-v6-1',
    category: 'ipv6',
    prompt: 'Enable IPv6 packet forwarding and Neighbor Discovery Router Advertisements globally on a Cisco router.',
    acceptedPatterns: ['ipv6 unicast-routing'],
    canonicalCommand: 'ipv6 unicast-routing',
    explanation: 'Without ipv6 unicast-routing, a router will not route IPv6 packets or send RAs.',
  },
  {
    id: 'cli-v6-2',
    category: 'ipv6',
    prompt: 'Inspect IPv6 Neighbor Discovery cache entries (Layer 3 to MAC mappings) on IOS.',
    acceptedPatterns: ['show ipv6 neighbors', 'show ipv6 nei'],
    canonicalCommand: 'show ipv6 neighbors',
    explanation: 'IPv6 replaces ARP tables with the Neighbor Discovery cache.',
  },
  {
    id: 'cli-v6-3',
    category: 'ipv6',
    prompt: 'Apply named IPv6 ACL EDGE_V6 inbound on interface Gi0/0.',
    acceptedPatterns: ['ipv6 traffic-filter edge_v6 in'],
    canonicalCommand: 'ipv6 traffic-filter EDGE_V6 in',
    explanation: 'IPv6 uses ipv6 traffic-filter <NAME> <in|out> instead of ip access-group.',
  },
  {
    id: 'cli-v6-4',
    category: 'ipv6',
    prompt: 'Configure OSPFv3 interface activation directly on Gi0/0 for process 1 area 0.',
    acceptedPatterns: ['ipv6 ospf 1 area 0'],
    canonicalCommand: 'ipv6 ospf 1 area 0',
    explanation: 'OSPFv3 binds interfaces directly on the interface rather than via IPv4 network statements.',
  },
];

export function generateCliRecallDrill(filter: CliCategoryFilter = 'all', rng: Rng = Math.random): CliPracticeItem {
  const pool = filter === 'all' ? CLI_PRACTICE_BANK : CLI_PRACTICE_BANK.filter((i) => i.category === filter);
  return pick(rng, pool);
}

export function checkCliRecallAnswer(item: CliPracticeItem, userInput: string): { correct: boolean; normalized: string } {
  const normalized = userInput.trim().replace(/\s+/g, ' ').toLowerCase();
  const correct = item.acceptedPatterns.some((pat) => normalized === pat.toLowerCase());
  return { correct, normalized };
}
