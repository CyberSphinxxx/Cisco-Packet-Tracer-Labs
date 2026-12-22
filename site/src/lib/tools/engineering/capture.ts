import { area, check, choice, numberedLines, MAX_CAPTURE, type Experiment, type Row } from './model';

interface Frame {
  bytes: DataView;
  wire: number;
  time?: bigint; // Nanoseconds. Subtract *before* converting epoch times to numbers.
}

export function readPcap(file: ArrayBuffer): Frame[] {
  check(
    file.byteLength <= MAX_CAPTURE && file.byteLength >= 24,
    'Select a classic PCAP between 24 bytes and 4 MiB.',
  );
  const view = new DataView(file);
  const magic = view.getUint32(0);
  const little = [0xd4c3b2a1, 0x4d3cb2a1].includes(magic);
  const scale = [0xa1b23c4d, 0x4d3cb2a1].includes(magic) ? 1e9 : 1e6;
  check(
    little || [0xa1b2c3d4, 0xa1b23c4d].includes(magic),
    'Expected classic PCAP. Export PCAPNG as PCAP first.',
  );
  const u32 = (pos: number) => view.getUint32(pos, little);
  check(
    view.getUint16(4, little) === 2 && view.getUint16(6, little) === 4 && (u32(20) & 65535) === 1,
    'Only classic PCAP 2.4 with Ethernet link type is supported.',
  );
  const snap = u32(16);
  check(snap > 0, 'PCAP snapshot length must be nonzero.');
  const frames: Frame[] = [];
  for (let p = 24; p < file.byteLength;) {
    check(p + 16 <= file.byteLength, 'Incomplete PCAP record header.');
    check(frames.length < 4096, 'Trim the capture to 4,096 packets or fewer.');
    const fraction = u32(p + 4),
      length = u32(p + 8),
      wire = u32(p + 12);
    check(
      fraction < scale && length <= snap && length <= wire && p + 16 + length <= file.byteLength,
      'Invalid timestamp, packet length or truncated PCAP record.',
    );
    const time = BigInt(u32(p)) * 1000000000n + BigInt(fraction) * (scale === 1e9 ? 1n : 1000n);
    frames.push({ bytes: new DataView(file, p + 16, length), wire, time });
    p += 16 + length;
  }
  check(frames.length, 'The PCAP contains no records.');
  return frames;
}

function decode({ bytes: v, wire }: Frame) {
  const n = v.byteLength;
  const other = (protocol: string) => ({
    protocol,
    src: '—',
    dst: '—',
    note: n < wire ? 'Short capture' : '—',
  });
  if (n < 14) return other('Short Ethernet');
  let offset = 14,
    type = v.getUint16(12);
  while ((type === 0x8100 || type === 0x88a8) && offset < 22) {
    if (n < offset + 4) return other('Short VLAN');
    type = v.getUint16(offset + 2);
    offset += 4;
  }
  if (type !== 0x0800) return other(type === 0x86dd ? 'IPv6' : type === 0x806 ? 'ARP' : 'Other');
  if (n < offset + 20) return other('Short IPv4');
  const ihl = (v.getUint8(offset) & 15) * 4,
    length = v.getUint16(offset + 2);
  if (v.getUint8(offset) >> 4 !== 4 || ihl < 20 || ihl > length || n < offset + ihl)
    return other('Invalid IPv4');
  const ip = (p: number) => [0, 1, 2, 3].map((i) => v.getUint8(offset + p + i)).join('.');
  const number = v.getUint8(offset + 9);
  const protocol = number === 6 ? 'TCP' : number === 17 ? 'UDP' : number === 1 ? 'ICMP' : 'IPv4';
  const flags = v.getUint16(offset + 6);
  const fragment = (flags & 0x1fff) !== 0;
  const more = (flags & 0x2000) !== 0;
  const transport = offset + ihl;
  // Never read Ethernet padding as a port or label malformed datagrams as valid.
  const payload = length - ihl;
  const available = Math.min(n - transport, payload);
  let problem = offset + length > wire ? 'Invalid IPv4 length' : '';
  if (more && (payload === 0 || payload % 8 !== 0)) problem = 'Invalid fragment length';
  if (!fragment && number === 17) {
    if (
      payload < 8 ||
      (available >= 6 && (v.getUint16(transport + 4) < 8 || (!more && v.getUint16(transport + 4) > payload)))
    )
      problem = 'Invalid UDP length';
  }
  if (!fragment && number === 6) {
    if (!more && payload < 20) problem = 'Invalid TCP length';
    if (available >= 13) {
      const header = (v.getUint8(transport + 12) >> 4) * 4;
      if (header < 20 || (!more && header > payload)) problem = 'Invalid TCP header';
    }
  }
  const ports = !problem && !fragment && [6, 17].includes(number) && available >= 4;
  const port = (p: number) => (ports ? ':' + v.getUint16(transport + p) : '');
  return {
    protocol,
    src: ip(12) + port(0),
    dst: ip(16) + port(2),
    note:
      problem ||
      (fragment
        ? 'Fragment'
        : n < wire || n < offset + length
          ? 'Short capture'
          : more
            ? 'First fragment'
            : 'TTL ' + v.getUint8(offset + 8)),
  };
}

const ethernet = '001122334455 0066778899aa 0800 ';
const udp = ethernet + '4500001c0001000040110000 c0000201 c6336402 c001003500080000';
const tcp =
  ethernet + '450000280002000040060000 c6336402 c0000201 01bbc002 0000000100000000 5002200000000000';
export const capture: Experiment = {
  capture: true,
  fields: [
    area(
      'hex',
      'Ethernet frames (hex)',
      udp + '\n' + tcp,
      'One frame per line. Synthetic examples omit padding and use dummy checksums. A selected file replaces this input.',
    ),
    choice('protocol', 'Show protocol', 'All', 'TCP', 'UDP', 'ICMP', 'ARP', 'IPv6', 'IPv4'),
  ],
  alternate: { label: 'Filter DNS example', values: { protocol: 'UDP' } },
  run({ hex, protocol }, file) {
    const frames: Frame[] = file
      ? readPcap(file)
      : numberedLines(hex, 128).map(({ text: l, number }) => {
          const h = l.replace(/\s/g, '');
          check(
            /^[a-f0-9]+$/i.test(h) && h.length % 2 === 0 && h.length >= 28,
            `Line ${number} needs complete hex bytes including the Ethernet header.`,
          );
          const bytes = Uint8Array.from(h.match(/../g)!, (b) => parseInt(b, 16));
          return { bytes: new DataView(bytes.buffer), wire: bytes.length };
        });
    const rows: Row[] = [];
    let matches = 0,
      size = 0;
    frames.forEach((frame, i) => {
      const info = decode(frame);
      if (protocol !== 'All' && info.protocol !== protocol && !(protocol === 'IPv4' && info.src !== '—'))
        return;
      matches++;
      size += frame.wire;
      if (matches <= 200)
        rows.push([
          i + 1,
          frame.time === undefined ? '—' : Number(frame.time - frames[0].time!) / 1e6,
          info.protocol,
          info.src,
          info.dst,
          frame.wire,
          info.note,
        ]);
    });
    return {
      stats: { Frames: frames.length, Matching: matches, 'Matched frame bytes': size },
      explanation:
        'First 200 matches in capture order. Times are relative to frame 1. Byte counts use the original lengths in PCAP or the exact hex input. Ports are for IPv4 only. IPv6 and ARP use EtherType. Payloads are omitted.',
      columns: ['#', 'From start (ms)', 'Protocol', 'From', 'To', 'Bytes', 'Detail'],
      rows,
    };
  },
};
