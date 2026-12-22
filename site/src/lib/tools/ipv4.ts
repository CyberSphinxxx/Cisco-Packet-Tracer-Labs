import type { ToolResult } from './types';

export const IPV4_ALL = 0xffff_ffffn;
export const IPV4_SPACE = 0x1_0000_0000n;

/**
 * Strictly parse dotted-decimal IPv4 into unsigned 32-bit BigInt.
 * Rejects leading zeros (e.g. 01.2.3.4), signs, whitespace inside, scientific notation, and >255.
 */
export function parseIpv4(raw: string): ToolResult<bigint> {
  const s = raw.trim();
  if (!s) return { ok: false, message: 'Enter an IPv4 address (e.g. 192.168.1.130).' };
  const parts = s.split('.');
  if (parts.length !== 4) {
    return { ok: false, message: `Expected 4 dotted octets in "${s}".` };
  }
  let value = 0n;
  for (let i = 0; i < 4; i++) {
    const part = parts[i];
    if (!/^(0|[1-9][0-9]{0,2})$/.test(part)) {
      return {
        ok: false,
        message: `Invalid octet "${part}" in "${s}". Use decimal 0–255 without leading zeros or spaces.`,
      };
    }
    const n = Number(part);
    if (n < 0 || n > 255) {
      return { ok: false, message: `Octet ${n} is out of range (0–255).` };
    }
    value = (value << 8n) | BigInt(n);
  }
  return { ok: true, data: value };
}

export function formatIpv4(n: bigint): string {
  const v = BigInt.asUintN(32, n);
  return [
    Number((v >> 24n) & 0xffn),
    Number((v >> 16n) & 0xffn),
    Number((v >> 8n) & 0xffn),
    Number(v & 0xffn),
  ].join('.');
}

export function ipv4Octets(n: bigint): [number, number, number, number] {
  const v = BigInt.asUintN(32, n);
  return [
    Number((v >> 24n) & 0xffn),
    Number((v >> 16n) & 0xffn),
    Number((v >> 8n) & 0xffn),
    Number(v & 0xffn),
  ];
}

export function ipv4ToBinaryOctets(n: bigint): string[] {
  return ipv4Octets(n).map((o) => o.toString(2).padStart(8, '0'));
}

export function ipv4ToBinaryString(n: bigint, dotted = true): string {
  const octets = ipv4ToBinaryOctets(n);
  return dotted ? octets.join('.') : octets.join('');
}

export function ipv4ToHex(n: bigint): string {
  return BigInt.asUintN(32, n).toString(16).toUpperCase().padStart(8, '0');
}

