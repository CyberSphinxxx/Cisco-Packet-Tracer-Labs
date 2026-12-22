import { solve } from './sandbox-solution';
import { setTimed } from '../../src/lib/sandbox/protocols/clock';
import { advance } from '../../src/lib/sandbox/ethernet';
import { describe, it, expect } from 'vitest';
import { workshops } from '../../src/lib/sandbox/workshops/catalog';
import { createExercise } from '../../src/lib/sandbox/workshops/file';
import { addDevice, start, connect, readProject, type Activity, type Project } from '../../src/lib/sandbox/model';
import { setParameter } from '../../src/lib/sandbox/networks/parameters';
import { checkActivity } from '../../src/lib/sandbox/activities';
import { ping } from '../../src/lib/sandbox/ethernet';
import { execute, networkNotes, type Session } from '../../src/lib/sandbox/cli';

function activity(id: string): Activity {
  return { kind: 'network', id, title: id, revision: 1 };
}
describe.each([...workshops])('%s editable network', (id, scenario) => {
  const lab = activity(id);
  it('converges on a stepped clock and preserves the network across a timed save', () => {
    const p = solve(start(lab));
    setTimed(p, true);
    advance(p, 60000);
    const stations = p.devices.filter((d) => d.type === 'pc');
    // A VPN negotiates on the first interesting packet.
    if (stations.length > 1 && stations[1].address.ip) ping(p, stations[0].id, stations[1].address.ip, 1);
    advance(p, 10000);
    const restored = readProject(JSON.parse(JSON.stringify(p)), lab);
    const checkpoint = JSON.stringify(restored);
    expect(
      checkActivity(restored, lab).filter((c) => !c.pass),
      id,
    ).toEqual([]);
    expect(JSON.stringify(restored)).toBe(checkpoint);
  });
  it('preserves old saves, allows editing and grades live faults after a save/restore', () => {
    const legacy = createExercise(id, scenario);
    legacy.notes = 'My notes';
    const fresh = start(lab);
    const read = (p: Project) => readProject(JSON.parse(JSON.stringify(p)), lab);
    expect(read(fresh).devices.length).toBeGreaterThan(1);
    expect(checkActivity(fresh, lab).some((c) => !c.pass)).toBe(true);
    expect(read(start(lab, false)).links).toHaveLength(0);
    const restored = readProject(legacy, lab);
    expect(restored.exercise?.notes).toBe('My notes');
    const p = read(solve(restored));
    const stations = p.devices.filter((d) => d.type === 'pc');
    let hostPairs = 0;
    for (const host of stations) {
      for (const gateway of [host.address.gateway, host.address.gateway6]) {
        if (!gateway) continue;
        const reply = ping(p, host.id, gateway, 1);
        expect(reply.replies, id + ' · ' + host.name + ' → ' + gateway + ' · ' + reply.reason).toBe(1);
      }
      for (const other of stations)
        if (host !== other) {
          for (const ip of [other.address.ip, other.address.v6]) {
            if (ip && ping(p, host.id, ip, 1).replies) hostPairs++;
          }
        }
    }
    if (id === 'PTL-0004') {
      const [authorized, spare] = stations;
      expect(hostPairs).toBe(0);
      expect(ping(p, authorized.id, '192.168.1.2').replies).toBe(4);
      expect(ping(p, spare.id, '192.168.1.2').replies).toBe(0);
    } else if (id === 'PTL-0053') {
      // USER_FILTER also denies an echo reply from the user VLAN. Exercise
      // the permitted management paths and prove the ACL causes the loss.
      const user = stations.find((host) => host.name === 'User-PC')!;
      const admin = stations.find((host) => host.name === 'Admin-PC')!;
      expect(hostPairs).toBe(0);
      for (const target of ['192.168.99.2', '192.168.99.3']) {
        expect(ping(p, admin.id, target).replies).toBe(4);
        expect(ping(p, user.id, target).reason).toMatch(/policy/);
      }
      const detached = structuredClone(p);
      setParameter(detached, 'bind', 'Detached');
      expect(ping(detached, admin.id, user.address.ip).replies).toBe(4);
      expect(ping(detached, user.id, admin.address.ip).replies).toBe(4);
    } else if (stations.length > 1) expect(hostPairs, id + ' has no usable host-to-host path').toBeGreaterThan(0);
    read(p);
    expect(
      checkActivity(p, lab).some((c) => c.title === 'Live reachability' && c.pass),
      id,
    ).toBe(true);
    const validate = () => checkActivity(p, lab).filter((c) => !c.pass);
    expect(validate()).toEqual([]);
    const link = p.links.pop()!;
    expect(validate().map((x) => x.title)).toContain('Cables');
    connect(p, link.b, link.a);
    const host = p.devices.find((d) => d.type === 'pc')!;
    const saved = host.address;
    host.address = { ip: '', mask: '255.255.255.0', gateway: '' };
    expect(validate().map((x) => x.title)).toContain('Interface addresses');
    host.address = saved;
    const extra = addDevice(p, 'switch', 10, 10);
    expect(read(p).devices.at(-1)?.id).toBe(extra.id);
    expect(validate()).toEqual([]);
    p.devices.splice(p.devices.indexOf(host), 1);
    p.links = p.links.filter((l) => l.a.device !== host.id && l.b.device !== host.id);
    expect(validate().map((x) => x.title)).toContain('Equipment');
  });
  it('can configure the scenario from a device CLI and rebuild from an unwired project', () => {
    const original = solve(start(lab)),
      rebuilt = start(lab, false);
    const node = rebuilt.devices.find((d) => d.type !== 'pc')!;
    const command = (text: string) => execute(rebuilt, node, { mode: 'exec' }, text).output;
    expect(command('show lab')).toContain(scenario.goal);
    for (const [key, v] of Object.entries(original.exercise!.values)) command('lab set ' + key + ' ' + v);
    for (const { a, b } of original.links) connect(rebuilt, a, b);
    for (const [i, d] of rebuilt.devices.entries()) {
      const before = original.devices[i];
      if (d.type === 'pc' && before.type === 'pc') d.address = structuredClone(before.address);
    }
    expect(command('lab test')).not.toContain('Review ·');
    expect(checkActivity(readProject(rebuilt, lab), lab).filter((c) => !c.pass)).toEqual([]);
    expect(networkNotes(rebuilt)).toContain('Protocol settings');
  });
});
const project = (n: number) => solve(start(activity('PTL-' + String(n).padStart(4, '0'))));
it('retains the workstation addresses from an earlier saved PTL-0017 project', () => {
  const p = project(17);
  delete p.exercise!.values.subnet;
  delete p.exercise!.baseline.subnet;
  const lab = activity('PTL-0017');
  const restored = readProject(JSON.parse(JSON.stringify(p)), lab);
  expect(restored.exercise!.values.subnet).toBe('192.168.10.0/24');
  expect(checkActivity(restored, lab).filter((x) => !x.pass)).toEqual([]);
});
it('applies the VLSM repairs to live interfaces without installing a broadcast address', () => {
  const p = start(activity('PTL-0047'));
  const [a, b, server] = p.devices.filter((d) => d.type === 'pc');
  expect(p.exercise!.values.host).toBe('192.168.100.63');
  expect(a.address.ip).toBe('');
  expect(b.address.ip).toBe('192.168.100.85');
  expect(ping(p, b.id, server.address.ip).replies).toBe(0);
  solve(p);
  expect([a.address.ip, b.address.ip]).toEqual(['192.168.100.10', '192.168.100.70']);
  for (const pc of [a, b]) expect(ping(p, pc.id, server.address.ip).replies).toBe(4);
});
it.each(['PTL-0012', 'PTL-0052'])('%s requires a working relay before a client can reach the router', (id) => {
  const p = start(activity(id));
  const [pc] = p.devices.filter((d) => d.type === 'pc');
  if (id === 'PTL-0052') expect(pc.address.ip).toMatch(/^169\.254\./);
  else expect(pc.address.ip).toBe('');
  expect(ping(p, pc.id, '192.168.10.1').replies).toBe(0);
  solve(p);
  expect(pc.address.ip).toBe('192.168.10.11');
  expect(ping(p, pc.id, '192.168.20.11').replies).toBe(4);
  pc.address.ip = '192.168.10.77';
  setParameter(p, 'route', 'Off');
  expect(pc.address.ip).toBe('192.168.10.77');
});
it('recovers both disabled ports on SW-1 and keeps the test laptop on Fa0/3', () => {
  const p = start(activity('PTL-0040'));
  const [a, b, rogue] = p.devices.filter((d) => d.type === 'pc');
  expect([a.name, b.name]).toEqual(['PC-1', 'PC-2']);
  for (const pc of [a, b]) expect(ping(p, pc.id, rogue.address.ip).replies).toBe(0);
  setParameter(p, 'sticky', 'Learn authorized MAC');
  expect(ping(p, a.id, rogue.address.ip).replies).toBe(0);
  setParameter(p, 'reset', 'shutdown → no shutdown');
  for (const pc of [a, b]) expect(ping(p, pc.id, rogue.address.ip).replies).toBe(4);
});
it('learns the authorized station, disables the port on a cable swap and recovers only after cycling the port', () => {
  const lab = activity('PTL-0004');
  let p = start(lab);
  let state: Session = { mode: 'user' };
  const command = (cmd: string) => {
    const sw = p.devices[0];
    if (sw.type !== 'switch') throw new Error('Switch required');
    const result = execute(p, sw, state, cmd);
    state = result.session;
    return result.output;
  };
  const swap = (device: number) => {
    p.links.pop();
    connect(p, { device, port: 0 }, { device: 1, port: 0 });
  };
  const status = () => command('show port-security interface FastEthernet0/1');
  expect(p.links).toHaveLength(1);
  for (const cmd of [
    'en',
    'conf t',
    'int fa0/1',
    'switchport mode access',
    'switchport port-security',
    'switchport port-security maximum 1',
    'switchport port-security violation shutdown',
    'switchport port-security mac-address sticky',
    'end',
  ])
    command(cmd);
  expect(ping(p, 2, '192.168.1.2').replies).toBe(4);
  expect(status()).toMatch(/Sticky MAC Addresses\s+: 1/);
  expect(command('show port-security address')).toContain('0200.0000.0002');
  swap(3);
  expect(ping(p, 3, '192.168.1.2').replies).toBe(0);
  expect(status()).toContain('Secure-shutdown');
  expect(status()).toMatch(/Security Violation Count\s+: 1/);
  expect(command('sh int status')).toMatch(/Fa0\/1\s+err-disabled/);
  swap(2);
  p = readProject(JSON.parse(JSON.stringify(p)), lab);
  for (const cmd of ['conf t', 'int fa0/1', 'no shut', 'end']) command(cmd);
  expect(ping(p, 2, '192.168.1.2').replies).toBe(0);
  for (const cmd of ['conf t', 'int fa0/1', 'shut', 'no shut', 'end']) command(cmd);
  expect(status()).toContain('Secure-up');
  expect(ping(p, 2, '192.168.1.2').replies).toBe(4);
});
it('forwards over the spanning tree before PTL-0006 has any channel groups', () => {
  const p = start(activity('PTL-0006'));
  const sw = p.devices[0];
  if (sw.type !== 'switch') throw new Error('Switch required');
  expect(execute(p, sw, { mode: 'exec' }, 'show etherchannel summary').output).toBe('No groups.');
  expect(ping(p, 3, '192.168.1.2').replies).toBe(4);
  for (const key of ['local', 'peer']) setParameter(p, key, 'passive');
  expect(ping(p, 3, '192.168.1.2').replies).toBe(0);
  setParameter(p, 'local', 'active');
  expect(ping(p, 3, '192.168.1.2').replies).toBe(4);
});
function echo(p: Project, a: string, b: string, v6 = false) {
  const from = p.devices.find((d) => d.type === 'pc' && d.name === a)!;
  const to = p.devices.find((d) => d.type === 'pc' && d.name === b);
  if (to?.type !== 'pc') throw Error('Expected host ' + b);
  return ping(p, from.id, v6 ? to.address.v6! : to.address.ip, 1);
}
it('routes across a live trunk and loses reachability if VLAN 20 is removed', () => {
  const p = project(10);
  const run = () => echo(p, 'PC-Faculty', 'PC-Student');
  expect(run().replies).toBe(1);
  setParameter(p, 'trunk', '10');
  expect(run().replies).toBe(0);
  setParameter(p, 'trunk', '10,20');
  expect(run().replies).toBe(1);
});
it('fails over on parallel links and stops when both cables are removed', () => {
  const p = project(6);
  const run = () => echo(p, 'PC-A', 'PC-B');
  expect(run().replies).toBe(1);
  p.links.shift();
  expect(run().replies).toBe(1);
  p.links.shift();
  expect(run().replies).toBe(0);
});
it('routes both families and requires a working return gateway', () => {
  const p = project(92);
  expect(echo(p, 'PC-A', 'PC-B').replies).toBe(1);
  expect(echo(p, 'PC-A', 'PC-B', true).replies).toBe(1);
  const dest = p.devices.at(-1)!;
  if (dest.type !== 'pc') throw Error('Expected PC');
  dest.address.gateway = '';
  expect(echo(p, 'PC-A', 'PC-B').replies).toBe(0);
  expect(echo(p, 'PC-A', 'PC-B', true).replies).toBe(1);
  expect(readProject(p, activity(p.lesson!)).arp.length).toBeGreaterThan(0);
});
it('preserves isolation even when both hosts have physical connectivity', () => {
  const p = project(13);
  expect(echo(p, 'PC-Sales', 'WebServer').replies).toBe(0);
  setParameter(p, 'bind', 'Detached');
  expect(echo(p, 'PC-Sales', 'WebServer').replies).toBe(1);
});
it('updates the live trunk from IOS commands and saves the running state', () => {
  const p = project(10),
    sw = p.devices.find((d) => d.type === 'switch')!;
  const run = (cmd: string) => execute(p, sw, { mode: 'port', ports: [24], range: false }, cmd);
  run('switchport trunk allowed vlan 10');
  expect(p.exercise?.values.trunk).toBe('10');
  expect(echo(p, 'PC-Faculty', 'PC-Student').replies).toBe(0);
  run('switchport trunk allowed vlan 10,20');
  expect(echo(p, 'PC-Faculty', 'PC-Student').replies).toBe(1);
  expect(execute(p, sw, { mode: 'exec' }, 'show interfaces trunk').output).toContain('10,20');
  expect(readProject(p, activity(p.lesson!)).exercise?.values.trunk).toBe('10,20');
});
it('solves tagged routing using switch and router CLI commands', () => {
  const lab = activity('PTL-0010'),
    p = start(lab);
  const sw = p.devices.find((d) => d.type === 'switch')!,
    r = p.devices.find((d) => d.type === 'router')!;
  for (const [i, vlan] of [
    [0, 10],
    [10, 20],
  ]) {
    execute(p, sw, { mode: 'port', ports: [i], range: false }, 'switchport access vlan ' + vlan);
    const { session } = execute(p, r, { mode: 'config' }, 'interface Gi0/0/0.' + vlan);
    execute(p, r, session, 'encapsulation dot1q ' + vlan);
  }
  execute(p, sw, { mode: 'port', ports: [24], range: false }, 'switchport trunk allowed vlan 10,20');
  expect(checkActivity(p, lab).filter((c) => !c.pass)).toEqual([]);
  expect(echo(p, 'PC-Faculty', 'PC-Student').replies).toBe(1);
});
it('withdraws a manual route and reinstalls it via the settings panel', () => {
  const p = project(1),
    r = p.devices.find((d) => d.type === 'router')!;
  execute(p, r, { mode: 'config' }, 'no ip route 10.1.1.0 255.255.255.0 209.165.200.226');
  expect(p.exercise!.values.a).toBe('None');
  expect(echo(p, 'PC0', 'PC3').replies).toBe(0);
  setParameter(p, 'a', '209.165.200.226');
  expect(echo(p, 'PC0', 'PC3').replies).toBe(1);
});
it('assigns distinct leases after a DHCP exclusion edit and propagates exhaustion to PCs', () => {
  const p = start(activity('PTL-0059')),
    r = p.devices[0];
  if (r.type !== 'router') throw Error('Expected DHCP server');
  const leases = () => p.devices.flatMap((d) => (d.type === 'pc' ? [d.address.ip] : []));
  expect(leases()).toEqual(['', '', '']);
  execute(p, r, { mode: 'config' }, 'ip dhcp excluded-address 192.168.50.1 192.168.50.10');
  expect(leases()).toEqual(['192.168.50.11', '192.168.50.12', '192.168.50.13']);
  expect(echo(p, 'PC-1', 'PC-2').replies).toBe(1);
  setParameter(p, 'excluded', '253');
  expect(leases()).toEqual(['192.168.50.254', '', '']);
  expect(checkActivity(p, activity(p.lesson!)).some((x) => !x.pass)).toBe(true);
});
it('fails over between the campus distribution gateways when an uplink fails', () => {
  const p = solve(start(activity('enterprise-campus-wan-capstone')));
  const run = () => echo(p, 'PC-Staff', 'Corp-Web').replies;
  expect(run()).toBe(1);
  p.links.shift();
  expect(run()).toBe(1);
  p.links.shift();
  expect(run()).toBe(0);
});
it('detects a VLAN change even with all protocol parameters set correctly', () => {
  const p = project(44),
    sw = p.devices.find((d) => d.type === 'switch')!;
  expect(echo(p, 'PC-Ops1', 'PC-Ops2').replies).toBe(1);
  sw.running.ports[2].vlan = 10;
  expect(echo(p, 'PC-Ops1', 'PC-Ops2').replies).toBe(0);
  expect(
    checkActivity(p, activity(p.lesson!))
      .filter((c) => !c.pass)
      .map((c) => c.title),
  ).toContain('Live reachability');
});
it('rejects an invalid protocol option, cross-lab payload and invalid IPv6 edit', () => {
  const p = project(92),
    lab = activity(p.lesson!);
  const forged = structuredClone(p);
  forged.exercise!.values.v4 = '7';
  expect(() => readProject(forged, lab)).toThrow();
  forged.exercise!.lesson = 'PTL-0059';
  expect(() => readProject(forged, lab)).toThrow();
  const d = p.devices.at(-1)!;
  if (d.type === 'pc') d.address.v6 = '1234:::56';
  expect(() => readProject(p, lab)).toThrow();
});
