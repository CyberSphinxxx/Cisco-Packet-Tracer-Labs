import {
  formatIpv4,
  parseIpv4,
  parseIpv4Cidr,
  prefixToMask,
} from './ipv4';
import {
  compressIpv6,
  parseIpv6,
  parseIpv6Cidr,
  parseMacHex12,
  prefixToIpv6Mask,
} from './ipv6';
import type { ToolResult } from './types';

export interface CiscoConfigOutput {
  assumptions: string;
  commands: string[];
  commandNotes: string[];
  verificationCommands: string[];
  warnings: string[];
}

const RESERVED_CLI = new Set(['no', 'do', 'end', 'exit', 'configure', 'reload', 'erase', 'write']);

export function validateCliToken(raw: string, label: string, maxLen = 48): ToolResult<string> {
  const s = raw.trim();
  if (!s) return { ok: false, message: `${label} cannot be empty.` };
  if (/[\r\n\x00-\x1f\x7f]/.test(s)) {
    return { ok: false, message: `${label} contains forbidden control characters or newlines.` };
  }
  if (s.length > maxLen) {
    return { ok: false, message: `${label} exceeds ${maxLen} characters.` };
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_./:-]*$/.test(s)) {
    return {
      ok: false,
      message: `${label} ("${s}") must start with a letter/digit and contain only letters, digits, _, ., /, :, or - (no spaces or special shell/CLI tokens).`,
    };
  }
  if (RESERVED_CLI.has(s.toLowerCase())) {
    return { ok: false, message: `${label} cannot be the reserved CLI keyword "${s}".` };
  }
  return { ok: true, data: s };
}

export function validateInterfaceName(raw: string, label = 'Interface'): ToolResult<string> {
  const tok = validateCliToken(raw, label, 40);
  if (!tok.ok) return tok;
  if (!/^[A-Za-z]+[0-9]+(\/[0-9]+)*$/.test(tok.data)) {
    return {
      ok: false,
      message: `${label} ("${tok.data}") should look like GigabitEthernet0/0, Gi0/1, FastEthernet0/1, or Vlan10.`,
    };
  }
  return tok;
}

function validateDomainName(raw: string): ToolResult<string> {
  const s = raw.trim();
  if (!s) return { ok: true, data: '' };
  if (/[\r\n\x00-\x1f\x7f]/.test(s) || s.length > 120) {
    return { ok: false, message: 'Domain name contains invalid characters or is too long.' };
  }
  if (!/^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(s)) {
    return { ok: false, message: `Invalid domain name "${s}".` };
  }
  return { ok: true, data: s };
}

// ---- T15: Cisco ACL Generator ----------------------------------------------

export interface AclEndpointSpec {
  mode: 'any' | 'host' | 'wildcard';
  address?: string;
  wildcard?: string;
}

export interface AclRuleInput {
  id: string;
  action: 'permit' | 'deny';
  protocol: 'ip' | 'tcp' | 'udp' | 'icmp';
  source: AclEndpointSpec;
  destination?: AclEndpointSpec;
  dstPort?: string;
}

export interface AclGeneratorInput {
  name: string;
  type: 'standard' | 'extended';
  rules: AclRuleInput[];
  applyInterface?: string;
  applyDirection?: 'in' | 'out';
}

function formatAclEndpoint(spec: AclEndpointSpec, label: string): ToolResult<{ text: string; nonContiguous: boolean }> {
  if (spec.mode === 'any') return { ok: true, data: { text: 'any', nonContiguous: false } };
  const addr = parseIpv4(spec.address ?? '');
  if (!addr.ok) return { ok: false, message: `${label} IP: ${addr.message}` };
  if (spec.mode === 'host') {
    return { ok: true, data: { text: `host ${formatIpv4(addr.data)}`, nonContiguous: false } };
  }
  const wc = parseIpv4(spec.wildcard ?? '');
  if (!wc.ok) return { ok: false, message: `${label} wildcard: ${wc.message}` };
  const nonContiguous = (wc.data & (wc.data + 1n)) !== 0n;
  return {
    ok: true,
    data: { text: `${formatIpv4(addr.data)} ${formatIpv4(wc.data)}`, nonContiguous },
  };
}