export function parsePrefix(raw: string, max = 32): ToolResult<number> {
  const s = raw.trim().replace(/^\//, '');
  if (!/^(0|[1-9][0-9]*)$/.test(s)) {
    return { ok: false, message: `Prefix must be an integer from 0 to ${max}.` };
  }
  const p = Number(s);
  if (p < 0 || p > max) {
    return { ok: false, message: `Prefix /${p} is out of range (0–${max}).` };
  }
  return { ok: true, data: p };
}

export function prefixToMask(prefix: number): bigint {
  if (prefix === 0) return 0n;
  const hostBits = BigInt(32 - prefix);
  return IPV4_ALL ^ ((1n << hostBits) - 1n);
}

export function isContiguousMask(mask: bigint): boolean {
  const wildcard = IPV4_ALL ^ BigInt.asUintN(32, mask);
  return (wildcard & (wildcard + 1n)) === 0n;
}

export function maskToPrefix(mask: bigint): ToolResult<number> {
  const m = BigInt.asUintN(32, mask);
  if (!isContiguousMask(m)) {
    return {
      ok: false,
      message: `Mask ${formatIpv4(m)} is noncontiguous and does not map to a single CIDR prefix.`,
    };
  }
  let p = 0;
  for (let bit = 31; bit >= 0; bit--) {
    if (((m >> BigInt(bit)) & 1n) === 1n) p++;
    else break;
  }
  return { ok: true, data: p };
}

export function parsePrefixOrMask(raw: string): ToolResult<number> {
  const s = raw.trim();
  if (!s) return { ok: false, message: 'Provide a CIDR prefix (0–32) or contiguous dotted mask.' };
  if (s.includes('.')) {
    const ip = parseIpv4(s);
    if (!ip.ok) return ip;
    return maskToPrefix(ip.data);
  }
  return parsePrefix(s, 32);
}

export function parseIpv4Cidr(raw: string): ToolResult<{ ip: bigint; prefix: number; network: bigint }> {
  const s = raw.trim();
  const slash = s.indexOf('/');
  if (slash === -1) {
    return { ok: false, message: 'Enter an IPv4 CIDR block such as 192.168.1.0/24.' };
  }
  const ipStr = s.slice(0, slash);
  const pStr = s.slice(slash + 1);
  if (pStr.includes('/')) return { ok: false, message: 'Invalid CIDR format: multiple slashes.' };
  const ipRes = parseIpv4(ipStr);
  if (!ipRes.ok) return ipRes;
  const pRes = parsePrefix(pStr, 32);
  if (!pRes.ok) return pRes;
  const mask = prefixToMask(pRes.data);
  return {
    ok: true,
    data: {
      ip: ipRes.data,
      prefix: pRes.data,
      network: ipRes.data & mask,
    },
  };
}

export interface Ipv4SubnetResult {
  inputIp: string;
  prefix: number;
  cidr: string;
  network: string;
  broadcast: string | null;
  firstUsable: string;
  lastUsable: string;
  totalAddresses: string;
  usableHosts: string;
  mask: string;
  wildcard: string;
  blockSize: string;
  nextNetwork: string | null;
  hostBitsNormalized: boolean;
  semantics: 'lan' | 'p2p-31' | 'host-32';
  semanticsNote: string;
  binary: {
    ip: string;
    mask: string;
    network: string;
    wildcard: string;
  };
  ipBits: string;
  maskBits: string;
  networkBits: string;
}

/**
 * T01: IPv4 Subnet Calculator.
 * Accepts address (with optional /prefix) and optional override prefix/mask.
 */
export function calculateIpv4Subnet(addressInput: string, maskOrPrefixInput?: string): ToolResult<Ipv4SubnetResult> {
  const trimmedAddr = addressInput.trim();
  if (!trimmedAddr) {
    return { ok: false, field: 'address', message: 'Enter an IPv4 address (e.g. 192.168.1.130/26).' };
  }

  let addrPart = trimmedAddr;
  let inlinePrefix: number | null = null;
  if (trimmedAddr.includes('/')) {
    const idx = trimmedAddr.indexOf('/');
    addrPart = trimmedAddr.slice(0, idx);
    const pStr = trimmedAddr.slice(idx + 1);
    if (pStr.includes('/')) {
      return { ok: false, field: 'address', message: 'Multiple "/" characters found in address.' };
    }
    const pRes = parsePrefix(pStr, 32);
    if (!pRes.ok) return { ...pRes, field: 'address' };
    inlinePrefix = pRes.data;
  }

  const ipRes = parseIpv4(addrPart);
  if (!ipRes.ok) return { ...ipRes, field: 'address' };

  let separatePrefix: number | null = null;
  const trimmedMask = (maskOrPrefixInput ?? '').trim();
  if (trimmedMask) {
    const mRes = parsePrefixOrMask(trimmedMask);
    if (!mRes.ok) return { ...mRes, field: 'mask' };
    separatePrefix = mRes.data;
  }

  if (inlinePrefix !== null && separatePrefix !== null && inlinePrefix !== separatePrefix) {
    return {
      ok: false,
      field: 'mask',
      message: `Conflicting prefixes: address specifies /${inlinePrefix}, while prefix/mask field specifies /${separatePrefix}. Clear one or make them match.`,
    };
  }

  const prefix = inlinePrefix ?? separatePrefix;
  if (prefix === null) {
    return {
      ok: false,
      field: 'mask',
      message: 'Specify a prefix length (e.g. /26) or subnet mask (e.g. 255.255.255.192).',
    };
  }

  const size = 1n << BigInt(32 - prefix);
  const mask = prefixToMask(prefix);
  const wildcard = size - 1n;
  const start = ipRes.data & mask;
  const end = start + wildcard;
  const hostBitsNormalized = ipRes.data !== start;

  let broadcast: string | null = formatIpv4(end);
  let first = start + 1n;
  let last = end - 1n;
  let usable = size - 2n;
  let semantics: Ipv4SubnetResult['semantics'] = 'lan';
  let semanticsNote =
    prefix === 0
      ? 'Default /0 covers the entire 32-bit IPv4 space mathematically; special-use reservations mean not all addresses are globally routable.'
      : `Standard LAN subnet with ${prefix} network bit(s) and ${32 - prefix} host bit(s).`;

  if (prefix === 31) {
    broadcast = null;
    first = start;
    last = end;
    usable = 2n;
    semantics = 'p2p-31';
    semanticsNote = 'RFC 3021 /31 point-to-point link: both addresses are usable endpoints; no directed broadcast.';
  } else if (prefix === 32) {
    broadcast = null;
    first = start;
    last = start;
    usable = 1n;
    semantics = 'host-32';
    semanticsNote = 'Single-address /32 host route: identifies one host with no broadcast address.';
  }

  const nextNetwork = end < IPV4_ALL ? formatIpv4(end + 1n) : null;
  const warnings: string[] = [];
  if (hostBitsNormalized) {
    warnings.push(
      `Input ${formatIpv4(ipRes.data)}/${prefix} has non-zero host bits; normalized to network ${formatIpv4(start)}/${prefix}.`,
    );
  }

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      inputIp: formatIpv4(ipRes.data),
      prefix,
      cidr: `${formatIpv4(start)}/${prefix}`,
      network: formatIpv4(start),
      broadcast,
      firstUsable: formatIpv4(first),
      lastUsable: formatIpv4(last),
      totalAddresses: size.toString(),
      usableHosts: usable.toString(),
      mask: formatIpv4(mask),
      wildcard: formatIpv4(wildcard),
      blockSize: size.toString(),
      nextNetwork,
      hostBitsNormalized,
      semantics,
      semanticsNote,
      binary: {
        ip: ipv4ToBinaryString(ipRes.data, true),
        mask: ipv4ToBinaryString(mask, true),
        network: ipv4ToBinaryString(start, true),
        wildcard: ipv4ToBinaryString(wildcard, true),
      },
      ipBits: ipv4ToBinaryString(ipRes.data, false),
      maskBits: ipv4ToBinaryString(mask, false),
      networkBits: ipv4ToBinaryString(start, false),
    },
  };
}

