import {
  formatIpv4,
  maskToPrefix,
  parseIpv4,
  parseIpv4Cidr,
  prefixToMask,
} from './ipv4';
import {
  validateCliToken,
  parseVlanListString,
  validateInterfaceName,
  type CiscoConfigOutput,
} from './cisco';
import type { ToolResult } from './types';

function validateIfOrSubif(raw: string, label = 'Interface'): ToolResult<string> {
  const s = raw.trim();
  if (!s) return { ok: false, message: `${label} cannot be empty.` };
  if (/[\r\n\x00-\x1f\x7f]/.test(s) || s.length > 40) {
    return { ok: false, message: `${label} contains invalid characters or is too long.` };
  }
  if (!/^[A-Za-z]+[0-9]+(\/[0-9]+)*(\.[0-9]+)?$/.test(s)) {
    return {
      ok: false,
      message: `${label} ("${s}") should look like GigabitEthernet0/0, Gi0/0.10, FastEthernet0/1, or Vlan10.`,
    };
  }
  return { ok: true, data: s };
}

// ---- T31: OSPFv2 / OSPFv3 Configuration Generator ---------------------------

export interface OspfAreaNetworkInput {
  id: string;
  interfaceName: string;
  cidr: string;
  area: number;
  passive: boolean;
  pointToPoint?: boolean;
}

export interface OspfGeneratorInput {
  version: 'ospfv2' | 'ospfv3';
  processId: number;
  routerId: string;
  referenceBandwidthMbps: number;
  passiveDefault: boolean;
  originateDefault: boolean;
  md5Key?: string;
  networks: OspfAreaNetworkInput[];
}

export function generateOspfConfig(input: OspfGeneratorInput): ToolResult<CiscoConfigOutput> {
  if (!Number.isInteger(input.processId) || input.processId < 1 || input.processId > 65535) {
    return { ok: false, field: 'processId', message: 'OSPF process ID must be an integer from 1 to 65535.' };
  }
  const rid = parseIpv4(input.routerId);
  if (!rid.ok) return { ok: false, field: 'routerId', message: `Router ID: ${rid.message}` };
  if (rid.data === 0n) {
    return { ok: false, field: 'routerId', message: 'OSPF Router ID cannot be 0.0.0.0.' };
  }
  if (!Number.isInteger(input.referenceBandwidthMbps) || input.referenceBandwidthMbps < 1 || input.referenceBandwidthMbps > 4000000) {
    return { ok: false, field: 'referenceBandwidthMbps', message: 'Reference bandwidth (Mbps) must be between 1 and 4000000.' };
  }
  if (input.networks.length === 0) {
    return { ok: false, field: 'networks', message: 'Add at least one OSPF interface or subnet.' };
  }
  if (input.networks.length > 24) {
    return { ok: false, field: 'networks', message: 'Limit entries to 24 OSPF interfaces per device.' };
  }

  let md5Key = '';
  if (input.md5Key && input.md5Key.trim()) {
    const kRes = validateCliToken(input.md5Key, 'OSPF MD5 key', 16);
    if (!kRes.ok) return { ...kRes, field: 'md5Key' };
    md5Key = kRes.data;
  }

  const warnings: string[] = [];
  if (input.referenceBandwidthMbps === 100) {
    warnings.push('With default 100 Mbps reference bandwidth, FastEthernet (100M) and GigabitEthernet (1G) both get cost 1. Consider 1000 or 10000 Mbps consistently on all OSPF routers.');
  }

  const commands: string[] = [];
  const commandNotes: string[] = [];
  let hasBackbone = false;
  const interfaces = input.networks.map(row=>row.interfaceName.trim().toLowerCase());
  if(new Set(interfaces).size!==interfaces.length) return {ok:false,message:'Use a single OSPF area assignment per interface.'};
  const prefixes = new Map<string,number>();

  if (input.version === 'ospfv2') {
    commands.push('configure terminal', `router ospf ${input.processId}`, ` router-id ${formatIpv4(rid.data)}`, ` auto-cost reference-bandwidth ${input.referenceBandwidthMbps}`);
    if (input.passiveDefault) commands.push(' passive-interface default');
    if (input.originateDefault) commands.push(' default-information originate');

    const netStatements: string[] = [];
    const passiveLines: string[] = [];
    const intLines: string[] = [];

    for (let i = 0; i < input.networks.length; i++) {
      const row = input.networks[i];
      const label = `Interface #${i + 1}`;
      const ifRes = validateIfOrSubif(row.interfaceName, `${label} name`);
      if (!ifRes.ok) return ifRes;
      if (!Number.isInteger(row.area) || row.area < 0 || row.area > 4294967295) {
        return { ok: false, message: `${label} area ID must be an integer >= 0.` };
      }
      if (row.area === 0) hasBackbone = true;
      const cidrRes = parseIpv4Cidr(row.cidr);
      if (!cidrRes.ok) return { ok: false, message: `${label} subnet: ${cidrRes.message}` };

      const netAddr = formatIpv4(cidrRes.data.network);
      const key = netAddr+'/'+cidrRes.data.prefix;
      if(prefixes.has(key) && prefixes.get(key)!==row.area) return {ok:false,message:'Conflicting OSPF area assignments for '+key};
      prefixes.set(key,row.area);
      const wcBigInt = 0xffffffffn ^ prefixToMask(cidrRes.data.prefix);
      const wcAddr = formatIpv4(wcBigInt);
      netStatements.push(` network ${netAddr} ${wcAddr} area ${row.area}`);

      if (input.passiveDefault && !row.passive) {
        passiveLines.push(` no passive-interface ${ifRes.data}`);
      } else if (!input.passiveDefault && row.passive) {
        passiveLines.push(` passive-interface ${ifRes.data}`);
      }

      if (row.pointToPoint || (md5Key && !row.passive)) {
        intLines.push(`interface ${ifRes.data}`);
        if (row.pointToPoint && !row.passive) intLines.push(' ip ospf network point-to-point');
        if (md5Key && !row.passive) {
          intLines.push(' ip ospf authentication message-digest');
          intLines.push(` ip ospf message-digest-key 1 md5 ${md5Key}`);
        }
        intLines.push(' exit');
      }
    }

    commands.push(...netStatements, ...passiveLines, ' exit', ...intLines, 'end');
    commandNotes.push(
      `router ospf ${input.processId} sets explicit RID ${formatIpv4(rid.data)} and reference bandwidth ${input.referenceBandwidthMbps} Mbps.`,
      'Each CIDR prefix is converted deterministically into its network ID and inverse wildcard mask.',
      input.passiveDefault
        ? 'passive-interface default suppresses Hellos on all LANs except explicit transit interfaces marked no passive-interface.'
        : 'Specified access LANs suppress Hellos with passive-interface while transit links form adjacencies.',
    );
  } else {
    commands.push('configure terminal', 'ipv6 unicast-routing', `ipv6 router ospf ${input.processId}`, ` router-id ${formatIpv4(rid.data)}`, ` auto-cost reference-bandwidth ${input.referenceBandwidthMbps}`);
    if (input.passiveDefault) commands.push(' passive-interface default');
    if (input.originateDefault) commands.push(' default-information originate');

    const passiveLines: string[] = [];
    const intLines: string[] = [];
    for (let i = 0; i < input.networks.length; i++) {
      const row = input.networks[i];
      const label = `Interface #${i + 1}`;
      const ifRes = validateIfOrSubif(row.interfaceName, `${label} name`);
      if (!ifRes.ok) return ifRes;
      if (!Number.isInteger(row.area) || row.area < 0 || row.area > 4294967295) {
        return { ok: false, message: `${label} area ID must be an integer >= 0.` };
      }
      if (row.area === 0) hasBackbone = true;
      if (input.passiveDefault && !row.passive) passiveLines.push(` no passive-interface ${ifRes.data}`);
      else if (!input.passiveDefault && row.passive) passiveLines.push(` passive-interface ${ifRes.data}`);
      intLines.push(`interface ${ifRes.data}`, ' ipv6 enable', ` ipv6 ospf ${input.processId} area ${row.area}`);
      if (row.pointToPoint && !row.passive) intLines.push(' ipv6 ospf network point-to-point');
      intLines.push(' exit');
    }
    commands.push(...passiveLines, ' exit', ...intLines, 'end');
    commandNotes.push(
      'Enables ipv6 unicast-routing globally and assigns a mandatory 32-bit Router ID under ipv6 router ospf.',
      'OSPFv3 binds areas directly per interface (ipv6 ospf <pid> area <id>) instead of network statements.',
    );
  }

  if (!hasBackbone) {
    warnings.push('No interface belongs to Area 0 (backbone). Multi-area OSPF requires non-backbone areas to connect through Area 0.');
  }

  const verificationCommands =
    input.version === 'ospfv2'
      ? ['show ip ospf neighbor', 'show ip ospf interface brief', 'show ip route ospf']
      : ['show ipv6 ospf neighbor', 'show ipv6 ospf interface brief', 'show ipv6 route'];

  return {
    ok: true,
    warnings,
    data: {
      assumptions: `Educational Cisco IOS template for single- or multi-area ${input.version.toUpperCase()} (${input.networks.length} interface(s)).`,
      commands,
      commandNotes,
      verificationCommands,
      warnings,
    },
  };
}

