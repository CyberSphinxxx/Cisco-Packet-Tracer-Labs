import {
  formatIpv4,
  parseIpv4,
  parseIpv4Cidr,
  parsePrefix,
  classifyIpv4,
  type IpClassification,
} from './ipv4';
import { ceilLog2BigInt } from './subnet-allocation';
import type { CidrParser } from './cidr';
import type { ToolResult } from './types';

export const IPV6_ALL = (1n << 128n) - 1n;

/**
 * Strictly parse IPv6 text into an unsigned 128-bit BigInt.
 * Rejects zone IDs, multiple ::, invalid hextets, and invalid mixed IPv4 tails.
 */
export function parseIpv6(raw: string): ToolResult<bigint> {
  const s = raw.trim();
  if (!s) return { ok: false, message: 'Enter an IPv6 address (e.g. 2001:db8::1).' };
  if (s.includes('%')) {
    return {
      ok: false,
      message: 'Zone identifiers (such as %eth0) represent host-local interface scope and are not supported in address calculations.',
    };
  }
  if (/\s/.test(s)) {
    return { ok: false, message: 'Whitespace is not allowed inside an IPv6 address.' };
  }
  if (s.includes(':::')) {
    return { ok: false, message: 'Invalid ":::" sequence in IPv6 address.' };
  }

  const dblParts = s.split('::');
  if (dblParts.length > 2) {
    return { ok: false, message: 'An IPv6 address may contain at most one "::" compression marker.' };
  }

  const parseSide = (side: string, allowIpv4Tail: boolean): ToolResult<number[]> => {
    if (!side) return { ok: true, data: [] };
    if (side.startsWith(':') || side.endsWith(':')) {
      return { ok: false, message: `Unexpected single colon in "${s}".` };
    }
    const tokens = side.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) return { ok: false, message: `Empty group in "${s}".` };
      if (tok.includes('.')) {
        if (!allowIpv4Tail || i !== tokens.length - 1) {
          return { ok: false, message: `Dotted IPv4 tail "${tok}" is only permitted in the final two hextets.` };
        }
        const v4 = parseIpv4(tok);
        if (!v4.ok) return { ok: false, message: `Invalid IPv4 tail "${tok}": ${v4.message}` };
        out.push(Number((v4.data >> 16n) & 0xffffn), Number(v4.data & 0xffffn));
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(tok)) {
          return { ok: false, message: `Invalid IPv6 hextet "${tok}" (expected 1–4 hex digits).` };
        }
        out.push(parseInt(tok, 16));
      }
    }
    return { ok: true, data: out };
  };

  let groups: number[];
  if (dblParts.length === 2) {
    const leftRes = parseSide(dblParts[0], false);
    if (!leftRes.ok) return leftRes;
    const rightRes = parseSide(dblParts[1], true);
    if (!rightRes.ok) return rightRes;
    const missing = 8 - (leftRes.data.length + rightRes.data.length);
    if (missing < 1) {
      return {
        ok: false,
        message: `Too many groups in "${s}": "::" must represent at least one 16-bit zero group.`,
      };
    }
    groups = [...leftRes.data, ...Array<number>(missing).fill(0), ...rightRes.data];
  } else {
    const allRes = parseSide(s, true);
    if (!allRes.ok) return allRes;
    if (allRes.data.length !== 8) {
      return {
        ok: false,
        message: `Expected 8 hextets (128 bits) in "${s}", found ${allRes.data.length}.`,
      };
    }
    groups = allRes.data;
  }

  let value = 0n;
  for (const g of groups) {
    value = (value << 16n) | BigInt(g);
  }
  return { ok: true, data: value };
}

export function ipv6Hextets(n: bigint): number[] {
  const v = BigInt.asUintN(128, n);
  const out: number[] = [];
  for (let i = 7; i >= 0; i--) {
    out.push(Number((v >> BigInt(i * 16)) & 0xffffn));
  }
  return out;
}

export function expandIpv6(n: bigint): string {
  return ipv6Hextets(n)
    .map((h) => h.toString(16).padStart(4, '0'))
    .join(':');
}