// ---- T02: IPv4 Address Converter -------------------------------------------

export type Ipv4InputFormat = 'dotted' | 'binary' | 'integer' | 'hex';

export interface Ipv4ConvertResult {
  value: string;
  dotted: string;
  binaryOctets: string;
  binaryContinuous: string;
  integer: string;
  hex: string;
  hexGrouped: string;
  octets: { index: number; decimal: number; binary: string; hex: string; weightMultiplier: string; contribution: string }[];
}

export function convertIpv4(raw: string, format: Ipv4InputFormat): ToolResult<Ipv4ConvertResult> {
  const s = raw.trim();
  if (!s) return { ok: false, field: 'value', message: 'Enter an IPv4 value in the selected format.' };

  let num: bigint;
  if (format === 'dotted') {
    const r = parseIpv4(s);
    if (!r.ok) return { ...r, field: 'value' };
    num = r.data;
  } else if (format === 'binary') {
    let bits: string;
    if (s.includes('.')) {
      const parts = s.split('.');
      if (parts.length !== 4 || parts.some((p) => !/^[01]{8}$/.test(p))) {
        return { ok: false, field: 'value', message: 'Dotted binary must be four exact 8-bit octets (e.g. 11000000.10101000.00000001.10000010).' };
      }
      bits = parts.join('');
    } else {
      if (!/^[01]{32}$/.test(s)) {
        return { ok: false, field: 'value', message: 'Continuous binary must be exactly 32 bits (0 and 1 only).' };
      }
      bits = s;
    }
    num = BigInt(`0b${bits}`);
  } else if (format === 'integer') {
    if (!/^(0|[1-9][0-9]*)$/.test(s)) {
      return { ok: false, field: 'value', message: 'Unsigned integer must be digits 0–4294967295 without signs, spaces, or scientific notation.' };
    }
    if(s.length>10) return {ok:false,field:'value',message:'Use an unsigned 32-bit decimal value.'};
    const val = BigInt(s);
    if (val < 0n || val > IPV4_ALL) {
      return { ok: false, field: 'value', message: `Integer ${s} is outside the 32-bit range 0–4294967295.` };
    }
    num = val;
  } else {
    // hex: optional 0x, 1..8 hex digits OR 4 explicitly grouped 2-digit octets (dot or colon)
    let clean: string;
    if (/^[0-9a-fA-F]{2}([.:])[0-9a-fA-F]{2}\1[0-9a-fA-F]{2}\1[0-9a-fA-F]{2}$/.test(s)) {
      clean = s.replace(/[.:]/g, '');
    } else {
      const noPrefix = s.replace(/^0[xX]/, '');
      if (!/^[0-9a-fA-F]{1,8}$/.test(noPrefix)) {
        return { ok: false, field: 'value', message: 'Hexadecimal must be 1–8 hex digits (optional 0x) or four 2-digit octets (e.g. C0.A8.01.82).' };
      }
      clean = noPrefix;
    }
    num = BigInt(`0x${clean}`);
  }

  const decOcts = ipv4Octets(num);
  const binOcts = ipv4ToBinaryOctets(num);
  const hexFull = ipv4ToHex(num);
  const weights = [16777216n, 65536n, 256n, 1n];

  return {
    ok: true,
    data: {
      value: num.toString(),
      dotted: formatIpv4(num),
      binaryOctets: binOcts.join('.'),
      binaryContinuous: binOcts.join(''),
      integer: num.toString(),
      hex: hexFull,
      hexGrouped: decOcts.map((o) => o.toString(16).toUpperCase().padStart(2, '0')).join('.'),
      octets: decOcts.map((d, i) => ({
        index: i + 1,
        decimal: d,
        binary: binOcts[i],
        hex: d.toString(16).toUpperCase().padStart(2, '0'),
        weightMultiplier: weights[i].toString(),
        contribution: (BigInt(d) * weights[i]).toString(),
      })),
    },
  };
}