export function generateCiscoAcl(input: AclGeneratorInput): ToolResult<CiscoConfigOutput> {
  const nameRes = validateCliToken(input.name, 'ACL name', 40);
  if (!nameRes.ok) return { ...nameRes, field: 'name' };
  if (input.rules.length === 0) {
    return { ok: false, field: 'rules', message: 'Add at least one permit or deny rule.' };
  }
  if (input.rules.length > 100) {
    return { ok: false, field: 'rules', message: 'Limit ACL entries to 100 rules.' };
  }

  const warnings: string[] = [
    'Educational Cisco IOS template (not live-verified on hardware). IOS evaluates rules top-down and appends an implicit "deny any" at the end.',
    'Review management access (SSH/HTTPS/console) before applying an inbound ACL to avoid locking yourself out.',
  ];

  const commands: string[] = [
    'configure terminal',
    `ip access-list ${input.type} ${nameRes.data}`,
  ];
  const commandNotes: string[] = [];

  for (let i = 0; i < input.rules.length; i++) {
    const r = input.rules[i];
    const srcRes = formatAclEndpoint(r.source, `Rule ${i + 1} source`);
    if (!srcRes.ok) return { ...srcRes, field: r.id };
    if (srcRes.data.nonContiguous) {
      warnings.push(`Rule ${i + 1} uses a noncontiguous wildcard mask (${r.source.wildcard}); bits with 0 must match, bits with 1 are ignored.`);
    }

    if (input.type === 'standard') {
      commands.push(` ${r.action} ${srcRes.data.text}`);
      commandNotes.push(`Rule ${i + 1}: ${r.action} traffic from ${srcRes.data.text} (standard ACLs match source IP only).`);
    } else {
      const dstRes = formatAclEndpoint(r.destination ?? { mode: 'any' }, `Rule ${i + 1} destination`);
      if (!dstRes.ok) return { ...dstRes, field: r.id };
      if (dstRes.data.nonContiguous) {
        warnings.push(`Rule ${i + 1} destination uses a noncontiguous wildcard mask.`);
      }
      let portSuffix = '';
      const portRaw = (r.dstPort ?? '').trim();
      if (portRaw) {
        if (r.protocol !== 'tcp' && r.protocol !== 'udp') {
          return {
            ok: false,
            field: r.id,
            message: `Rule ${i + 1}: destination port (${portRaw}) is only valid when protocol is TCP or UDP.`,
          };
        }
        if (!/^[1-9][0-9]*$/.test(portRaw) || Number(portRaw) < 1 || Number(portRaw) > 65535) {
          return {
            ok: false,
            field: r.id,
            message: `Rule ${i + 1}: destination port must be an integer 1–65535.`,
          };
        }
        portSuffix = ` eq ${portRaw}`;
      }
      commands.push(` ${r.action} ${r.protocol} ${srcRes.data.text} ${dstRes.data.text}${portSuffix}`);
      commandNotes.push(`Rule ${i + 1}: ${r.action} ${r.protocol.toUpperCase()} from ${srcRes.data.text} to ${dstRes.data.text}${portSuffix}.`);
    }
  }
  commands.push(' exit');

  let ifApplied = '';
  if (input.applyInterface?.trim()) {
    const ifRes = validateInterfaceName(input.applyInterface, 'Interface');
    if (!ifRes.ok) return { ...ifRes, field: 'interface' };
    const dir = input.applyDirection === 'out' ? 'out' : 'in';
    commands.push(`interface ${ifRes.data}`, ` ip access-group ${nameRes.data} ${dir}`, ' exit');
    ifApplied = ` Applied ${dir}bound on ${ifRes.data}.`;
  }
  commands.push('end');

  return {
    ok: true,
    warnings,
    data: {
      assumptions: `Cisco IOS / IOS XE IPv4 named ${input.type} ACL "${nameRes.data}".${ifApplied}`,
      commands,
      commandNotes,
      verificationCommands: ['show access-lists', 'show ip interface'],
      warnings,
    },
  };
}

// ---- T16: VLAN Configuration Generator -------------------------------------

export interface VlanDefInput {
  id: string;
  vlanId: number;
  name: string;
}

export interface AccessPortInput {
  id: string;
  interfaceName: string;
  vlanId: number;
}

export interface TrunkPortInput {
  id: string;
  interfaceName: string;
  allowedVlans: string;
  nativeVlan?: string;
}

export interface VlanConfigInput {
  platform: 'fixed-8021q' | 'multilayer-encap';
  vlans: VlanDefInput[];
  accessPorts: AccessPortInput[];
  trunkPorts: TrunkPortInput[];
}

export function parseVlanListString(raw: string): ToolResult<number[]> {
  const s = raw.trim();
  if (!s) return { ok: false, message: 'Specify allowed VLANs (e.g. 10,20,30 or 10-30).' };
  if (/[\r\n]/.test(s) || s.length>2048) return {ok:false,message:'Use a single VLAN list up to 2048 characters.'};
  const ids = new Set<number>();
  for (const part of s.split(',')) {
    const p = part.trim();
    if (/^[0-9]+-[0-9]+$/.test(p)) {
      const [aStr, bStr] = p.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (a < 1 || b > 4094 || a > b) {
        return { ok: false, message: `Invalid VLAN range "${p}" (must be within 1–4094).` };
      }
      for (let x = a; x <= b; x++) ids.add(x);
    } else if (/^[1-9][0-9]*$/.test(p)) {
      const n = Number(p);
      if (n < 1 || n > 4094) return { ok: false, message: `VLAN ${n} out of range (1–4094).` };
      ids.add(n);
    } else {
      return { ok: false, message: `Invalid VLAN list item "${p}".` };
    }
  }
  return { ok: true, data: [...ids].sort((a, b) => a - b) };
}