// ---- T32: NAT / PAT & Port Forwarding Generator ----------------------------

export interface NatPatInput {
  mode: 'pat-overload' | 'dynamic-pool' | 'static-1to1' | 'static-pat';
  insideInterfaces: string[];
  outsideInterface: string;
  insideCidr?: string;
  aclName?: string;
  poolStart?: string;
  poolEnd?: string;
  poolNetmask?: string;
  staticInsideIp?: string;
  staticGlobalIp?: string;
  portProto?: 'tcp' | 'udp';
  staticLocalPort?: number;
  staticGlobalPort?: number;
}

export function generateNatPatConfig(input: NatPatInput): ToolResult<CiscoConfigOutput> {
  if (input.insideInterfaces.length === 0) {
    return { ok: false, field: 'insideInterfaces', message: 'Provide at least one ip nat inside interface.' };
  }
  const insideIfs: string[] = [];
  for (let i = 0; i < input.insideInterfaces.length; i++) {
    const res = validateIfOrSubif(input.insideInterfaces[i], `Inside interface #${i + 1}`);
    if (!res.ok) return res;
    if (insideIfs.some(i => i.toLowerCase()===res.data.toLowerCase())) {
      return { ok: false, message: `Duplicate inside interface "${res.data}".` };
    }
    insideIfs.push(res.data);
  }
  const outIf = validateIfOrSubif(input.outsideInterface, 'Outside interface');
  if (!outIf.ok) return { ...outIf, field: 'outsideInterface' };
  if (insideIfs.some(i => i.toLowerCase()===outIf.data.toLowerCase())) {
    return { ok: false, field: 'outsideInterface', message: `Interface "${outIf.data}" cannot be both inside and outside NAT.` };
  }

  const warnings: string[] = [];
  const commands: string[] = ['configure terminal'];
  const commandNotes: string[] = [];

  for (const ifn of insideIfs) {
    commands.push(`interface ${ifn}`, ' ip nat inside', ' exit');
  }
  commands.push(`interface ${outIf.data}`, ' ip nat outside', ' exit');

  if (input.mode === 'pat-overload' || input.mode === 'dynamic-pool') {
    const aclToken = validateCliToken(input.aclName ?? 'NAT_INSIDE_LAN', 'NAT ACL name', 32);
    if (!aclToken.ok) return { ...aclToken, field: 'aclName' };
    const cidr = parseIpv4Cidr(input.insideCidr ?? '');
    if (!cidr.ok) return { ok: false, field: 'insideCidr', message: `Inside subnet: ${cidr.message}` };
    const net = formatIpv4(cidr.data.network);
    const wc = formatIpv4(0xffffffffn ^ prefixToMask(cidr.data.prefix));
    commands.push(`ip access-list standard ${aclToken.data}`, ` permit ${net} ${wc}`, ' exit');

    if (input.mode === 'pat-overload') {
      commands.push(`ip nat inside source list ${aclToken.data} interface ${outIf.data} overload`, 'end');
      commandNotes.push(
        `Standard ACL ${aclToken.data} permits ${net}/${cidr.data.prefix} (wildcard ${wc}).`,
        `PAT overload multiplexes all matching inside hosts onto ${outIf.data}'s public IP via unique Layer 4 ports.`,
      );
    } else {
      const sIp = parseIpv4(input.poolStart ?? '');
      const eIp = parseIpv4(input.poolEnd ?? '');
      const mIp = parseIpv4(input.poolNetmask ?? '');
      if (!sIp.ok) return { ok: false, field: 'poolStart', message: `Pool start IP: ${sIp.message}` };
      if (!eIp.ok) return { ok: false, field: 'poolEnd', message: `Pool end IP: ${eIp.message}` };
      if (!mIp.ok) return { ok: false, field: 'poolNetmask', message: `Pool netmask: ${mIp.message}` };
      if (eIp.data < sIp.data) return { ok: false, field: 'poolEnd', message: 'Pool end IP must be >= pool start IP.' };
      const prefix = maskToPrefix(mIp.data);
      if (!prefix.ok || (sIp.data & mIp.data) !== (eIp.data & mIp.data))
        return {
          ok: false,
          field: 'poolNetmask',
          message: 'Choose a contiguous mask that covers the entire NAT pool in one subnet.',
        };
      const hostMask = 0xffffffffn ^ mIp.data;
      if (prefix.data <= 30 && ((sIp.data & hostMask) === 0n || (eIp.data & hostMask) === hostMask))
        return { ok: false, field: 'poolStart', message: 'Keep network and broadcast addresses outside the NAT pool.' };
      const poolSize = eIp.data - sIp.data + 1n;
      if (poolSize < 4n) {
        warnings.push(
          `Dynamic NAT pool has only ${poolSize} public address(es) without overload; concurrent internal hosts beyond ${poolSize} will drop until entries time out.`,
        );
      }
      commands.push(
        `ip nat pool PUB_POOL ${formatIpv4(sIp.data)} ${formatIpv4(eIp.data)} netmask ${formatIpv4(mIp.data)}`,
        `ip nat inside source list ${aclToken.data} pool PUB_POOL`,
        'end',
      );
      commandNotes.push(
        `Dynamic NAT pool PUB_POOL maps hosts 1:1 across ${poolSize.toString()} public IP(s). Append "overload" if PAT multiplexing is desired.`,
      );
    }
  } else if (input.mode === 'static-1to1') {
    const loc = parseIpv4(input.staticInsideIp ?? '');
    const glob = parseIpv4(input.staticGlobalIp ?? '');
    if (!loc.ok) return { ok: false, field: 'staticInsideIp', message: `Inside Local IP: ${loc.message}` };
    if (!glob.ok) return { ok: false, field: 'staticGlobalIp', message: `Inside Global IP: ${glob.message}` };
    commands.push(`ip nat inside source static ${formatIpv4(loc.data)} ${formatIpv4(glob.data)}`, 'end');
    commandNotes.push(`Static 1:1 NAT maps private server ${formatIpv4(loc.data)} cleanly to public ${formatIpv4(glob.data)}.`);
    warnings.push('If an inbound ACL is applied on the outside interface, remember IOS evaluates input ACLs BEFORE Outside-to-Inside NAT (match the Inside Global IP).');
  } else {
    const proto = input.portProto === 'udp' ? 'udp' : 'tcp';
    const loc = parseIpv4(input.staticInsideIp ?? '');
    const glob = parseIpv4(input.staticGlobalIp ?? '');
    if (!loc.ok) return { ok: false, field: 'staticInsideIp', message: `Inside Local IP: ${loc.message}` };
    if (!glob.ok) return { ok: false, field: 'staticGlobalIp', message: `Inside Global IP: ${glob.message}` };
    if (!Number.isInteger(input.staticLocalPort) || input.staticLocalPort! < 1 || input.staticLocalPort! > 65535) {
      return { ok: false, field: 'staticLocalPort', message: 'Local port must be 1–65535.' };
    }
    if (!Number.isInteger(input.staticGlobalPort) || input.staticGlobalPort! < 1 || input.staticGlobalPort! > 65535) {
      return { ok: false, field: 'staticGlobalPort', message: 'Global public port must be 1–65535.' };
    }
    commands.push(
      `ip nat inside source static ${proto} ${formatIpv4(loc.data)} ${input.staticLocalPort} ${formatIpv4(glob.data)} ${input.staticGlobalPort}`,
      'end',
    );
    commandNotes.push(`Static PAT forwards external ${proto.toUpperCase()} port ${input.staticGlobalPort} on ${formatIpv4(glob.data)} to internal ${formatIpv4(loc.data)}:${input.staticLocalPort}.`);
  }

  return {
    ok: true,
    warnings,
    data: {
      assumptions: `Educational Cisco IOS NAT template (${input.mode}; ${insideIfs.join(', ')} inside -> ${outIf.data} outside).`,
      commands,
      commandNotes,
      verificationCommands: ['show ip nat translations', 'show ip nat statistics', 'show access-lists'],
      warnings,
    },
  };
}

