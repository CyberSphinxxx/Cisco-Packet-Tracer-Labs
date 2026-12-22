import { phoneAction } from './applications';
import { wireless } from './wireless';
import { deviceName, getDevice, type Project, type Device } from '../model';
import { type Probe, probe, event } from '../workshops/core';
import { workshops } from '../workshops/catalog';
import { converge, lookup } from './routing';
import { spanningTree } from './fabric';
import { lab, idOf, machine } from './shared';
import { clientCommand, management, exchange, transfer } from './services';
import { acceptDhcp, renewLease } from './dhcp';
import { networkPing } from '../networks/forward';
import { POLICY_DENIAL } from '../networks/policy';

function evidence(p: Project, ref: Project) {
  const changes: string[] = [],
    observations: string[] = [];
  const { n, lesson } = lab(p);
  const nodes = ref.devices.filter((d) => d.type !== 'pc');
  const name = (d: Device) => deviceName(d);
  for (const six of [false, true]) {
    const wanted = converge(ref, six),
      current = converge(p, six);
    const family = six ? 'IPv6' : 'IPv4';
    for (const dev of nodes) {
      const d = machine(p, idOf(dev));
      if (!d || d.type !== dev.type) {
        if (!six) changes.push('Missing ' + name(dev));
        continue;
      }
      const rows = current.table.get(d.id) ?? [];
      const routes = wanted.table.get(dev.id) ?? [];
      for (const r of routes) {
        if (r.code === 'C') continue;
        const entry = rows.find(
          (t) =>
            t.prefix === r.prefix &&
            t.code === r.code &&
            t.via === r.via &&
            t.metric === r.metric &&
            t.tunnel?.tunnel === r.tunnel?.tunnel,
        );
        if (!entry) changes.push(name(d) + ' needs ' + r.code + ' ' + r.prefix + ' via ' + r.via);
      }
      const adj = wanted.adj.filter((a) => a.link.src.d === dev && !a.reason);
      for (const a of adj)
        if (
          !current.adj.some(
            (t) =>
              t.link.src.d === d &&
              t.link.dst.ip === a.link.dst.ip &&
              t.family === a.family &&
              t.state === a.state &&
              t.role === a.role,
          )
        )
          changes.push(name(d) + ' · ' + a.family + ' neighbor ' + a.link.dst.ip + ' expected ' + a.state);
      if (adj.length)
        observations.push(name(d) + ' ' + family + ' · ' + adj.length + ' peers, ' + rows.length + ' routes');
      for (const a of wanted.all.filter((a) => a.d === dev && a.virtual)) {
        if (!current.all.some((b) => b.d === d && b.virtual === a.virtual))
          changes.push(name(d) + ' is not active for ' + a.virtual);
        else observations.push(name(d) + ' active for ' + a.virtual);
      }
    }
  }
  const switches = nodes.filter((d) => d.type === 'switch');
  if (switches.length > 1) {
    for (const vlan of new Set(switches.flatMap((d) => d.vlans.map((t) => t.id)))) {
      const wanted = spanningTree(ref, vlan),
        actual = spanningTree(p, vlan);
      if (!wanted.ports.length) continue;
      for (const e of wanted.ports) {
        const d = machine(p, e.device);
        const entry = actual.ports.find((a) => a.device === d?.id && a.port === e.port);
        if (!entry || entry.role !== e.role || entry.group !== e.group || entry.forward !== e.forward)
          changes.push(
            'VLAN ' + vlan + ' · ' + name(getDevice(ref, e.device)) + ' port ' + (e.port + 1) + ' expected ' + e.role,
          );
      }
      const root = actual.root.get(wanted.ports[0].device);
      if (root) observations.push('VLAN ' + vlan + ' root ' + name(getDevice(p, root)));
    }
  }
  const clients = p.devices.filter((d) => d.type === 'pc');
  const source = clients[0];
  const check = (result?: string) => {
    if (result) observations.push(result);
  };
  if (!source) changes.push('Missing end device.');
  else
    try {
      if ([12, 26, 33, 35, 38, 39, 52, 55, 91, 97].includes(n) || p.exercise?.values.lease === 'On') {
        for (const pc of clients) {
          if (
            pc.role === 'Server' ||
            (n === 35 && idOf(pc) === 6) ||
            (n === 55 && pc !== clients[1]) ||
            (n === 91 && pc !== source) ||
            (n === 33 && pc === clients[2]) ||
            ([38, 39].includes(n) && pc === clients[2])
          )
            continue;
          const lease = renewLease(p, pc, [26, 33, 91].includes(n));
          if (!lease.ok) changes.push(name(pc) + ' · ' + lease.text);
          else check(name(pc) + ' · ' + lease.text);
        }
      }
      const r = machine(p, 1)!;
      if (n === 38) {
        const sw = machine(p, 2);
        if (sw?.type === 'switch') {
          if (acceptDhcp(p, sw, 23, true)) changes.push('Rogue offer accepted on an access port.');
          p.clock += 1000;
          const burst = Array.from({ length: 16 }, () => acceptDhcp(p, sw, 9)).filter(Boolean).length;
          if (burst !== 15) changes.push('DHCP rate limit accepted ' + burst + ' of 16 packets.');
          else check('DHCP snooping · accepted 15 packets and dropped the next one.');
        }
      }
      if (n === 22 || n === 37) {
        check(clientCommand(p, source, 'http ' + (n === 22 ? 'web.corp.local' : 'corpweb.local')));
        check(clientCommand(p, clients[1], 'http ' + (n === 22 ? 'www.corp.local' : 'www.corpweb.local')));
      }
      if (n === 60) {
        check(clientCommand(p, source, 'mail bob@corp.local Connectivity check'));
        const mail = clientCommand(p, clients[1], 'pop3');
        if (!mail?.includes('Connectivity check')) changes.push('POP3 message missing.');
        else check('POP3 · Message retrieved.');
      }
      if (n === 3) check(management(p, source, '192.168.1.2', 'ssh'));
      if (n === 23 || n === 85) {
        const ip = n === 23 ? '192.168.1.100' : '10.50.0.10';
        check(management(p, r, ip, 'ntp'));
        check(management(p, r, ip, 'syslog'));
      }
      if (n === 85) check(management(p, r, '10.50.0.10', 'ftp'));
      if (n === 25 && r.type === 'router') {
        const before = r.running.name;
        check(transfer(p, r, 'copy running-config tftp://192.168.1.250/r1.cfg'));
        r.running.name = 'R1-DISASTER';
        check(transfer(p, r, 'copy tftp://192.168.1.250/r1.cfg running-config'));
        r.startup = structuredClone(r.running);
        if (r.startup.name !== before) changes.push('Recovered configuration does not match the backup.');
      }
      if (n === 63) check(management(p, r, '192.168.10.50', 'radius'));
      if (n === 64) for (const ip of ['10.50.0.1', '10.50.0.2']) check(management(p, source, ip, 'snmp'));
      if (n === 65) {
        const phones = clients.filter((d) => d.role === 'Phone');
        if (phones.length < 2) changes.push('Two phones are required.');
        else {
          for (const pc of phones) check(phoneAction(p, pc, 'register'));
          check(phoneAction(p, phones[0], 'call', '1002'));
          check(phoneAction(p, phones[1], 'answer'));
        }
      }
      if (n === 66 || n === 89) check(management(p, machine(p, 3)!, '192.168.100.5', 'capwap'));
      if ([35, 36, 66, 67, 88, 89].includes(n) || p.exercise?.values.wireless) {
        const air = wireless(p, true);
        for (const { pc, beacon, error } of air.clients.values()) {
          if (n === 35 && idOf(pc) === 6) {
            if (error === 'EAPOL key confirmation failed') check(name(pc) + ' · ' + error);
            else changes.push(name(pc) + ' must fail key confirmation.');
          } else if (error) changes.push(name(pc) + ' · ' + error);
          else if (beacon) check(name(pc) + ' associated with ' + name(beacon.ap) + ' · ch ' + beacon.settings.channel);
        }
      }
      if (n === 89) check(management(p, source, '192.168.20.50', 'radius'));
      if (n === 96 || n === 101) check(exchange(p, source, n === 96 ? '198.51.100.53' : '198.51.100.80', 'udp', 53));
      if (lesson === 'multi-branch-retail-gre-eigrp')
        for (const pc of clients.slice(2))
          for (const service of ['ntp', 'syslog'] as const) check(management(p, pc, '10.50.10.60', service));
      // Test each applicable transport independently. A missing route isn't a successful ACL denial.
      if (p.exercise?.values.bind || [21, 84, 86, 87, 90].includes(n)) {
        const flows: [number, number][] = [
          [6, 80],
          [6, 443],
          [17, 53],
          [6, 22],
        ];
        if (n === 84 || n === 90) flows.push([6, 8080]);
        for (const client of ref.devices.filter((d) => d.type === 'pc')) {
          const actual = machine(p, idOf(client));
          if (!actual) continue;
          const targets = ref.devices.flatMap((d) =>
            d.type === 'pc' && d !== client ? [d.address.ip || d.address.v6] : [],
          );
          if (n === 84 || n === 90) targets.push('203.0.113.2');
          if (n === 86) targets.push('203.0.113.10');
          if (n === 21) targets.push(ref.exercise!.values.global);
          for (const target of targets)
            if (target && target !== 'None')
              for (const [type, port] of flows) {
                const protocol = type === 6 ? 'tcp' : 'udp';
                const want = networkPing(ref, client.id, target, 1, undefined, undefined, protocol, port);
                if (!want.replies && want.reason !== POLICY_DENIAL) continue;
                const got = networkPing(p, actual.id, target, 1, undefined, undefined, protocol, port);
                if (got.replies !== want.replies || (!got.replies && got.reason !== POLICY_DENIAL))
                  changes.push(name(actual) + ' → ' + target + ' ' + protocol + '/' + port + ' · ' + got.reason);
              }
        }
      }
    } catch (e) {
      changes.push(e instanceof Error ? e.message : 'Service unavailable.');
    }
  return { changes, observations };
}