export function generateVlanConfig(input: VlanConfigInput): ToolResult<CiscoConfigOutput> {
  if (input.vlans.length === 0) {
    return { ok: false, message: 'Define at least one VLAN.' };
  }

  const warnings: string[] = [
    'Educational Cisco IOS Catalyst template (not live-verified on hardware).',
  ];
  const definedVlans = new Set<number>();
  const commands: string[] = ['configure terminal'];
  const commandNotes: string[] = [];

  for (const v of input.vlans) {
    if (!Number.isInteger(v.vlanId) || v.vlanId < 1 || v.vlanId > 4094) {
      return { ok: false, field: v.id, message: `VLAN ID "${v.vlanId}" must be an integer 1–4094.` };
    }
    if (definedVlans.has(v.vlanId)) {
      return { ok: false, field: v.id, message: `Duplicate VLAN ID ${v.vlanId}.` };
    }
    definedVlans.add(v.vlanId);

    if (v.vlanId === 1) {
      warnings.push('VLAN 1 is the default Cisco native/management VLAN; avoid carrying user data on VLAN 1.');
    } else if (v.vlanId >= 1002 && v.vlanId <= 1005) {
      return {ok:false,field:v.id,message:'VLANs 1002–1005 are reserved on Catalyst switches.'};
    }

    const nameRes = validateCliToken(v.name, `VLAN ${v.vlanId} name`, 32);
    if (!nameRes.ok) return { ...nameRes, field: v.id };
    if (v.vlanId !== 1) {
      commands.push(`vlan ${v.vlanId}`, ` name ${nameRes.data}`, ' exit');
      commandNotes.push(`Creates VLAN ${v.vlanId} (${nameRes.data}).`);
    }
  }

  const usedPorts = new Map<string, 'access' | 'trunk'>();
  for (const ap of input.accessPorts) {
    const ifRes = validateInterfaceName(ap.interfaceName, 'Access port');
    if (!ifRes.ok) return { ...ifRes, field: ap.id };
    const key = ifRes.data.toLowerCase();
    if (usedPorts.has(key)) {
      return { ok: false, field: ap.id, message: `Duplicate or conflicting interface assignment on ${ifRes.data}.` };
    }
    usedPorts.set(key, 'access');
    if (!Number.isInteger(ap.vlanId) || ap.vlanId < 1 || ap.vlanId > 4094) {
      return { ok: false, field: ap.id, message: `Access port ${ifRes.data}: invalid VLAN ${ap.vlanId}.` };
    }
    if (!definedVlans.has(ap.vlanId)) {
      warnings.push(`Access port ${ifRes.data} references VLAN ${ap.vlanId}, which is not in the VLAN list above (IOS may auto-create or leave inactive until created).`);
    }
    commands.push(`interface ${ifRes.data}`, ' switchport mode access', ` switchport access vlan ${ap.vlanId}`, ' no shutdown', ' exit');
    commandNotes.push(`Configures ${ifRes.data} as an access port in VLAN ${ap.vlanId}.`);
  }

  for (const tp of input.trunkPorts) {
    const ifRes = validateInterfaceName(tp.interfaceName, 'Trunk port');
    if (!ifRes.ok) return { ...ifRes, field: tp.id };
    const key = ifRes.data.toLowerCase();
    if (usedPorts.has(key)) {
      return { ok: false, field: tp.id, message: `Conflicting interface assignment on ${ifRes.data}: already configured as ${usedPorts.get(key)}.` };
    }
    usedPorts.set(key, 'trunk');

    const allowedRes = parseVlanListString(tp.allowedVlans);
    if (!allowedRes.ok) return { ...allowedRes, field: tp.id };

    commands.push(`interface ${ifRes.data}`);
    if (input.platform === 'multilayer-encap') {
      commands.push(' switchport trunk encapsulation dot1q');
    }
    commands.push(' switchport mode trunk');
    if (tp.nativeVlan?.trim()) {
      if (!/^[1-9][0-9]*$/.test(tp.nativeVlan.trim()) || Number(tp.nativeVlan) > 4094) {
        return { ok: false, field: tp.id, message: `Trunk ${ifRes.data}: invalid native VLAN.` };
      }
      const nat = Number(tp.nativeVlan.trim());
      if (nat === 1) warnings.push(`Trunk ${ifRes.data}: native VLAN 1 is the default; consider a dedicated unused native VLAN.`);
      commands.push(` switchport trunk native vlan ${nat}`);
    }
    commands.push(` switchport trunk allowed vlan ${tp.allowedVlans.replace(/\s/g,'')}`, ' no shutdown', ' exit');
    commandNotes.push(`Configures ${ifRes.data} as an 802.1Q trunk. Note: "allowed vlan" replaces the existing allowed list unless "add" is used.`);
  }

  commands.push('end');
  return {
    ok: true,
    warnings,
    data: {
      assumptions:
        input.platform === 'fixed-8021q'
          ? 'Fixed-802.1Q Catalyst switch (e.g. 2960): dot1Q encapsulation is implicit.'
          : 'Multilayer Catalyst switch (e.g. 3560/3650): explicit "switchport trunk encapsulation dot1q" included.',
      commands,
      commandNotes,
      verificationCommands: ['show vlan brief', 'show interfaces trunk'],
      warnings,
    },
  };
}

// ---- T17: DHCP Configuration Generator -------------------------------------

export interface DhcpExclusionInput {
  id: string;
  startIp: string;
  endIp?: string;
}

export interface DhcpGeneratorInput {
  poolName: string;
  subnetCidr: string;
  gateway: string;
  excludeGateway: boolean;
  dnsServers: string[];
  domainName?: string;
  leaseDays?: string;
  exclusions: DhcpExclusionInput[];
  relayInterface?: string;
  relayServerIp?: string;
}