// ---- T33: ACL Packet Evaluator & Shadow-Rule Detector ----------------------

export interface ParsedAclEntry {
  lineNumber: number;
  raw: string;
  action: 'permit' | 'deny';
  protocol: 'ip' | 'tcp' | 'udp' | 'icmp';
  srcIp: bigint;
  srcWc: bigint;
  dstIp: bigint;
  dstWc: bigint;
  dstPort: number | null;
}

export interface AclTestPacket {
  protocol: 'tcp' | 'udp' | 'icmp';
  srcIp: string;
  dstIp: string;
  dstPort?: number;
}

export interface AclShadowWarning {
  lineNumber: number;
  shadowedByLine: number;
  reason: string;
}

export interface AclEvalResult {
  entries: ParsedAclEntry[];
  matchedLine: number | null;
  matchedRaw: string;
  verdict: 'permit' | 'deny' | 'implicit-deny';
  shadowWarnings: AclShadowWarning[];
  trace: { lineNumber: number; raw: string; matched: boolean; reason: string }[];
}

const WELL_KNOWN_PORT_NAMES: Record<string, number> = {
  ftp: 21,
  'ftp-data': 20,
  ssh: 22,
  telnet: 23,
  smtp: 25,
  domain: 53,
  bootps: 67,
  bootpc: 68,
  tftp: 69,
  www: 80,
  http: 80,
  https: 443,
  ntp: 123,
  snmp: 161,
  syslog: 514,
};

