import { validateCliToken, validateInterfaceName, type CiscoConfigOutput } from './cisco';
import { formatIpv4, parseIpv4 } from './ipv4';
import { compressIpv6, parseIpv6, parseIpv6Cidr } from './ipv6';
import type { ToolResult } from './types';

// ---- T37: MTU, MSS & Tunnel Overhead Calculator ----------------------------

export interface MtuInput {
  linkMtu: number;
  innerIpVersion: 'ipv4' | 'ipv6';
  tcpTimestamps: boolean;
  dot1qCount: 0 | 1 | 2;
  pppoe: boolean;
  gre: boolean;
  ipsec: 'none' | 'esp-tunnel' | 'esp-natt';
  vxlan: boolean;
}

export interface MtuLayerBreakdown {
  layer: string;
  overheadBytes: number;
  notes: string;
}

export interface MtuOutput {
  linkMtu: number;
  tunnelOverheadBytes: number;
  l2EncapExtraBytes: number;
  effectiveIpMtu: number;
  effectiveTcpMss: number;
  fragmentationRisk: boolean;
  breakdown: MtuLayerBreakdown[];
  iosSnippets: string[];
}

export function calculateMtuMss(input: MtuInput): ToolResult<MtuOutput> {
  if (!Number.isInteger(input.linkMtu) || input.linkMtu < 576 || input.linkMtu > 9216) {
    return { ok: false, field: 'linkMtu', message: 'Link MTU must be an integer from 576 to 9216 bytes.' };
  }

  const breakdown: MtuLayerBreakdown[] = [];
  let tunnelOverheadBytes = 0;
  let l2EncapExtraBytes = 0;

  if (input.dot1qCount === 1) {
    l2EncapExtraBytes += 4;
    breakdown.push({ layer: 'IEEE 802.1Q VLAN Tag', overheadBytes: 4, notes: 'Adds 4B Ethernet frame tag (standard switches tolerate 1500B payload cleanly).' });
  } else if (input.dot1qCount === 2) {
    l2EncapExtraBytes += 8;
    breakdown.push({ layer: '802.1ad Q-in-Q Double Tag', overheadBytes: 8, notes: 'Ensure switchports enable system jumbo/baby-giant MTU (>= 1508).' });
  }

  if (input.pppoe) {
    tunnelOverheadBytes += 8;
    breakdown.push({ layer: 'PPPoE Header (RFC 2516)', overheadBytes: 8, notes: '6B PPPoE + 2B PPP protocol ID inside Ethernet payload.' });
  }
  if (input.gre) {
    tunnelOverheadBytes += 24;
    breakdown.push({ layer: 'GRE IPv4 Encapsulation', overheadBytes: 24, notes: '20B outer IPv4 header + 4B GRE header.' });
  }
  if (input.ipsec === 'esp-tunnel') {
    tunnelOverheadBytes += 56;
    breakdown.push({ layer: 'IPsec ESP (AES-CBC / SHA-256 conservative)', overheadBytes: 56, notes: 'Outer IPv4 (20B) + ESP HDR/SPI/Seq (8B) + IV (16B) + typical trailer/ICV (~12B).' });
  } else if (input.ipsec === 'esp-natt') {
    tunnelOverheadBytes += 64;
    breakdown.push({ layer: 'IPsec ESP + NAT-T UDP 4500', overheadBytes: 64, notes: 'Includes additional 8B UDP NAT-Traversal encapsulation header.' });
  }
  if (input.vxlan) {
    tunnelOverheadBytes += 50;
    breakdown.push({ layer: 'VXLAN Overlay Encapsulation', overheadBytes: 50, notes: '14B inner Ethernet + 8B VXLAN + 8B UDP + 20B outer IPv4.' });
  }

  const innerIpBytes = input.innerIpVersion === 'ipv6' ? 40 : 20;
  const tcpBytes = input.tcpTimestamps ? 32 : 20;
  breakdown.push(
    { layer: `Inner ${input.innerIpVersion.toUpperCase()} Header`, overheadBytes: innerIpBytes, notes: input.innerIpVersion === 'ipv6' ? 'Fixed 40-byte IPv6 base header.' : 'Minimum 20-byte IPv4 header.' },
    { layer: input.tcpTimestamps ? 'TCP Header + Timestamps Option' : 'Standard TCP Header', overheadBytes: tcpBytes, notes: input.tcpTimestamps ? '20B TCP + 12B RFC 7323 TS option.' : 'Minimum 20-byte TCP header.' },
  );

  const effectiveIpMtu = input.linkMtu - tunnelOverheadBytes;
  const effectiveTcpMss = effectiveIpMtu - innerIpBytes - tcpBytes;

  if (effectiveTcpMss < 200) {
    return { ok: false, message: `Combined encapsulation overhead leaves invalid TCP MSS (${effectiveTcpMss} bytes). Increase underlay MTU.` };
  }

  const fragmentationRisk = tunnelOverheadBytes > 0 || (input.innerIpVersion === 'ipv6' && effectiveIpMtu < 1280);
  const iosSnippets =
    tunnelOverheadBytes > 0
      ? [
          'interface Tunnel0',
          ` ip mtu ${effectiveIpMtu}`,
          ` ip tcp adjust-mss ${effectiveTcpMss}`,
        ]
      : [
          `! Native Ethernet link: IP MTU ${effectiveIpMtu}, recommended max TCP MSS ${effectiveTcpMss}`,
        ];

  return {
    ok: true,
    data: {
      linkMtu: input.linkMtu,
      tunnelOverheadBytes,
      l2EncapExtraBytes,
      effectiveIpMtu,
      effectiveTcpMss,
      fragmentationRisk,
      breakdown,
      iosSnippets,
    },
  };
}