export function compressIpv6(n: bigint, mappedMixed = false): string {
  const v = BigInt.asUintN(128, n);
  if (mappedMixed && (v >> 32n) === 0xffffn) {
    return `::ffff:${formatIpv4(v & 0xffff_ffffn)}`;
  }

  const hextets = ipv6Hextets(v);
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;

  for (let i = 0; i < 8; i++) {
    if (hextets[i] === 0) {
      if (curStart === -1) curStart = i;
      curLen++;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  if (bestLen < 2) {
    return hextets.map((h) => h.toString(16)).join(':');
  }

  const left = hextets.slice(0, bestStart).map((h) => h.toString(16)).join(':');
  const right = hextets.slice(bestStart + bestLen).map((h) => h.toString(16)).join(':');
  return `${left}::${right}`;
}

export function prefixToIpv6Mask(prefix: number): bigint {
  if (prefix === 0) return 0n;
  const hostBits = BigInt(128 - prefix);
  return IPV6_ALL ^ ((1n << hostBits) - 1n);
}

export function parseIpv6Cidr(raw: string): ToolResult<{ ip: bigint; prefix: number; network: bigint }> {
  const s = raw.trim();
  const slash = s.indexOf('/');
  if (slash === -1) {
    return { ok: false, message: 'Enter an IPv6 CIDR prefix such as 2001:db8::/32.' };
  }
  const ipStr = s.slice(0, slash);
  const pStr = s.slice(slash + 1);
  if (pStr.includes('/')) return { ok: false, message: 'Invalid CIDR format: multiple slashes.' };
  const ipRes = parseIpv6(ipStr);
  if (!ipRes.ok) return ipRes;
  const pRes = parsePrefix(pStr, 128);
  if (!pRes.ok) return pRes;
  const mask = prefixToIpv6Mask(pRes.data);
  return {
    ok: true,
    data: { ip: ipRes.data, prefix: pRes.data, network: ipRes.data & mask },
  };
}

// ---- T11: IPv6 CIDR Calculator ---------------------------------------------

export interface Ipv6CidrResult {
  inputIpCompressed: string;
  prefix: number;
  cidrCompressed: string;
  networkCompressed: string;
  networkExpanded: string;
  firstAddress: string;
  lastAddress: string;
  lastExpanded: string;
  totalAddresses: string;
  hostBitsNormalized: boolean;
  hextetsBinary: { hex: string; bits: string }[];
}

export function calculateIpv6Cidr(addressInput: string, prefixInput?: string): ToolResult<Ipv6CidrResult> {
  const s = addressInput.trim();
  if (!s) return { ok: false, field: 'address', message: 'Enter an IPv6 address or CIDR (e.g. 2001:db8:abcd:1234::1/64).' };

  let addrPart = s;
  let inlinePrefix: number | null = null;
  if (s.includes('/')) {
    const idx = s.indexOf('/');
    addrPart = s.slice(0, idx);
    const pStr = s.slice(idx + 1);
    if (pStr.includes('/')) return { ok: false, field: 'address', message: 'Multiple "/" characters in address.' };
    const pRes = parsePrefix(pStr, 128);
    if (!pRes.ok) return { ...pRes, field: 'address' };
    inlinePrefix = pRes.data;
  }

  const ipRes = parseIpv6(addrPart);
  if (!ipRes.ok) return { ...ipRes, field: 'address' };

  let separatePrefix: number | null = null;
  const pTrim = (prefixInput ?? '').trim();
  if (pTrim) {
    const pRes = parsePrefix(pTrim, 128);
    if (!pRes.ok) return { ...pRes, field: 'prefix' };
    separatePrefix = pRes.data;
  }

  if (inlinePrefix !== null && separatePrefix !== null && inlinePrefix !== separatePrefix) {
    return {
      ok: false,
      field: 'prefix',
      message: `Conflicting prefixes: address has /${inlinePrefix}, while prefix field has /${separatePrefix}.`,
    };
  }
  const prefix = inlinePrefix ?? separatePrefix;
  if (prefix === null) {
    return { ok: false, field: 'prefix', message: 'Specify an IPv6 prefix length (0–128).' };
  }

  const size = 1n << BigInt(128 - prefix);
  const mask = prefixToIpv6Mask(prefix);
  const start = ipRes.data & mask;
  const end = start + size - 1n;
  const hostBitsNormalized = ipRes.data !== start;

  const warnings: string[] = [];
  if (hostBitsNormalized) {
    warnings.push(`Host bits in ${compressIpv6(ipRes.data)}/${prefix} were cleared to ${compressIpv6(start)}/${prefix}.`);
  }

  const hextetsBinary = ipv6Hextets(start).map((h) => ({
    hex: h.toString(16).padStart(4, '0'),
    bits: h.toString(2).padStart(16, '0'),
  }));

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      inputIpCompressed: compressIpv6(ipRes.data),
      prefix,
      cidrCompressed: `${compressIpv6(start)}/${prefix}`,
      networkCompressed: compressIpv6(start),
      networkExpanded: expandIpv6(start),
      firstAddress: compressIpv6(start),
      lastAddress: compressIpv6(end),
      lastExpanded: expandIpv6(end),
      totalAddresses: size.toString(),
      hostBitsNormalized,
      hextetsBinary,
    },
  };
}