function parseAclEndpointTokens(tokens: string[], idx: number): ToolResult<{ ip: bigint; wc: bigint; nextIdx: number }> {
  const t = tokens[idx]?.toLowerCase();
  if (!t) return { ok: false, message: 'Unexpected end of ACL rule while reading address.' };
  if (t === 'any') return { ok: true, data: { ip: 0n, wc: 0xffffffffn, nextIdx: idx + 1 } };
  if (t === 'host') {
    const ipTok = tokens[idx + 1];
    if (!ipTok) return { ok: false, message: 'Missing IP address after "host".' };
    const p = parseIpv4(ipTok);
    if (!p.ok) return { ok: false, message: p.message };
    return { ok: true, data: { ip: p.data, wc: 0n, nextIdx: idx + 2 } };
  }
  const ipRes = parseIpv4(t);
  if (!ipRes.ok) return { ok: false, message: `Expected "any", "host <ip>", or "<ip> <wildcard>", got "${tokens[idx]}".` };
  const wcTok = tokens[idx + 1];
  if (!wcTok) {
    // Standard ACL bare host IP
    return { ok: true, data: { ip: ipRes.data, wc: 0n, nextIdx: idx + 1 } };
  }
  const wcRes = parseIpv4(wcTok);
  if (!wcRes.ok) return { ok: false, message: `Invalid wildcard "${wcTok}": ${wcRes.message}` };
  return { ok: true, data: { ip: ipRes.data, wc: wcRes.data, nextIdx: idx + 2 } };
}

function ipMatches(pktIp: bigint, ruleIp: bigint, ruleWc: bigint): boolean {
  const mustMatch = ~ruleWc & 0xffffffffn;
  return (pktIp & mustMatch) === (ruleIp & mustMatch);
}

function coversRuleEndpoint(broadIp: bigint, broadWc: bigint, narrowIp: bigint, narrowWc: bigint): boolean {
  // Broad covers Narrow iff every fixed bit of Broad (wc=0) is also fixed by Narrow AND equals Broad's value
  const broadFixed = ~broadWc & 0xffffffffn;
  const narrowFixed = ~narrowWc & 0xffffffffn;
  if ((broadFixed & narrowFixed) !== broadFixed) return false;
  return (broadIp & broadFixed) === (narrowIp & broadFixed);
}

function ruleCovers(broad: ParsedAclEntry, narrow: ParsedAclEntry): boolean {
  if (broad.protocol !== 'ip' && broad.protocol !== narrow.protocol) return false;
  if (!coversRuleEndpoint(broad.srcIp, broad.srcWc, narrow.srcIp, narrow.srcWc)) return false;
  if (!coversRuleEndpoint(broad.dstIp, broad.dstWc, narrow.dstIp, narrow.dstWc)) return false;
  if (broad.dstPort !== null && broad.dstPort !== narrow.dstPort) return false;
  return true;
}

export function evaluateAclPacket(aclText: string, packet: AclTestPacket): ToolResult<AclEvalResult> {
  const srcRes = parseIpv4(packet.srcIp);
  if (!srcRes.ok) return { ok: false, field: 'srcIp', message: `Source IP: ${srcRes.message}` };
  const dstRes = parseIpv4(packet.dstIp);
  if (!dstRes.ok) return { ok: false, field: 'dstIp', message: `Destination IP: ${dstRes.message}` };
  if (packet.protocol === 'tcp' || packet.protocol === 'udp') {
    if (packet.dstPort === undefined || !Number.isInteger(packet.dstPort) || packet.dstPort < 0 || packet.dstPort > 65535) {
      return { ok: false, field: 'dstPort', message: 'Destination port must be 0–65535.' };
    }
  }

  const rawLines = aclText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('!') && !/^ip access-list/i.test(l) && !/^remark /i.test(l));

  if (rawLines.length === 0) return { ok: false, field: 'aclText', message: 'Enter at least one permit or deny ACL statement.' };
  if (rawLines.length > 60) return { ok: false, field: 'aclText', message: 'Limit ACL evaluation to 60 lines.' };

  const entries: ParsedAclEntry[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const parts = raw.split(/\s+/);
    let idx = 0;
    if (/^\d+$/.test(parts[0])) idx = 1; // optional sequence number
    const act = parts[idx]?.toLowerCase();
    if (act !== 'permit' && act !== 'deny') {
      return { ok: false, field: 'aclText', message: `Line ${i + 1} ("${raw}") must begin with permit or deny.` };
    }
    idx++;

    const protoTok = parts[idx]?.toLowerCase();
    let protocol: ParsedAclEntry['protocol'] = 'ip';
    let isExtended = false;
    if (protoTok === 'ip' || protoTok === 'tcp' || protoTok === 'udp' || protoTok === 'icmp') {
      protocol = protoTok;
      isExtended = true;
      idx++;
    }

    const src = parseAclEndpointTokens(parts, idx);
    if (!src.ok) return { ok: false, field: 'aclText', message: `Line ${i + 1}: ${src.message}` };
    idx = src.data.nextIdx;

    let dstIp = 0n;
    let dstWc = 0xffffffffn;
    let dstPort: number | null = null;

    if (isExtended) {
      const dst = parseAclEndpointTokens(parts, idx);
      if (!dst.ok) return { ok: false, field: 'aclText', message: `Line ${i + 1} destination: ${dst.message}` };
      dstIp = dst.data.ip;
      dstWc = dst.data.wc;
      idx = dst.data.nextIdx;

      if (parts[idx]?.toLowerCase() === 'eq') {
        if (protocol !== 'tcp' && protocol !== 'udp')
          return { ok: false, field: 'aclText', message: `Line ${i + 1}: eq needs TCP or UDP.` };
        const portRaw = parts[idx + 1]?.toLowerCase();
        if (!portRaw) return { ok: false, field: 'aclText', message: `Line ${i + 1}: missing port after "eq".` };
        const pNum = /^\d+$/.test(portRaw) ? Number(portRaw) : WELL_KNOWN_PORT_NAMES[portRaw];
        if (!Number.isInteger(pNum) || pNum < 0 || pNum > 65535) {
          return { ok: false, field: 'aclText', message: `Line ${i + 1}: unknown or out-of-range port "${parts[idx + 1]}".` };
        }
        dstPort = pNum;
        idx += 2;
      }
    }

    if (/^log(?:-input)?$/i.test(parts[idx] ?? '')) idx++;
    if (idx !== parts.length)
      return {
        ok: false,
        field: 'aclText',
        message: `Line ${i + 1}: unsupported ACL syntax. Only destination eq and optional logging are modeled.`,
      };
    entries.push({
      lineNumber: i + 1,
      raw,
      action: act,
      protocol,
      srcIp: src.data.ip,
      srcWc: src.data.wc,
      dstIp,
      dstWc,
      dstPort,
    });
  }

  // Pairwise shadow detection
  const shadowWarnings: AclShadowWarning[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      if (ruleCovers(entries[i], entries[j])) {
        shadowWarnings.push({
          lineNumber: entries[j].lineNumber,
          shadowedByLine: entries[i].lineNumber,
          reason: `Rule #${entries[j].lineNumber} is completely shadowed by broader earlier Rule #${entries[i].lineNumber} (${entries[i].action}).`,
        });
        break;
      }
    }
  }

  let matchedLine: number | null = null;
  let matchedRaw = 'implicit deny any (all IPv4)';
  let verdict: AclEvalResult['verdict'] = 'implicit-deny';
  const trace: AclEvalResult['trace'] = [];

  for (const e of entries) {
    if (matchedLine !== null) {
      trace.push({ lineNumber: e.lineNumber, raw: e.raw, matched: false, reason: 'Skipped (already matched earlier ACE)' });
      continue;
    }
    const protoOk = e.protocol === 'ip' || e.protocol === packet.protocol;
    const srcOk = ipMatches(srcRes.data, e.srcIp, e.srcWc);
    const dstOk = ipMatches(dstRes.data, e.dstIp, e.dstWc);
    const portOk =
      e.dstPort === null || ((packet.protocol === 'tcp' || packet.protocol === 'udp') && packet.dstPort === e.dstPort);

    if (protoOk && srcOk && dstOk && portOk) {
      matchedLine = e.lineNumber;
      matchedRaw = e.raw;
      verdict = e.action;
      trace.push({ lineNumber: e.lineNumber, raw: e.raw, matched: true, reason: `FIRST MATCH -> ${e.action.toUpperCase()}` });
    } else {
      const fails: string[] = [];
      if (!protoOk) fails.push('protocol');
      if (!srcOk) fails.push('source IP');
      if (!dstOk) fails.push('destination IP');
      if (!portOk) fails.push('destination port');
      trace.push({ lineNumber: e.lineNumber, raw: e.raw, matched: false, reason: `No match (${fails.join(', ')})` });
    }
  }

  return {
    ok: true,
    data: { entries, matchedLine, matchedRaw, verdict, shadowWarnings, trace },
  };
}

