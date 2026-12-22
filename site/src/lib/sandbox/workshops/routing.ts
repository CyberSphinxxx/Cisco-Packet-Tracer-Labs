import { field as f, event as e, probe as p, scenario as s, enabled as on, matches, path, type Library } from './core';
function redundant(split: boolean) {
  return s(
    split
      ? 'Set up the virtual gateways for groups 10 and 20. Prefer R1 for 10, R2 for 20. Move group 10 when R1 loses its upstream link.'
      : 'Prefer Edge-R1 at priority 110. Observe takeover after the hold time and reclaim the role on recovery.',
    {
      ...(split
        ? {
            vip: f('Virtual addresses', 'Physical addresses|192.168.10.1 and 192.168.20.1'),
            dec: f('Tracked decrement', '0|5|20'),
          }
        : { hold: f('Observation time after loss', '5 s|10 s|15 s') }),
      priority: f('R1 · preferred group priority', split ? '90|110' : 'Unconfigured|90|110'),
      preempt: f('Preemption'),
    },
    (v) => {
      const a = v.priority === 'Unconfigured' ? 'No virtual gateway' : +v.priority > 100 ? 'R1' : 'R2';
      const takeover = split ? v.preempt === 'On' && +v.priority - Number(v.dec) < 100 : parseInt(v.hold) >= 10;
      const back = v.preempt === 'On' ? a : 'R2';
      return [
        p(
          'Steady state',
          matches('Active', a, 'R1'),
          ...(split ? [e(v.vip.startsWith('192'), 'VIP answers ARP', 'Virtual addresses missing')] : []),
        ),
        p(
          'Link loss',
          e(
            takeover,
            takeover ? 'R2 takes over' : split ? 'R1 remains active · upstream down' : 'Still waiting for hold timer',
          ),
        ),
        p('Restored', matches('Active', back, 'R1')),
        ...(split ? [p('Group 20', e(v.vip.startsWith('192'), '192.168.20.1 remains on R2', 'VIP unavailable'))] : []),
      ];
    },
  );
}
function ospf(id: number) {
  const v6 = id === 34,
    passive = id === 30,
    area = id === 61 ? '2' : '0',
    summary = id === 69;
  return s(
    (v6
      ? 'Form an OSPFv3 adjacency with a unique router ID. '
      : id === 61
        ? 'Connect 10.2.23.0/30 to area 2. '
        : summary
          ? 'Match the area authentication profile and advertise one /24 across the ABR. '
          : 'Establish the area 0 transit adjacency. ') +
      (passive
        ? 'Stop LAN hellos while still advertising its subnet.'
        : 'Advertise the LAN and compare the learned route with a withdrawal.'),
    {
      area: f(id === 61 ? 'R3 · transit area' : 'Transit area', area === '2' ? '0|2' : passive ? '0|1' : '1|0'),
      transit: f('Transit interface', passive ? 'Active|Passive' : 'Passive|Active'),
      lan: f('LAN advertisement', passive ? 'Active|Passive|None' : 'None|Active|Passive'),
      ...(v6 ? { rid: f('Router ID', 'Duplicate|Unique') } : {}),
      ...(summary
        ? { auth: f('Neighbor profile', 'Different|Matching'), range: f('Area 1 range', 'None|10.1.0.0/24') }
        : {}),
    },
    (v) => {
      const neighbor = [
        matches('Area', v.area, area),
        e(v.transit === 'Active', 'Hello exchanged', 'Passive interface'),
        ...(v6 ? [e(v.rid === 'Unique', 'Link-local neighbor fe80::2', 'Duplicate router ID')] : []),
        ...(summary ? [matches('Authentication', v.auth, 'Matching')] : []),
        e(true, 'Neighbor FULL'),
      ];
      const route = [...neighbor, e(v.lan !== 'None', 'LAN prefix originated', 'No LAN advertisement')];
      return [
        p('Adjacency', ...neighbor),
        p(
          'Routing table',
          ...route,
          ...(summary
            ? [e(v.range !== 'None', v.range === 'None' ? 'Four /26 routes' : 'O IA ' + v.range)]
            : [e(true, id === 61 ? 'O IA 10.2.0.0/24' : v6 ? 'O · via fe80::2' : 'O · remote LAN installed')]),
        ),
        p('LAN disconnected', ...route, e(true, 'Prefix withdrawn · transit neighbor stays FULL')),
        ...(passive
          ? [
              p(
                'Access LAN',
                e(v.lan === 'Passive', 'No hellos · prefix advertised', 'LAN must be advertised passively'),
              ),
            ]
          : []),
      ];
    },
  );
}
function neighbors(ticket: boolean) {
  return s(
    'Match the hello interval on the first link and the area on the second. Verify the remote LAN is included before testing end to end.',
    {
      hello: f(ticket ? 'R1-HQ · hello (s)' : 'Branch-R2 · hello (s)', ticket ? '15|10' : '5|10'),
      area: f(ticket ? 'R2-Core · 10.0.23.0/30' : 'Remote-R3 · area', '1|0'),
      lan: f(ticket ? 'R3 · advertise 10.30.3.0/24' : 'Remote LAN advertisement'),
      ...(ticket ? {} : { dead: f('Branch-R2 · dead (s)', '20|40') }),
    },
    (v) => {
      const a = [
          matches('Hello interval', v.hello, '10'),
          ...(!ticket ? [matches('Dead interval', v.dead, '40')] : []),
        ],
        b = matches('Area', v.area, '0');
      return [
        p('R1 ↔ R2', ...a, e(true, 'FULL')),
        p(ticket ? 'R2 ↔ R3' : 'R1 ↔ R3', b, e(true, 'FULL')),
        p(
          'Remote LAN',
          ...a,
          b,
          on('Network statement', v.lan),
          e(true, ticket ? 'O 10.30.3.0/24' : 'Remote prefix learned'),
        ),
      ];
    },
  );
}
function families(ticket: boolean) {
  return s(
    'Keep both routing families operational. Observe the area assignment separately from forwarding to the server.',
    {
      v4: f('OSPFv2 · transit area', ticket ? '0|1' : '1|0'),
      v6: f('OSPFv3 · transit area', '1|0'),
      ...(ticket ? { routing: f('IPv6 forwarding'), filter: f('Server link · V6_LOCK', 'Applied|Removed') } : {}),
    },
    (v) =>
      ['IPv4', 'IPv6'].map((family, i) =>
        p(
          family + ' · remote LAN',
          matches('Transit area', i ? v.v6 : v.v4, '0'),
          e(true, i ? 'OI · IPv6 prefix installed' : 'O IA · IPv4 prefix installed'),
          ...(i && ticket
            ? [
                on('IPv6 forwarding', v.routing),
                e(v.filter === 'Removed', 'Echo reply', 'Outgoing filter dropped request'),
              ]
            : []),
        ),
      ),
  );
}
function eigrp(fault: boolean) {
  const as = fault ? '50' : '100';
  return s(
    'Align the EIGRP domain with AS ' +
      as +
      '. ' +
      (fault
        ? 'Restore default metric weights and exchange hellos on Gi0/1.'
        : 'Advertise four LANs as one /22 summary. Compare the routes when the preferred path disappears.'),
    {
      as: f('R3 · AS', '200|' + as),
      ...(fault
        ? { weights: f('R2 · metric weights', 'Custom|Default'), passive: f('R1 · Gi0/1', 'Passive|Active') }
        : {
            passive: f('R1 · Gi0/0', 'Active|Passive'),
            range: f('R1 · manual summary', 'None|172.16.0.0/22|172.16.0.0/16'),
            auto: f('Auto-summary', 'On|Off'),
          }),
    },
    (v) => {
      const weights = fault ? matches('K values', v.weights, 'Default') : e(true, 'Default K values');
      const a = [weights, matches('R1 transit', v.passive, 'Active')],
        b = [weights, matches('AS', v.as, as)];
      return [
        p('R1 ↔ R2', ...a),
        p('R2 ↔ R3', ...b),
        p(
          'Learned route',
          ...a,
          ...b,
          ...(fault
            ? [e(true, 'D 10.30.0.0/24')]
            : [
                e(v.auto === 'Off', 'Classless updates', 'Classful summarization enabled'),
                e(v.range.endsWith('/22'), 'D ' + v.range + ' · metric 28160', 'Summary · ' + v.range),
              ]),
        ),
        ...(!fault ? [p('Preferred path withdrawn', ...a, ...b, e(true, 'Alternate path · metric 30720'))] : []),
      ];
    },
  );
}
function gre(dynamic: boolean) {
  return s(
    'Restore private reachability through Tunnel0. The provider routes only the outer addresses.' +
      (dynamic ? ' Include the tunnel subnet in OSPF.' : ''),
    {
      wan: f('Route to tunnel endpoint', 'On|Off'),
      peer: f('Remote endpoint', dynamic ? 'Site B|Unassigned' : '198.51.100.99|198.51.100.2'),
      ...(dynamic
        ? { ospf: f('R2 · 10.255.1.0/30', 'Not advertised|Area 0|Area 1') }
        : { lan: f('192.168.20.0/24 exit', 'Physical WAN|Tunnel0') }),
    },
    (v) => {
      const outer = [on('Provider path', v.wan), path('GRE destination', v.peer, dynamic ? 'Site B' : '198.51.100.2')];
      return [
        p('Outer packet', ...outer, e(true, 'GRE carried by provider')),
        p(
          'Inner packet',
          ...outer,
          ...(dynamic
            ? [matches('Tunnel adjacency', v.ospf, 'Area 0'), e(true, 'O 10.22.0.0/24 via 10.255.1.2')]
            : [matches('Private route', v.lan, 'Tunnel0')]),
          e(true, 'Decapsulated and delivered'),
        ),
        p(
          'Underlay outage',
          ...outer,
          ...(dynamic
            ? [matches('Adjacency before loss', v.ospf, 'Area 0')]
            : [matches('Path before loss', v.lan, 'Tunnel0')]),
          e(true, dynamic ? 'Neighbor lost · overlay route absent' : 'Endpoint unreachable · tunnel path unavailable'),
        ),
      ];
    },
  );
}
export const routing: Library = {
  32: redundant(false),
  82: redundant(true),
  11: ospf(11),
  30: ospf(30),
  34: ospf(34),
  61: ospf(61),
  69: ospf(69),
  31: neighbors(false),
  98: neighbors(true),
  92: families(false),
  100: families(true),
  70: eigrp(false),
  72: eigrp(true),
  74: gre(false),
  75: gre(true),
  29: s(
    'Elect R1 as DR, R2 as BDR and make R3 ineligible. Compare a simultaneous election with an already elected DR.',
    {
      start: f('Election', 'R2 elected first|Simultaneous'),
      a: f('R1 priority', '1|255'),
      b: f('R2 priority', '100|0'),
      c: f('R3 priority', '1|0'),
    },
    (v) => {
      const rank = [+v.a, +v.b, +v.c],
        eligible = [0, 1, 2].filter((i) => rank[i] > 0).sort((i, j) => rank[j] - rank[i] || j - i);
      if (v.start.startsWith('R2') && rank[1]) eligible.sort((i, j) => Number(j === 1) - Number(i === 1));
      const role = (i: number) => (eligible[i] === undefined ? 'None' : 'R' + (eligible[i] + 1));
      return [
        p('Election', matches('DR', role(0), 'R1'), matches('BDR', role(1), 'R2')),
        p('R3 eligibility', e(!rank[2], 'DROTHER · ineligible', 'Eligible for promotion')),
        p('DR failure', matches('BDR promoted', role(1), 'R2')),
      ];
    },
  ),
  68: s(
    'Prefer the two-hop path through R2 in both directions and propagate the upstream default to PC-A.',
    {
      a: f('R1 · Gi0/2 cost', '1|100|20'),
      b: f('R3 · Gi0/2 cost', '1|100|20'),
      route: f('R3 · default present', 'On|Off'),
      orig: f('Default-information originate'),
    },
    (v) => [
      ...[v.a, v.b].map((cost, i) =>
        p(
          i ? 'Return path' : 'Forward path',
          e(
            +cost > 20,
            +cost > 20 ? 'Via R2 · cost 20' : +cost === 20 ? 'Equal-cost paths' : 'Direct Gi0/2 · cost ' + cost,
          ),
        ),
      ),
      p(
        '209.165.200.1',
        on('Default route', v.route),
        on('Origination', v.orig),
        e(true, 'O*E2 0.0.0.0/0 · ' + (+v.a > 20 ? 'via 10.0.12.2' : 'direct path available')),
      ),
    ],
  ),
  71: s(
    'Enable the IPv6 EIGRP process on R2 and form both link-local adjacencies in AS 100.',
    {
      process: f('R2 · EIGRP 100', 'shutdown|no shutdown'),
      rid: f('Router ID', 'Unset|2.2.2.2'),
      interfaces: f('Activated interfaces', 'Left|Right|Both'),
    },
    (v) =>
      ['Left', 'Right'].map((side, i) =>
        p(
          'FE80::' + (i ? 3 : 1),
          e(v.process === 'no shutdown', 'Process running', 'Process stopped'),
          e(v.rid !== 'Unset', 'RID ' + v.rid, 'No router ID'),
          e(v.interfaces === side || v.interfaces === 'Both', 'Neighbor up', 'Interface inactive'),
          e(true, 'D 2001:db8:' + (i ? 3 : 1) + '::/64'),
        ),
      ),
  ),
  73: s(
    'Exchange remote prefixes across the ASBR. Seed EIGRP metrics and include static routes. Test withdrawal at the origin.',
    {
      ospf: f('OSPF · redistribute EIGRP', 'None|Subnets'),
      eigrp: f('EIGRP · redistribute OSPF', 'None|Without metric|With metric'),
      stat: f('Static routes · seed metric'),
    },
    (v) => [
      p('Into OSPF', e(v.ospf === 'Subnets', 'O E2 · external prefix', 'No redistributed subnets')),
      p('Into EIGRP', e(v.eigrp === 'With metric', 'D EX · external prefix', 'No finite seed metric')),
      p('Static injection', on('Metric', v.stat), e(true, 'External static prefix installed')),
      p(
        'Origin withdrawn',
        e(v.ospf === 'Subnets' && v.eigrp === 'With metric', 'External advertisements removed', 'Exchange incomplete'),
      ),
    ],
  ),
  77: s(
    'Establish the external BGP session. Check that the announced network exactly matches a route before withdrawing it.',
    {
      remote: f('203.0.113.13 · remote AS', '65999|65100'),
      rib: f('Peer RIB', '172.16.200.0/23|172.16.200.0/24|None'),
      network: f('Network statement', '172.16.200.0/24|None'),
    },
    (v) => {
      const peer = matches('Peer AS', v.remote, '65100');
      return [
        p('BGP session', peer, e(true, 'Established · B 8.8.8.8/32')),
        p(
          '172.16.200.10',
          peer,
          e(v.network !== 'None', 'Network statement present', 'Not advertised'),
          matches('Exact prefix', v.rib, v.network),
          e(true, 'B 172.16.200.0/24'),
        ),
        p('Withdraw /24', peer, e(true, 'Only 8.8.8.8/32 remains')),
      ];
    },
  ),
  94: s(
    'Reach the gateway, inspect the outbound filter, then resolve the intranet by name.',
    {
      vlan: f('SW1 Fa0/1 VLAN', '20|10'),
      acl: f('R2-Core · INTRANET_BLOCK', 'Outbound|Detached'),
      dns: f('DNS record', 'Present|Missing'),
    },
    (v) => {
      const gateway = matches('User VLAN', v.vlan, '10'),
        access = e(v.acl === 'Detached', 'Allowed · no ACL hit', 'Dropped · INTRANET_BLOCK hit 1');
      return [
        p('192.168.10.1', gateway),
        p('172.16.50.10', gateway, access),
        p(
          'intranet.netwaypoint.local',
          gateway,
          access,
          e(v.dns === 'Present', 'A 172.16.50.10 · HTTP OK', 'NXDOMAIN'),
        ),
      ];
    },
  ),
  101: s(
    'Restore HQ access, WAN adjacency and address translation. Compare a gateway ping with a fresh partner lookup.',
    {
      trunk: f('SW-HQ · allowed list', '99|10|10,99'),
      peer: f('R1-HQ · Gi0/1', 'Passive|Active'),
      outside: f('R2-Edge · NAT outside'),
      dns: f('Partner record', 'Present|Missing'),
    },
    (v) => {
      const local = e(v.trunk.includes('10'), '10.80.10.1 replied', 'VLAN 10 pruned'),
        peer = e(v.peer === 'Active', 'Neighbor on 10.80.12.0/30', 'No hellos'),
        nat = on('Outside translation', v.outside);
      return [
        p('HQ gateway', local),
        p('Management', e(v.trunk.includes('99'), 'VLAN 99 retained', 'Management pruned')),
        p('WAN route', peer),
        p('External IP', local, peer, nat),
        p('partner.netwaypoint.org', local, peer, nat, e(v.dns === 'Present', 'A 198.51.100.80', 'Record missing')),
      ];
    },
  ),
};
