import {
  type Activity,
  type Project,
  type PC,
  type RoutedActivity,
  type Observation,
  clearTables,
  neighbor,
  physicalLink,
  up,
  deviceName,
  mark,
} from './model';
import { ping, type Probe, advance, traceRoute } from './ethernet';
import { installed } from './routes';
import { discoveryChecks } from './discovery';
import { networkChecks } from './networks/checks';

export interface Check {
  title: string;
  pass: boolean;
  detail: string;
}

// Every run gets fresh caches. A dropped ping alone never proves VLAN isolation.
export function checkActivity(project: Project, a: Activity): Check[] {
  const p = structuredClone(project);
  if (a.kind === 'network') return networkChecks(p, a.id);
  if (a.kind === 'static-routing') {
    const hosts = a.hosts.map((h) => p.devices.find((d): d is PC => d.type === 'pc' && d.name === h.name));
    const equipment = a.routers.map((r) => p.devices.find((d) => d.type === 'router' && deviceName(d) === r.name));
    const nodes = [...equipment, ...hosts];
    const correct =
      a.cables.every((link) => {
        const left = nodes[link.a.device - 1],
          right = nodes[link.b.device - 1];
        if (!left || !right) return false;
        const end = { device: left.id, port: link.a.port },
          peer = neighbor(p, end);
        return !!peer && peer.device === right.id && peer.port === link.b.port && up(p, end);
      }) &&
      a.routers.every((plan, i) => {
        const d = equipment[i];
        return (
          d?.type === 'router' &&
          plan.ports.every(
            (port, j) => !port || (d.running.ports[j]?.ip === port.ip && d.running.ports[j].mask === port.mask),
          )
        );
      });
    const results = [
      check(
        'Links and router addresses',
        correct,
        'Every link is up.',
        'Compare cables, interfaces and masks with the guide.',
      ),
      check(
        'Host addressing',
        a.hosts.every(
          (h, i) =>
            hosts[i]?.address.ip === h.ip &&
            hosts[i]?.address.gateway === h.gateway &&
            hosts[i]?.address.mask === a.mask,
        ),
        'All hosts have a local gateway.',
        'Compare ipconfig with the LAN gateway on each router.',
      ),
    ];
    for (const [i, h] of a.hosts.entries())
      for (const [j, peer] of a.hosts.entries()) {
        if (i >= j) continue;
        const pair = [
          [i, j],
          [j, i],
        ].every(([from, to]) => {
          const src = hosts[from];
          clearTables(p);
          return !!src && ping(p, src.id, a.hosts[to].ip, 1).replies === 1;
        });
        results.push(
          check(
            h.name + ' ↔ ' + peer.name,
            pair,
            'Both hosts received replies.',
            'Inspect the route in each direction and test both gateways.',
          ),
        );
      }
    if (a.exercise === 'trace') {
      const trace = hosts[0] ? traceRoute(p, hosts[0].id, a.hosts[1].ip) : [];
      results.push(
        check(
          'TTL probes',
          trace.length === 4 && trace[3] === a.hosts[1].ip && !trace.includes('*'),
          trace.join(' → '),
          'A missing hop can mean the reply has no route back.',
        ),
      );
    } else {
      const defaults = equipment
        .slice(1)
        .every(
          (d, i) =>
            d?.type === 'router' &&
            installed(p, d).some((x) => x.route.mask === '0.0.0.0' && x.route.via === a.routers[0].ports[i + 1]?.ip),
        );
      results.push(
        check(
          'Spoke defaults',
          defaults,
          'Both defaults point to HQ.',
          'Check the next hop for 0.0.0.0/0 on both branches.',
        ),
      );
    }
    return results;
  }
  if (a.kind === 'discovery') return discoveryChecks(p, a);
  if (a.kind === 'ios-console') return checkConsole(p, a);
  if (a.kind !== 'access-vlans') return checkLANs(p, a);
  const checks: Check[] = [];
  const add = (title: string, problems: string[], success: string) =>
    checks.push({ title, pass: !problems.length, detail: problems.join(' ') || success });
  const switches = p.devices.filter((d) => d.type === 'switch');
  const sw = switches[0];
  if (switches.length !== 1 || !sw) {
    return [{ title: 'Topology', pass: false, detail: 'Use exactly one access switch for this exercise.' }];
  }
  const hosts = a.groups.flatMap((g) => g.hosts);
  const problems: string[] = [];
  if (p.devices.length !== hosts.length + 1) problems.push('Use only the assigned PCs and switch.');
  if (sw.running.name !== a.switchName) problems.push('Check the switch hostname.');
  const find = (name: string) => p.devices.find((d): d is PC => d.type === 'pc' && d.name === name);
  for (const h of hosts) {
    const d = find(h.name);
    const end = { device: sw.id, port: h.port - 1 };
    if (!d || neighbor(p, end)?.device !== d.id || !up(p, end))
      problems.push(h.name + ' needs a live link on Fa0/' + h.port + '.');
    if (d && (d.address.ip !== h.ip || d.address.mask !== a.mask)) problems.push('Check ' + h.name + ' addressing.');
  }
  add('Wiring and addressing', problems, 'All assigned hosts are connected and addressed.');
  const mgmt = a.management;
  add(
    'VLAN database',
    [...a.groups, mgmt]
      .filter((g) => !sw.vlans.some((v) => v.id === g.vlan && v.name === g.name))
      .map((g) => `Check the ID and name of VLAN ${g.vlan}.`),
    'All required VLANs are named correctly.',
  );
  const wrong: string[] = [];
  sw.running.ports.forEach((port, i) => {
    const group = a.groups.find((g) => g.first <= i + 1 && i + 1 <= g.last);
    if (port.vlan !== (group?.vlan ?? 1) || (group && (!port.explicit || port.down)))
      wrong.push(i < 24 ? 'Fa0/' + (i + 1) : 'Gi0/' + (i - 23));
  });
  add(
    'Access ports',
    wrong.length ? ['Review mode, VLAN and state on ' + wrong.join(', ') + '.'] : [],
    'All ranges and unused ports match the plan.',
  );
  const configured = sw.running.svis.some(
    (s) => s.vlan === mgmt.vlan && !s.down && s.ip === mgmt.ip && s.mask === a.mask,
  );
  add(
    'Management interface',
    configured ? [] : ['Check the SVI address, mask and administrative state.'],
    'Configured and enabled. Line protocol needs an active member.',
  );
  const failed = new Set<string>(),
    leaks = new Set<string>();
  for (const group of a.groups) {
    for (const h of group.hosts) {
      const d = find(h.name);
      const peer = group.hosts.find((other) => other.name !== h.name)!;
      if (!d) {
        failed.add('Missing ' + h.name);
        leaks.add('Missing ' + h.name);
        continue;
      }
      clearTables(p);
      const result = ping(p, d.id, peer.ip, 1);
      if (
        !result.replies ||
        !result.hops.some((hop) => hop.frame.protocol === 'Echo reply' && hop.frame.from === find(peer.name)?.id)
      )
        failed.add(h.name + ' → ' + peer.name);
      const actual = result.hops
        .filter((hop) => hop.frame.protocol === 'ARP request')
        .map((hop) => p.devices.find((node) => node.id === hop.to.device)!)
        .filter((node) => node.type === 'pc')
        .map(deviceName)
        .sort();
      const expected = group.hosts
        .filter((other) => other !== h)
        .map((other) => other.name)
        .sort();
      if (actual.join() !== expected.join()) leaks.add(h.name + ' reached ' + (actual.join(', ') || 'no peers') + '.');
    }
  }
  add('Local pings', [...failed], 'Every PC received an echo reply from its group.');
  add('Broadcast isolation', [...leaks], 'Each ARP broadcast reached only the intended peers.');
  add(
    'Save on the switch',
    JSON.stringify(sw.running) === JSON.stringify(sw.startup)
      ? []
      : ['Copy the current settings to startup configuration.'],
    'Running and startup settings match.',
  );
  return checks;
}

