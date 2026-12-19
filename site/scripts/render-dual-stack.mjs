/**
 * PTL-0001 wiring diagram, derived from the guide's addressing and port tables.
 * Run from site/ with node scripts/render-dual-stack.mjs. No simulator or
 * previous screenshot is read. The only rasterizer is Astro's sharp dependency.
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const asset = fileURLToPath(new URL('../../labs/routing/dual-stack-static-routing/assets/topology.png', import.meta.url));
const ink = '#122b36', muted = '#405e68', green = '#006755', blue = '#17588d';
const text = (x, y, str, size = 26, fill = ink, weight = 500, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}">${str}</text>`;
const box = (x, y, w, h, fill, stroke = fill, radius = 18) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const wire = d => `<path d="${d}" fill="none" stroke="#486b73" stroke-width="5" stroke-linejoin="round"/>`;
function lan(x, n, ipv4, ipv6, port, accent) {
  return [
    box(x - 315, 310, 630, 579, '#ffffff', '#cadbd9', 24),
    wire(`M${x} 250 V515 M${x} 582 V678 h-145 v64 M${x} 678 h145 v64`),
    box(x - 132, 161, 264, 96, accent),
    text(x, 201, `R${n}`, 34, '#fff', 700),
    text(x, 235, 'ISR 4331', 23, '#fff'),
    text(x + 17, 292, `Gi0/0/${port}`, 24, muted, 600, 'start'),
    box(x - 279, 340, 558, 119, '#f1f7f6'),
    text(x, 373, `LAN ${n}  /  Default gateway`, 25, accent, 700),
    text(x, 409, `${ipv4}.10/24`, 27),
    text(x, 442, `${ipv6}::10/64`, 26),
    text(x + 17, 500, 'Fa0/24', 23, muted, 600, 'start'),
    box(x - 200, 519, 400, 100, ink),
    text(x, 560, `S${n}  ·  Catalyst 2960`, 27, '#fff', 700),
    text(x, 595, `VLAN 1   ${ipv4}.1`, 24, '#ecf5f7'),
    ...[-145, 145].map((dx, i) => [
      text(x + dx, 659, `Fa0/${i + 1}`, 23, muted, 600),
      box(x + dx - 131, 732, 262, 127, '#f1f7f6'),
      text(x + dx, 772, `PC${(n - 1) * 2 + i}`, 29, accent, 700),
      text(x + dx, 808, `${ipv4}.${i + 2}`, 24),
      text(x + dx, 840, `IPv6 suffix  ::${i + 2}`, 22, muted),
    ].join('')),
  ].join('');
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 1440 960" font-family="Arial, sans-serif">
  ${box(0, 0, 1440, 960, '#f4f8f7', '#f4f8f7', 0)}
  ${text(46, 67, 'Dual-stack static routing', 43, ink, 700, 'start')}
  ${text(1394, 63, 'NETWAYPOINT   /   PTL-0001', 24, green, 700, 'end')}
  ${text(720, 128, 'Point-to-point transit', 26, muted, 700)}
  ${text(720, 172, '209.165.200.224/30', 29, ink, 700)}
  ${wire('M450 210 H990')}
  ${text(720, 254, '2001:db8:feed:224::/64', 27, ink, 700)}
  ${text(165, 174, 'Gi0/0/1', 24, green, 700)}
  ${text(165, 212, '.225', 27)}
  ${text(165, 247, '::1', 27)}
  ${text(1275, 174, 'Gi0/0/0', 24, blue, 700)}
  ${text(1275, 212, '.226', 27)}
  ${text(1275, 247, '::2', 27)}
  ${lan(362, 1, '192.168.10', '2001:db8:acad:10', 0, green)}
  ${lan(1078, 2, '10.1.1', '2001:db8:cafe:1', 1, blue)}
  ${text(720, 935, 'Each PC uses the IPv6 /64 of its local gateway. Router uplink suffixes use the transit prefixes above.', 23, muted)}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile(asset);