// ---- T12: IPv6 Address Converter -------------------------------------------

export interface Ipv6ConvertResult {
  expanded: string;
  compressed: string;
  mappedMixed: string | null;
  note: string;
  hextets: string[];
}

export function convertIpv6(raw: string): ToolResult<Ipv6ConvertResult> {
  const s = raw.trim();
  if (s.includes('/')) {
    return {
      ok: false,
      field: 'value',
      message: 'Address converter expects a pure IPv6 address without /prefix. Use the IPv6 CIDR Calculator for prefix blocks.',
    };
  }
  const parsed = parseIpv6(s);
  if (!parsed.ok) return { ...parsed, field: 'value' };

  const v = parsed.data;
  const isMapped = (v >> 32n) === 0xffffn;
  const mappedMixed = isMapped ? compressIpv6(v, true) : null;
  let note = 'Canonical RFC 5952 lowercase representation.';
  if (isMapped) {
    note = 'IPv4-mapped IPv6 address (::ffff:0:0/96): both canonical mixed IPv4 tail and full hex forms shown.';
  } else if (s.includes('.')) {
    note = 'Input used a dotted IPv4 tail; standard RFC 5952 renders non-mapped addresses in pure hexadecimal.';
  }

  return {
    ok: true,
    data: {
      expanded: expandIpv6(v),
      compressed: compressIpv6(v, false),
      mappedMixed,
      note,
      hextets: expandIpv6(v).split(':'),
    },
  };
}

// ---- T13: IPv6 Subnet Calculator -------------------------------------------

export interface Ipv6SubnetPlan {
  parentCidr: string;
  parentPrefix: number;
  parentStart: bigint;
  childPrefix: number;
  borrowedBits: number;
  subnetCount: bigint;
  subnetCountStr: string;
  childSizeStr: string;
  firstChildCidr: string;
  lastChildCidr: string;
}

export interface Ipv6SubnetRow {
  indexOneBased: string;
  cidr: string;
  firstAddress: string;
  lastAddress: string;
}

