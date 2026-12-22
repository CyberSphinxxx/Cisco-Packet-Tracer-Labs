import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  activitySchema,
  addDevice,
  connect,
  emptyProject,
  type Project,
  readProject,
  start,
  type Switch,
  sviUp,
} from '../../src/lib/sandbox/model';
import { execute, networkNotes, reload, type Session } from '../../src/lib/sandbox/cli';
import { checkActivity } from '../../src/lib/sandbox/activities';
import { advance, ping } from '../../src/lib/sandbox/ethernet';

const read = (name: string) => readFileSync('../labs/switching/vlan-segmentation-and-access-ports/' + name, 'utf8');
const a = activitySchema.parse(JSON.parse(read('sandbox.json')));
if (a.kind !== 'access-vlans') throw new Error('Expected the VLAN activity');
const run = (p: Project, lines: string) => {
  const sw = p.devices[0] as Switch;
  let session: Session = { mode: 'user' };
  let output = '';
  for (const line of lines.split(/\r?\n/)) ({ session, output } = execute(p, sw, session, line));
  return { sw, session, output };
};
const configured = () => {
  const p = start(a);
  run(p, read('configs/S1.txt').trim() + '\n');
  return p;
};

describe('Ethernet model and PTL-0009', () => {
  it('restores v1 projects written before console links and observations were added', () => {
    const original = configured();
    const legacy = JSON.parse(JSON.stringify(original));
    delete legacy.serial;
    delete legacy.evidence.observed;
    const restored = readProject(legacy, a);
    expect(restored).toEqual(original);
    expect(checkActivity(restored, a).every((c) => c.pass)).toBe(true);
  });
  it('models cold and warm paths and MAC aging independently of ARP', () => {
    const p = start(a);
    const cold = ping(p, 2, '192.168.10.12', 1);
    expect(cold.replies).toBe(1);
    expect(cold.hops.filter((e) => e.frame.protocol === 'ARP request').map((e) => e.to.device)).toEqual([1, 3, 4, 5]);
    expect(p.mac).toHaveLength(2);
    expect(p.arp).toHaveLength(2);
    expect(ping(p, 2, '192.168.10.12', 1).hops).toHaveLength(4);
    advance(p, 301000);
    expect(ping(p, 2, '192.168.10.12', 1).hops).toHaveLength(6);
    advance(p, 1201000);
    expect(ping(p, 2, '192.168.10.12', 1).hops[0].frame.protocol).toBe('ARP request');
  });
  it('rejects a flat network even when the cross-subnet ping fails', () => {
    const p = start(a);
    expect(ping(p, 2, '192.168.20.11').replies).toBe(0);
    expect(checkActivity(p, a).find((c) => c.title === 'Broadcast isolation')?.pass).toBe(false);
  });
  it('accepts the actual reference config, checks on a copy, and runs verification commands', () => {
    const p = configured();
    const before = structuredClone(p);
    expect(checkActivity(p, a).filter((c) => !c.pass)).toEqual([]);
    expect(p).toEqual(before);
    expect(p.evidence.ranges).toEqual([10, 20]);
    expect(run(p, 'en\nshow vlan brief').output).toContain('Faculty');
    expect(run(p, 'en\nshow interfaces FastEthernet0/1 switchport').output).toContain('10 (Faculty)');
    expect(run(p, 'en\nshow ip interface brief').output).toContain('192.168.99.2');
    expect(p.evidence.inspectedPorts && p.evidence.inspectedVlans).toBe(true);
    expect(sviUp(p, p.devices[0] as Switch, 99)).toBe(false);
    expect(ping(p, 2, '192.168.10.12').replies).toBe(4);
    expect(ping(p, 2, '192.168.20.11').replies).toBe(0);
    const notes = networkNotes(p);
    const fresh = start(a);
    run(fresh, notes.slice(notes.indexOf('enable\nconfigure terminal')) + 'write memory');
    expect(checkActivity(fresh, a).every((c) => c.pass)).toBe(true);
  });
  it('separates a moved port, a disabled link, an unused port error and a successful repair', () => {
    const p = configured();
    const change = (port: number, cmd: string) => run(p, 'en\nconf t\nint fa0/' + port + '\n' + cmd);
    change(11, 'switchport access vlan 10');
    expect(checkActivity(p, a).find((c) => c.title === 'Broadcast isolation')?.detail).toContain('PC-Student-1');
    change(11, 'switchport access vlan 20');
    change(2, 'shut');
    expect(ping(p, 2, '192.168.10.12').replies).toBe(0);
    change(2, 'no shut');
    change(10, 'switchport access vlan 1');
    expect(checkActivity(p, a).find((c) => c.title === 'Access ports')?.detail).toContain('Fa0/10');
    change(10, 'switchport access vlan 10');
    expect(checkActivity(p, a).every((c) => c.pass)).toBe(true);
  });
  it('requires a live member before the management SVI can respond', () => {
    const p = configured();
    const host = addDevice(p, 'pc', 35, 65);
    if (host.type !== 'pc') throw new Error('expected a PC');
    host.address.ip = '192.168.99.3';
    connect(p, { device: host.id, port: 0 }, { device: 1, port: 20 });
    expect(ping(p, host.id, a.management.ip).replies).toBe(0);
    const { sw } = run(p, 'en\nconf t\nint fa0/21\nswitchport access vlan 99');
    expect(sviUp(p, sw, 99)).toBe(true);
    expect(ping(p, host.id, a.management.ip).replies).toBe(4);
    run(p, 'en\nconf t\nno vlan 99');
    expect(sviUp(p, sw, 99)).toBe(false);
    expect(ping(p, host.id, a.management.ip).replies).toBe(0);
  });
  it('validates syntax before editing, persists VLAN data and reloads startup separately', () => {
    const p = configured();
    const before = structuredClone(p);
    for (const cmd of ['int fa0/25', 'int range fa0/12 - 2', 'vlan 4095', 'unknown']) {
      expect(() => run(p, 'en\nconf t\n' + cmd)).toThrow();
      expect(p).toEqual(before);
    }
    const { sw } = run(p, 'en\nconf t\nhostname Changed\nint fa0/23\nswitchport access vlan 50');
    expect(sw.vlans.find((v) => v.id === 50)?.name).toBe('VLAN0050');
    reload(p, sw);
    expect(sw.running.name).toBe('S1');
    expect(sw.running.ports[22].vlan).toBe(1);
    expect(sw.vlans.find((v) => v.id === 50)).toBeDefined();
  });
  it('replays from a portable snapshot, rejects malformed and cyclic networks', () => {
    const p = configured();
    ping(p, 2, '192.168.10.12');
    const clone = readProject(JSON.parse(JSON.stringify(p)), a);
    expect(ping(p, 2, '192.168.10.12')).toEqual(ping(clone, 2, '192.168.10.12'));
    for (const bad of [
      { version: 2 },
      { extra: true },
      { devices: [p.devices[0], p.devices[0]] },
      { links: [...p.links, p.links[0]] },
    ])
      expect(() => readProject({ ...p, ...bad }, a)).toThrow();
    expect(() => activitySchema.parse({ ...a, groups: [a.groups[0], a.groups[0]] })).toThrow();
  });
  it('builds an unrelated two-switch network and rejects loops', () => {
    const p = emptyProject();
    for (const type of ['pc', 'switch', 'switch', 'pc'] as const) addDevice(p, type, 25, 50);
    for (const d of p.devices) if (d.type === 'pc') d.address.ip = '10.0.0.' + d.id;
    const wire = (first: number, second: number, a = 0, b = 0) =>
      connect(p, { device: first, port: a }, { device: second, port: b });
    wire(1, 2);
    wire(2, 3, 1);
    wire(3, 4, 1);
    expect(() => wire(2, 3, 2, 2)).toThrow(/loop/);
    expect(() => wire(1, 3)).toThrow(/use/);
    expect(ping(p, 1, '10.0.0.4').replies).toBe(4);
    p.links.pop();
    expect(ping(p, 1, '10.0.0.4').replies).toBe(0);
  });
});