// ---- T34: Routing Table LPM & AD Simulator ----------------------------------

export interface SimRouteInput {
  id: string;
  code: 'C' | 'S' | 'O' | 'D' | 'R' | 'B';
  prefixCidr: string;
  ad: number;
  metric: number;
  nextHop: string;
}

export interface EvaluatedRouteRow {
  id: string;
  code: string;
  normalizedCidr: string;
  prefixLen: number;
  ad: number;
  metric: number;
  nextHop: string;
  matches: boolean;
  isWinner: boolean;
  notes: string;
}

export interface LpmSimulationOutput {
  targetIp: string;
  winners: EvaluatedRouteRow[];
  rows: EvaluatedRouteRow[];
  decisionSummary: string;
}

export const DEFAULT_PROTOCOL_AD: Record<SimRouteInput['code'], number> = {
  C: 0,
  S: 1,
  B: 20,
  D: 90,
  O: 110,
  R: 120,
};

export function simulateRouteLpm(targetIpRaw: string, routes: SimRouteInput[]): ToolResult<LpmSimulationOutput> {
  const dstRes = parseIpv4(targetIpRaw);
  if (!dstRes.ok) return { ok: false, field: 'targetIp', message: `Target IP: ${dstRes.message}` };
  if (routes.length === 0) return { ok: false, field: 'routes', message: 'Add at least one route entry.' };
  if (routes.length > 30) return { ok: false, field: 'routes', message: 'Limit simulation to 30 routes.' };

  const parsed: {
    input: SimRouteInput;
    normalizedCidr: string;
    net: bigint;
    prefixLen: number;
    mask: bigint;
    matches: boolean;
  }[] = [];

  for (let i = 0; i < routes.length; i++) {
    const r = routes[i];
    const cidr = parseIpv4Cidr(r.prefixCidr);
    if (!cidr.ok) return { ok: false, message: `Route #${i + 1}: ${cidr.message}` };
    if (!Number.isInteger(r.ad) || r.ad < 0 || r.ad > 255) {
      return { ok: false, message: `Route #${i + 1}: Administrative Distance must be 0–255.` };
    }
    if (!Number.isSafeInteger(r.metric) || r.metric < 0) {
      return { ok: false, message: `Route #${i + 1}: Metric must be >= 0.` };
    }
    const nh = validateCliToken(r.nextHop || 'connected', `Route #${i + 1} next-hop`, 40);
    if (!nh.ok) return nh;

    const mask = prefixToMask(cidr.data.prefix);
    const matches = (dstRes.data & mask) === cidr.data.network;
    parsed.push({
      input: r,
      normalizedCidr: `${formatIpv4(cidr.data.network)}/${cidr.data.prefix}`,
      net: cidr.data.network,
      prefixLen: cidr.data.prefix,
      mask,
      matches,
    });
  }

  // Filter usable routes (AD < 255) that match destination
  const candidates = parsed.filter((p) => p.matches && p.input.ad < 255);
  let bestPrefix = -1;
  let bestAd = 256;
  let bestMetric = Number.MAX_SAFE_INTEGER;

  for (const c of candidates) {
    if (c.prefixLen > bestPrefix) {
      bestPrefix = c.prefixLen;
      bestAd = c.input.ad;
      bestMetric = c.input.metric;
    } else if (c.prefixLen === bestPrefix) {
      if (c.input.ad < bestAd) {
        bestAd = c.input.ad;
        bestMetric = c.input.metric;
      } else if (c.input.ad === bestAd && c.input.metric < bestMetric) {
        bestMetric = c.input.metric;
      }
    }
  }

  const rows: EvaluatedRouteRow[] = parsed.map((p) => {
    const isWin =
      p.matches &&
      p.input.ad < 255 &&
      p.prefixLen === bestPrefix &&
      p.input.ad === bestAd &&
      p.input.metric === bestMetric;
    let notes = 'Does not cover target IP';
    if (p.matches && p.input.ad >= 255) notes = 'AD 255 (untrusted / never installed)';
    else if (isWin) notes = `SELECTED (${p.prefixLen} matching bits, AD ${p.input.ad}, metric ${p.input.metric})`;
    else if (p.matches && p.prefixLen < bestPrefix) notes = `Matches ${p.prefixLen} bits, beaten by more specific /${bestPrefix} LPM`;
    else if (p.matches && p.input.ad > bestAd) notes = `Ties /${bestPrefix}, beaten by lower AD ${bestAd}`;
    else if (p.matches && p.input.metric > bestMetric) notes = `Ties /${bestPrefix} & AD ${bestAd}, beaten by lower metric ${bestMetric}`;

    return {
      id: p.input.id,
      code: p.input.code,
      normalizedCidr: p.normalizedCidr,
      prefixLen: p.prefixLen,
      ad: p.input.ad,
      metric: p.input.metric,
      nextHop: p.input.nextHop,
      matches: p.matches,
      isWinner: isWin,
      notes,
    };
  });

  const winners = rows.filter((r) => r.isWinner);
  let decisionSummary = `No matching route in table for ${formatIpv4(dstRes.data)} — packet is dropped (ICMP Destination Unreachable).`;
  if (winners.length === 1) {
    decisionSummary = `Forwarded via ${winners[0].code} ${winners[0].normalizedCidr} -> ${winners[0].nextHop} (Longest-Prefix Match /${bestPrefix}, AD ${bestAd}, metric ${bestMetric}).`;
  } else if (winners.length > 1) {
    decisionSummary = `ECMP tie across ${winners.length} equal paths for /${bestPrefix} (AD ${bestAd}, metric ${bestMetric}): ${winners.map((w) => w.nextHop).join(' & ')}.`;
  }

  return {
    ok: true,
    data: { targetIp: formatIpv4(dstRes.data), winners, rows, decisionSummary },
  };
}