// Record only observations made by a student. Automatic checks run on a copy
// and must never unlock skill tasks or warm the student's caches.
export function observePing(p: Project, a: Activity, id: number, target: string, probe: Probe) {
  if (a.kind !== 'mac-learning' && a.kind !== 'gateway') return;
  const first = a.lans[0];
  const [host, b, c] = first.hosts;
  const source = p.devices.find((d) => d.id === id);
  if (source?.type !== 'pc') return;
  const fromA = source.name === host.name;
  const reached = probe.replies === probe.sent;
  if (fromA && target === b.ip && reached) mark(p, 'local');
  if (fromA && target === first.gateway && reached && probe.ttl === 255) mark(p, 'gateway');
  if (a.kind === 'mac-learning') {
    const sw = p.devices.find((d) => d.type === 'switch' && d.running.name === first.switch.name);
    if (!sw) return;
    const entries = p.mac.filter((e) => e.device === sw.id && e.vlan === 1);
    if (
      [...first.hosts.map((h) => h.port - 1), 24].every((port) =>
        entries.some((e) => e.port === port && neighbor(p, { device: sw.id, port })?.device === e.source),
      )
    )
      mark(p, 'four-learned');
    if (source.name === c.name && target === host.ip && reached) mark(p, 'third');
    if (
      fromA &&
      target === a.unused &&
      !probe.replies &&
      !p.arp.some((e) => e.device === id && e.ip === target) &&
      probe.hops.some((h) => h.frame.protocol === 'ARP request' && h.to.device === sw.id && h.frame.targetIP === target)
    )
      mark(p, 'timeout');
    if (reached && entries.length >= 2 && p.evidence.observed.includes('clear-mac')) mark(p, 'relearned');
    if (reached && fromA && target === b.ip) {
      for (const h of probe.hops.filter((h) => h.to.device === sw.id && h.frame.protocol === 'Echo request')) {
        if (h.forwarding === 'unknown unicast') mark(p, 'unknown');
        if (h.forwarding === 'known unicast') mark(p, 'known');
      }
    }
  } else if (fromA && target === a.lans[1].hosts[0].ip) {
    const r = p.devices.find((d) => d.type === 'router' && d.running.name === a.router.name);
    if (reached && probe.ttl === 127) mark(p, 'routed');
    if (!probe.replies) {
      if (!source.address.gateway && probe.hops.length === 0 && source.address.ip === host.ip) mark(p, 'missing');
      if (
        source.address.gateway === a.wrong &&
        probe.hops.some((h) => h.frame.protocol === 'ARP request' && h.frame.targetIP === a.wrong)
      )
        mark(p, 'wrong');
      if (
        source.address.gateway === first.gateway &&
        r?.type === 'router' &&
        r.running.ports[0].down &&
        probe.hops.length
      )
        mark(p, 'down');
    }
  }
}
export function ageSwitchTables(p: Project) {
  const count = p.mac.length;
  advance(p, 300000);
  if (count && !p.mac.length) mark(p, 'age');
  return count - p.mac.length;
}