// ---- T03: Binary to Dotted Decimal -----------------------------------------

export interface BinaryToDecimalResult {
  dotted: string;
  integer: string;
  hex: string;
  binaryOctets: string[];
  octetWeights: { octet: number; bits: string; decimal: number; activeWeights: number[] }[];
}

export function binaryToDottedDecimal(octets: [string, string, string, string] | string): ToolResult<BinaryToDecimalResult> {
  let parts: string[];
  if (typeof octets === 'string') {
    const s = octets.trim();
    if (!s) return { ok: false, message: 'Enter 32 binary bits or four 8-bit dot-separated octets.' };
    if (s.includes('.')) {
      parts = s.split('.');
    } else if (/^[01]{32}$/.test(s)) {
      parts = [s.slice(0, 8), s.slice(8, 16), s.slice(16, 24), s.slice(24, 32)];
    } else {
      return { ok: false, message: 'Provide exactly 32 bits or four dot-separated 8-bit octets (no implicit padding).' };
    }
  } else {
    parts = octets.map((o) => o.trim());
  }

  if (parts.length !== 4) {
    return { ok: false, message: 'Expected exactly 4 octets.' };
  }
  for (let i = 0; i < 4; i++) {
    if (!/^[01]{8}$/.test(parts[i])) {
      return {
        ok: false,
        field: `octet-${i}`,
        message: `Octet ${i + 1} ("${parts[i]}") must be exactly 8 binary digits (0 or 1); preserve leading zeros.`,
      };
    }
  }

  const conv = convertIpv4(parts.join('.'), 'binary');
  if (!conv.ok) return conv;

  const weights = [128, 64, 32, 16, 8, 4, 2, 1];
  const octetWeights = parts.map((bits, idx) => {
    const activeWeights: number[] = [];
    for (let b = 0; b < 8; b++) {
      if (bits[b] === '1') activeWeights.push(weights[b]);
    }
    return {
      octet: idx + 1,
      bits,
      decimal: parseInt(bits, 2),
      activeWeights,
    };
  });

  return {
    ok: true,
    data: {
      dotted: conv.data.dotted,
      integer: conv.data.integer,
      hex: conv.data.hex,
      binaryOctets: parts,
      octetWeights,
    },
  };
}