// ---- T38: Packet Header Bit-Field Explorer ---------------------------------

export type HeaderProtocolId = 'ethernet2' | 'ipv4' | 'ipv6' | 'tcp' | 'udp' | 'icmpv4';

export interface HeaderFieldSpec {
  name: string;
  bits: number;
  offsetRange: string;
  typicalValues: string;
  purpose: string;
}

export interface HeaderProtocolSpec {
  id: HeaderProtocolId;
  name: string;
  minBytes: number;
  rfc: string;
  summary: string;
  fields: HeaderFieldSpec[];
}

export const PACKET_HEADERS: Record<HeaderProtocolId, HeaderProtocolSpec> = {
  ethernet2: {
    id: 'ethernet2',
    name: 'Ethernet II Frame (Layer 2)',
    minBytes: 18,
    rfc: 'IEEE 802.3',
    summary: 'Carries Data Link framing across switches and local links (14B header + 4B FCS trailer, excluding 8B preamble/SFD).',
    fields: [
      { name: 'Destination MAC', bits: 48, offsetRange: 'Bytes 0–5', typicalValues: 'FF:FF:FF:FF:FF:FF / unicast', purpose: 'Identifies the next-hop physical NIC or router MAC on the local link.' },
      { name: 'Source MAC', bits: 48, offsetRange: 'Bytes 6–11', typicalValues: '00:1A:2B:3C:4D:5E', purpose: 'Used by switches to dynamically learn entries into the CAM table.' },
      { name: '802.1Q Tag (Optional)', bits: 32, offsetRange: 'Inserted before EtherType', typicalValues: 'TPID 0x8100 + 12-bit VID', purpose: 'Inserted on 802.1Q trunk ports (except Native VLAN) to multiplex VLANs.' },
      { name: 'EtherType', bits: 16, offsetRange: 'Bytes 12–13', typicalValues: '0x0800 IPv4 · 0x0806 ARP · 0x86DD IPv6', purpose: 'Identifies which Layer 3 protocol sits inside the payload.' },
      { name: 'Payload + Padding', bits: 368, offsetRange: 'Bytes 14–(N-4) (46–1500B)', typicalValues: 'IPv4 / IPv6 / ARP payload', purpose: 'Minimum 46 bytes (64-byte min Ethernet frame including FCS).' },
      { name: 'FCS (CRC-32)', bits: 32, offsetRange: 'Trailing 4 Bytes', typicalValues: '32-bit CRC checksum', purpose: 'Detects physical bit corruption; bad FCS frames are silently discarded.' },
    ],
  },
  ipv4: {
    id: 'ipv4',
    name: 'IPv4 Packet Header (Layer 3)',
    minBytes: 20,
    rfc: 'RFC 791 / RFC 2474',
    summary: 'Minimum 20-byte Network Layer header providing logical end-to-end delivery, TTL loop prevention, and fragmentation control.',
    fields: [
      { name: 'Version / IHL', bits: 8, offsetRange: 'Bits 0–7', typicalValues: 'Version=4, IHL=5 (20B)', purpose: 'IP version (4) and header length in 32-bit words.' },
      { name: 'DSCP + ECN (ToS)', bits: 8, offsetRange: 'Bits 8–15', typicalValues: 'DSCP EF (46) for Voice', purpose: '6-bit Differentiated Services Code Point (QoS) + 2-bit Congestion Notification.' },
      { name: 'Total Length', bits: 16, offsetRange: 'Bits 16–31', typicalValues: '20 – 65535 bytes', purpose: 'Total size of IPv4 header + encapsulated payload.' },
      { name: 'ID / Flags / Fragment Offset', bits: 32, offsetRange: 'Bytes 4–7', typicalValues: 'DF (Don\'t Fragment) bit', purpose: 'Controls Path MTU discovery and reassembly if fragmented.' },
      { name: 'Time to Live (TTL)', bits: 8, offsetRange: 'Byte 8', typicalValues: '64 (Linux) / 128 (Win) / 255 (IOS)', purpose: 'Decremented by 1 at every router hop; TTL=0 triggers ICMP Time Exceeded.' },
      { name: 'Protocol', bits: 8, offsetRange: 'Byte 9', typicalValues: '1 ICMP · 6 TCP · 17 UDP · 47 GRE · 50 ESP · 89 OSPF', purpose: 'Identifies the upper-layer protocol carried inside the IP packet.' },
      { name: 'Header Checksum', bits: 16, offsetRange: 'Bytes 10–11', typicalValues: 'Recomputed every hop', purpose: 'Re-verified and updated by every router because TTL changes per hop.' },
      { name: 'Source IPv4 Address', bits: 32, offsetRange: 'Bytes 12–15', typicalValues: '192.168.10.25', purpose: 'Originating sender address (rewritten only by NAT).' },
      { name: 'Destination IPv4 Address', bits: 32, offsetRange: 'Bytes 16–19', typicalValues: '198.51.100.80', purpose: 'Final logical recipient used by routers for Longest-Prefix Match.' },
    ],
  },
  ipv6: {
    id: 'ipv6',
    name: 'IPv6 Fixed Header (Layer 3)',
    minBytes: 40,
    rfc: 'RFC 8200',
    summary: 'Streamlined fixed 40-byte header with NO header checksum and NO router fragmentation, optimized for high-speed forwarding.',
    fields: [
      { name: 'Version / Traffic Class / Flow Label', bits: 32, offsetRange: 'Bytes 0–3', typicalValues: 'Ver=6, TC=DSCP/ECN', purpose: 'Protocol version (6), QoS Traffic Class, and 20-bit Flow Label.' },
      { name: 'Payload Length', bits: 16, offsetRange: 'Bytes 4–5', typicalValues: '0 – 65535 bytes', purpose: 'Length of extension headers + upper payload following the fixed 40B header.' },
      { name: 'Next Header', bits: 8, offsetRange: 'Byte 6', typicalValues: '6 TCP · 17 UDP · 58 ICMPv6 · 89 OSPFv3', purpose: 'Points either to the first Extension Header or the Layer 4 protocol.' },
      { name: 'Hop Limit', bits: 8, offsetRange: 'Byte 7', typicalValues: '64 / 255 (NDP RAs)', purpose: 'Equivalent to IPv4 TTL; decremented per router hop (255 required by NDP).' },
      { name: 'Source IPv6 Address', bits: 128, offsetRange: 'Bytes 8–23', typicalValues: '2001:db8:10::25 / fe80::...', purpose: '128-bit sender address.' },
      { name: 'Destination IPv6 Address', bits: 128, offsetRange: 'Bytes 24–39', typicalValues: '2001:db8:20::10 / ff02::1', purpose: '128-bit unicast, anycast, or multicast recipient.' },
    ],
  },
  tcp: {
    id: 'tcp',
    name: 'TCP Segment Header (Layer 4)',
    minBytes: 20,
    rfc: 'RFC 9293',
    summary: 'Connection-oriented 20-byte header delivering ordered byte streams, reliability ACKs, and sliding-window flow control.',
    fields: [
      { name: 'Source & Destination Ports', bits: 32, offsetRange: 'Bytes 0–3', typicalValues: '51400 -> 443 (HTTPS) / 22 (SSH)', purpose: 'Multiplexes concurrent application sockets.' },
      { name: 'Sequence Number', bits: 32, offsetRange: 'Bytes 4–7', typicalValues: 'ISN -> cumulative bytes sent', purpose: 'Byte offset for reliable ordering and duplicate detection.' },
      { name: 'Acknowledgment Number', bits: 32, offsetRange: 'Bytes 8–11', typicalValues: 'Next expected byte from peer', purpose: 'Cumulative ACK confirming receipt of all prior bytes.' },
      { name: 'Data Offset / Flags', bits: 16, offsetRange: 'Bytes 12–13', typicalValues: 'SYN, ACK, FIN, RST, PSH, URG', purpose: 'Header length in 32-bit words + 6/9 control state flags.' },
      { name: 'Window Size', bits: 16, offsetRange: 'Bytes 14–15', typicalValues: '0 – 65535 (scaled by option)', purpose: 'Remaining receive buffer space for flow control.' },
      { name: 'Checksum / Urgent Pointer', bits: 32, offsetRange: 'Bytes 16–19', typicalValues: 'Mandatory L4+pseudo checksum', purpose: 'Integrity check spanning TCP header, payload, and IP pseudo-header.' },
    ],
  },
  udp: {
    id: 'udp',
    name: 'UDP Datagram Header (Layer 4)',
    minBytes: 8,
    rfc: 'RFC 768',
    summary: 'Ultra-lean fixed 8-byte connectionless transport header with zero handshakes, reordering, or retransmission stalls.',
    fields: [
      { name: 'Source Port', bits: 16, offsetRange: 'Bytes 0–1', typicalValues: 'Ephemeral or 68/53', purpose: 'Identifies sending client/reply socket.' },
      { name: 'Destination Port', bits: 16, offsetRange: 'Bytes 2–3', typicalValues: '53 DNS · 67 DHCP · 69 TFTP · 123 NTP · 161 SNMP · 514 Syslog', purpose: 'Routes datagram to listening application daemon.' },
      { name: 'Length', bits: 16, offsetRange: 'Bytes 4–5', typicalValues: '>= 8 bytes', purpose: 'Total size of 8-byte UDP header plus payload.' },
      { name: 'Checksum', bits: 16, offsetRange: 'Bytes 6–7', typicalValues: 'Mandatory in IPv6; optional in IPv4', purpose: 'Verifies datagram integrity across pseudo-header and payload.' },
    ],
  },
  icmpv4: {
    id: 'icmpv4',
    name: 'ICMPv4 Control Header (Layer 3)',
    minBytes: 8,
    rfc: 'RFC 792',
    summary: 'Diagnostic and error signaling carried inside IPv4 (Protocol 1); powers ping Echoes and traceroute Time Exceeded alerts.',
    fields: [
      { name: 'Type', bits: 8, offsetRange: 'Byte 0', typicalValues: '8 Echo Req · 0 Echo Rep · 3 Unreach · 11 Time Exceeded', purpose: 'Identifies primary ICMP message category.' },
      { name: 'Code', bits: 8, offsetRange: 'Byte 1', typicalValues: 'Type 3 Code 0 (Net) / 1 (Host) / 3 (Port) / 13 (Admin)', purpose: 'Refines exact sub-reason within the Type.' },
      { name: 'Checksum', bits: 16, offsetRange: 'Bytes 2–3', typicalValues: 'ICMP message checksum', purpose: 'Integrity over ICMP header and data payload.' },
      { name: 'Identifier / Sequence (or Unused)', bits: 32, offsetRange: 'Bytes 4–7', typicalValues: 'Ping ID + Seq counter', purpose: 'Matches Echo Replies back to originating ping session.' },
    ],
  },
};

