import { field as f, event as e, probe as p, scenario as s, enabled as on, matches, type Library } from './core';
function security(repair: boolean) {
  return s(
    repair
      ? 'Replace the stale sticky entry, recover the disabled interface and count violations on Fa0/3 without taking it offline.'
      : 'Learn one authorized address. Replace the endpoint, trigger secure shutdown, then recover the original connection.',
    {
      sticky: f(
        'Secure address',
        repair ? 'Stale MAC|Learn authorized MAC|Disabled' : 'Disabled|Learn authorized MAC|Stale MAC',
      ),
      mode: f(repair ? 'Fa0/3 violation' : 'Violation mode', 'protect|shutdown|restrict'),
      reset: f('Disabled port recovery', 'Reconnect only|shutdown → no shutdown'),
      limit: f('Maximum MACs', '2|1'),
    },
    (v) => {
      const learns = v.sticky === 'Learn authorized MAC',
        violation = v.sticky !== 'Disabled' && v.limit === '1',
        down = violation && v.mode === 'shutdown';
      return [
        p('Authorized PC', e(learns, 'Sticky MAC stored', 'Secure entry · ' + v.sticky)),
        p(
          'Replacement PC',
          e(violation, 'Address limit exceeded', 'Second device forwarded'),
          e(v.mode !== 'protect', 'Violation counter 1', 'Silent drop · counter 0'),
          e(down !== repair, down ? 'Secure-shutdown' : 'Secure-up · frame discarded'),
        ),
        p(
          'Original PC restored',
          e((!down && !repair) || v.reset !== 'Reconnect only', 'Port enabled', 'Still err-disabled'),
          e(learns, 'Original MAC forwarded', 'Authorized address absent'),
        ),
      ];
    },
  );
}
function tree(split: boolean, investigate = false) {
  const priority = (name: string) => f(name, '32768|8192|4096');
  return s(
    split
      ? 'Elect SW-Dist1 for VLAN 10 and SW-Dist2 for VLAN 20. Prevent SW-Acc1 from becoming root.'
      : 'Elect switch 1 as root at priority 4096 and switch 2 as secondary at 8192. Leave the third bridge at default priority and use its direct root link.',
    split
      ? {
          a: f('SW-Acc1 · VLAN 10 priority', '4096|32768'),
          b: f('SW-Acc1 · VLAN 20 priority', '4096|32768'),
        }
      : {
          a: priority('Switch 1 priority'),
          b: priority('Switch 2 priority'),
          c: f('Switch 3 priority', '4096|32768'),
          cost: f('Switch 3 → 1 cost', '19|4'),
          ...(!investigate
            ? {
                guard: f('Edge BPDU Guard'),
                subnet: f('PC1 and PC2 · VLAN 10 addressing', '192.168.1.0/24|192.168.10.0/24'),
              }
            : {}),
        },
    (v) => {
      const elect = (prio: number[], names: string[], target: number) => {
        const order = prio.map((_, i) => i).sort((i, j) => prio[i] - prio[j] || i - j);
        return [
          e(order[0] === target, 'Root · ' + names[order[0]] + ' · priority ' + prio[order[0]]),
          e(true, 'Secondary · ' + names[order[1]]),
        ];
      };
      if (split)
        return [10, 20].map((n, i) =>
          p(
            'VLAN ' + n,
            ...elect(i ? [16384, 8192, +v.b] : [8192, 16384, +v.a], ['SW-Dist1', 'SW-Dist2', 'SW-Acc1'], i),
            e(true, 'Access → Dist' + (i + 1)),
          ),
        );
      const direct = +v.cost <= 8;
      return [
        p(
          'Bridge election',
          ...elect([+v.a, +v.b, +v.c], ['Switch 1', 'Switch 2', 'Switch 3'], 0),
          e(+v.a === 4096 && +v.b === 8192 && +v.c === 32768, 'Bridge priorities ' + [v.a, v.b, v.c].join(' / ')),
        ),
        p(
          'Switch 3 · root path',
          e(+v.a < Math.min(+v.b, +v.c), 'Switch 1 is root', 'Resolve bridge priorities first'),
          e(direct, direct ? 'Gi0/1 root FWD · Gi0/2 alternate BLK' : 'Via switch 2 · cost 8 · direct link blocked'),
        ),
        p(
          'Direct link down',
          ...elect([+v.a, +v.b, +v.c], ['Switch 1', 'Switch 2', 'Switch 3'], 0),
          e(
            true,
            direct
              ? 'Alternate port takes over via switch 2 · cost 8'
              : 'Existing root path via switch 2 remains active · cost 8',
          ),
        ),
        ...(v.guard ? [p('Edge BPDU', on('BPDU Guard', v.guard), e(true, 'Edge port err-disabled'))] : []),
        ...(v.subnet ? [p('VLAN 10 workstations', matches('Subnet', v.subnet, '192.168.10.0/24'))] : []),
      ];
    },
  );
}
function bundle(id: number) {
  const routed = id === 78;
  const modes = id === 6 ? 'off|passive|active' : id === 46 ? 'active|passive' : 'passive|active';
  return s(
    'Negotiate both LACP members. Check the logical link and forwarding after the first physical link fails.',
    {
      local: f('Member mode', modes),
      peer: f('Peer mode', modes + '|on'),
      member: f('Fa0/2', routed ? 'switchport|no switchport' : 'access|trunk VLAN 10|trunk VLAN 10,20'),
      ...(routed ? { first: f('Fa0/1', 'switchport|no switchport'), po: f('Port-channel1 · enabled') } : {}),
    },
    (v) => {
      const lacp = v.peer !== 'on' && ![v.local, v.peer].includes('off') && [v.local, v.peer].includes('active');
      const members = [
        !routed || v.first === 'no switchport',
        v.member === (routed ? 'no switchport' : 'trunk VLAN 10,20'),
      ];
      return [false, true].map((fail) => {
        const active = members.map((m, i) => lacp && m && (!fail || i === 1));
        const count = active.filter(Boolean).length;
        return p(
          fail ? 'Fa0/1 down' : 'Channel summary',
          e(lacp, 'LACP negotiated', 'No active LACP exchange'),
          ...(routed ? [on('Po1', v.po)] : []),
          e(
            count === (fail ? 1 : 2),
            `Po1(${routed ? 'R' : 'S'}${count ? 'U' : 'D'}) · ${active.map((m, i) => 'Fa0/' + (i + 1) + (m ? '(P)' : fail && !i ? '(D)' : '(s)')).join(' ')}`,
          ),
          e(true, routed ? 'OSPF FULL · O 10.20.20.0/24' : 'VLANs 10 and 20 forwarding'),
        );
      });
    },
  );
}
function trunk(id: number) {
  const campus = id === 49,
    floor = id === 95,
    native = floor ? '1' : '99',
    vlans = campus || id === 44 ? ['10', '20', '30'] : ['10', '20'];
  return s(
    'Carry VLANs ' +
      vlans.join(', ') +
      ' across the uplink. Align untagged frames with the upstream native VLAN ' +
      native +
      (floor ? ' and keep the distribution switch as root.' : '.'),
    {
      list: f(
        'Allowed VLANs',
        campus
          ? '10,20|20,30|10,30|10,20,30'
          : id === 44
            ? '10|20|10,20|10,20,30'
            : floor
              ? '20|10|10,20'
              : '10|20|10,20',
      ),
      native: f('Local native VLAN', floor ? '99|1' : '1|99'),
      ...(floor ? { priority: f('SW-Floor1 · priority', '4096|32768') } : {}),
      ...(campus ? { l3: f('Distribution IP routing') } : {}),
    },
    (v) => [
      ...vlans.map((n) => p('VLAN ' + n, e(v.list.split(',').includes(n), 'Tagged frame forwarded', 'VLAN pruned'))),
      p('Untagged frame', matches('Native VLAN', v.native, native)),
      ...(campus
        ? [
            p(
              'Campus-Srv',
              on('IP routing', v.l3),
              e(v.list.includes('30'), '192.168.30.10 replied', 'Server VLAN missing'),
            ),
          ]
        : []),
      ...(floor
        ? [
            p(
              'VLAN 10 root',
              e(+v.priority > 8192, +v.priority > 8192 ? 'Distribution elected root' : 'SW-Floor1 wins election'),
            ),
          ]
        : []),
    ],
  );
}
export const switching: Library = {
  4: security(false),
  40: security(true),
  17: tree(false),
  45: tree(false, true),
  79: tree(true),
  6: bundle(6),
  46: bundle(46),
  78: bundle(78),
  44: trunk(44),
  49: trunk(49),
  95: trunk(95),
  81: s(
    'Keep the core as root, guard an alternate link against BPDU loss and protect an edge port. Observe the different recovery triggers.',
    Object.fromEntries(
      ['Core Fa0/1', 'Alternate', 'PC edge'].map((n, i) => [i, f(n, 'None|Root guard|Loop guard|BPDU Guard')]),
    ),
    (v) =>
      ['Superior BPDU', 'Missing BPDUs', 'BPDU on edge'].map((title, i) =>
        p(
          title,
          e(
            v[i] === ['Root guard', 'Loop guard', 'BPDU Guard'][i],
            ['Root-inconsistent', 'Loop-inconsistent', 'Err-disabled'][i],
            v[i] + ' does not enforce this safeguard',
          ),
          e(true, ['Superior BPDU expires', 'Valid BPDUs resume', 'Administrative reset'][i]),
        ),
      ),
  ),
  18: s(
    'Compare dynamic trunk negotiation with a static trunk on both ends. Finish with DTP off and native VLAN 999.',
    {
      a: f('S1 mode', 'auto|desirable|trunk'),
      b: f('S2 mode', 'auto|desirable|trunk'),
      dtp: f('DTP', 'On|Off'),
      native: f('S2 · native VLAN', '1|999'),
    },
    (v) => {
      const trunk = v.dtp === 'Off' ? v.a === 'trunk' && v.b === 'trunk' : !(v.a === 'auto' && v.b === 'auto');
      return [
        p('Tagged VLAN 10', e(trunk, 'Operational trunk', 'No shared trunk')),
        p('Untagged traffic', e(trunk, 'Native frame received', 'Trunk down'), matches('Native', v.native, '999')),
        p('DTP advertisements', e(v.dtp === 'Off', 'None', 'Frames still sent')),
      ];
    },
  ),
  7: s(
    'Park and disable spare ports. Keep the access client protected and the 802.1Q trunk carrying only user VLANs.',
    {
      spare: f('Unused ports', 'VLAN 1|VLAN 99'),
      admin: f('Unused ports · shutdown'),
      edge: f('Fa0/1', 'PortFast|PortFast + BPDU Guard|Shutdown'),
      trunk: f('Gi0/1 native', '1|999'),
      allowed: f('Allowed list', 'All|10,20'),
    },
    (v) => [
      p('Unused hosts', matches('Parking', v.spare, 'VLAN 99'), on('Shutdown', v.admin)),
      p(
        'Client port',
        e(v.edge !== 'Shutdown', 'Forwarding', 'Client disconnected'),
        e(v.edge.includes('Guard'), 'BPDU Guard active', 'BPDU accepted'),
      ),
      p('Uplink', matches('Native', v.trunk, '999'), matches('Allowed', v.allowed, '10,20')),
    ],
  ),
  80: s(
    'Receive ENG, HR and FIN from the NETWAY server at revision 7 through a transparent switch. Check domain and revision before installing the update.',
    {
      mode: f('SW-Client · VTP', 'Transparent|Client'),
      domain: f('Client domain', 'LAB|NETWAY'),
      rev: f('Client revision', '10|0|6'),
      middle: f('Transit advertisements', 'Forward|Filter'),
    },
    (v) => {
      const ad = [
        e(v.middle === 'Forward', 'Transparent hop forwarded revision 7', 'Advertisement filtered'),
        matches('Domain', v.domain, 'NETWAY'),
        e(v.mode === 'Client', 'Client listening', 'Transparent mode keeps local VLANs'),
        e(+v.rev < 7, 'Revision advanced to 7', 'Ignored older revision'),
      ];
      return [
        p('VLAN database', ...ad, e(true, '10 ENG · 20 HR · 30 FIN')),
        p('PC-Eng1 → 10.30.10.12', ...ad, e(true, 'VLAN 10 forwarded')),
      ];
    },
  ),
  38: s(
    'Accept DHCP offers only from the uplink. Limit clients to 15 packets per second and keep relay information compatible with the server.',
    {
      up: f('Uplink · trusted'),
      edge: f('Access · trusted', 'On|Off'),
      opt: f('Option 82', 'Insert|Omit'),
      server: f('Server accepts relay info'),
      rate: f('Client limit', 'Unlimited|15|5'),
    },
    (v) => [
      p(
        'Server offer',
        on('Trusted uplink', v.up),
        e(v.opt === 'Omit' || v.server === 'On', 'ACK accepted · binding learned', 'Relay information refused'),
      ),
      p('Access offer', e(v.edge === 'Off', 'Untrusted offer dropped', 'Client-side offer accepted')),
      p(
        'Client burst',
        e(v.rate === 'Unlimited' || +v.rate >= 15, '15 packets accepted', 'Valid burst dropped'),
        e(v.rate === '15', '16th packet exceeds limit', 'No limit'),
      ),
    ],
  ),
  39: s(
    'Inspect access ARP against a learned DHCP binding. Pass the known client, drop an inconsistent sender and preserve the trusted gateway path.',
    {
      binding: f('DHCP snooping binding'),
      dai: f('ARP inspection'),
      edge: f('Access trust', 'Trusted|Untrusted'),
      up: f('Gateway trust', 'Untrusted|Trusted'),
    },
    (v) => {
      const inspect = v.dai === 'On' && v.edge === 'Untrusted';
      return [
        p('Known client', e(!inspect || v.binding === 'On', 'Client forwarded', 'No binding')),
        p('Conflicting sender', e(inspect, 'Binding mismatch · drop count 1', 'Inspection bypassed')),
        p('Gateway ARP', e(v.up === 'Trusted' || v.dai === 'Off', 'Gateway forwarded', 'No dynamic gateway binding')),
      ];
    },
  ),
};
