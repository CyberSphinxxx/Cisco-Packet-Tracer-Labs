import type { Activity, Project } from '../../lib/sandbox/model';
import type { Check } from '../../lib/sandbox/activities';
import { button, el, make } from './dom';

function hint(parent: HTMLElement, title: string, text: string) {
  const details = make('details');
  details.append(make('summary', title), make('pre', text));
  parent.append(details);
}

export function back() {
  el('tasks').hidden = false;
  el('results').hidden = true;
  el('back').hidden = true;
}

export function guide(a: Activity, p: Project, answer: (correct: boolean) => void) {
  const root = el('tasks');
  root.replaceChildren();
  back();
  el('guide-title').textContent = p.lesson ? 'Lab tasks' : 'Free practice';
  el('check').hidden = !p.lesson;
  if (!p.lesson) {
    root.append(
      make('p', 'Add a switch and two PCs. Choose Cables to connect each PC to a different switch port.'),
      make(
        'p',
        'Select each PC and use Settings to give it a unique address in the same subnet, such as 192.168.1.1 and 192.168.1.2 with mask 255.255.255.0. Send a ping and follow the trace.',
      ),
      make(
        'p',
        'Add a two-port router to connect different subnets. Use New to restart or Switch lab for guided practice. This version supports up to 32 devices on loop-free networks.',
      ),
    );
    return;
  }
  const list = make('ol');
  const task = (heading: string, body: string) => {
    const li = make('li');
    li.append(make('h3', heading), make('p', body));
    list.append(li);
    return li;
  };
  if (a.kind === 'network') return;
  if (a.kind !== 'access-vlans') {
    if (a.kind === 'discovery') {
      const cdp = a.protocol === 'cdp';
      const first = task(
        'Map the cables',
        'Select ' +
          (cdp ? 'S1' : 'R1-Core') +
          ' and use the CLI. Record each local port and the remote port ID. Compare the view from the other end.',
      );
      hint(
        first,
        'Discovery commands',
        'enable\nshow cdp\nshow cdp neighbors\nshow cdp neighbors detail\nshow cdp interface',
      );
      const plan = task(
        'Compare your map',
        'Use the addressing plan and links in the full guide to check your diagram. The sandbox reports simulated platforms.',
      );
      hint(plan, 'Addresses', a.nodes.map((n) => [n.name, n.ip, n.other].filter(Boolean).join(' · ')).join('\n'));
      if (cdp) {
        const harden = task(
          'Protect the edge',
          'On S2 inspect S1 and disable CDP only on the PC-facing port. Check that S1 remains visible.',
        );
        hint(
          harden,
          'S2 commands',
          'enable\nshow cdp entry S1\nconfigure terminal\ninterface Fa0/10\nno cdp enable\nend\nshow cdp interface Fa0/10',
        );
        const age = task(
          'Age one neighbor',
          'Disable CDP globally on S3. Inspect S1, advance 60 seconds three times and inspect again. Restore CDP on S3 and verify its return.',
        );
        hint(age, 'S3 commands', 'enable\nconfigure terminal\nno cdp run\nend\n\nconfigure terminal\ncdp run\nend');
      } else {
        const change = task(
          'Migrate to LLDP',
          'On each device enable LLDP and turn off CDP. Compare the LLDP details and check both ends of every link.',
        );
        hint(
          change,
          'Migration commands',
          'enable\nconfigure terminal\nlldp run\nno cdp run\nend\nshow lldp neighbors\nshow lldp neighbors detail',
        );
      }
    } else if (a.kind === 'static-routing') {
      const first = task(
        'Map the route',
        'Use ipconfig on the PCs. Select a router and run enable, show ip interface brief and show ip route. Compare active routes with show running-config.',
      );
      hint(
        first,
        'Addressing plan',
        [
          ...a.routers.flatMap((r) =>
            r.ports.flatMap((port, i) =>
              port
                ? [r.name + ' Gi' + (a.exercise === 'trace' ? '0/' : '0/0/') + i + ' · ' + port.ip + ' ' + port.mask]
                : [],
            ),
          ),
          ...a.hosts.map((h) => h.name + ' · ' + h.ip + ' via ' + h.gateway),
        ].join('\n'),
      );
      if (a.exercise === 'trace') {
        const compare = task(
          'Trace the failure',
          'From PC-Src run tracert 192.168.30.10. Compare a ping from R1 using the transit source with a ping from its LAN address. A star means no reply returned for that TTL.',
        );
        hint(
          compare,
          'Choose a source on R1',
          'ping 192.168.30.10 source 10.1.12.1\nping 192.168.30.10 source 192.168.10.1',
        );
        const fix = task(
          'Repair the return route',
          'Identify the router missing the source LAN. Restore its route, repeat the trace and confirm that all four hops reply.',
        );
        hint(
          fix,
          'R3 commands',
          'enable\nconfigure terminal\nip route 192.168.10.0 255.255.255.0 10.1.23.1\nend\nshow ip route static',
        );
      } else {
        const branch = task(
          'Repair Branch 1',
          'Set the PC gateway in Settings. Remove the unreachable default next hop on R-BR1 and point it at HQ.',
        );
        hint(
          branch,
          'R-BR1 commands',
          'enable\nconfigure terminal\nno ip route 0.0.0.0 0.0.0.0 172.16.12.5\nip route 0.0.0.0 0.0.0.0 172.16.12.1\nend',
        );
        const hq = task(
          'Restore Branch 2',
          'Inspect the missing branch LAN on R-HQ and add the specific route. Test both PCs against 10.10.0.10, then test inter-branch traffic.',
        );
        hint(
          hq,
          'R-HQ commands',
          'enable\nconfigure terminal\nip route 10.30.0.0 255.255.255.0 172.16.13.2\nend\nshow ip route static',
        );
      }
    } else if (a.kind === 'ios-console') {
      task(
        'Open the console',
        'Select ' +
          a.admin.name +
          ' and open the serial terminal. The blue RS-232 cable carries commands. Use ? for help and try en followed by Tab.',
      );
      const identity = task(
        'Name and protect the switch',
        'Enter enable and configure terminal. Set the hostname to ' +
          a.switch.name +
          '. Use only the training values below. The sandbox simulates password masking.',
      );
      hint(
        identity,
        'Training commands',
        `hostname ${a.switch.name}
enable secret class
line console 0
 password cisco
 login
 logging synchronous
 exit
line vty 0 15
 password cisco
 login
 exit
banner motd # Authorized Access Only! #
service password-encryption`,
      );
      const mgmt = task(
        'Enable management',
        'Connect ' +
          a.admin.name +
          ' to Fa0/' +
          a.admin.port +
          ' by Ethernet. Use ' +
          a.admin.ip +
          ' for the PC, ' +
          a.switch.ip +
          ' for VLAN 1 and ' +
          a.gateway +
          ' for both gateways. Use mask ' +
          a.mask +
          '.',
      );
      hint(
        mgmt,
        'Management and save',
        `interface vlan 1
 ip address ${a.switch.ip} ${a.mask}
 no shutdown
 exit
ip default-gateway ${a.gateway}
end
copy running-config startup-config`,
      );
      const verify = task(
        'Reload and sign in',
        'Accept the filename with Enter. Compare the saved and running settings. Reload, confirm with Enter, then press Enter again. Use cisco at the console and class after enable. Ping the switch from the PC.',
      );
      hint(verify, 'Verification commands', 'show running-config\nshow startup-config\nreload');
    } else {
      const local = a.lans[0];
      const [host, peer] = local.hosts;
      const first = task(
        'Inspect the LAN',
        'Select a device, then CLI. On ' +
          host.name +
          ' run ipconfig and arp -a. Use enable to get the # prompt on a switch or router.',
      );
      hint(
        first,
        'Wiring and addresses',
        a.lans
          .map((l, i) =>
            [
              a.router.name +
                (a.kind === 'link-diagnostics' ? ' Gi0/' : ' Gi0/0/') +
                i +
                ' · ' +
                l.gateway +
                ' ↔ ' +
                l.switch.name +
                ' Gi0/1',
              ...(l.switch.ip ? [l.switch.name + ' VLAN 1 · ' + l.switch.ip + ' via ' + l.gateway] : []),
              ...l.hosts.map((h) => h.name + ' · ' + h.ip + ' ↔ ' + l.switch.name + ' Fa0/' + h.port),
            ].join('\n'),
          )
          .join('\n') +
          '\nMask ' +
          a.mask,
      );
      if (a.kind === 'link-diagnostics') {
        const access = task(
          'Inspect the access link',
          'On SW-Access compare the line protocol with the desired 100 Mb/s full duplex. A slow link can still deliver a ping.',
        );
        hint(
          access,
          'Inspect and adjust Fa0/1',
          'enable\nshow interfaces FastEthernet0/1\nconfigure terminal\ninterface Fa0/1\nspeed 100\nduplex full\nend\nshow interfaces Fa0/1',
        );
        const remote = task(
          'Isolate the outage',
          'Ping ' +
            local.gateway +
            ' and ' +
            a.lans[1].hosts[0].ip +
            ' from PC-A. On R1 compare both interface states and the connected routes.',
        );
        hint(
          remote,
          'Inspect and enable the second interface',
          'enable\nshow ip interface brief\nshow ip route\nconfigure terminal\ninterface Gi0/1\nno shutdown\nend\nshow ip interface brief',
        );
        task(
          'Check both directions',
          'Repeat the remote ping and send a reply test from PC-B to ' +
            host.ip +
            '. Compare the packet trace with the local ping.',
        );
      } else if (a.kind === 'mac-learning') {
        const baseline = task(
          'Learn the first pair',
          'On S1 inspect the empty MAC table. Ping ' +
            peer.ip +
            ' from PC-A. Step through ARP in Trace, then compare arp -a and the switch table.',
        );
        hint(baseline, 'Switch commands', 'enable\nshow mac address-table dynamic');
        task(
          'Learn the uplink',
          'From ' +
            host.name +
            ' ping ' +
            local.gateway +
            '. Ping ' +
            host.ip +
            ' from ' +
            local.hosts[2].name +
            '. Verify all four ports on ' +
            local.switch.name +
            '. From ' +
            host.name +
            ' ping ' +
            a.unused +
            ' and check that arp -a has no entry for it.',
        );
        const clear = task(
          'Compare forwarding',
          'Ping B from A, clear only the switch MAC table and repeat the ping. Step through Trace. Which ports see the first unknown unicast and the next known one?',
        );
        hint(clear, 'Clear on S1', 'clear mac address-table dynamic\nshow mac address-table dynamic');
        task(
          'Age the table',
          'With entries learned, choose Advance 5 min. Inspect the switch again. Check the surviving PC cache with arp -a, then clear it with arp -d.',
        );
      } else {
        const remote = a.lans[1].hosts[0];
        task(
          'Find the fault',
          `From ${host.name}, ping ${peer.ip}, then ${remote.ip}. Compare ipconfig with the router interfaces. Repair the missing setting in the PC’s Settings.`,
        );
        task(
          'Follow the return path',
          `Ping ${local.gateway} and ${remote.ip}. Check arp -a. Which MAC address does the PC use for a remote ping? Compare TTL for local and routed replies.`,
        );
        task(
          'Try a wrong gateway',
          `Set the gateway to ${a.wrong}. Repeat both pings. Inspect the ARP request in Trace, then restore the correct address.`,
        );
        const down = task(
          'Isolate a router outage',
          'Shut down the LAN 1 router interface, repeat both pings and inspect the routes. Use no shutdown to repair it and test again.',
        );
        hint(
          down,
          'Commands on ' + a.router.name,
          'enable\nshow ip interface brief\nshow ip route\nconfigure terminal\ninterface Gi0/0/0\nshutdown\ndo show ip interface brief\ndo show ip route',
        );
      }
    }
    root.append(list);
    return;
  }
  const first = task(
    'Check the PCs',
    'Use Cables to add any missing links. Select each PC to check or set its address. Ping a peer and watch the first ARP broadcast in Trace.',
  );
  hint(
    first,
    'Wiring and addresses',
    a.groups
      .flatMap((g) => g.hosts)
      .map((h) => `${h.name} · Fa0/${h.port}\n${h.ip}`)
      .join('\n') +
      '\nMask ' +
      a.mask,
  );
  const v = task('Configure the switch', 'Create the named VLANs. Set each range to access mode and assign its VLAN.');
  const plan = make('div', undefined, 'plan');
  for (const g of a.groups) {
    const row = make('div');
    row.append(make('b', g.vlan + ' · ' + g.name), make('span', `Fa0/${g.first}–${g.last}`));
    plan.append(row);
  }
  v.append(plan);
  const g = a.groups[0];
  hint(
    v,
    'CLI example for the first group',
    `enable
configure terminal
vlan ${g.vlan}
 name ${g.name}
 exit
interface range Fa0/${g.first} - ${g.last}
 switchport mode access
 switchport access vlan ${g.vlan}
 no shutdown
 exit`,
  );
  const m = a.management;
  const management = task(
    'Set up management',
    `Create VLAN ${m.vlan} (${m.name}). Set its interface to ${m.ip} with mask ${a.mask} and enable it.`,
  );
  hint(
    management,
    'Management commands',
    `vlan ${m.vlan}
 name ${m.name}
 exit
interface vlan ${m.vlan}
 ip address ${m.ip} ${a.mask}
 no shutdown
 end`,
  );
  const last = task(
    'Verify and save',
    'Ping within and across groups. A missing gateway can also block a ping. Use Trace to check who receives the ARP broadcast, then verify the ports and save.',
  );
  hint(
    last,
    'Verification commands',
    `show vlan brief
show interfaces Fa0/${g.hosts[0].port} switchport
copy running-config startup-config`,
  );
  last.querySelector('details')?.append(make('p', 'Press Enter to accept the filename.'));
  root.append(list);
  const quiz = make('div', undefined, 'review');
  quiz.append(
    make('strong', 'Predict the broadcast'),
    make('p', `After setup, which other PC should receive an ARP broadcast from ${g.hosts[0].name}?`),
  );
  const msg = make('p');
  msg.setAttribute('role', 'status');
  for (const h of [a.groups[1].hosts[0], g.hosts[1]]) {
    quiz.append(
      button(h.name, () => {
        const ok = h === g.hosts[1];
        msg.textContent = ok
          ? 'Correct. Broadcasts stay inside the source VLAN.'
          : 'Try again. Check the VLAN of the sender.';
        answer(ok);
      }),
    );
  }
  if (p.evidence.prediction) msg.textContent = 'Correct. Broadcasts stay inside the source VLAN.';
  quiz.append(msg);
  root.append(quiz);
}