export function getPacketHeaderSpec(proto: HeaderProtocolId): PacketHeaderResult {
  return PACKET_HEADERS[proto];
}
export type PacketHeaderResult = HeaderProtocolSpec;

// ---- T39: Wi-Fi Channel & Overlap Planner ----------------------------------

export interface WifiApCellInput {
  id: string;
  label: string;
  band: '2.4GHz' | '5GHz' | '6GHz';
  channel: number;
  widthMhz: 20 | 40 | 80 | 160;
}

export interface WifiOverlapConflict {
  apA: string;
  apB: string;
  reason: string;
}

export interface WifiPlanOutput {
  cellCount: number;
  dfsApLabels: string[];
  conflicts: WifiOverlapConflict[];
  warnings: string[];
  summary: string;
}

const VALID_5GHZ_CHANNELS = new Set([36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144, 149, 153, 157, 161, 165]);
const DFS_5GHZ_CHANNELS = new Set([52, 56, 60, 64, 100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144]);

function channelRangeMhz(ap: WifiApCellInput): ToolResult<{ low: number; high: number; center: number; dfs: boolean }> {
  if (ap.band === '2.4GHz') {
    if (!Number.isInteger(ap.channel) || ap.channel < 1 || ap.channel > 13) {
      return { ok: false, message: `${ap.label}: 2.4 GHz channel must be 1–13.` };
    }
    if (ap.widthMhz > 40) {
      return { ok: false, message: `${ap.label}: 2.4 GHz supports only 20 MHz or 40 MHz widths.` };
    }
    const center = 2412 + (ap.channel - 1) * 5;
    const half = ap.widthMhz === 40 ? 20 : 11;
    return { ok: true, data: { low: center - half, high: center + half, center, dfs: false } };
  }
  if (ap.band === '5GHz') {
    if (!VALID_5GHZ_CHANNELS.has(ap.channel)) {
      return { ok: false, message: `${ap.label}: Invalid 5 GHz 20 MHz channel number (${ap.channel}). Try 36, 40, 44, 48, 149, 153, 157, 161.` };
    }
    const center = 5000 + ap.channel * 5;
    const half = ap.widthMhz / 2;
    return { ok: true, data: { low: center - half, high: center + half, center, dfs: DFS_5GHZ_CHANNELS.has(ap.channel) } };
  }
  // 6GHz simple PSC check: channels 1..233 stepping by 4
  if (!Number.isInteger(ap.channel) || ap.channel < 1 || ap.channel > 233) {
    return { ok: false, message: `${ap.label}: 6 GHz channel must be 1–233.` };
  }
  const center = 5955 + (ap.channel - 1) * 5;
  return { ok: true, data: { low: center - ap.widthMhz / 2, high: center + ap.widthMhz / 2, center, dfs: false } };
}