// ---- T06: Subnet & Wildcard Mask Calculator --------------------------------

export interface MaskWildcardResult {
  prefix: number;
  mask: string;
  wildcard: string;
  maskBinary: string;
  wildcardBinary: string;
  totalAddresses: string;
  usableLanHosts: string;
}

export function convertMaskWildcard(
  raw: string,
  mode: 'prefix' | 'mask' | 'wildcard',
): ToolResult<MaskWildcardResult> {
  const s = raw.trim();
  if (!s) return { ok: false, field: 'value', message: 'Enter a value to convert.' };

  let prefix: number;
  if (mode === 'prefix') {
    const p = parsePrefix(s, 32);
    if (!p.ok) return { ...p, field: 'value' };
    prefix = p.data;
  } else if (mode === 'mask') {
    const ip = parseIpv4(s);
    if (!ip.ok) return { ...ip, field: 'value' };
    const p = maskToPrefix(ip.data);
    if (!p.ok) {
      return {
        ok: false,
        field: 'value',
        message: `Noncontiguous subnet mask ${s}: valid CIDR subnet masks must have contiguous leading 1 bits followed by 0 bits.`,
      };
    }
    prefix = p.data;
  } else {
    const ip = parseIpv4(s);
    if (!ip.ok) return { ...ip, field: 'value' };
    const inverted = IPV4_ALL ^ ip.data;
    const p = maskToPrefix(inverted);
    if (!p.ok) {
      return {
        ok: false,
        field: 'value',
        message: `Wildcard ${s} is noncontiguous and does not map to a single CIDR prefix. For arbitrary noncontiguous Cisco ACL matching, use the Cisco ACL Generator tool.`,
      };
    }
    prefix = p.data;
  }

  const mask = prefixToMask(prefix);
  const wildcard = IPV4_ALL ^ mask;
  const total = 1n << BigInt(32 - prefix);
  const usable = prefix === 32 ? 1n : prefix === 31 ? 2n : total - 2n;

  return {
    ok: true,
    data: {
      prefix,
      mask: formatIpv4(mask),
      wildcard: formatIpv4(wildcard),
      maskBinary: ipv4ToBinaryString(mask, true),
      wildcardBinary: ipv4ToBinaryString(wildcard, true),
      totalAddresses: total.toString(),
      usableLanHosts: usable.toString(),
    },
  };
}

// ---- T09: IPv4 Special-Use Classifier (IANA Snapshot 2026-12) --------------

export interface IpClassification {
  family: 'IPv4' | 'IPv6';
  canonical: string;
  matchedCidr: string;
  category: string;
  scope: string;
  globallyReachable: 'True' | 'False' | 'N/A (depends on assignment)';
  explanation: string;
  obsoleteClassful?: string;
  registryDate: string;
}