export function calculateIpv6Subnets(options: {
  parentCidr: string;
  mode: 'prefix' | 'count';
  childPrefix?: string;
  subnetCount?: string;
}): ToolResult<Ipv6SubnetPlan> {
  const parentRes = parseIpv6Cidr(options.parentCidr);
  if (!parentRes.ok) return { ...parentRes, field: 'parent' };

  const { ip, prefix: parentPrefix, network: parentStart } = parentRes.data;
  const warnings: string[] = [];
  const normParent = `${compressIpv6(parentStart)}/${parentPrefix}`;
  if (ip !== parentStart) {
    warnings.push(`Parent ${options.parentCidr.trim()} normalized to ${normParent}.`);
  }

  let childPrefix: number;
  if (options.mode === 'prefix') {
    const pRes = parsePrefix(options.childPrefix ?? '', 128);
    if (!pRes.ok) return { ...pRes, field: 'target' };
    childPrefix = pRes.data;
    if (childPrefix < parentPrefix) {
      return {
        ok: false,
        field: 'target',
        message: `Target prefix /${childPrefix} cannot be shorter than parent prefix /${parentPrefix}.`,
      };
    }
  } else {
    const cStr = (options.subnetCount ?? '').trim();
    if (!/^[1-9][0-9]*$/.test(cStr)) {
      return { ok: false, field: 'target', message: 'Requested subnet count must be a positive integer.' };
    }
    const req = BigInt(cStr);
    const borrow = ceilLog2BigInt(req);
    childPrefix = parentPrefix + borrow;
    if (childPrefix > 128) {
      return {
        ok: false,
        field: 'target',
        message: `Cannot split /${parentPrefix} into ${cStr} subnets (exceeds 128-bit limit).`,
      };
    }
    const actual = 1n << BigInt(borrow);
    if (actual > req) {
      warnings.push(`Rounded ${cStr} requested subnets up to ${actual.toString()} (2^${borrow}) equal /${childPrefix} blocks.`);
    }
  }

  const borrowedBits = childPrefix - parentPrefix;
  const subnetCount = 1n << BigInt(borrowedBits);
  const childSize = 1n << BigInt(128 - childPrefix);
  const lastStart = parentStart + (subnetCount - 1n) * childSize;

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      parentCidr: normParent,
      parentPrefix,
      parentStart,
      childPrefix,
      borrowedBits,
      subnetCount,
      subnetCountStr: subnetCount.toString(),
      childSizeStr: childSize.toString(),
      firstChildCidr: `${compressIpv6(parentStart)}/${childPrefix}`,
      lastChildCidr: `${compressIpv6(lastStart)}/${childPrefix}`,
    },
  };
}

export function getIpv6SubnetRow(plan: Ipv6SubnetPlan, zeroBasedIndex: bigint): Ipv6SubnetRow {
  const childSize = 1n << BigInt(128 - plan.childPrefix);
  const start = plan.parentStart + zeroBasedIndex * childSize;
  const end = start + childSize - 1n;
  return {
    indexOneBased: (zeroBasedIndex + 1n).toString(),
    cidr: `${compressIpv6(start)}/${plan.childPrefix}`,
    firstAddress: compressIpv6(start),
    lastAddress: compressIpv6(end),
  };
}

export function getIpv6SubnetPage(
  plan: Ipv6SubnetPlan,
  pageOneBasedStr: string,
  pageSize = 25,
): ToolResult<{ rows: Ipv6SubnetRow[]; page: bigint; totalPages: bigint }> {
  const clean = pageOneBasedStr.trim();
  if (!/^[1-9][0-9]*$/.test(clean)) {
    return { ok: false, field: 'page', message: 'Page number must be a positive integer.' };
  }
  const size = BigInt(Math.max(1, Math.min(100, pageSize)));
  const totalPages = (plan.subnetCount + size - 1n) / size;
  let page = BigInt(clean);
  if (page > totalPages) page = totalPages;

  const startIdx = (page - 1n) * size;
  const endIdx = startIdx + size < plan.subnetCount ? startIdx + size : plan.subnetCount;
  const rows: Ipv6SubnetRow[] = [];
  for (let i = startIdx; i < endIdx; i++) {
    rows.push(getIpv6SubnetRow(plan, i));
  }
  return { ok: true, data: { rows, page, totalPages } };
}

// ---- T14: IPv6 Modified EUI-64 Generator -----------------------------------