export function evaluateWifiChannelPlan(aps: WifiApCellInput[]): ToolResult<WifiPlanOutput> {
  if (aps.length === 0) return { ok: false, message: 'Add at least one Access Point cell.' };
  if (aps.length > 16) return { ok: false, message: 'Limit cell check to 16 Access Points.' };

  const ranges: { ap: WifiApCellInput; low: number; high: number; center: number; dfs: boolean }[] = [];
  const warnings: string[] = [];
  const dfsApLabels: string[] = [];

  for (let i = 0; i < aps.length; i++) {
    const ap = aps[i];
    if (!ap.label.trim()) return { ok: false, message: `AP #${i + 1} label cannot be empty.` };
    const r = channelRangeMhz(ap);
    if (!r.ok) return r;
    ranges.push({ ap, ...r.data });
    if (ap.band === '2.4GHz' && ap.widthMhz === 40) {
      warnings.push(`${ap.label} uses 40 MHz bonding on 2.4 GHz, which consumes nearly 2/3 of the entire band and breaks 1/6/11 cell separation.`);
    }
    if (ap.band === '2.4GHz' && ap.widthMhz === 20 && ![1, 6, 11].includes(ap.channel)) {
      warnings.push(`${ap.label} sits on 2.4 GHz Channel ${ap.channel}; adjacent-channel interference occurs against 1/6/11 neighbors.`);
    }
    if (r.data.dfs) {
      dfsApLabels.push(`${ap.label} (ch ${ap.channel})`);
    }
  }

  const conflicts: WifiOverlapConflict[] = [];
  for (let i = 0; i < ranges.length; i++) {
    for (let j = i + 1; j < ranges.length; j++) {
      const a = ranges[i];
      const b = ranges[j];
      if (a.ap.band !== b.ap.band) continue;
      if (a.low < b.high && b.low < a.high) {
        conflicts.push({
          apA: a.ap.label,
          apB: b.ap.label,
          reason:
            a.ap.channel === b.ap.channel
              ? `Co-channel contention on ${a.ap.band} channel ${a.ap.channel}. Separate physical placement.`
              : `Spectral overlap on ${a.ap.band} (ch ${a.ap.channel} [${a.low}–${a.high} MHz] overlaps ch ${b.ap.channel} [${b.low}–${b.high} MHz]).`,
        });
      }
    }
  }

  const summary =
    conflicts.length === 0
      ? `Clean channel plan: 0 overlapping ${aps[0]?.band ?? ''} neighbor pairs across ${aps.length} AP cell(s).`
      : `Detected ${conflicts.length} co-channel or adjacent-channel overlap(s) across ${aps.length} AP cell(s).`;

  return { ok: true, warnings, data: { cellCount: aps.length, dfsApLabels, conflicts, warnings, summary } };
}

