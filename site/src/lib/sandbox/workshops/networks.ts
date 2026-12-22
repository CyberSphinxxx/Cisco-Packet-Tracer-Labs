import {
  field as f,
  event as e,
  probe as p,
  scenario as s,
  enabled,
  matches,
  path,
  network,
  sameLan,
  type Library,
} from './core';

const port = (name: string) => f(name, 'shutdown|no shutdown');
const link = (name: string, status: string) =>
  e(status === 'no shutdown', name + ' up/up', name + ' administratively down');
function connected(a: number, b: number) {
  return s(
    'Bring both LANs online. Toggle either interface to watch its connected and local routes disappear. Restore both address families.',
    {
      a: port('R1 · Gi0/0/0'),
      b: port('R1 · Gi0/0/1'),
      left: f('LAN 1 gateway', `192.168.${b}.1|192.168.${a}.1`),
      right: f('LAN 2 gateway', `192.168.${b}.1|192.168.${a}.1`),
      v6: f('R1 · IPv6 unicast routing'),
    },
    (v) => {
      const route = (i: number, n: number, status: string) =>
        p(
          'Gi0/0/' + i + ' · routing table',
          link('Gi0/0/' + i, status),
          e(true, `C 192.168.${n}.0/24 · L 192.168.${n}.1/32`),
          e(true, `C 2001:db8:acad:${n}::/64 · L 2001:db8:acad:${n}::1/128`),
        );
      const l = link('LAN 1', v.a),
        r = link('LAN 2', v.b);
      return [
        route(0, a, v.a),
        route(1, b, v.b),
        p(
          'IPv4 · LAN 1 ↔ LAN 2',
          l,
          path('ARP for gateway', v.left, `192.168.${a}.1`),
          r,
          path('Reply', v.right, `192.168.${b}.1`),
        ),
        p('IPv6 · LAN 2 ↔ LAN 1', r, enabled('IPv6 forwarding', v.v6), l, e(true, 'ICMPv6 echo reply via fe80::1')),
      ];
    },
  );
}
function dual(branch: boolean) {
  const [a, b, x, y] = branch
    ? ['10.1.23.2', '10.1.12.1', '2001:db8:acad:23::3', '2001:db8:acad:12::1']
    : ['209.165.200.226', '209.165.200.225', '2001:db8:feed:224::2', '2001:db8:feed:224::1'];
  const origin = branch ? 'HQ-R2' : 'R1',
    dest = branch ? 'HQ-R2' : 'R2';
  return s(
    'Restore the outward and return routes for each address family. Compare a one-way packet with a complete round trip.',
    {
      ...(branch ? { defaults: f('Branches · default routes', 'None|IPv4 only|IPv6 only|Both via HQ') } : {}),
      a: f(origin + ' · IPv4 to right LAN', `None|${a}|${b}`),
      b: f(dest + ' · IPv4 to left LAN', `${b}|${a}|None`),
      v6: f('IPv6 forwarding on transit routers'),
      x: f(origin + ' · IPv6 to right LAN', `${x}|${y}|None`),
      y: f(dest + ' · IPv6 to left LAN', `None|${x}|${y}`),
    },
    (v) =>
      ['IPv4', 'IPv6'].flatMap((family, i) => {
        const start = branch
          ? e(
              v.defaults === 'Both via HQ' || v.defaults === family + ' only',
              family + ' default to HQ',
              family + ' default missing',
            )
          : e(true, 'WAN up/up');
        const forward = i ? enabled('IPv6 forwarding', v.v6) : e(true, 'IPv4 forwarding enabled');
        const out = path(origin + ' → right', i ? v.x : v.a, i ? x : a),
          back = path(dest + ' → left', i ? v.y : v.b, i ? y : b);
        return [
          p(family + ' · forward', start, forward, out),
          p(family + ' · return', start, forward, back),
          p(family + ' · ping', start, forward, out, back, e(true, 'Echo reply received')),
        ];
      }),
  );
}
function vlsm(design: boolean) {
  const prefix = design ? '192.168.1.' : '192.168.100.';
  const plans: [string, number, number, number][] = design
    ? [
        ['Staff', 0, 50, 26],
        ['Reserved', 64, 25, 27],
        ['WAN', 96, 2, 30],
        ['Branch', 112, 14, 28],
      ]
    : [
        ['Engineering', 0, 50, 26],
        ['Sales', 64, 25, 27],
        ['DMZ', 96, 12, 28],
        ['WAN', 112, 2, 30],
      ];
  return s(
    'Choose the smallest conventional subnets that fit the host counts at the fixed offsets. Place the workstation on a usable address.',
    {
      ...Object.fromEntries(
        plans.map(([label, start, need, bits], i) => [
          label,
          f(
            `${label} · .${start} · ${need} hosts`,
            (design
              ? [bits + (i % 2 ? -1 : 1), bits, bits + (i % 2 ? 1 : -1)]
              : i === 1
                ? [28, 27, 26]
                : i === 3
                  ? [29, 30, 31]
                  : [bits, bits + 1, bits - 1]
            ).join('|'),
          ),
        ]),
      ),
      host: f(
        design ? 'Branch PC' : 'Engineering PC',
        (design ? [111, 120, 127] : [63, 10, 64]).map((n) => prefix + n).join('|'),
      ),
    },
    (v) => {
      const nets = plans.map(([label, start]) => network(prefix + start, +v[label]));
      const idx = design ? 3 : 0;
      return [
        ...plans.map(([label, start, need], i) => {
          const { first, last, size } = nets[i],
            capacity = size - 2;
          return p(
            label + ' · /' + v[label],
            e(first === network(prefix + start, 32).bits, `Network .${first % 256} · broadcast .${last % 256}`),
            e(
              nets.every((other, j) => j === i || other.last < first || other.first > last),
              'No overlap',
              'Overlaps another allocation',
            ),
            e(
              capacity >= need && size / 2 - 2 < need,
              `${capacity} usable addresses for ${need} hosts${capacity < need ? ' · too small' : size / 2 - 2 >= need ? ' · could be smaller' : ''}`,
            ),
          );
        }),
        p(
          'PC → gateway',
          e(
            sameLan(v.host, prefix + plans[idx][1], +v[plans[idx][0]]),
            v.host + ' can ARP for the gateway',
            v.host + ' is reserved or outside the LAN',
          ),
        ),
      ];
    },
  );
}
const tag = (n: string) => f(n, '1|10|20');
export const networks: Library = {
  1: dual(false),
  54: dual(true),
  2: connected(1, 2),
  5: connected(10, 20),
  15: vlsm(true),
  47: vlsm(false),
  10: s(
    'Connect each access VLAN to its matching router subinterface. Pass both tagged networks across the trunk.',
    {
      a: tag('Fa0/1 access VLAN'),
      b: tag('Fa0/11 access VLAN'),
      trunk: f('Gi0/1 allowed VLANs', '10|20|10,20'),
      x: tag('R1 · .10 dot1Q'),
      y: tag('R1 · .20 dot1Q'),
    },
    (v) =>
      ['10', '20'].map((n, i) =>
        p(
          'VLAN ' + n + ' → gateway',
          matches('Access VLAN', i ? v.b : v.a, n),
          e(v.trunk.split(',').includes(n), 'Frame tagged ' + n, 'VLAN pruned on Gi0/1'),
          e(v.x !== v.y, 'Distinct subinterfaces', 'Duplicate tag on R1'),
          matches('802.1Q', i ? v.y : v.x, n),
          e(true, 'Gateway replied'),
        ),
      ),
  ),
  19: s(
    'Enable both VLAN interfaces, route traffic between them and reach the adjacent router over the routed uplink.',
    {
      a: port('MLS1 · VLAN 10'),
      b: port('MLS1 · VLAN 20'),
      route: f('MLS1 · IP routing'),
      mode: f('Gi0/1', 'switchport|no switchport'),
      ip: f('Gi0/1 · /30', '10.0.0.3|10.0.0.1|10.0.0.5'),
    },
    (v) => [
      p('VLAN 10 ↔ VLAN 20', link('Vlan10', v.a), enabled('Routing', v.route), link('Vlan20', v.b)),
      p(
        'MLS1 → 10.0.0.2',
        e(v.mode === 'no switchport', 'Layer 3 port', 'Gi0/1 is a switchport'),
        e(sameLan(v.ip, '10.0.0.2', 30), v.ip + ' → 10.0.0.2', 'Invalid /30 peer'),
      ),
    ],
  ),
  28: s(
    'Keep the primary route preferred. Use distance 5 for both floating routes. Each run includes a Gi0/0 outage and recovery.',
    {
      primary: f('Primary distance', '1|10'),
      backup: f('Backup distance', '1|5|20|None'),
      back: f('ISP-R2 · return coverage', 'LAN only|Loopback only|Both'),
    },
    (v) =>
      [true, false, true].map((up, i) => {
        const paths = [
          ...(up ? [{ via: '10.1.1.2', ad: +v.primary }] : []),
          ...(v.backup === 'None' ? [] : [{ via: '10.2.2.2', ad: +v.backup }]),
        ].sort((a, b) => a.ad - b.ad);
        const best = paths[0];
        return p(
          ['Normal', 'Gi0/0 down', 'Restored'][i],
          e(
            !!best && best.via === (up ? '10.1.1.2' : '10.2.2.2') && paths[1]?.ad !== best.ad,
            best
              ? `S* [${best.ad}/0] via ${best.via}${paths[1]?.ad === best.ad ? ' · equal cost' : ''}`
              : 'No default route',
          ),
          e(up || best?.ad === 5, 'Selected route meets distance policy', 'Standby distance must be 5'),
          e(up || v.back === 'Both', 'LAN and loopback replies', v.back + ' has a return path'),
        );
      }),
  ),
  26: s(
    'Generate addresses for both hosts through SLAAC and discover the router before testing the remote loopback.',
    {
      ra: f('R1 · router advertisements'),
      prefix: f('Advertised prefix length', '80|64'),
      a: f('PC-A · Auto Config'),
      b: f('PC-B · Auto Config'),
    },
    (v) => {
      const slaac = (n: string, t: string) => [
        enabled('RA', v.ra),
        enabled(n, t),
        e(v.prefix === '64', '2001:db8:acad:1::/64 autonomous prefix', 'Cannot form a 64-bit interface identifier'),
        e(true, n + ' completed duplicate address detection'),
      ];
      return [
        p('A → 2001:db8:acad:1::1', ...slaac('PC-A', v.a)),
        p('B → loopback', ...slaac('PC-B', v.b), e(true, 'Default via router link-local')),
        p('A ↔ B', ...slaac('PC-A', v.a), ...slaac('PC-B', v.b), e(true, 'Neighbor solicitation → advertisement')),
      ];
    },
  ),
  27: s(
    'Give each branch a default toward R2 and provide the specific return routes for both /64s.',
    {
      a: f('R1 · ::/0 via', 'None|2001:db8:acad:12::2|2001:db8:acad:12::1'),
      b: f('R3 · ::/0 via', 'None|2001:db8:acad:23::2|2001:db8:acad:23::3'),
      r: f('R2 · remote LAN routes', 'Neither|R1 only|R3 only|Both'),
    },
    (v) =>
      ['R1', 'R3'].map((name, i) =>
        p(
          name + ' ↔ R2',
          path('Default', i ? v.b : v.a, '2001:db8:acad:' + (i ? '23' : '12') + '::2'),
          e(v.r === 'Both' || v.r === name + ' only', 'Return /64 installed', 'No route back to ' + name),
        ),
      ),
  ),
  93: s(
    'Restore router advertisements on the left and IPv6 forwarding on the right. Specify both an exit interface and a scoped next hop.',
    {
      ra: f('R1-Left · Gi0/0 advertisements'),
      forward: f('R2-Right · IPv6 routing'),
      iface: f('R1 · 2001:db8:b::/64 exit', 'None|Gi0/0|Gi0/1'),
      hop: f('Next hop', 'fe80::1|fe80::2'),
    },
    (v) => [
      p('PC-Left · default router', enabled('Router advertisements', v.ra), e(true, 'Default router learned')),
      p(
        'PC-Left → 2001:db8:b::10',
        enabled('Default route', v.ra),
        matches('Neighbor scope', v.iface, 'Gi0/1'),
        path('R1', v.hop, 'fe80::2'),
        enabled('R2 forwarding', v.forward),
      ),
    ],
  ),
};