export function parseMacHex12(raw: string): ToolResult<string> {
  const s = raw.trim();
  if (!s) return { ok: false, message: 'Enter a 48-bit MAC address.' };

  if (/^[0-9a-fA-F]{12}$/.test(s)) {
    return { ok: true, data: s.toLowerCase() };
  }
  if (/^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/.test(s) || /^([0-9a-fA-F]{2}-){5}[0-9a-fA-F]{2}$/.test(s)) {
    return { ok: true, data: s.replace(/[:-]/g, '').toLowerCase() };
  }
  if (/^([0-9a-fA-F]{4}\.){2}[0-9a-fA-F]{4}$/.test(s)) {
    return { ok: true, data: s.replace(/\./g, '').toLowerCase() };
  }
  return {
    ok: false,
    message: `Invalid 48-bit MAC "${s}". Accepted: 00:1a:2b:3c:4d:5e, 00-1a-2b-3c-4d-5e, 001a.2b3c.4d5e, or 001a2b3c4d5e.`,
  };
}

export interface Eui64Result {
  macNormalized: string;
  originalFirstByteHex: string;
  flippedFirstByteHex: string;
  interfaceId: string;
  fullAddress: string | null;
  isLocallyAdministeredInput: boolean;
}

export function generateEui64(macRaw: string, prefix64Raw?: string): ToolResult<Eui64Result> {
  const macRes = parseMacHex12(macRaw);
  if (!macRes.ok) return { ...macRes, field: 'mac' };

  const hex12 = macRes.data;
  const firstByte = parseInt(hex12.slice(0, 2), 16);
  if ((firstByte & 0x01) !== 0) {
    return {
      ok: false,
      field: 'mac',
      message: `MAC ${hex12.match(/../g)!.join(':')} has the group/multicast bit (0x01) set. Modified EUI-64 interface identifiers require a unicast MAC address.`,
    };
  }

  const isLocal = (firstByte & 0x02) !== 0;
  const flipped = firstByte ^ 0x02;
  const flippedHex = flipped.toString(16).padStart(2, '0');
  const iidRaw = `${flippedHex}${hex12.slice(2, 6)}fffe${hex12.slice(6, 12)}`;
  const interfaceId = `${iidRaw.slice(0, 4)}:${iidRaw.slice(4, 8)}:${iidRaw.slice(8, 12)}:${iidRaw.slice(12, 16)}`;

  let fullAddress: string | null = null;
  const pTrim = (prefix64Raw ?? '').trim();
  if (pTrim) {
    const cidrRes = parseIpv6Cidr(pTrim.includes('/') ? pTrim : `${pTrim}/64`);
    if (!cidrRes.ok) return { ...cidrRes, field: 'prefix' };
    if (cidrRes.data.prefix !== 64) {
      return {
        ok: false,
        field: 'prefix',
        message: `Modified EUI-64 combines with a /64 prefix (got /${cidrRes.data.prefix}).`,
      };
    }
    const iidBig = BigInt(`0x${iidRaw}`);
    fullAddress = `${compressIpv6(cidrRes.data.network | iidBig)}/64`;
  }

  const warnings: string[] = [];
  if (isLocal) {
    warnings.push('Input MAC has the U/L bit set (locally administered); flipping 0x02 clears that bit in the EUI-64 IID.');
  }
  warnings.push('Note (RFC 8064): modern operating systems typically use privacy or stable opaque IIDs rather than EUI-64 to avoid exposing hardware MACs.');

  return {
    ok: true,
    warnings,
    data: {
      macNormalized: hex12.match(/../g)!.join(':'),
      originalFirstByteHex: firstByte.toString(16).padStart(2, '0'),
      flippedFirstByteHex: flippedHex,
      interfaceId,
      fullAddress,
      isLocallyAdministeredInput: isLocal,
    },
  };
}

// ---- T09 Dual-Stack Classifier + T10 Dual-Stack CIDR Parser ----------------

const IANA_IPV6_SNAPSHOT_DATE = '2026-12-20 (IANA IPv6 Special-Purpose Address Registry snapshot)';

interface IanaIpv6Entry {
  cidr: string;
  network: bigint;
  prefix: number;
  category: string;
  scope: string;
  global: IpClassification['globallyReachable'];
  explanation: string;
}