interface IanaIpv4Entry {
  cidr: string;
  network: bigint;
  prefix: number;
  category: string;
  scope: string;
  global: IpClassification['globallyReachable'];
  explanation: string;
}

const IANA_IPV4_SNAPSHOT_DATE = '2026-12-20 (IANA IPv4 Special-Purpose Address Registry snapshot)';

const IANA_IPV4_RAW: Array<[string, string, string, IpClassification['globallyReachable'], string]> = [
  ['0.0.0.0/8', 'This host on this network (RFC 1122)', 'Host-local', 'False', 'Source-only unspecified/this-network block; 0.0.0.0/32 is the unspecified address.'],
  ['0.0.0.0/32', 'Unspecified address (RFC 1122)', 'Unspecified', 'False', 'Represents an unknown or wildcard IPv4 address (e.g. default bind/DHCP discover source).'],
  ['10.0.0.0/8', 'Private-Use (RFC 1918)', 'Private', 'False', 'Reserved for internal enterprise and lab networks; not globally routed on the public Internet.'],
  ['100.64.0.0/10', 'Shared Address Space / CGNAT (RFC 6598)', 'Shared / Carrier-grade NAT', 'False', 'Allocated for ISP Carrier-Grade NAT between subscriber CPE and provider core.'],
  ['127.0.0.0/8', 'Loopback (RFC 1122)', 'Host loopback', 'False', 'Packets remain inside the local host network stack; 127.0.0.1 is standard localhost.'],
  ['169.254.0.0/16', 'Link-Local (RFC 3927)', 'Link-local', 'False', 'Auto-configured when DHCP is unavailable (APIPA); routers must not forward link-local traffic.'],
  ['172.16.0.0/12', 'Private-Use (RFC 1918)', 'Private', 'False', 'Reserved for private internal networks (172.16.0.0 – 172.31.255.255).'],
  ['192.0.0.0/24', 'IETF Protocol Assignments (RFC 6890)', 'Reserved / Protocol', 'False', 'Reserved for IETF protocol assignments.'],
  ['192.0.0.0/29', 'IPv4 service continuity', 'Special purpose', 'False', 'Transition mechanisms can use these addresses for a subscriber-side interface.'],
  ['192.0.0.8/32', 'IPv4 dummy address', 'Special purpose', 'False', 'A placeholder source for specific translated control messages.'],
  ['192.0.0.9/32', 'Port Control Protocol anycast', 'Special purpose', 'True', 'An anycast destination for discovering a PCP server.'],
  ['192.0.0.10/32', 'TURN anycast', 'Special purpose', 'True', 'A TURN relay discovery address.'],
  ['192.0.0.170/32', 'NAT64 discovery', 'Special purpose', 'False', 'Used with ipv4only.arpa to discover a translation prefix.'],
  ['192.0.0.171/32', 'NAT64 discovery', 'Special purpose', 'False', 'Used with ipv4only.arpa to discover a translation prefix.'],
  ['192.31.196.0/24', 'AS112-v4', 'Special purpose', 'True', 'AS112 servers answer selected reverse DNS queries.'],
  ['192.52.193.0/24', 'Automatic Multicast Tunneling', 'Special purpose', 'True', 'Used for AMT relay discovery.'],
  ['192.88.99.2/32', '6a44 relay anycast', 'Special purpose', 'False', 'A relay for the 6a44 transition mechanism.'],
  ['192.175.48.0/24', 'AS112 direct delegation', 'Special purpose', 'True', 'Anycast DNS service for delegated reverse zones.'],
  ['192.0.2.0/24', 'Documentation TEST-NET-1 (RFC 5737)', 'Documentation', 'False', 'Reserved strictly for documentation, tutorials, and example configurations.'],
  ['192.88.99.0/24', 'Deprecated 6to4 Relay Anycast (RFC 7526)', 'Deprecated', 'False', 'Previously used for 6to4 relay anycast; deprecated and should not be routed.'],
  ['192.168.0.0/16', 'Private-Use (RFC 1918)', 'Private', 'False', 'Widely used for home, SOHO, and Packet Tracer lab LANs; not globally routable.'],
  ['198.18.0.0/15', 'Benchmarking (RFC 2544)', 'Benchmarking', 'False', 'Reserved for laboratory interconnect device performance benchmarking.'],
  ['198.51.100.0/24', 'Documentation TEST-NET-2 (RFC 5737)', 'Documentation', 'False', 'Reserved strictly for documentation and teaching examples.'],
  ['203.0.113.0/24', 'Documentation TEST-NET-3 (RFC 5737)', 'Documentation', 'False', 'Reserved strictly for documentation and teaching examples.'],
  ['224.0.0.0/4', 'Multicast (RFC 5771)', 'Multicast', 'N/A (depends on assignment)', 'IPv4 multicast group space (224.0.0.0 – 239.255.255.255); 224.0.0.0/24 is link-local control.'],
  ['240.0.0.0/4', 'Reserved for Future Use (RFC 1112)', 'Reserved', 'False', 'Historically Class E reserved block; not usable for ordinary host addressing.'],
  ['255.255.255.255/32', 'Limited Broadcast (RFC 919)', 'Local broadcast', 'False', 'Broadcasts to all hosts on the local data-link segment; never forwarded by routers.'],
];