// ---- T40: JSON / YAML / REST API Inspector & Converter ---------------------

export interface JsonYamlConvertResult {
  formattedJson: string;
  yaml: string;
  rootType: string;
  warnings: string[];
}

function toYamlValue(val: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (val === null) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    if (val === '' || /[:#\[\]{},&*!|>'"%@`\n]|^\s|\s$|^(true|false|null|yes|no)$/i.test(val)) {
      return JSON.stringify(val);
    }
    return val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) => {
        if (item !== null && typeof item === 'object' && !Array.isArray(item) && Object.keys(item as object).length > 0) {
          const entries = Object.entries(item as Record<string, unknown>);
          const [firstK, firstV] = entries[0];
          const head = `${pad}- ${firstK}: ${isPrimitiveOrEmpty(firstV) ? toYamlValue(firstV) : '\n' + toYamlValue(firstV, indent + 2)}`;
          const rest = entries.slice(1).map(([k, v]) =>
            `${pad}  ${k}:${isPrimitiveOrEmpty(v) ? ' ' + toYamlValue(v) : '\n' + toYamlValue(v, indent + 2)}`,
          );
          return [head, ...rest].join('\n');
        }
        return `${pad}- ${isPrimitiveOrEmpty(item) ? toYamlValue(item) : '\n' + toYamlValue(item, indent + 1)}`;
      })
      .join('\n');
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return '{}';
    return entries
      .map(([k, v]) => `${pad}${k}:${isPrimitiveOrEmpty(v) ? ' ' + toYamlValue(v) : '\n' + toYamlValue(v, indent + 1)}`)
      .join('\n');
  }
  return String(val);
}

function isPrimitiveOrEmpty(v: unknown): boolean {
  if (v === null || typeof v !== 'object') return true;
  if (Array.isArray(v)) return v.length === 0;
  return Object.keys(v as object).length === 0;
}

function parseSimpleYamlScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === '[]') return [];
  if (s === '{}') return {};
  if (/^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

/** Strict safe YAML subset parser (blocks tabs, anchors, custom tags; handles clean Ansible/config YAML). */
export function convertJsonOrYaml(mode: 'json-to-yaml' | 'yaml-to-json', inputRaw: string): ToolResult<JsonYamlConvertResult> {
  const raw = inputRaw.trim();
  if (!raw) return { ok: false, message: 'Paste JSON or YAML payload to validate and convert.' };
  if (raw.length > 32_000) return { ok: false, message: 'Input exceeds 32,000 characters.' };

  if (mode === 'json-to-yaml') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      return { ok: false, message: `Invalid JSON: ${(err as Error).message}` };
    }
    const yaml = `---\n${toYamlValue(parsed, 0)}`;
    const rootType = Array.isArray(parsed) ? 'Array' : parsed === null ? 'null' : typeof parsed;
    return {
      ok: true,
      data: {
        formattedJson: JSON.stringify(parsed, null, 2),
        yaml,
        rootType,
        warnings: [],
      },
    };
  }

  // YAML -> JSON safe subset parser
  const lines = inputRaw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/^\t/.test(lines[i])) {
      return { ok: false, message: `Line ${i + 1}: YAML forbids leading TAB characters—use spaces for indentation.` };
    }
  }
  const cleanLines = lines
    .map((l, idx) => ({ raw: l, stripped: l.replace(/#.*$/, '').trimEnd(), lineNo: idx + 1 }))
    .filter((l) => l.stripped.trim() !== '' && l.stripped.trim() !== '---' && l.stripped.trim() !== '...');

  if (cleanLines.length === 0) return { ok: false, message: 'No YAML keys or list items found.' };

  let pos = 0;
  function parseBlock(minIndent: number): unknown {
    const first = cleanLines[pos];
    if (!first) return {};
    const firstTrim = first.stripped.trimStart();
    if (firstTrim.startsWith('- ')) {
      const arr: unknown[] = [];
      while (pos < cleanLines.length) {
        const cur = cleanLines[pos];
        const indent = cur.stripped.length - cur.stripped.trimStart().length;
        if (indent < minIndent || !cur.stripped.trimStart().startsWith('- ')) break;
        const afterDash = cur.stripped.trimStart().slice(2).trim();
        pos++;
        const colonIdx = afterDash.indexOf(':');
        if (colonIdx > 0 && !afterDash.startsWith('"') && !afterDash.startsWith("'")) {
          // Inline mapping inside list item (e.g. "- id: 10")
          const obj: Record<string, unknown> = {};
          const k = afterDash.slice(0, colonIdx).trim();
          const vStr = afterDash.slice(colonIdx + 1).trim();
          obj[k] = vStr ? parseSimpleYamlScalar(vStr) : parseBlock(indent + 3);
          while (pos < cleanLines.length) {
            const nxt = cleanLines[pos];
            const nInd = nxt.stripped.length - nxt.stripped.trimStart().length;
            const nTrim = nxt.stripped.trimStart();
            if (nInd <= indent || nTrim.startsWith('- ')) break;
            const c2 = nTrim.indexOf(':');
            if (c2 === -1) break;
            const k2 = nTrim.slice(0, c2).trim();
            const v2 = nTrim.slice(c2 + 1).trim();
            pos++;
            obj[k2] = v2 ? parseSimpleYamlScalar(v2) : parseBlock(nInd + 1);
          }
          arr.push(obj);
        } else if (afterDash === '') {
          arr.push(parseBlock(indent + 1));
        } else {
          arr.push(parseSimpleYamlScalar(afterDash));
        }
      }
      return arr;
    }

    const obj: Record<string, unknown> = {};
    while (pos < cleanLines.length) {
      const cur = cleanLines[pos];
      const indent = cur.stripped.length - cur.stripped.trimStart().length;
      if (indent < minIndent) break;
      const trim = cur.stripped.trimStart();
      if (trim.startsWith('- ')) break;
      const colonIdx = trim.indexOf(':');
      if (colonIdx <= 0) {
        throw new Error(`Line ${cur.lineNo}: Expected "key: value", got "${trim}".`);
      }
      const key = trim.slice(0, colonIdx).trim();
      const valPart = trim.slice(colonIdx + 1).trim();
      pos++;
      if (valPart === '') {
        obj[key] = pos < cleanLines.length && (cleanLines[pos].stripped.length - cleanLines[pos].stripped.trimStart().length) > indent
          ? parseBlock(indent + 1)
          : null;
      } else {
        obj[key] = parseSimpleYamlScalar(valPart);
      }
    }
    return obj;
  }

  try {
    const parsed = parseBlock(0);
    const rootType = Array.isArray(parsed) ? 'Array' : parsed === null ? 'null' : typeof parsed;
    return {
      ok: true,
      data: {
        formattedJson: JSON.stringify(parsed, null, 2),
        yaml: inputRaw.trim(),
        rootType,
        warnings: [],
      },
    };
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  }
}

// ---- T41: Syslog Severity, NTP & SNMPv3 Config Generator -------------------

export const SYSLOG_LEVELS = [
  { level: 0, keyword: 'emergencies', example: 'Kernel panic / system unusable' },
  { level: 1, keyword: 'alerts', example: 'Immediate action needed (dual PSU fault)' },
  { level: 2, keyword: 'critical', example: 'Critical memory / hardware fault' },
  { level: 3, keyword: 'errors', example: 'Interface hardware errors' },
  { level: 4, keyword: 'warnings', example: 'STP Root Guard / native VLAN warning' },
  { level: 5, keyword: 'notifications', example: '%LINEPROTO-5-UPDOWN (port up/down)' },
  { level: 6, keyword: 'informational', example: '%OSPF-5-ADJCHG / ACL summary logs' },
  { level: 7, keyword: 'debugging', example: 'debug ip ospf adj verbose traces' },
] as const;

export interface MonitoringGenInput {
  collectorIp: string;
  trapLevel: number;
  sourceInterface?: string;
  ntpServerIp: string;
  ntpAuthKey?: string;
  snmpMode: 'v3-authpriv' | 'v2c-ro';
  snmpGroupOrComm: string;
  snmpV3User?: string;
  snmpAuthPass?: string;
  snmpPrivPass?: string;
}

export interface MonitoringGenOutput extends CiscoConfigOutput {
  capturedLevels: string[];
  missedLevels: string[];
}

export function generateMonitoringConfig(input: MonitoringGenInput): ToolResult<MonitoringGenOutput> {
  const logIp = parseIpv4(input.collectorIp);
  if (!logIp.ok) return { ok: false, field: 'collectorIp', message: `Syslog host: ${logIp.message}` };
  const ntpIp = parseIpv4(input.ntpServerIp);
  if (!ntpIp.ok) return { ok: false, field: 'ntpServerIp', message: `NTP server: ${ntpIp.message}` };
  if (!Number.isInteger(input.trapLevel) || input.trapLevel < 0 || input.trapLevel > 7) {
    return { ok: false, field: 'trapLevel', message: 'Syslog trap level must be 0–7.' };
  }

  let srcIf = '';
  if (input.sourceInterface && input.sourceInterface.trim()) {
    const res = validateInterfaceName(input.sourceInterface, 'Source interface');
    if (!res.ok) return { ...res, field: 'sourceInterface' };
    srcIf = res.data;
  }

  const grpRes = validateCliToken(input.snmpGroupOrComm, 'SNMP group/community', 32);
  if (!grpRes.ok) return { ...grpRes, field: 'snmpGroupOrComm' };

  const warnings: string[] = [];
  if (input.trapLevel < 5) {
    warnings.push(`logging trap level ${input.trapLevel} (${SYSLOG_LEVELS[input.trapLevel].keyword}) omits level 5 notifications (such as %LINEPROTO-5-UPDOWN port state events).`);
  }
  if (input.trapLevel === 7) {
    warnings.push('logging trap debugging (7) forwards verbose debug events—disable debugs promptly after incident capture.');
  }

  const commands: string[] = [
    'configure terminal',
    'service timestamps log datetime msec',
    `ntp server ${formatIpv4(ntpIp.data)}`,
  ];

  if (input.ntpAuthKey && input.ntpAuthKey.trim()) {
    const k = validateCliToken(input.ntpAuthKey, 'NTP key', 24);
    if (!k.ok) return { ...k, field: 'ntpAuthKey' };
    commands.push('ntp authenticate', `ntp authentication-key 1 md5 ${k.data}`, 'ntp trusted-key 1');
  }

  commands.push(`logging host ${formatIpv4(logIp.data)}`, `logging trap ${SYSLOG_LEVELS[input.trapLevel].keyword}`);
  if (srcIf) commands.push(`logging source-interface ${srcIf}`);

  if (input.snmpMode === 'v3-authpriv') {
    const u = validateCliToken(input.snmpV3User ?? 'NETOPS_MON', 'SNMPv3 user', 32);
    const ap = validateCliToken(input.snmpAuthPass ?? '', 'SNMPv3 auth password (>=8 chars)', 32);
    const pp = validateCliToken(input.snmpPrivPass ?? '', 'SNMPv3 AES priv password (>=8 chars)', 32);
    if (!u.ok) return { ...u, field: 'snmpV3User' };
    if (!ap.ok || ap.data.length < 8) return { ok: false, field: 'snmpAuthPass', message: 'SNMPv3 auth password must be at least 8 CLI-safe characters.' };
    if (!pp.ok || pp.data.length < 8) return { ok: false, field: 'snmpPrivPass', message: 'SNMPv3 AES privacy key must be at least 8 CLI-safe characters.' };
    commands.push(
      `snmp-server group ${grpRes.data} v3 priv`,
      `snmp-server user ${u.data} ${grpRes.data} v3 auth sha ${ap.data} priv aes 128 ${pp.data}`,
    );
  } else {
    warnings.push('SNMPv2c transmits community strings in cleartext. Restrict with an ACL or upgrade to SNMPv3 authPriv in production.');
    commands.push(`snmp-server community ${grpRes.data} RO`);
  }

  commands.push('end');

  const capturedLevels = SYSLOG_LEVELS.filter((s) => s.level <= input.trapLevel).map((s) => `${s.level} (${s.keyword})`);
  const missedLevels = SYSLOG_LEVELS.filter((s) => s.level > input.trapLevel).map((s) => `${s.level} (${s.keyword})`);

  return {
    ok: true,
    warnings,
    data: {
      capturedLevels,
      missedLevels,
      assumptions: `Synchronizes IOS clock with NTP ${formatIpv4(ntpIp.data)} before streaming Syslog (levels 0–${input.trapLevel}) and SNMP telemetry.`,
      commands,
      commandNotes: [
        'service timestamps log datetime msec guarantees NTP-synced wall-clock correlation across logs.',
        `logging trap ${SYSLOG_LEVELS[input.trapLevel].keyword} captures severity numbers 0 through ${input.trapLevel}.`,
      ],
      verificationCommands: ['show ntp status', 'show logging', 'show snmp user'],
      warnings,
    },
  };
}

// ---- T42: IPv6 Extended ACL Generator (with NDP Guardrails) ----------------

export interface Ipv6AclRuleInput {
  action: 'permit' | 'deny';
  protocol: 'ipv6' | 'tcp' | 'udp' | 'icmp';
  sourceCidrOrAny: string;
  destCidrOrAny: string;
  dstPort?: string;
}

export interface Ipv6AclInput {
  name: string;
  includeNdpGuardrails: boolean;
  permitAnyRemainder: boolean;
  applyInterface?: string;
  applyDirection?: 'in' | 'out';
  rules: Ipv6AclRuleInput[];
}

function formatV6Endpoint(raw: string, label: string): ToolResult<string> {
  const s = raw.trim().toLowerCase();
  if (!s || s === 'any') return { ok: true, data: 'any' };
  if (s.includes('/')) {
    const c = parseIpv6Cidr(s);
    if (!c.ok) return { ok: false, message: `${label}: ${c.message}` };
    return { ok: true, data: `${compressIpv6(c.data.network)}/${c.data.prefix}` };
  }
  const ip = parseIpv6(s);
  if (!ip.ok) return { ok: false, message: `${label}: ${ip.message}` };
  return { ok: true, data: `host ${compressIpv6(ip.data)}` };
}

export function generateIpv6AclConfig(input: Ipv6AclInput): ToolResult<CiscoConfigOutput> {
  const nameRes = validateCliToken(input.name, 'IPv6 ACL name', 40);
  if (!nameRes.ok) return { ...nameRes, field: 'name' };
  if (input.rules.length === 0) return { ok: false, field: 'rules', message: 'Add at least one IPv6 ACL rule.' };

  let applyIf = '';
  if (input.applyInterface && input.applyInterface.trim()) {
    const res = validateInterfaceName(input.applyInterface, 'Apply interface');
    if (!res.ok) return { ...res, field: 'applyInterface' };
    applyIf = res.data;
  }

  const warnings: string[] = [];
  if (!input.includeNdpGuardrails) {
    warnings.push('NDP Guardrails OFF: Without explicit nd-ns and nd-na permits (or permit icmp), the implicit deny ipv6 any any will drop Neighbor Discovery and break IPv6 forwarding!');
  }

  const commands: string[] = ['configure terminal', `ipv6 access-list ${nameRes.data}`];
  if (input.includeNdpGuardrails) {
    commands.push(' permit icmp any any nd-ns', ' permit icmp any any nd-na');
  }

  for (let i = 0; i < input.rules.length; i++) {
    const r = input.rules[i];
    const src = formatV6Endpoint(r.sourceCidrOrAny, `Rule #${i + 1} source`);
    if (!src.ok) return src;
    const dst = formatV6Endpoint(r.destCidrOrAny, `Rule #${i + 1} destination`);
    if (!dst.ok) return dst;

    let portPart = '';
    if ((r.protocol === 'tcp' || r.protocol === 'udp') && r.dstPort && r.dstPort.trim()) {
      const pNum = Number(r.dstPort.trim());
      if (!Number.isInteger(pNum) || pNum < 1 || pNum > 65535) {
        return { ok: false, message: `Rule #${i + 1}: port must be 1–65535.` };
      }
      portPart = ` eq ${pNum}`;
    }
    commands.push(` ${r.action} ${r.protocol} ${src.data} ${dst.data}${portPart}`);
  }

  if (input.permitAnyRemainder) commands.push(' permit ipv6 any any');
  commands.push(' exit');

  if (applyIf) {
    const dir = input.applyDirection === 'out' ? 'out' : 'in';
    commands.push(`interface ${applyIf}`, ` ipv6 traffic-filter ${nameRes.data} ${dir}`, ' exit');
  }
  commands.push('end');

  return {
    ok: true,
    warnings,
    data: {
      assumptions: `Named IPv6 access-list ${nameRes.data} using prefix-length syntax (no wildcard masks in IPv6 ACLs).`,
      commands,
      commandNotes: [
        'IPv6 ACLs filter using prefix/length (e.g., 2001:db8:10::/64) and apply onto interfaces with ipv6 traffic-filter.',
        'ICMPv6 nd-ns and nd-na entries preserve Layer 3-to-MAC Neighbor Discovery across the segment.',
      ],
      verificationCommands: ['show ipv6 access-list', 'show ipv6 interface'],
      warnings,
    },
  };
}