export function generateDhcpConfig(input: DhcpGeneratorInput): ToolResult<CiscoConfigOutput> {
  const poolRes = validateCliToken(input.poolName, 'Pool name', 40);
  if (!poolRes.ok) return { ...poolRes, field: 'poolName' };

  const subRes = parseIpv4Cidr(input.subnetCidr);
  if (!subRes.ok) return { ...subRes, field: 'subnet' };
  const { ip: subRawIp, prefix, network } = subRes.data;
  if (prefix > 30) {
    return { ok: false, field: 'subnet', message: `DHCP LAN pool requires /30 or larger (got /${prefix}).` };
  }

  const size = 1n << BigInt(32 - prefix);
  const netStart = network;
  const broadcast = network + size - 1n;
  const usableStart = netStart + 1n;
  const usableEnd = broadcast - 1n;
  const usableTotal = usableEnd - usableStart + 1n;

  const warnings: string[] = [
    'Educational Cisco IOS DHCPv4 template (not live-verified on hardware).',
  ];
  if (subRawIp !== netStart) {
    warnings.push(`Pool network normalized to ${formatIpv4(netStart)}/${prefix}.`);
  }

  const gwRes = parseIpv4(input.gateway);
  if (!gwRes.ok) return { ...gwRes, field: 'gateway' };
  if (gwRes.data < usableStart || gwRes.data > usableEnd) {
    return {
      ok: false,
      field: 'gateway',
      message: `Default gateway ${formatIpv4(gwRes.data)} must be a usable host inside ${formatIpv4(netStart)}/${prefix} (${formatIpv4(usableStart)}–${formatIpv4(usableEnd)}).`,
    };
  }

  const exclusionIntervals: { start: bigint; end: bigint }[] = [];
  if (input.excludeGateway) {
    exclusionIntervals.push({ start: gwRes.data, end: gwRes.data });
  } else {
    warnings.push('Default gateway is NOT excluded; ensure it cannot be leased to DHCP clients.');
  }

  for (const ex of input.exclusions) {
    const sRaw = ex.startIp.trim();
    if (!sRaw && ex.endIp?.trim()) return {ok:false,field:ex.id,message:'Provide an exclusion start address.'};
    if (!sRaw) continue;
    const sIp = parseIpv4(sRaw);
    if (!sIp.ok) return { ok: false, field: ex.id, message: `Exclusion start: ${sIp.message}` };
    let eIpVal = sIp.data;
    if (ex.endIp?.trim()) {
      const eIp = parseIpv4(ex.endIp.trim());
      if (!eIp.ok) return { ok: false, field: ex.id, message: `Exclusion end: ${eIp.message}` };
      if (eIp.data < sIp.data) {
        return { ok: false, field: ex.id, message: `Exclusion end (${formatIpv4(eIp.data)}) is below start (${formatIpv4(sIp.data)}).` };
      }
      eIpVal = eIp.data;
    }
    if (sIp.data < usableStart || eIpVal > usableEnd) {
      return {
        ok: false,
        field: ex.id,
        message: `Exclusion ${formatIpv4(sIp.data)}–${formatIpv4(eIpVal)} must fall inside usable range ${formatIpv4(usableStart)}–${formatIpv4(usableEnd)}.`,
      };
    }
    exclusionIntervals.push({ start: sIp.data, end: eIpVal });
  }

  // Sort & merge overlapping/adjacent exclusions
  exclusionIntervals.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const mergedEx: { start: bigint; end: bigint }[] = [];
  for (const iv of exclusionIntervals) {
    const last = mergedEx[mergedEx.length - 1];
    if (!last || iv.start > last.end + 1n) mergedEx.push({ ...iv });
    else if (iv.end > last.end) last.end = iv.end;
  }

  let excludedUsableCount = 0n;
  for (const iv of mergedEx) excludedUsableCount += iv.end - iv.start + 1n;
  const remainingLeases = usableTotal - excludedUsableCount;
  if (!mergedEx.some(r=>r.start<=gwRes.data && gwRes.data<=r.end)) warnings.push('The gateway is still in the lease pool. Exclude it to avoid assigning it to a client.');
  if (remainingLeases <= 0n) {
    return {
      ok: false,
      message: `DHCP pool exhausted: all ${usableTotal.toString()} usable addresses in ${formatIpv4(netStart)}/${prefix} are excluded.`,
    };
  }

  const parsedDns: string[] = [];
  for (const d of input.dnsServers.filter((x) => x.trim())) {
    const r = parseIpv4(d);
    if (!r.ok) return { ok: false, field: 'dns', message: `DNS server "${d}": ${r.message}` };
    parsedDns.push(formatIpv4(r.data));
  }

  const domRes = validateDomainName(input.domainName ?? '');
  if (!domRes.ok) return { ...domRes, field: 'domain' };

  let leaseCmd = '';
  if (input.leaseDays?.trim()) {
    const l = input.leaseDays.trim();
    if (!/^[1-9][0-9]*$/.test(l) || Number(l) > 365) {
      return { ok: false, field: 'lease', message: 'Lease duration must be 1–365 days.' };
    }
    leaseCmd = ` lease ${l}`;
  }

  const commands: string[] = ['configure terminal'];
  const commandNotes: string[] = [];

  for (const iv of mergedEx) {
    if (iv.start === iv.end) {
      commands.push(`ip dhcp excluded-address ${formatIpv4(iv.start)}`);
    } else {
      commands.push(`ip dhcp excluded-address ${formatIpv4(iv.start)} ${formatIpv4(iv.end)}`);
    }
  }
  if (mergedEx.length) {
    commandNotes.push(`Reserves ${excludedUsableCount.toString()} address(es); ${remainingLeases.toString()} lease(s) remain available.`);
  }

  const maskStr = formatIpv4(prefixToMask(prefix));
  commands.push(
    `ip dhcp pool ${poolRes.data}`,
    ` network ${formatIpv4(netStart)} ${maskStr}`,
    ` default-router ${formatIpv4(gwRes.data)}`,
  );
  if (parsedDns.length) commands.push(` dns-server ${parsedDns.join(' ')}`);
  if (domRes.data) commands.push(` domain-name ${domRes.data}`);
  if (leaseCmd) commands.push(leaseCmd);
  commands.push(' exit');
  commandNotes.push(`Configures local DHCPv4 pool "${poolRes.data}" for ${formatIpv4(netStart)}/${prefix}.`);

  if (input.relayInterface?.trim() || input.relayServerIp?.trim()) {
    const ifRes = validateInterfaceName(input.relayInterface ?? '', 'Relay interface');
    if (!ifRes.ok) return { ...ifRes, field: 'relayInterface' };
    const srvRes = parseIpv4(input.relayServerIp ?? '');
    if (!srvRes.ok) return { ok: false, field: 'relayServerIp', message: `Relay server IP: ${srvRes.message}` };
    commands.push(`interface ${ifRes.data}`, ` ip helper-address ${formatIpv4(srvRes.data)}`, ' exit');
    commandNotes.push(`Configures ${ifRes.data} as a DHCP relay forwarding client broadcasts to remote server ${formatIpv4(srvRes.data)}.`);
  }

  commands.push('end');
  return {
    ok: true,
    warnings,
    data: {
      assumptions: `Local Cisco IOS DHCPv4 pool "${poolRes.data}" (${remainingLeases.toString()} assignable leases). Relay applies only on router SVIs/interfaces without a local server.`,
      commands,
      commandNotes,
      verificationCommands: ['show ip dhcp pool', 'show ip dhcp binding'],
      warnings,
    },
  };
}