export function results(a: Activity, p: Project, checks: Check[]) {
  const root = el('results');
  el('tasks').hidden = true;
  root.hidden = el('back').hidden = false;
  el('back').onclick = back;
  const score = checks.filter((c) => c.pass).length;
  root.replaceChildren(make('h3', `${score} of ${checks.length} network checks passed`));
  for (const item of checks) {
    const part = make('section');
    part.append(
      make('b', (item.pass ? '✓ ' : 'Review · ') + item.title, item.pass ? 'passed' : ''),
      make('p', item.detail),
    );
    root.append(part);
  }
  if (a.kind === 'network') {
    root.focus();
    return;
  }
  const practice = make('section');
  practice.append(make('h3', 'Practice skills'));
  const saw = (...events: typeof p.evidence.observed) => events.every((e) => p.evidence.observed.includes(e));
  const steps: [boolean, string][] =
    a.kind === 'discovery'
      ? [
          [saw('read-cdp'), 'Inspect initial CDP neighbors'],
          [saw('read-detail'), 'Read detailed neighbor information'],
        ]
      : a.kind === 'static-routing'
        ? [
            [saw('inspect-route'), 'Inspect active routes'],
            [saw('traced'), 'Trace a remote PC'],
            ...(a.exercise === 'trace'
              ? [[saw('source-ping'), 'Choose a router ping source'] as [boolean, string]]
              : []),
          ]
        : a.kind === 'ios-console'
          ? [
              [saw('help'), 'Use ? for context help'],
              [saw('completion'), 'Complete a command with Tab'],
            ]
          : a.kind === 'gateway'
            ? [
                [
                  saw('local', 'missing', 'inspect-ip'),
                  'Compare local and remote pings with no gateway and inspect ipconfig',
                ],
                [saw('gateway', 'routed', 'read-arp'), 'Test the gateway and remote PC, then inspect ARP'],
                [saw('wrong'), 'Test a remote ping with the wrong gateway'],
                [
                  saw('down', 'inspect-route', 'inspect-interfaces'),
                  'Test the outage and inspect router interfaces and routes',
                ],
              ]
            : a.kind === 'link-diagnostics'
              ? [
                  [saw('inspect-physical'), 'Inspect a switch interface'],
                  [saw('inspect-interfaces'), 'Inspect the router interfaces'],
                ]
              : a.kind === 'mac-learning'
                ? [
                    [saw('unknown', 'known'), 'Compare unknown and known unicast in Trace'],
                    [saw('age', 'clear-arp'), 'Compare MAC aging with a manual ARP clear'],
                  ]
                : [
                    [a.groups.every((g) => p.evidence.ranges.includes(g.vlan)), 'Use interface ranges for each group'],
                    [
                      p.evidence.inspectedVlans && p.evidence.inspectedPorts,
                      'Inspect VLANs and switchports in the CLI',
                    ],
                    [p.evidence.prediction, 'Predict the broadcast in Lab tasks'],
                  ];
  for (const [ok, title] of steps) practice.append(make('p', (ok ? 'Done · ' : 'Try · ') + title));
  root.append(practice);
  root.focus();
}