const check = (title: string, pass: boolean, success: string, fix: string): Check => ({
  title,
  pass,
  detail: pass ? success : fix,
});
function seen(p: Project, ...events: Observation[]) {
  return events.every((e) => p.evidence.observed.includes(e));
}
function checkConsole(p: Project, a: Extract<Activity, { kind: 'ios-console' }>): Check[] {
  const pc = p.devices.find((d) => d.type === 'pc' && d.name === a.admin.name);
  const sw = p.devices.find((d) => d.type === 'switch');
  if (!sw || pc?.type !== 'pc') return [check('Topology', false, '', 'Restore the switch and ' + a.admin.name + '.')];
  const cfg = sw.running;
  const admin = cfg.admin;
  clearTables(p);
  const connected = neighbor(p, { device: pc.id, port: 0 })?.port === a.admin.port - 1;
  return [
    check(
      'Console session',
      p.devices.length === 2 && p.serial.some((c) => c.pc === pc.id && c.sw === sw.id) && seen(p, 'serial'),
      'Console connected and opened.',
      'Connect the serial cable, then open Terminal from the PC.',
    ),
    check(
      'Hostname and banner',
      cfg.name === a.switch.name &&
        !!admin?.banner &&
        /authori[sz]ed|warning|private|restricted|prohibited/i.test(admin.banner),
      'The switch identifies itself and displays an access warning.',
      'Check hostname and set an access warning with banner motd.',
    ),
    check(
      'Privileged access',
      !!admin?.secret && admin.encryption,
      'Enable secret and password masking are on.',
      'Set the training secret and enable service password-encryption.',
    ),
    check(
      'Console and VTY lines',
      !!admin?.console.login &&
        admin.console.password &&
        admin.console.synchronous &&
        admin.vty.login &&
        admin.vty.password,
      'Both lines require login. Console logging is synchronous.',
      'Check passwords, login and logging synchronous on the console, plus VTY 0–15 login.',
    ),
    check(
      'Management network',
      connected &&
        cfg.gateway === a.gateway &&
        pc.address.ip === a.admin.ip &&
        pc.address.mask === a.mask &&
        pc.address.gateway === a.gateway &&
        cfg.svis.some((s) => s.vlan === 1 && s.ip === a.switch.ip && s.mask === a.mask && !s.down) &&
        ping(p, pc.id, a.switch.ip, 1).replies === 1,
      'The PC reached the management interface over Ethernet.',
      'Check the separate Ethernet link, PC, VLAN 1 address and both gateway settings.',
    ),
    check(
      'Startup settings',
      !!sw.startup && JSON.stringify(cfg) === JSON.stringify(sw.startup),
      'The saved settings match the running configuration.',
      'Copy running-config to startup-config and accept the filename.',
    ),
    check(
      'Reload and sign in',
      seen(p, 'reboot', 'login', 'enable'),
      'Both prompts were passed after a reload.',
      'Reload after saving, press Enter, sign in, then use enable.',
    ),
  ];
}
function checkLANs(p: Project, a: RoutedActivity): Check[] {
  const r = p.devices.find((d) => d.type === 'router' && d.running.name === a.router.name);
  const pc = (name: string) => p.devices.find((d): d is PC => d.type === 'pc' && d.name === name);
  const first = a.lans[0];
  const [h, peer] = first.hosts;
  const source = pc(h.name);
  if (!source || r?.type !== 'router')
    return [check('Topology', false, '', 'Restore ' + h.name + ' and ' + a.router.name + '.')];
  const wired =
    p.devices.length === 1 + a.lans.reduce((n, l) => n + 1 + l.hosts.length, 0) &&
    a.lans.every((l, i) => {
      const sw = p.devices.find((d) => d.type === 'switch' && d.running.name === l.switch.name);
      if (sw?.type !== 'switch') return false;
      if (
        l.switch.ip &&
        (sw.running.gateway !== l.gateway ||
          !sw.running.svis.some((s) => s.vlan === 1 && !s.down && s.ip === l.switch.ip && s.mask === a.mask))
      )
        return false;
      const uplink = neighbor(p, { device: sw.id, port: 24 });
      return (
        uplink?.device === r.id &&
        uplink.port === i &&
        l.hosts.every((host) => {
          const node = pc(host.name);
          return (
            !!node &&
            neighbor(p, { device: sw.id, port: host.port - 1 })?.device === node.id &&
            node.address.ip === host.ip &&
            node.address.mask === a.mask &&
            ((a.kind === 'gateway' && host === h) || node.address.gateway === l.gateway)
          );
        })
      );
    });
  const active = a.lans.every(
    (l, i) =>
      r.running.ports[i].ip === l.gateway && r.running.ports[i].mask === a.mask && up(p, { device: r.id, port: i }),
  );
  if (a.kind === 'link-diagnostics') {
    const access = neighbor(p, { device: source.id, port: 0 });
    const link = access && physicalLink(p, access);
    const remote = a.lans[1].hosts[0];
    const destination = pc(remote.name);
    clearTables(p);
    const local = ping(p, source.id, first.gateway, 1);
    clearTables(p);
    const forward = ping(p, source.id, remote.ip, 1);
    clearTables(p);
    const reverse = destination && ping(p, destination.id, h.ip, 1);
    return [
      check(
        'Cabling and addresses',
        wired,
        'The assigned ports and addresses match.',
        'Check the topology and PC gateways.',
      ),
      check(
        'Access port',
        !!access && up(p, access) && link?.rate === 100 && link.duplex === 'full' && !link.mismatch,
        '100 Mb/s full duplex.',
        'Check the operational speed and duplex on the PC-facing port.',
      ),
      check(
        'Local gateway',
        local.replies === 1,
        'PC-A can reach its own gateway.',
        'Trace a local ping before testing the remote LAN.',
      ),
      check(
        'Routed interfaces',
        active,
        'Both router interfaces are up/up.',
        'Inspect both interfaces and their administrative state.',
      ),
      check(
        'End to end',
        forward.replies === 1 && reverse?.replies === 1,
        'Both PCs can initiate a ping.',
        'Test both directions through R1.',
      ),
    ];
  }
  clearTables(p);
  const local = ping(p, source.id, peer.ip, 1);
  const gw = ping(p, source.id, first.gateway, 1);
  const checks = [
    check(
      'Wiring and addressing',
      wired,
      'The PCs and uplinks match the port plan.',
      'Check PC and switch addresses, masks, cabling and uplinks against the plan.',
    ),
    check(
      'Local delivery',
      local.replies === 1 && local.ttl === 128,
      'The local peer answered without a router hop.',
      'Check the local switch ports, VLAN and PC settings.',
    ),
    check(
      'Router interfaces',
      active && gw.replies === 1 && gw.ttl === 255,
      'The gateway answered and the required interfaces are up.',
      'Inspect the gateway address, cable and interface state.',
    ),
  ];
  if (a.kind === 'gateway') {
    const remote = a.lans[1].hosts[0];
    clearTables(p);
    const routed = ping(p, source.id, remote.ip, 1);
    const arp = p.arp.filter((e) => e.device === source.id);
    const returnPC = pc(remote.name);
    clearTables(p);
    const reverse = returnPC && ping(p, returnPC.id, h.ip, 1);
    checks.push(
      check(
        'Default gateway',
        source.address.gateway === first.gateway,
        'PC1 uses the local router.',
        'Compare ipconfig with the LAN 1 router address.',
      ),
      check(
        'Round trip',
        routed.replies === 1 && routed.ttl === 127 && reverse?.replies === 1 && reverse.ttl === 127,
        'Both subnets can initiate a ping. Reply TTL is 127.',
        'Test both directions. Check the remote gateway and both router interfaces.',
      ),
      check(
        'Next hop',
        routed.replies === 1 && arp.length === 1 && arp[0].ip === first.gateway && arp[0].source === r.id,
        'A fresh remote ping resolves only the local gateway.',
        'Inspect ARP after pinging the remote PC.',
      ),
    );
  } else {
    const c = pc(first.hosts[2].name);
    const noHost = ping(p, source.id, a.unused, 1);
    checks.push(
      check(
        'Third PC',
        !!c && ping(p, c.id, h.ip, 1).replies === 1,
        'PC-C can reach PC-A.',
        'Check the third PC and its switch port.',
      ),
      check(
        'Cold and warm tables',
        seen(p, 'empty-arp', 'empty-mac', 'read-arp', 'read-mac'),
        'You inspected empty and populated tables.',
        'Inspect both tables before and after traffic. Clear tables if needed.',
      ),
      check(
        'Learn all four ports',
        seen(p, 'local', 'gateway', 'third', 'four-learned'),
        'The switch learned the three PCs and router.',
        'Ping B and R1 from A, then ping A from C before clearing anything.',
      ),
      check(
        'Unanswered ARP',
        seen(p, 'timeout') && !noHost.replies && !p.arp.some((e) => e.ip === a.unused),
        'The unused address did not enter the cache.',
        'Ping ' + a.unused + ' from PC-A and check arp -a.',
      ),
      check(
        'Clear and relearn',
        seen(p, 'clear-mac', 'relearned', 'unknown', 'known'),
        'The switch flooded unknown unicast and then used the learned port.',
        'Ping B from A, clear only the switch table, then repeat that ping with ARP still cached.',
      ),
      check(
        'Age and clear',
        seen(p, 'age', 'clear-arp'),
        'You aged MAC entries and cleared a populated PC cache.',
        'Advance time with a populated MAC table, then use arp -d on a PC with entries.',
      ),
    );
  }
  return checks;
}