// ---- T18: Static Route Generator -------------------------------------------

export interface StaticRouteInput {
  family: 'ipv4' | 'ipv6';
  destinationCidr: string;
  nextHop?: string;
  exitInterface?: string;
  adminDistance?: string;
}

export function generateStaticRoute(input: StaticRouteInput): ToolResult<CiscoConfigOutput> {
  const warnings: string[] = [
    'Educational Cisco IOS static route template (not live-verified on hardware).',
  ];
  const commandNotes: string[] = [];

  const nhRaw = (input.nextHop ?? '').trim();
  const ifRaw = (input.exitInterface ?? '').trim();
  if (!nhRaw && !ifRaw) {
    return { ok: false, field: 'nextHop', message: 'Provide a next-hop IP address, an exit interface, or both.' };
  }

  let exitIf = '';
  if (ifRaw) {
    const ifRes = validateInterfaceName(ifRaw, 'Exit interface');
    if (!ifRes.ok) return { ...ifRes, field: 'exitInterface' };
    exitIf = ifRes.data;
    if (!nhRaw) {
      warnings.push('Ethernet exit-interface-only static routes without a next-hop IP rely on proxy ARP and can cause unnecessary ARP/CEF overhead.');
    }
  }

  let adSuffix = '';
  if (input.adminDistance?.trim()) {
    const ad = input.adminDistance.trim();
    if (!/^[1-9][0-9]*$/.test(ad) || Number(ad) < 1 || Number(ad) > 255) {
      return { ok: false, field: 'ad', message: 'Administrative distance must be an integer 1–255.' };
    }
    adSuffix = ` ${ad}`;
    if (ad === '255') warnings.push('Administrative distance 255 prevents route installation.');
    commandNotes.push(`Sets Administrative Distance to ${ad} (floating static if > dynamic protocol AD).`);
  }

  const commands: string[] = ['configure terminal'];

  if (input.family === 'ipv4') {
    const dst = parseIpv4Cidr(input.destinationCidr);
    if (!dst.ok) return { ...dst, field: 'destination' };
    const netStr = formatIpv4(dst.data.network);
    const maskStr = formatIpv4(prefixToMask(dst.data.prefix));
    if (dst.data.ip !== dst.data.network) {
      warnings.push(`Destination ${input.destinationCidr.trim()} had host bits; normalized to ${netStr}/${dst.data.prefix}.`);
    }
    if (dst.data.prefix === 0) {
      warnings.push('Default route (0.0.0.0/0) selected: matches all destinations not covered by a more specific route.');
    }

    let nhStr = '';
    if (nhRaw) {
      const nh = parseIpv4(nhRaw);
      if (!nh.ok) return { ok: false, field: 'nextHop', message: `Next-hop IPv4: ${nh.message}` };
      nhStr = formatIpv4(nh.data);
    }
    const targetParts = [exitIf, nhStr].filter(Boolean).join(' ');
    commands.push(`ip route ${netStr} ${maskStr} ${targetParts}${adSuffix}`, 'end');
    commandNotes.unshift(`Routes IPv4 ${netStr}/${dst.data.prefix} via ${targetParts}.`);

    return {
      ok: true,
      warnings,
      data: {
        assumptions: 'Cisco IOS IPv4 unicast routing enabled.',
        commands,
        commandNotes,
        verificationCommands: ['show ip route', 'show ip route static'],
        warnings,
      },
    };
  }

  // IPv6
  const dst6 = parseIpv6Cidr(input.destinationCidr);
  if (!dst6.ok) return { ...dst6, field: 'destination' };
  const net6Str = compressIpv6(dst6.data.network);
  if (dst6.data.ip !== dst6.data.network) {
    warnings.push(`Destination ${input.destinationCidr.trim()} had host bits; normalized to ${net6Str}/${dst6.data.prefix}.`);
  }
  if (dst6.data.prefix === 0) {
    warnings.push('Default IPv6 route (::/0) selected.');
  }

  let nh6Str = '';
  if (nhRaw) {
    const nh6 = parseIpv6(nhRaw);
    if (!nh6.ok) return { ok: false, field: 'nextHop', message: `Next-hop IPv6: ${nh6.message}` };
    const isLinkLocal = (nh6.data & prefixToIpv6Mask(10)) === 0xfe80_0000_0000_0000_0000_0000_0000_0000n;
    if (isLinkLocal && !exitIf) {
      return {
        ok: false,
        field: 'exitInterface',
        message: 'IPv6 link-local next-hop (fe80::/10) requires an explicit exit interface on Cisco IOS.',
      };
    }
    nh6Str = compressIpv6(nh6.data);
  }

  const targetParts = [exitIf, nh6Str].filter(Boolean).join(' ');
  commands.push('ipv6 unicast-routing', `ipv6 route ${net6Str}/${dst6.data.prefix} ${targetParts}${adSuffix}`, 'end');
  commandNotes.unshift(`Enables ipv6 unicast-routing (prerequisite on IOS routers) and routes ${net6Str}/${dst6.data.prefix} via ${targetParts}.`);

  return {
    ok: true,
    warnings,
    data: {
      assumptions: 'Cisco IOS IPv6 router with "ipv6 unicast-routing" enabled.',
      commands,
      commandNotes,
      verificationCommands: ['show ipv6 route', 'show ipv6 route static'],
      warnings,
    },
  };
}