// ---- T35: EtherChannel Builder & Mismatch Checker --------------------------

export type EtherChannelMode = 'active' | 'passive' | 'desirable' | 'auto' | 'on';

export interface SwitchSideBundleConfig {
  mode: EtherChannelMode;
  speed: '100' | '1000' | 'auto';
  duplex: 'full' | 'half' | 'auto';
  portMode: 'trunk' | 'access';
  vlanOrNative: number;
  allowedVlans: string;
}

export interface EtherChannelInput {
  groupNumber: number;
  channelType: 'l2' | 'l3';
  routedIpA?: string;
  routedIpB?: string;
  routedPrefix?: number;
  interfaces: string;
  switchA: SwitchSideBundleConfig;
  switchB: SwitchSideBundleConfig;
}

export interface EtherChannelOutput extends CiscoConfigOutput {
  verdict: 'bundled' | 'standalone-fallback' | 'suspended-mismatch';
  verdictTitle: string;
  mismatches: string[];
}

function protocolOfMode(m: EtherChannelMode): 'LACP' | 'PAgP' | 'STATIC' {
  if (m === 'active' || m === 'passive') return 'LACP';
  if (m === 'desirable' || m === 'auto') return 'PAgP';
  return 'STATIC';
}

export function evaluateEtherChannelConfig(input: EtherChannelInput): ToolResult<EtherChannelOutput> {
  if (!Number.isInteger(input.groupNumber) || input.groupNumber < 1 || input.groupNumber > 48) {
    return { ok: false, field: 'groupNumber', message: 'Port-channel group number must be 1–48.' };
  }
  const rawIfRange = (input.interfaces || 'GigabitEthernet0/1 - 2').trim();
  if (!/^[A-Za-z0-9/.\s,-]{2,48}$/.test(rawIfRange) || /[\r\n]/.test(rawIfRange)) {
    return {
      ok: false,
      field: 'interfaces',
      message: 'Member interface range must look like GigabitEthernet0/1 - 2 or Fa0/1 - 2.',
    };
  }
  const ifToken = { ok: true as const, data: rawIfRange };

  const mismatches: string[] = [];
  const pA = protocolOfMode(input.switchA.mode);
  const pB = protocolOfMode(input.switchB.mode);

  let modeVerdict: 'ok' | 'passive-stall' | 'mismatch' = 'ok';
  if (pA !== pB) {
    modeVerdict = 'mismatch';
    mismatches.push(
      `Protocol mismatch: Switch A uses ${pA} (${input.switchA.mode}) while Switch B uses ${pB} (${input.switchB.mode}).`,
    );
  } else if (input.switchA.mode === 'passive' && input.switchB.mode === 'passive') {
    modeVerdict = 'passive-stall';
    mismatches.push(
      'LACP passive + passive: neither switch initiates LACP PDUs, leaving ports Standalone (I) instead of Bundled (P).',
    );
  } else if (input.switchA.mode === 'auto' && input.switchB.mode === 'auto') {
    modeVerdict = 'passive-stall';
    mismatches.push('PAgP auto + auto: neither switch initiates PAgP negotiation, so no Port-channel forms.');
  }

  if (input.switchA.speed !== input.switchB.speed) {
    mismatches.push(`Speed mismatch: Switch A (${input.switchA.speed}) differs from Switch B (${input.switchB.speed}).`);
  }
  if (input.switchA.duplex !== input.switchB.duplex) {
    mismatches.push(`Duplex mismatch: Switch A (${input.switchA.duplex}) differs from Switch B (${input.switchB.duplex}).`);
  }

  if (input.channelType === 'l2') {
    const allowed: string[] = [];
    for (const side of [input.switchA, input.switchB]) {
      if (!Number.isInteger(side.vlanOrNative) || side.vlanOrNative < 1 || side.vlanOrNative > 4094)
        return { ok: false, message: 'Use a VLAN from 1 to 4094.' };
      if (side.portMode !== 'trunk') continue;
      const list = side.allowedVlans.trim();
      const vlans = parseVlanListString(!list || /^all$/i.test(list) ? '1-4094' : list);
      if (!vlans.ok) return vlans;
      allowed.push(vlans.data.join(','));
    }
    if (input.switchA.portMode !== input.switchB.portMode) {
      mismatches.push(
        `Switchport mode mismatch: Switch A is ${input.switchA.portMode} while Switch B is ${input.switchB.portMode}.`,
      );
    } else if (input.switchA.vlanOrNative !== input.switchB.vlanOrNative) {
      const label = input.switchA.portMode === 'trunk' ? 'Native VLAN' : 'Access VLAN';
      mismatches.push(
        `${label} mismatch: Switch A has VLAN ${input.switchA.vlanOrNative} vs Switch B VLAN ${input.switchB.vlanOrNative}.`,
      );
    }
    if (input.switchA.portMode === 'trunk' && input.switchB.portMode === 'trunk') {
      const [aNorm, bNorm] = allowed;
      if (aNorm !== bNorm) {
        mismatches.push(`Allowed VLAN list difference: Switch A (${aNorm}) vs Switch B (${bNorm}).`);
      }
    }
  }

  let verdict: EtherChannelOutput['verdict'] = 'bundled';
  let verdictTitle = `Bundled Up — Port-channel${input.groupNumber} forms SU (L2) / RU (L3) cleanly`;
  if (modeVerdict === 'passive-stall' && mismatches.length === 1) {
    verdict = 'standalone-fallback';
    verdictTitle = 'Negotiation Stalled — Ports remain Standalone (I)';
  } else if (mismatches.length > 0) {
    verdict = 'suspended-mismatch';
    verdictTitle = `Channel Suspended / Mismatched (${mismatches.length} fault(s))`;
  }

  const buildSide = (name: string, side: SwitchSideBundleConfig, ip?: string) => {
    const out = [`! === ${name} ===`, 'configure terminal', `interface range ${ifToken.data}`];
    if (input.channelType === 'l3') {
      out.push(' no switchport');
    } else {
      if (side.portMode === 'trunk') {
        out.push(' switchport mode trunk', ` switchport trunk native vlan ${side.vlanOrNative}`);
        if (side.allowedVlans.trim()) out.push(` switchport trunk allowed vlan ${side.allowedVlans.replace(/\s/g,'').toLowerCase()}`);
      } else {
        out.push(' switchport mode access', ` switchport access vlan ${side.vlanOrNative}`);
      }
    }
    if (side.speed !== 'auto') out.push(` speed ${side.speed}`);
    if (side.duplex !== 'auto') out.push(` duplex ${side.duplex}`);
    out.push(` channel-group ${input.groupNumber} mode ${side.mode}`, ' exit');
    if (input.channelType === 'l3' && ip) {
      const mask = formatIpv4(prefixToMask(input.routedPrefix ?? 30));
      out.push(`interface Port-channel${input.groupNumber}`, ' no switchport', ` ip address ${ip} ${mask}`, ' no shutdown', ' exit');
    }
    out.push('end');
    return out;
  };

  let ipA = '10.10.0.1';
  let ipB = '10.10.0.2';
  if (input.channelType === 'l3') {
    const rA = parseIpv4(input.routedIpA ?? ipA);
    const rB = parseIpv4(input.routedIpB ?? ipB);
    if (!rA.ok) return { ok: false, field: 'routedIpA', message: `Switch A IP: ${rA.message}` };
    if (!rB.ok) return { ok: false, field: 'routedIpB', message: `Switch B IP: ${rB.message}` };
    const p = input.routedPrefix ?? 30;
    if (!Number.isInteger(p) || p<0 || p>31) return {ok:false,message:'Choose a routed link prefix from /0 to /31.'};
    const mask=prefixToMask(p), net=rA.data & mask, end=net+(0xffffffffn ^ mask);
    if (rA.data===rB.data || (rB.data & mask)!==net || (p<31 && [rA.data,rB.data].some(ip=>ip===net || ip===end)))
      return {ok:false,message:'Use two distinct usable addresses in the same routed link subnet.'};
    ipA = formatIpv4(rA.data);
    ipB = formatIpv4(rB.data);
  }

  const commands = [...buildSide('Switch-A', input.switchA, ipA), '', ...buildSide('Switch-B', input.switchB, ipB)];
  const warnings = [...mismatches];

  return {
    ok: true,
    warnings,
    data: {
      verdict,
      verdictTitle,
      mismatches,
      assumptions: `Evaluates IEEE 802.3ad (LACP) / Cisco PAgP / Static On bundle compatibility for Port-channel${input.groupNumber}.`,
      commands,
      commandNotes: [
        'Both sides must speak the same aggregation protocol with at least one active/desirable initiator (unless Static "on").',
        'Every bundled member port must share identical speed, duplex, trunking mode, Native VLAN, and allowed VLAN list.',
      ],
      verificationCommands: [
        'show etherchannel summary',
        `show etherchannel ${input.groupNumber} port-channel`,
        'show interfaces trunk',
      ],
      warnings,
    },
  };
}