const IANA_IPV4_ENTRIES: IanaIpv4Entry[] = IANA_IPV4_RAW.map(([cidr, category, scope, global, explanation]) => {
  const parsed = parseIpv4Cidr(cidr);
  if (!parsed.ok) throw new Error(`Bad IANA fixture ${cidr}`);
  return { cidr, network: parsed.data.network, prefix: parsed.data.prefix, category, scope, global, explanation };
}).sort((a, b) => b.prefix - a.prefix);

function obsoleteIpv4Class(firstOctet: number): string {
  if (firstOctet < 128) return 'Obsolete Class A (0–127) — historical only, superseded by CIDR (RFC 4632)';
  if (firstOctet < 192) return 'Obsolete Class B (128–191) — historical only, superseded by CIDR (RFC 4632)';
  if (firstOctet < 224) return 'Obsolete Class C (192–223) — historical only, superseded by CIDR (RFC 4632)';
  if (firstOctet < 240) return 'Obsolete Class D (224–239, Multicast)';
  return 'Obsolete Class E (240–255, Reserved)';
}

export function classifyIpv4(raw: string): ToolResult<IpClassification> {
  const parsed = parseIpv4(raw);
  if (!parsed.ok) return { ...parsed, field: 'address' };
  const ip = parsed.data;
  const firstOctet = Number((ip >> 24n) & 0xffn);
  const canonical = formatIpv4(ip);

  for (const entry of IANA_IPV4_ENTRIES) {
    const mask = prefixToMask(entry.prefix);
    if ((ip & mask) === entry.network) {
      return {
        ok: true,
        data: {
          family: 'IPv4',
          canonical,
          matchedCidr: entry.cidr,
          category: entry.category,
          scope: entry.scope,
          globallyReachable: entry.global,
          explanation: entry.explanation,
          obsoleteClassful: obsoleteIpv4Class(firstOctet),
          registryDate: IANA_IPV4_SNAPSHOT_DATE,
        },
      };
    }
  }

  return {
    ok: true,
    data: {
      family: 'IPv4',
      canonical,
      matchedCidr: 'Public unicast space (no special-purpose match)',
      category: 'Public / Global Unicast candidate',
      scope: 'Global unicast',
      globallyReachable: 'N/A (depends on assignment)',
      explanation: 'Does not match an IANA special-purpose reservation. Actual Internet reachability depends on RIR allocation and BGP routing policy.',
      obsoleteClassful: obsoleteIpv4Class(firstOctet),
      registryDate: IANA_IPV4_SNAPSHOT_DATE,
    },
  };
}