// ---- T19: OSPF Cost Calculator ---------------------------------------------

export type BandwidthUnit = 'Kbps' | 'Mbps' | 'Gbps';

const UNIT_TO_BPS: Record<BandwidthUnit, number> = {
  Kbps: 1_000,
  Mbps: 1_000_000,
  Gbps: 1_000_000_000,
};

export interface OspfHopInput {
  id: string;
  label: string;
  bandwidth: number;
  unit: BandwidthUnit;
}

export interface OspfHopResult {
  label: string;
  bandwidthDisplay: string;
  rawRatio: number;
  cost: number;
  clampedToOne: boolean;
}

export interface OspfCostResult {
  referenceMbps: number;
  autoCostCommand: string | null;
  hops: OspfHopResult[];
  totalPathCost: number;
  warnings: string[];
}

export function calculateOspfCost(refValue: number, refUnit: BandwidthUnit, hops: OspfHopInput[]): ToolResult<OspfCostResult> {
  if (!Number.isFinite(refValue) || refValue <= 0) {
    return { ok: false, field: 'ref', message: 'Reference bandwidth must be a positive finite number.' };
  }
  if (hops.length === 0) {
    return { ok: false, message: 'Add at least one interface hop.' };
  }

  const refBps = refValue * UNIT_TO_BPS[refUnit];
  if (!Number.isFinite(refBps)) return { ok: false, field: 'ref', message: 'Reference bandwidth is too large.' };
  const refMbps = refBps / 1_000_000;
  const warnings: string[] = [];

  if (refMbps === 100) {
    warnings.push('At the default 100 Mbps reference bandwidth, 100M, 1G, and 10G links all evaluate to cost 1.');
  }
  warnings.push(
    'Ensure "auto-cost reference-bandwidth" matches on every router in the OSPF domain to avoid asymmetric path costs.',
  );

  let autoCostCommand: string | null = null;
  if (Number.isInteger(refMbps) && refMbps >= 1 && refMbps <= 4_294_967) {
    autoCostCommand = `auto-cost reference-bandwidth ${refMbps}`;
  } else {
    warnings.push(
      `Reference bandwidth (${refMbps} Mbps) cannot be expressed as a standard integer IOS "auto-cost reference-bandwidth" (1–4,294,967 Mbps).`,
    );
  }

  const results: OspfHopResult[] = [];
  let totalPathCost = 0;

  for (let i = 0; i < hops.length; i++) {
    const h = hops[i];
    if (!Number.isFinite(h.bandwidth) || h.bandwidth <= 0) {
      return { ok: false, field: h.id, message: `Hop ${i + 1} (${h.label || 'Interface'}): bandwidth must be positive.` };
    }
    const intBps = h.bandwidth * UNIT_TO_BPS[h.unit];
    const rawRatio = refBps / intBps;
    if (!Number.isFinite(intBps) || !Number.isFinite(rawRatio))
      return { ok: false, field: h.id, message: 'Bandwidth ratio is outside the supported range.' };
    const floored = Math.floor(rawRatio);
    const cost = Math.min(65535, Math.max(1, floored));
    if (floored > 65535) {
      warnings.push(`Hop ${i + 1} is capped at the 16-bit OSPFv2 metric limit of 65535. Check platform behavior.`);
    }
    results.push({
      label: h.label.trim() || `Interface ${i + 1}`,
      bandwidthDisplay: `${h.bandwidth} ${h.unit}`,
      rawRatio: Number(rawRatio.toFixed(4)),
      cost,
      clampedToOne: floored < 1,
    });
    totalPathCost += cost;
  }

  return {
    ok: true,
    warnings,
    data: {
      referenceMbps: refMbps,
      autoCostCommand,
      hops: results,
      totalPathCost,
      warnings,
    },
  };
}