// ---- T36: HSRP / VRRP Election & Config Generator ---------------------------

export interface FhrpInput {
  protocol: 'hsrpv2' | 'hsrpv1' | 'vrrp';
  interfaceName: string;
  groupId: number;
  virtualIp: string;
  subnetCidr: string;
  routerAIp: string;
  routerAPriority: number;
  routerAPreempt: boolean;
  routerBIp: string;
  routerBPriority: number;
  routerBPreempt: boolean;
  trackWanInterface?: string;
  trackDecrement?: number;
}

export interface FhrpOutput extends CiscoConfigOutput {
  virtualMac: string;
  initialWinner: 'Router-A' | 'Router-B';
  initialReason: string;
  failoverBehavior: string;
}

function formatHexByte(n: number): string {
  return n.toString(16).padStart(2, '0');
}

export function generateFhrpConfig(input: FhrpInput): ToolResult<FhrpOutput> {
  const ifRes = validateInterfaceName(input.interfaceName, 'LAN Interface');
  if (!ifRes.ok) return { ...ifRes, field: 'interfaceName' };

  const maxGrp = input.protocol === 'hsrpv2' ? 4095 : 255;
  const minGrp = input.protocol === 'vrrp' ? 1 : 0;
  if (!Number.isInteger(input.groupId) || input.groupId < minGrp || input.groupId > maxGrp) {
    return { ok: false, field: 'groupId', message: `Group ID for ${input.protocol.toUpperCase()} must be ${minGrp}–${maxGrp}.` };
  }
  const cidr = parseIpv4Cidr(input.subnetCidr);
  if (!cidr.ok) return { ok: false, field: 'subnetCidr', message: `Subnet CIDR: ${cidr.message}` };
  const mask = prefixToMask(cidr.data.prefix);
  const net = cidr.data.network;

  const vip = parseIpv4(input.virtualIp);
  const ipA = parseIpv4(input.routerAIp);
  const ipB = parseIpv4(input.routerBIp);
  if (!vip.ok) return { ok: false, field: 'virtualIp', message: `Virtual IP: ${vip.message}` };
  if (!ipA.ok) return { ok: false, field: 'routerAIp', message: `Router-A IP: ${ipA.message}` };
  if (!ipB.ok) return { ok: false, field: 'routerBIp', message: `Router-B IP: ${ipB.message}` };

  for (const [lbl, val] of [
    ['Virtual IP', vip.data],
    ['Router-A IP', ipA.data],
    ['Router-B IP', ipB.data],
  ] as const) {
    if (val === net || val === (net | (0xffffffffn ^ mask)))
      return { ok: false, message: lbl + ' must be a usable host address.' };
    if ((val & mask) !== net) {
      return { ok: false, message: `${lbl} (${formatIpv4(val)}) does not belong to ${formatIpv4(net)}/${cidr.data.prefix}.` };
    }
  }
  if (vip.data === ipA.data || vip.data === ipB.data || ipA.data === ipB.data) {
    return { ok: false, message: 'Virtual IP, Router-A IP, and Router-B IP must all be distinct addresses.' };
  }
  if (input.protocol === 'vrrp' && [input.routerAPriority, input.routerBPriority].some((p) => p < 1 || p > 254))
    return { ok: false, message: 'VRRP priorities for non-owners must be 1–254.' };
  if (!Number.isInteger(input.routerAPriority) || input.routerAPriority < 0 || input.routerAPriority > 255) {
    return { ok: false, field: 'routerAPriority', message: 'Router-A priority must be 0–255.' };
  }
  if (!Number.isInteger(input.routerBPriority) || input.routerBPriority < 0 || input.routerBPriority > 255) {
    return { ok: false, field: 'routerBPriority', message: 'Router-B priority must be 0–255.' };
  }

  let virtualMac: string;
  if (input.protocol === 'hsrpv1') {
    virtualMac = `0000.0c07.ac${formatHexByte(input.groupId)}`;
  } else if (input.protocol === 'hsrpv2') {
    const hex3 = input.groupId.toString(16).padStart(3, '0');
    virtualMac = `0000.0c9f.f${hex3}`;
  } else {
    virtualMac = `0000.5e00.01${formatHexByte(input.groupId)}`;
  }

  const aWins =
    input.routerAPriority !== input.routerBPriority ? input.routerAPriority > input.routerBPriority : ipA.data > ipB.data;
  const initialWinner: 'Router-A' | 'Router-B' = aWins ? 'Router-A' : 'Router-B';
  const initialReason =
    input.routerAPriority !== input.routerBPriority
      ? `${initialWinner} has higher configured priority (${aWins ? input.routerAPriority : input.routerBPriority} vs ${aWins ? input.routerBPriority : input.routerAPriority}).`
      : `Priorities tie at ${input.routerAPriority}; ${initialWinner} wins via higher interface IP.`;

  const warnings: string[] = [];
  if (input.protocol !== 'vrrp') {
    if ((aWins && !input.routerAPreempt) || (!aWins && !input.routerBPreempt)) {
      warnings.push(
        `Preemption is disabled on ${initialWinner}. If it fails and recovers later, it will NOT reclaim the Active role automatically.`,
      );
    }
  }

  let trackWan = '';
  const trackDec = input.trackDecrement ?? 20;
  if (input.trackWanInterface && input.trackWanInterface.trim()) {
    const trRes = validateInterfaceName(input.trackWanInterface, 'Tracked WAN interface');
    if (!trRes.ok) return { ...trRes, field: 'trackWanInterface' };
    if (!Number.isInteger(trackDec) || trackDec < 1 || trackDec > 255)
      return { ok: false, message: 'Use an integer track decrement from 1 to 255.' };
    trackWan = trRes.data;
  }

  let failoverBehavior = 'If Active router interface goes down, Standby takes over the shared VIP/Virtual MAC transparently.';
  if (trackWan) {
    const droppedPri = Math.max(0, input.routerAPriority - trackDec);
    const otherPri = input.routerBPriority;
    const effect = !aWins
      ? 'Router-B already owns the gateway.'
      : droppedPri >= otherPri
        ? 'Router-B has no priority advantage. Router-A stays active.'
        : input.routerBPreempt
          ? 'Router-B can preempt after the tracking change.'
          : 'Router-B has preemption disabled. A priority decrease alone cannot trigger takeover.';
    failoverBehavior = `If ${trackWan} fails on Router-A, its priority changes to ${droppedPri}. ${effect}`;
    if (aWins && (droppedPri >= otherPri || !input.routerBPreempt)) warnings.push(failoverBehavior);
    if (input.protocol === 'vrrp')
      warnings.push('The example uses object 1. Check the available tracking IDs before applying it.');
  }

  const maskStr = formatIpv4(mask);
  const buildRouter = (label: string, ip: bigint, pri: number, preempt: boolean, withTrack: boolean) => {
    const lines = [
      `! === ${label} ===`,
      'configure terminal',
      `interface ${ifRes.data}`,
      ` ip address ${formatIpv4(ip)} ${maskStr}`,
      ' no shutdown',
    ];
    if (input.protocol === 'vrrp' && withTrack && trackWan)
      lines.splice(2, 0, `track 1 interface ${trackWan} line-protocol`, ' exit');
    if (input.protocol !== 'vrrp') {
      if (input.protocol === 'hsrpv2') lines.push(' standby version 2');
      lines.push(` standby ${input.groupId} ip ${formatIpv4(vip.data)}`, ` standby ${input.groupId} priority ${pri}`);
      if (preempt) lines.push(` standby ${input.groupId} preempt`);
      if (withTrack && trackWan) lines.push(` standby ${input.groupId} track ${trackWan} ${trackDec}`);
    } else {
      lines.push(` vrrp ${input.groupId} ip ${formatIpv4(vip.data)}`, ` vrrp ${input.groupId} priority ${pri}`);
      if (!preempt) lines.push(` no vrrp ${input.groupId} preempt`);
      if (withTrack && trackWan) lines.push(` vrrp ${input.groupId} track 1 decrement ${trackDec}`);
    }
    lines.push(' exit', 'end');
    return lines;
  };

  const commands = [
    ...buildRouter('Router-A', ipA.data, input.routerAPriority, input.routerAPreempt, true),
    '',
    ...buildRouter('Router-B', ipB.data, input.routerBPriority, input.routerBPreempt, false),
  ];

  return {
    ok: true,
    warnings,
    data: {
      virtualMac,
      initialWinner,
      initialReason,
      failoverBehavior,
      assumptions: `Dual-router ${input.protocol.toUpperCase()} group ${input.groupId} protecting gateway ${formatIpv4(vip.data)}/${cidr.data.prefix}.`,
      commands,
      commandNotes: [
        `Hosts use ${formatIpv4(vip.data)} as their static or DHCP default gateway (resolving ARP to virtual MAC ${virtualMac}).`,
        input.protocol === 'vrrp'
          ? 'VRRP enables preemption by default (unlike Cisco HSRP where preempt must be added explicitly).'
          : 'Cisco HSRP keeps preemption OFF by default; enable "standby <grp> preempt" so recovered primaries reclaim Active forwarding.',
      ],
      verificationCommands: input.protocol === 'vrrp' ? ['show vrrp brief', 'show vrrp'] : ['show standby brief', 'show standby'],
      warnings,
    },
  };
}