const IANA_IPV6_RAW: Array<[string, string, string, IpClassification['globallyReachable'], string]> = [
  ['::/128', 'Unspecified Address (RFC 4291)', 'Unspecified', 'False', 'Used as source before an address is assigned (e.g. DAD probes); never routable.'],
  ['::1/128', 'Loopback Address (RFC 4291)', 'Host loopback', 'False', 'Local host loopback interface; equivalent to IPv4 127.0.0.1.'],
  ['::ffff:0:0/96', 'IPv4-mapped IPv6 Address (RFC 4291)', 'IPv4-mapped', 'False', 'Represents an IPv4 address inside IPv6 dual-stack socket APIs; not sent on the wire.'],
  ['64:ff9b::/96', 'IPv4-IPv6 Translation / NAT64 (RFC 6052)', 'Translation', 'True', 'Well-known prefix for NAT64 algorithmic IPv4-embedded IPv6 translation.'],
  ['100::/64', 'Discard-Only Address Block (RFC 6666)', 'Discard', 'False', 'Reserved for blackhole/discard routing targets.'],
  ['64:ff9b:1::/48', 'Local-use translation', 'Special purpose', 'False', 'A locally assigned IPv4 to IPv6 translation prefix.'],
  ['100:0:0:1::/64', 'IPv6 dummy prefix', 'Special purpose', 'False', 'A special source prefix for messages without a usable address.'],
  ['2001::/23', 'IETF protocol assignments', 'Special purpose', 'False', 'Individual protocols have more specific assignments within this reservation.'],
  ['2001:1::1/128', 'Port Control Protocol anycast', 'Special purpose', 'True', 'Used for PCP server discovery.'],
  ['2001:1::2/128', 'TURN anycast', 'Special purpose', 'True', 'A TURN server discovery address.'],
  ['2001:1::3/128', 'DNS service registration anycast', 'Special purpose', 'True', 'Used to discover a service registration server.'],
  ['2001:3::/32', 'Automatic Multicast Tunneling', 'Special purpose', 'True', 'Assigned to the AMT protocol.'],
  ['2001:4:112::/48', 'AS112-v6', 'Special purpose', 'True', 'Anycast DNS service for selected reverse zones.'],
  ['2001:10::/28', 'Deprecated ORCHID', 'Special purpose', 'N/A (depends on assignment)', 'The original ORCHID allocation expired.'],
  ['2001:20::/28', 'ORCHIDv2', 'Special purpose', 'True', 'Overlay identifiers for hosts.'],
  ['2001:30::/28', 'Drone remote ID entities', 'Special purpose', 'True', 'Identifiers used by the drone remote ID protocol.'],
  ['2620:4f:8000::/48', 'AS112 direct delegation', 'Special purpose', 'True', 'Anycast DNS service for delegated reverse zones.'],
  ['3fff::/20', 'Documentation (RFC 9637)', 'Documentation', 'False', 'Reserved for IPv6 examples and documentation.'],
  ['5f00::/16', 'SRv6 segment identifiers', 'Special purpose', 'False', 'Segment routing identifiers within an SR domain.'],
  ['2001::/32', 'Teredo Tunneling (RFC 4380)', 'Transition / Tunnel', 'N/A (depends on assignment)', 'Legacy Teredo IPv6-over-UDP-IPv4 tunneling prefix.'],
  ['2001:2::/48', 'Benchmarking (RFC 5180)', 'Benchmarking', 'False', 'Reserved for laboratory device performance benchmarking.'],
  ['2001:db8::/32', 'Documentation (RFC 3849)', 'Documentation', 'False', 'Reserved exclusively for documentation, books, and lab examples.'],
  ['2002::/16', '6to4 (RFC 3056, Historic)', 'Deprecated / Historic', 'N/A (depends on assignment)', 'Historic 6to4 automatic tunneling prefix; anycast relay deprecated by RFC 7526.'],
  ['2000::/3', 'Global Unicast Address Space (RFC 4291)', 'Global unicast', 'True', 'Publicly routable IPv6 Internet unicast space (subject to RIR assignment & BGP policy).'],
  ['fc00::/7', 'Unique Local Addresses / ULA (RFC 4193)', 'Private / Unique local', 'False', 'Private internal IPv6 addressing (typically fd00::/8 with 40-bit random Global ID); not globally routed.'],
  ['fe80::/10', 'Link-Local Unicast (RFC 4291)', 'Link-local', 'False', 'Required on every IPv6-enabled interface for NDP, SLAAC, and routing next-hops; never forwarded off-link.'],
  ['ff00::/8', 'Multicast (RFC 4291)', 'Multicast', 'N/A (depends on assignment)', 'IPv6 multicast space (ff02::1 all-nodes, ff02::2 all-routers link-local).'],
];