// ---- T20: STP Root Bridge Calculator ---------------------------------------

export interface StpSwitchInput {
  id: string;
  name: string;
  basePriority: number;
  mac: string;
}

export interface StpSwitchEvaluated {
  id: string;
  name: string;
  basePriority: number;
  effectivePriority: number;
  macNormalized: string;
  macValue: bigint;
  bridgeIdDisplay: string;
  isRoot: boolean;
}

export interface StpRootResult {
  vlanId: number;
  rootSwitchName: string;
  electionReason: string;
  switches: StpSwitchEvaluated[];
}

export function calculateStpRoot(vlanId: number, switches: StpSwitchInput[]): ToolResult<StpRootResult> {
  if (!Number.isInteger(vlanId) || vlanId < 1 || vlanId > 4094) {
    return { ok: false, field: 'vlan', message: 'VLAN ID must be an integer from 1 to 4094.' };
  }
  if (switches.length < 2) {
    return { ok: false, message: 'Add at least two switches to evaluate root bridge election.' };
  }

  const seenBridgeIds = new Set<string>();
  const evaluated: StpSwitchEvaluated[] = [];

  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    const nameRes = validateCliToken(sw.name || `SW-${i + 1}`, `Switch ${i + 1} name`, 32);
    if (!nameRes.ok) return { ...nameRes, field: sw.id };
    if (!Number.isInteger(sw.basePriority) || sw.basePriority < 0 || sw.basePriority > 61440 || sw.basePriority % 4096 !== 0) {
      return {
        ok: false,
        field: sw.id,
        message: `${nameRes.data}: base priority must be 0–61440 in increments of 4096 (e.g. 24576, 32768).`,
      };
    }
    const macRes = parseMacHex12(sw.mac);
    if (!macRes.ok) return { ok: false, field: sw.id, message: `${nameRes.data}: ${macRes.message}` };
    if (macRes.data === '000000000000' || (parseInt(macRes.data.slice(0,2),16)&1)) return {ok:false,field:sw.id,message:'Use a nonzero unicast MAC for each bridge.'};
    const macVal = BigInt(`0x${macRes.data}`);
    const effPri = sw.basePriority + vlanId;
    const key = `${effPri}:${macRes.data}`;
    if (seenBridgeIds.has(key)) {
      return {
        ok: false,
        field: sw.id,
        message: `Duplicate full Bridge ID (${effPri} / ${macRes.data}) detected on ${nameRes.data}. Bridge MACs must be unique.`,
      };
    }
    seenBridgeIds.add(key);

    evaluated.push({
      id: sw.id,
      name: nameRes.data,
      basePriority: sw.basePriority,
      effectivePriority: effPri,
      macNormalized: `${macRes.data.slice(0, 4)}.${macRes.data.slice(4, 8)}.${macRes.data.slice(8, 12)}`,
      macValue: macVal,
      bridgeIdDisplay: `${effPri}.${macRes.data.slice(0, 4)}.${macRes.data.slice(4, 8)}.${macRes.data.slice(8, 12)}`,
      isRoot: false,
    });
  }

  evaluated.sort((a, b) => {
    if (a.effectivePriority !== b.effectivePriority) return a.effectivePriority - b.effectivePriority;
    return a.macValue < b.macValue ? -1 : 1;
  });
  evaluated[0].isRoot = true;

  const tiedPriority = evaluated.length > 1 && evaluated[0].effectivePriority === evaluated[1].effectivePriority;
  const electionReason = tiedPriority
    ? `${evaluated[0].name} wins tie-breaker on lowest MAC (${evaluated[0].macNormalized}) at effective priority ${evaluated[0].effectivePriority}.`
    : `${evaluated[0].name} wins on lowest effective priority (${evaluated[0].basePriority} + VLAN ${vlanId} = ${evaluated[0].effectivePriority}).`;

  return {
    ok: true,
    data: {
      vlanId,
      rootSwitchName: evaluated[0].name,
      electionReason,
      switches: evaluated,
    },
  };
}

// ---- T21: Router-on-a-Stick Generator --------------------------------------

export interface RoasSubifInput {
  id: string;
  vlanId: number;
  subifNumber?: string;
  gatewayCidr: string;
  isNative: boolean;
}

export interface RoasGeneratorInput {
  routerInterface: string;
  switchTrunkInterface?: string;
  subinterfaces: RoasSubifInput[];
}