// Keep guide requirements (e.g. passive LANs) distinct from operational
// evidence. Run traffic on snapshots so grading cannot populate student caches.
export function liveProbes(network: Project, ref: Project): Probe[] {
  const ex = network.exercise!;
  const checks = workshops.get(ex.lesson)!.run(ex.values);
  const p = structuredClone(network),
    { n, v } = lab(p);
  const assert = (i: number, pass: boolean, message: string) => {
    const prior = checks[i];
    checks[i] = probe(prior.title, event(pass, message));
  };
  const first = machine(p, 1);
  if (n === 35) {
    const clients = wireless(p, true).clients;
    const a = machine(p, 5),
      b = machine(p, 6),
      server = machine(p, 4);
    const main = a && clients.get(a.id),
      blocked = b && clients.get(b.id);
    const secure = main?.beacon?.settings.mode === 'WPA2-Personal' && (main.beacon.settings.cipher ?? 'AES') === 'AES';
    assert(
      0,
      !!main && !main.error && secure,
      main?.error ?? (secure ? 'Associated · WPA2-Personal · AES' : 'Check WPA2-Personal and AES.'),
    );
    const lease = a?.type === 'pc' && renewLease(p, a);
    const reply =
      lease && lease.ok && server?.type === 'pc' && server.address.ip && networkPing(p, a!.id, server.address.ip, 1);
    assert(
      1,
      !!reply && !!reply.replies,
      lease ? lease.text + ' · ' + (reply ? reply.reason : 'No wired reply') : 'Missing client.',
    );
    assert(
      2,
      blocked?.error === 'EAPOL key confirmation failed',
      blocked?.error ?? 'Expected incorrect profile rejection.',
    );
  }
  if (n === 59) {
    for (const index of [1, 2]) {
      const d = machine(p, 2 + index);
      const renewal = d?.type === 'pc' ? renewLease(p, d) : undefined;
      assert(index, !!renewal?.ok, renewal?.text ?? 'Missing client.');
    }
  }
  if (n === 68) {
    const c = converge(p);
    for (const [i, r, ip, via] of [
      [0, 1, '10.30.0.10', '10.0.12.2'],
      [1, 3, '10.10.0.10', '10.0.23.1'],
      [2, 1, '209.165.200.1', '10.0.12.2'],
    ] as const) {
      const row = lookup(c, r, ip);
      const peer = c.adj.find((t) => t.link.src.d.id === r && t.link.dst.ip === via);
      const expected = i === 2 ? 'O E2' : 'O';
      const client = machine(p, i === 1 ? 5 : 4);
      const reply = client
        ? networkPing(p, client.id, ip, 1, undefined, undefined, 'icmp', 0, c)
        : { replies: 0, reason: 'Missing client.' };
      const distinct = i === 2 || Number(i === 0 ? v.a : v.b) > 20;
      assert(
        i,
        !!reply.replies && row?.code === expected && row.via === via && distinct,
        (row ? row.code + ' ' + row.prefix + ' via ' + row.via + ' · metric ' + row.metric : 'Missing route to ' + ip) +
          ' · ' +
          (peer?.reason || reply.reason) +
          (distinct ? '' : ' · prefer R2 over the direct link'),
      );
    }
  }
  if (n === 77) {
    const c = converge(p),
      peer = c.adj.find((a) => a.family === 'bgp' && a.link.src.d === first);
    const entry = lookup(c, 1, '172.16.200.10');
    assert(
      0,
      peer?.state === 'Established' && lookup(c, 1, '8.8.8.8')?.code === 'B',
      peer?.reason || peer?.state || 'No peer.',
    );
    assert(
      1,
      entry?.code === 'B' && entry.prefix === '172.16.200.0/24',
      entry ? 'B ' + entry.prefix + ' via ' + entry.via : 'No matching advertisement.',
    );
    const test = structuredClone(p);
    test.exercise!.values.network = 'None';
    const withdrawal = converge(test);
    const gone = !lookup(withdrawal, 1, '172.16.200.10') && lookup(withdrawal, 1, '8.8.8.8')?.code === 'B';
    assert(
      2,
      gone,
      gone ? 'Withdrew the /24 and retained 8.8.8.8/32.' : 'Expected only the host route after withdrawal.',
    );
  }
  if (n === 73) {
    const c = converge(p);
    for (const [i, r, dst, code] of [
      [0, 1, '192.168.30.10', 'O E2'],
      [1, 3, '10.10.1.10', 'D EX'],
      [2, 3, '172.16.1.1', 'D EX'],
    ] as const) {
      const row = lookup(c, r, dst);
      assert(
        i,
        row?.code === code,
        row ? row.code + ' ' + row.prefix + ' via ' + row.via : 'Missing external route to ' + dst,
      );
    }
    const test = structuredClone(p),
      origin = machine(test, 3);
    if (origin?.type === 'router' && origin.running.ports[1]) origin.running.ports[1].down = true;
    const gone = !lookup(converge(test), 1, '192.168.30.10');
    assert(
      3,
      checks[0].pass && checks[1].pass && gone,
      gone ? 'Origin down · prefix absent' : 'Origin down · prefix remains',
    );
  }
  if (n === 29) {
    const elected = (net: Project, role: string) => converge(net).adj.find((a) => a.role === role)?.link.dst.d.id;
    const dr = elected(p, 'DR'),
      bdr = elected(p, 'BDR');
    assert(0, dr === 1 && bdr === 2, 'DR ' + (dr ?? 'none') + ' · BDR ' + (bdr ?? 'none'));
    const test = structuredClone(p),
      winner = dr && machine(test, dr);
    if (winner && winner.type === 'router' && winner.running.ports[0]) winner.running.ports[0].down = true;
    const promoted = elected(test, 'DR');
    assert(2, promoted === 2, 'After loss · DR ' + (promoted ?? 'none'));
  }
  if (n === 32 || n === 82) {
    const test = structuredClone(p),
      primary = machine(test, 1);
    const owner = (ip: string) => converge(test, false, true).all.find((t) => t.virtual === ip)?.d.id;
    const vip = n === 32 ? '192.168.1.1' : '192.168.10.1';
    const initial = owner(vip);
    assert(0, initial === 1, 'Active for ' + vip + ' · ' + (initial ?? 'none'));
    if (primary?.type === 'router' && primary.running.ports[1]) {
      const port = primary.running.ports[1],
        original = port.down;
      port.down = true;
      test.clock += n === 32 ? Number.parseInt(v.hold) * 1000 : 10000;
      const backup = owner(vip);
      assert(1, backup === 2, 'After loss · ' + (backup ?? 'waiting for hold timer'));
      port.down = original;
      const restored = owner(vip);
      assert(2, restored === 1, 'After recovery · ' + (restored ?? 'none'));
      if (n === 82) {
        const other = owner('192.168.20.1');
        assert(3, other === 2, 'Group 20 active · ' + (other ?? 'none'));
      }
    }
  }
  if (!checks.every((t) => t.pass)) return checks;
  const { changes, observations } = evidence(structuredClone(network), structuredClone(ref));
  const i = checks.length - 1;
  const last = checks[i];
  checks[i] = probe(
    last.title,
    ...last.events,
    ...observations.slice(0, 10).map((line) => event(true, line)),
    ...changes.map((line) => event(false, line)),
  );
  return checks;
}