const IANA_IPV6_ENTRIES: IanaIpv6Entry[] = IANA_IPV6_RAW.map(([cidr, category, scope, global, explanation]) => {
  const parsed = parseIpv6Cidr(cidr);
  if (!parsed.ok) throw new Error(`Bad IPv6 IANA fixture ${cidr}`);
  return { cidr, network: parsed.data.network, prefix: parsed.data.prefix, category, scope, global, explanation };
}).sort((a, b) => b.prefix - a.prefix);

export function classifyIpv6(raw: string): ToolResult<IpClassification> {
  const parsed = parseIpv6(raw);
  if (!parsed.ok) return { ...parsed, field: 'address' };
  const ip = parsed.data;
  const canonical = compressIpv6(ip, (ip >> 32n) === 0xffffn);

  for (const entry of IANA_IPV6_ENTRIES) {
    const mask = prefixToIpv6Mask(entry.prefix);
    if ((ip & mask) === entry.network) {
      return {
        ok: true,
        data: {
          family: 'IPv6',
          canonical,
          matchedCidr: entry.cidr,
          category: entry.category,
          scope: entry.scope,
          globallyReachable: entry.global,
          explanation: entry.explanation,
          registryDate: IANA_IPV6_SNAPSHOT_DATE,
        },
      };
    }
  }

  return {
    ok: true,
    data: {
      family: 'IPv6',
      canonical,
      matchedCidr: '::/0 (Unassigned / Reserved IETF space)',
      category: 'Reserved / Unassigned IETF space',
      scope: 'Reserved',
      globallyReachable: 'False',
      explanation: 'Outside allocated Global Unicast (2000::/3), ULA (fc00::/7), Link-Local (fe80::/10), and Multicast (ff00::/8) blocks.',
      registryDate: IANA_IPV6_SNAPSHOT_DATE,
    },
  };
}

export function classifyIp(raw: string): ToolResult<IpClassification> {
  const s = raw.trim();
  if (!s) return { ok: false, field: 'address', message: 'Enter an IPv4 or IPv6 address (no hostnames/DNS).' };
  if (s.includes('/')) {
    return { ok: false, field: 'address', message: 'Enter an IP address without /prefix length.' };
  }
  if (s.includes(':')) return classifyIpv6(s);
  return classifyIpv4(s);
}

export const parseDualStackCidr: CidrParser = (raw) => {
  const s = raw.trim();
  if (s.includes(':')) {
    const res = parseIpv6Cidr(s);
    if (!res.ok) return res;
    const { ip, prefix, network } = res.data;
    const size = 1n << BigInt(128 - prefix);
    return {
      ok: true,
      data: {
        family: 'IPv6',
        start: network,
        end: network + size - 1n,
        prefix,
        normalizedCidr: `${compressIpv6(network)}/${prefix}`,
        hadHostBits: ip !== network,
      },
    };
  }
  const res = parseIpv4Cidr(s);
  if (!res.ok) return res;
  const { ip, prefix, network } = res.data;
  const size = 1n << BigInt(32 - prefix);
  return {
    ok: true,
    data: {
      family: 'IPv4',
      start: network,
      end: network + size - 1n,
      prefix,
      normalizedCidr: `${formatIpv4(network)}/${prefix}`,
      hadHostBits: ip !== network,
    },
  };
};