export function generateRouterOnAStick(input: RoasGeneratorInput): ToolResult<CiscoConfigOutput> {
  const ifRes = validateInterfaceName(input.routerInterface, 'Router interface');
  if (!ifRes.ok) return { ...ifRes, field: 'routerInterface' };
  if (input.subinterfaces.length === 0) {
    return { ok: false, message: 'Add at least one VLAN subinterface.' };
  }

  const warnings: string[] = [
    'Educational Cisco IOS Router-on-a-Stick template (not live-verified on hardware).',
  ];
  const commands: string[] = ['configure terminal', `interface ${ifRes.data}`, ' no shutdown', ' exit'];
  const commandNotes: string[] = [`Brings up physical parent ${ifRes.data} (no IP address on parent interface).`];

  const seenVlans = new Set<number>();
  const seenSubs = new Set<number>();
  const nativeVlans = input.subinterfaces.filter((s) => s.isNative);
  if (nativeVlans.length > 1) {
    return { ok: false, message: 'Only one VLAN may be marked as native on an 802.1Q trunk.' };
  }

  const ranges: { vlan: number; start: bigint; end: bigint; cidr: string }[] = [];
  for (let i = 0; i < input.subinterfaces.length; i++) {
    const s = input.subinterfaces[i];
    if (!Number.isInteger(s.vlanId) || s.vlanId < 1 || s.vlanId > 4094) {
      return { ok: false, field: s.id, message: `Row ${i + 1}: VLAN ID must be 1–4094.` };
    }
    if (s.vlanId>=1002 && s.vlanId<=1005) return {ok:false,field:s.id,message:'VLANs 1002–1005 are reserved on Catalyst switches.'};
    if (seenVlans.has(s.vlanId)) {
      return { ok: false, field: s.id, message: `Duplicate VLAN ID ${s.vlanId}.` };
    }
    seenVlans.add(s.vlanId);

    const subNum = s.subifNumber?.trim() ? Number(s.subifNumber.trim()) : s.vlanId;
    if (!Number.isInteger(subNum) || subNum < 1 || subNum > 4_294_967_295) {
      return { ok: false, field: s.id, message: `Row ${i + 1}: invalid subinterface number.` };
    }
    if (seenSubs.has(subNum)) {
      return { ok: false, field: s.id, message: `Duplicate subinterface number .${subNum}.` };
    }
    seenSubs.add(subNum);

    const cidr = parseIpv4Cidr(s.gatewayCidr);
    if (!cidr.ok) return { ok: false, field: s.id, message: `VLAN ${s.vlanId} gateway: ${cidr.message}` };
    const { ip, prefix, network } = cidr.data;
    if (prefix > 30) {
      return { ok: false, field: s.id, message: `VLAN ${s.vlanId} subnet /${prefix} is too small for a LAN gateway.` };
    }
    const size = 1n << BigInt(32 - prefix);
    const end = network + size - 1n;
    if (ip === network || ip === end) {
      return {
        ok: false,
        field: s.id,
        message: `VLAN ${s.vlanId}: gateway IP ${formatIpv4(ip)} cannot be the network or broadcast address of /${prefix}.`,
      };
    }

    for (const prev of ranges) {
      if (network <= prev.end && prev.start <= end) {
        return {
          ok: false,
          field: s.id,
          message: `VLAN ${s.vlanId} (${formatIpv4(network)}/${prefix}) overlaps VLAN ${prev.vlan} (${prev.cidr}).`,
        };
      }
    }
    ranges.push({ vlan: s.vlanId, start: network, end, cidr: `${formatIpv4(network)}/${prefix}` });

    const maskStr = formatIpv4(prefixToMask(prefix));
    commands.push(
      `interface ${ifRes.data}.${subNum}`,
      ` encapsulation dot1Q ${s.vlanId}${s.isNative ? ' native' : ''}`,
      ` ip address ${formatIpv4(ip)} ${maskStr}`,
      ' exit',
    );
    commandNotes.push(
      `Subinterface ${ifRes.data}.${subNum} tags VLAN ${s.vlanId}${s.isNative ? ' (native untagged)' : ''} with gateway ${formatIpv4(ip)}/${prefix}.`,
    );
  }

  if (input.switchTrunkInterface?.trim()) {
    const swRes = validateInterfaceName(input.switchTrunkInterface, 'Switch trunk interface');
    if (!swRes.ok) return { ...swRes, field: 'switchTrunk' };
    const vlanList = [...seenVlans].sort((a, b) => a - b).join(',');
    commands.push(
      'end',
      '! --- Matching Switch Trunk Snippet ---',
      'configure terminal',
      `interface ${swRes.data}`,
      ' switchport mode trunk',
      ...(nativeVlans.length === 1 ? [` switchport trunk native vlan ${nativeVlans[0].vlanId}`] : []),
      ` switchport trunk allowed vlan ${vlanList}`,
      ' exit',
    );
    commandNotes.push(`Configures matching switch uplink ${swRes.data} as an 802.1Q trunk carrying VLANs ${vlanList}.`);
  }
  commands.push('end');

  return {
    ok: true,
    warnings,
    data: {
      assumptions: `Router-on-a-stick on ${ifRes.data} with ${input.subinterfaces.length} VLAN subinterface(s).`,
      commands,
      commandNotes,
      verificationCommands: ['show ip interface brief', 'show interfaces trunk'],
      warnings,
    },
  };
}
