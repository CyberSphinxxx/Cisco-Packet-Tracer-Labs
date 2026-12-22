import { describe, it, expect } from 'vitest';
import {
  start,
  emptyProject,
  addDevice,
  connect,
  getDevice,
  readProject,
  type PC,
  type Project,
  type Activity,
  type Router,
} from '../../src/lib/sandbox/model';
import { execute, type Session } from '../../src/lib/sandbox/cli';
import { ping, advance } from '../../src/lib/sandbox/ethernet';
import { setTimed } from '../../src/lib/sandbox/protocols/clock';
import { solve } from './sandbox-solution';
import { setParameter } from '../../src/lib/sandbox/networks/parameters';
import { networkChecks } from '../../src/lib/sandbox/networks/checks';
import { networkPing } from '../../src/lib/sandbox/networks/forward';
import { echoBatch, sendPings } from '../../src/lib/sandbox/networks/echo';
import { defaultPingMode } from '../../src/lib/sandbox/networks/ping-timing';
import { converge, lookup } from '../../src/lib/sandbox/protocols/routing';
import { spanningTree } from '../../src/lib/sandbox/protocols/fabric';
import { clientCommand, http, resolveName } from '../../src/lib/sandbox/protocols/services';
import { releaseLease, renewLease } from '../../src/lib/sandbox/protocols/dhcp';

const setups: Record<number, Record<string, string>> = {
  '6': { local: 'passive', peer: 'active', member: 'trunk VLAN 10,20' },
  '17': { a: '4096', b: '8192', c: '32768', cost: '4', guard: 'On' },
  '20': { roles: 'LAN inside, WAN outside', acl: '192.168.10.0/24', mode: 'Overload', route: 'On' },
  '21': { local: '192.168.10.80', global: '203.0.113.5', route: 'Off' },
  '22': { client: '192.168.20.50', dns: 'On', record: '192.168.20.80', alias: 'www.corp.local', http: 'On' },
  '29': { start: 'Simultaneous', a: '255', b: '100', c: '0' },
  '32': { hold: '10 s', priority: '110', preempt: 'On' },
  '38': { up: 'On', edge: 'Off', opt: 'Insert', server: 'On', rate: '15' },
  '39': { binding: 'On', dai: 'On', edge: 'Untrusted', up: 'Trusted' },
  '41': { bind: 'Applied', scope: 'Listed services', sequence: 'Exceptions first', final: 'Permit' },
  '52': { a: '10.0.0.1', b: '10.0.0.1', pool: '10 + 20', exclude: '10', route: 'On' },
  '59': { excluded: '10', max: '254' },
  '60': { mx: 'MAIL', domain: 'corp.local', smtp: 'On', pop: 'On', users: 'Alice and Bob' },
  '61': { area: '2', transit: 'Active', lan: 'Active' },
  '68': { a: '100', b: '100', route: 'On', orig: 'On' },
  '69': { area: '0', transit: 'Active', lan: 'Active', auth: 'Matching', range: '10.1.0.0/24' },
  '70': { as: '100', passive: 'Active', range: '172.16.0.0/22', auto: 'Off' },
  '71': { process: 'no shutdown', rid: '2.2.2.2', interfaces: 'Both' },
  '72': { as: '50', weights: 'Default', passive: 'Active' },
  '73': { ospf: 'Subnets', eigrp: 'With metric', stat: 'On' },
  '74': { wan: 'On', peer: '198.51.100.2', lan: 'Tunnel0' },
  '75': { wan: 'On', peer: 'Site B', ospf: 'Area 0' },
  '76': { peer: '203.0.113.10', profile: 'Matching', binding: 'Gi0/0', traffic: 'Private LANs' },
  '77': { remote: '65100', rib: '172.16.200.0/24', network: '172.16.200.0/24' },
  '82': { vip: '192.168.10.1 and 192.168.20.1', dec: '20', priority: '110', preempt: 'On' },
  '84': { web: '172.16.10.10', portal: '172.16.10.20', fallback: 'Drop' },
  '86': { action: 'Inspect', reverse: 'Deny', nat: 'On', acl: 'Outside inbound' },
  '87': { action: 'Inspect', reverse: 'Deny' },
  '89': { power: 'no shutdown', radius: '192.168.20.50', profile: '802.1X' },
  '92': { v4: '0', v6: '0' },
  '97': {
    a: '10.99.0.2',
    b: '10.99.0.2',
    svi: 'no shutdown',
    routing: 'On',
    pool: '10 + 20',
    exclude: '10',
    route: 'On',
  },
  '98': { hello: '10', area: '0', lan: 'On' },
  '100': { v4: '0', v6: '0', routing: 'On', filter: 'Removed' },
  '101': { trunk: '10,99', peer: 'Active', outside: 'On', dns: 'Present' },
};
function activity(n: number): Activity {
  const id = 'PTL-' + String(n).padStart(4, '0');
  return { id, kind: 'network', title: id, revision: 1 };
}
function lab(n: number) {
  const p = start(activity(n));
  for (const [k, v] of Object.entries(setups[n])) setParameter(p, k, v);
  return p;
}
function cli(p: Project, id: number, ...lines: string[]) {
  const d = getDevice(p, id);
  if (d.type === 'pc') throw new Error('Not a console.');
  let s: Session = { mode: 'exec' },
    output = '';
  for (const line of lines) {
    const r = execute(p, d, s, line);
    s = r.session;
    output = r.output;
  }
  return output;
}
const router = (p: Project, id: number) => getDevice(p, id) as Router;
const pcs = (p: Project) => p.devices.filter((d) => d.type === 'pc');
const route = (p: Project, id: number, ip: string) => lookup(converge(p, ip.includes(':')), id, ip);

describe('route computation and independent failures', () => {
  it('uses OSPF interface costs and the lower internal cost to the external origin, then reconverges', () => {
    const p = lab(68);
    expect(route(p, 1, '10.30.0.10')).toMatchObject({ code: 'O', metric: 21, via: '10.0.12.2' });
    expect(route(p, 1, '209.165.200.1')).toMatchObject({ code: 'O E2', via: '10.0.12.2' });
    expect(ping(p, 4, '209.165.200.1').replies).toBe(4);
    cli(p, 2, 'conf t', 'int gi0/1', 'shutdown');
    expect(route(p, 1, '10.30.0.10')).toMatchObject({ metric: 101, via: '10.0.13.2' });
    cli(p, 2, 'conf t', 'int gi0/1', 'no shutdown');
    cli(p, 1, 'conf t', 'int gi0/1', 'ip ospf hello-interval 15', 'end', 'write memory');
    const restored = readProject(JSON.parse(JSON.stringify(p)), activity(68));
    expect(cli(restored, 1, 'show ip ospf neighbor')).toContain('interval mismatch');
    expect(networkChecks(restored, p.lesson!).some((c) => !c.pass)).toBe(true);
    expect(route(restored, 1, '10.30.0.10')?.via).toBe('10.0.13.2');
    cli(restored, 1, 'conf t', 'int gi0/1', 'ip ospf hello-interval 10');
    expect(route(restored, 1, '10.30.0.10')?.via).toBe('10.0.12.2');
    setParameter(restored, 'route', 'Off');
    expect(route(restored, 1, '209.165.200.1')).toBeUndefined();
  });
  it('elects a DR and BDR and recalculates after the DR disconnects', () => {
    const p = lab(29);
    expect(cli(p, 3, 'show ip ospf neighbor')).toContain('FULL/DR');
    const dr = () => converge(p).adj.find((t) => t.role === 'DR')?.link.dst.d.id;
    expect(dr()).toBe(1);
    router(p, 1).running.ports[0].down = true;
    expect(dr()).toBe(2);
  });
  it('validates area, authentication, summaries and both address families', () => {
    const p = lab(69);
    expect(route(p, 3, '10.1.0.70')).toMatchObject({ prefix: '10.1.0.0/24', code: 'O IA' });
    setParameter(p, 'auth', 'Different');
    expect(route(p, 3, '10.1.0.70')).toBeUndefined();
    const dual = lab(92);
    expect(route(dual, 1, '2001:db8:3::10')?.family).toBe('ospf6');
    setParameter(dual, 'v6', '1');
    expect(route(dual, 1, '2001:db8:3::10')).toBeUndefined();
    expect(route(dual, 1, '10.10.3.10')?.family).toBe('ospf');
  });
  it('requires both a matching AS and an exact origin prefix for BGP', () => {
    const p = lab(77),
      dst = '172.16.200.10';
    expect(route(p, 1, dst)).toMatchObject({ code: 'B', asPath: [65100], distance: 20 });
    setParameter(p, 'rib', '172.16.200.0/23');
    expect(route(p, 1, dst)).toBeUndefined();
    expect(cli(p, 1, 'show ip bgp summary')).toContain('Established');
    setParameter(p, 'rib', '172.16.200.0/24');
    setParameter(p, 'remote', '65999');
    expect(route(p, 1, dst)).toBeUndefined();
  });
  it('calculates EIGRP composite metrics, withdraws summaries and respects K-values and process state', () => {
    const p = lab(72),
      dst = '10.30.0.10';
    expect(route(p, 1, dst)).toMatchObject({ code: 'D', metric: 33280 });
    cli(p, 1, 'conf t', 'int gi0/1', 'bandwidth 10000', 'delay 20');
    expect(route(p, 1, dst)?.metric).toBe(266240);
    setParameter(p, 'weights', 'Custom');
    expect(route(p, 1, dst)).toBeUndefined();
    const branch = lab(70);
    expect(route(branch, 3, '172.16.1.10')?.prefix).toBe('172.16.0.0/22');
    setParameter(branch, 'as', '200');
    expect(route(branch, 3, '172.16.1.10')).toBeUndefined();
    const six = lab(71);
    expect(route(six, 1, '2001:db8:3::10')?.family).toBe('eigrp6');
    setParameter(six, 'process', 'shutdown');
    expect(route(six, 1, '2001:db8:3::10')).toBeUndefined();
  });
  it('withdraws redistributed routes independently when their source disappears', () => {
    const p = lab(73);
    expect(route(p, 1, '192.168.30.10')?.code).toBe('O E2');
    expect(route(p, 3, '10.10.1.10')?.code).toBe('D EX');
    expect(route(p, 3, '172.16.1.1')?.code).toBe('D EX');
    router(p, 3).running.ports[1].down = true;
    expect(route(p, 1, '192.168.30.10')).toBeUndefined();
    expect(route(p, 3, '10.10.1.10')?.code).toBe('D EX');
  });
  it.each([74, 75, 76])('requires the live underlay for tunnel lab %i', (n) => {
    const p = lab(n),
      [a, b] = pcs(p);
    const delivered = ping(p, a.id, b.address.ip);
    expect(delivered.replies).toBe(4);
    expect(delivered.hops.some((h) => h.detail.includes(n === 76 ? 'IPsec' : 'GRE'))).toBe(true);
    router(p, 2).running.ports[0].down = true;
    expect(converge(p).overlay).toHaveLength(0);
    expect(ping(p, a.id, b.address.ip).replies).toBe(0);
  });
  it('builds and saves a student-defined OSPF network without any lab settings', () => {
    const p = emptyProject();
    for (let i = 1; i <= 2; i++) addDevice(p, 'router', 20 * i, 20);
    connect(p, { device: 1, port: 0 }, { device: 2, port: 0 });
    for (let i = 1; i <= 2; i++) {
      const pc = addDevice(p, 'pc', 20 * i, 70) as PC;
      pc.address = { ip: '10.' + i + '.1.11', gateway: '10.' + i + '.1.1', mask: '255.255.255.0' };
      connect(p, { device: i, port: 1 }, { device: pc.id, port: 0 });
      cli(
        p,
        i,
        'conf t',
        'int gi0/0',
        'ip address 10.0.0.' + i + ' 255.255.255.252',
        'no shutdown',
        'exit',
        'int gi0/1',
        'ip address ' + pc.address.gateway + ' 255.255.255.0',
        'no shutdown',
        'exit',
        'router ospf ' + i,
        'network 10.0.0.0 0.255.255.255 area 0',
        'passive-interface gi0/1',
        'end',
        'write memory',
      );
    }
    expect(route(p, 1, '10.2.1.11')?.code).toBe('O');
    expect(ping(p, 3, '10.2.1.11').replies).toBe(4);
    cli(p, 2, 'conf t', 'router ospf 2', 'passive-interface gi0/0');
    expect(ping(p, 3, '10.2.1.11').replies).toBe(0);
    expect(readProject(JSON.parse(JSON.stringify(p)), activity(68)).devices).toHaveLength(4);
  });
});
describe('Automatic protocol startup in Ping', () => {
  it('keeps grading and the saved negotiation independent, and lets the student take over the clock', () => {
    const p = lab(76);
    const [client, remote] = pcs(p);
    const input = [{ source: client.id, target: remote.address.ip }];
    expect(defaultPingMode(p)).toBe('startup');
    expect(sendPings(p, input)[0].replies).toBe(0);
    const snapshot = structuredClone(p);
    expect(networkChecks(p, p.lesson!).every((check) => check.pass)).toBe(true);
    expect(p).toEqual(snapshot);
    const saved = readProject(JSON.parse(JSON.stringify(p)), activity(76));
    expect(defaultPingMode(saved)).toBe('spaced');
    expect(sendPings(saved, input)[0].replies).toBe(2);
    expect(sendPings(saved, input)[0].replies).toBe(4);
    setTimed(saved, false);
    expect(defaultPingMode(saved)).toBe('arp');
    setTimed(saved, true);
    expect(defaultPingMode(saved)).toBe('burst');
    saved.links = [];
    expect(sendPings(saved, input)[0].replies).toBe(0);
    expect(networkChecks(saved, saved.lesson!).every((check) => check.pass)).toBe(false);
  });
  it('does not restart a running simulation or interfere with immediate forwarding', () => {
    const p = lab(74);
    const manual = structuredClone(p);
    setTimed(manual, true);
    setTimed(manual, false);
    expect(defaultPingMode(manual)).toBe('arp');
    const [client, remote] = pcs(p);
    const input = [{ source: client.id, target: remote.address.ip }];
    expect(sendPings(p, input, 'burst')[0].replies).toBe(4);
    expect(defaultPingMode(p)).toBe('arp');
    expect(p.runtime?.timed).toBeFalsy();
  });
});
describe('PC echo requests with ARP discovery', () => {
  it('stops at each unresolved routed hop, saves learned addresses and rechecks physical links', () => {
    const p = solve(start(activity(1)));
    const [a, , b] = pcs(p);
    const send = (project: Project) => echoBatch(project, [{ source: a.id, target: b.address.ip }])[0];
    const cold = send(p);
    expect(cold.replies).toBe(2);
    const firstHop = cold.hops.filter((h) => h.frame.protocol === 'Echo request' && h.from.device === a.id);
    expect(firstHop).toHaveLength(4);
    const delivered = cold.hops.filter((h) => h.frame.protocol === 'Echo request' && h.to.device === b.id);
    expect(delivered).toHaveLength(2);
    expect(delivered[0].at).toBeGreaterThan(firstHop[2].at);
    const saved = readProject(JSON.parse(JSON.stringify(p)), activity(1));
    expect(send(saved).replies).toBe(4);
    saved.arp = saved.arp.filter((t) => t.ip !== b.address.ip);
    expect(send(saved).replies).toBe(3);
    saved.links = saved.links.filter((l) => l.a.device !== b.id && l.b.device !== b.id);
    expect(send(saved).replies).toBe(0);
  });
  it('shares actual ARP entries across senders without changing the result on an unrelated LAN', () => {
    const p = solve(start(activity(22)));
    const [a, b] = pcs(p);
    const target = '192.168.20.80';
    const first = { source: a.id, target };
    const second = { source: b.id, target };
    const send = (arr: Parameters<typeof echoBatch>[1]) => echoBatch(structuredClone(p), arr).map((t) => t.replies);
    expect(send([first, second])).toEqual([3, 4]);
    expect(send([second, first])).toEqual([4, 3]);
    expect(send([first, { ...second, startMs: 0 }])).toEqual([3, 3]);
    expect(send([first, { ...second, startMs: 50 }])).toEqual([3, 4]);
    expect(send([{ ...first, startMs: 50 }, second])).toEqual([4, 3]);
    expect(send([first, { ...second, startMs: 50, target: a.address.ip }])).toEqual([3, 4]);
    expect(send([first, { ...second, startMs: 50, target: '192.168.20.254' }])).toEqual([3, 0]);
    const dns = '192.168.20.50';
    expect(
      send([
        { ...first, target: dns },
        { ...second, target: dns },
      ]),
    ).toEqual([3, 3]);
    expect(send([first, { ...second, target: dns }])).toEqual([3, 3]);
  });
  it('keeps the starter order across renames and reloads, then uses the learned path', () => {
    const p = start(activity(22));
    const [a, b, , web] = pcs(p);
    b.name = 'Client-B';
    web.address.ip = '192.168.20.81';
    const batch = [a, b].map((pc) => ({ source: pc.id, target: web.address.ip }));
    const saved = readProject(JSON.parse(JSON.stringify(p)), activity(22));
    const cold = echoBatch(saved, batch);
    expect(cold.map((probe) => probe.replies)).toEqual([4, 3]);
    expect(cold[0].hops[0].at - cold[1].hops[0].at).toBe(50);
    expect(echoBatch(saved, batch).map((probe) => probe.replies)).toEqual([4, 4]);
    saved.links.length = 0;
    expect(echoBatch(saved, batch).map((probe) => probe.replies)).toEqual([0, 0]);
  });
  it('orders a simultaneous queue independently of selection order without swapping the results', () => {
    const p = solve(start(activity(47)));
    const [eng, sales, web] = pcs(p);
    const pair = [eng, sales].map((d) => ({ source: d.id, target: web.address.ip }));
    const cold = echoBatch(structuredClone(p), pair);
    expect(cold.map((probe) => probe.replies)).toEqual([3, 2]);
    expect(cold[0].hops[0].at).toBeGreaterThan(cold[1].hops[0].at);
    expect(cold[0].hops[0].at - cold[1].hops[0].at).toBeLessThan(50);
    expect(echoBatch(structuredClone(p), [pair[1], pair[0]]).map((probe) => probe.replies)).toEqual([2, 3]);
    expect(
      echoBatch(
        p,
        pair.map((q) => ({ ...q, startMs: 0 })),
      ).map((probe) => probe.replies),
    ).toEqual([2, 3]);
  });
  it('resolves a published NAT address on the ISP return path and honors cache expiration', () => {
    const p = lab(21);
    const [, server, outside] = pcs(p);
    const send = () => echoBatch(p, [{ source: server.id, target: outside.address.ip }])[0];
    const cold = send();
    expect(cold.replies).toBe(1);
    expect(cold.hops.some((h) => h.frame.protocol === 'ARP request' && h.frame.targetIP === '203.0.113.5')).toBe(true);
    expect(p.arp).toContainEqual(expect.objectContaining({ device: 2, source: 1, ip: '203.0.113.5' }));
    expect(send().replies).toBe(4);
    advance(p, 1200000);
    expect(send().replies).toBe(1);
  });
});
describe('switching, policies and services', () => {
  it('forwards on the surviving LACP member and accepts the SW-2 trunk repair from the CLI', () => {
    const p = start(activity(46));
    const client = pcs(p).find((d) => d.name === 'PC-2')!;
    const probe = () => ping(p, client.id, '192.168.20.20').replies;
    expect(cli(p, 2, 'show etherchannel summary').match(/bundled/g)).toHaveLength(1);
    expect(probe()).toBe(4);
    cli(p, 1, 'conf t', 'int fa0/1', 'shutdown', 'end');
    expect(probe()).toBe(0);
    cli(p, 2, 'conf t', 'int fa0/2', 'switchport mode trunk', 'switchport trunk allowed vlan 10,99', 'end');
    expect(probe()).toBe(0);
    cli(p, 2, 'conf t', 'int fa0/2', 'switchport trunk allowed vlan 10,20,99', 'end');
    expect(p.exercise!.values.member).toBe('trunk VLAN 10,20');
    expect(probe()).toBe(4);
    cli(p, 1, 'conf t', 'int fa0/1', 'no shutdown', 'end');
    expect(cli(p, 2, 'show etherchannel summary').match(/bundled/g)).toHaveLength(2);
    expect(networkChecks(p, 'PTL-0046').filter((r) => !r.pass)).toEqual([]);
  });
  it('keeps duplicate campus and corporate addresses on their own physical paths', () => {
    const p = solve(start(activity(50)));
    const host = (name: string) => pcs(p).find((d) => d.name === name)!;
    const send = (name: string, ip: string) => ping(p, host(name).id, ip);
    expect(host('Corp-PC').address.ip).toBe(host('PC-Faculty').address.ip);
    for (const name of ['PC-Faculty', 'PC-Student']) {
      expect(send(name, '192.168.30.10').replies).toBe(4);
      expect(send(name, '203.0.113.53').reason).toMatch(/No active route/);
    }
    expect(send('Corp-PC', '203.0.113.53').replies).toBe(4);
    expect(send('Corp-PC', '192.168.30.10').replies).toBe(0);
    expect(send('Guest-Laptop', '192.168.10.50').reason).toMatch(/policy/);
    cli(p, 5, 'conf t', 'int gi0/1', 'shutdown', 'end');
    expect(send('PC-Faculty', '192.168.30.10').replies).toBe(0);
    expect(send('Guest-Laptop', '203.0.113.53').replies).toBe(4);
    expect(send('Corp-PC', '203.0.113.53').replies).toBe(4);
  });
  it.each([74, 91])('waits for the physical next hop in lab %i and cancels resolution on link loss', (n) => {
    const p = solve(start(activity(n)));
    const [source, target] = pcs(p);
    const dest = target.address.v6 || target.address.ip;
    setTimed(p, true);
    const kind = n === 74 ? 'arp' : 'nd';
    expect(ping(p, source.id, dest).reason).toMatch(/in progress/);
    advance(p, 999);
    const restored = readProject(JSON.parse(JSON.stringify(p)), activity(n));
    expect(ping(restored, source.id, dest).replies).toBe(0);
    advance(restored, 1);
    expect(ping(restored, source.id, dest).replies).toBe(4);
    if (n === 74) {
      expect(restored.arp).toContainEqual(expect.objectContaining({ device: 1, source: 2, ip: '203.0.113.1' }));
      expect(restored.arp.some((e) => e.device === 1 && e.source === 3)).toBe(false);
    } else {
      expect(restored.runtime!.nd).toContainEqual(
        expect.objectContaining({ device: 1, peer: 2, ip: '2001:db8:12::2' }),
      );
    }
    const link = p.links.shift()!;
    advance(p, 10000);
    expect(p.runtime!.timers.some((t) => t.kind === kind)).toBe(false);
    expect(ping(p, source.id, dest).replies).toBe(0);
    connect(p, link.a, link.b);
    expect(ping(p, source.id, dest).reason).toMatch(/in progress/);
    advance(p, 1000);
    expect(ping(p, source.id, dest).replies).toBe(4);
  });
  it('blocks redundant ports, suspends incompatible bundles and survives a lost member', () => {
    const p = lab(17);
    const stp = spanningTree(p, 1);
    expect(stp.root.get(3)).toBe(1);
    expect(stp.ports.filter((t) => !t.forward)).toHaveLength(1);
    cli(p, 3, 'conf t', 'spanning-tree vlan 1 priority 0');
    expect(spanningTree(p, 1).root.get(2)).toBe(3);
    const q = lab(6);
    expect(cli(q, 1, 'show etherchannel summary').match(/bundled/g)).toHaveLength(2);
    q.links.shift();
    expect(ping(q, 3, '192.168.1.2').replies).toBe(4);
    setParameter(q, 'peer', 'passive');
    expect(ping(q, 3, '192.168.1.2').replies).toBe(0);
  });
  it('retains a hold timer and tracks the WAN per HSRP group', () => {
    const p = lab(32);
    const owner = (p: Project, ip: string) => converge(p, false, true).all.find((a) => a.virtual === ip)?.d.id;
    expect(owner(p, '192.168.1.1')).toBe(1);
    router(p, 1).running.ports[1].down = true;
    advance(p, 5000);
    expect(owner(p, '192.168.1.1')).toBeUndefined();
    advance(p, 5000);
    expect(owner(p, '192.168.1.1')).toBe(2);
    router(p, 1).running.ports[1].down = false;
    expect(owner(p, '192.168.1.1')).toBe(1);
    const q = lab(82);
    expect(owner(q, '192.168.10.1')).toBe(1);
    expect(owner(q, '192.168.20.1')).toBe(2);
    router(q, 1).running.ports[1].down = true;
    expect(owner(q, '192.168.10.1')).toBe(2);
  });
  it('tracks PAT collisions, expiry and static service demultiplexing', () => {
    const p = lab(20);
    for (const d of pcs(p).slice(0, 2))
      expect(networkPing(p, d.id, '198.51.100.10', 1, undefined, undefined, 'tcp', 80).replies).toBe(1);
    expect(new Set(p.runtime!.nat.map((a) => a.external)).size).toBe(2);
    advance(p, 300000);
    expect(p.runtime!.nat).toHaveLength(0);
    const published = lab(84),
      client = pcs(published)[2];
    expect(http(published, client, '203.0.113.2:8080')).toContain('DMZ-Portal');
    expect(http(published, client, '203.0.113.2')).toContain('DMZ-Web');
  });
  it('filters a renamed client by IP, transport and destination port, using ordered ACLs', () => {
    const p = lab(41),
      [a] = pcs(p);
    a.name = 'Renamed';
    const tcp = (port: number) => networkPing(p, a.id, '192.168.30.10', 1, undefined, undefined, 'tcp', port).replies;
    expect(tcp(80)).toBe(1);
    expect(tcp(22)).toBe(0);
    cli(
      p,
      1,
      'conf t',
      'ip access-list extended BLOCK',
      'deny tcp host 192.168.10.10 any eq www',
      'permit ip any any',
      'exit',
      'int gi0/0',
      'ip access-group BLOCK in',
    );
    expect(tcp(80)).toBe(0);
    expect(cli(p, 1, 'show access-lists')).toContain('1 matches');
    expect(networkChecks(p, p.lesson!).some((c) => !c.pass)).toBe(true);
  });
  it('reuses released leases, rejects unreachable relays and expires dynamic assignments', () => {
    const p = lab(59),
      [a, b] = pcs(p);
    a.name = 'Unrelated';
    releaseLease(p, a);
    expect(renewLease(p, a).text).toContain('ACK · 192.168.50.11');
    expect(b.address.ip).toBe('192.168.50.12');
    advance(p, 3600000);
    expect(a.address.ip).toBe('');
    const remote = lab(52);
    expect(renewLease(remote, pcs(remote)[0]).ok).toBe(true);
    setParameter(remote, 'route', 'Off');
    expect(renewLease(remote, pcs(remote)[0]).ok).toBe(false);
  });
  it('distinguishes a valid DNS reply, a disabled HTTP listener and an unreachable DNS server', () => {
    const p = lab(22),
      [a, , dns] = pcs(p);
    expect(resolveName(p, a, 'www.corp.local').ip).toBe('192.168.20.80');
    expect(http(p, a, 'www.corp.local')).toContain('200 OK');
    setParameter(p, 'http', 'Off');
    expect(() => http(p, a, 'www.corp.local')).toThrow(/unavailable/);
    p.links = p.links.filter((l) => l.a.device !== dns.id && l.b.device !== dns.id);
    expect(() => resolveName(p, a, 'web.corp.local')).toThrow();
  });
  it('delivers and retrieves the actual message while refusing missing mailboxes', () => {
    const p = lab(60),
      [a, b] = pcs(p);
    expect(clientCommand(p, b, 'pop3')).toBe('Mailbox empty.');
    expect(() => clientCommand(p, a, 'mail unknown@corp.local Test')).toThrow(/550/);
    clientCommand(p, a, 'mail bob@corp.local Red bicycle');
    expect(clientCommand(p, b, 'pop3')).toContain('Red bicycle');
  });
});

describe('state lifetime and switch enforcement', () => {
  it('warms an IPv6 neighbor cache on both legs and re-resolves after expiration', () => {
    const p = lab(92);
    const solicit = () =>
      ping(p, 4, '2001:db8:3::10', 1).hops.filter((t) => t.frame.protocol === 'Neighbor solicitation');
    expect(solicit().length).toBeGreaterThan(0);
    expect(solicit()).toHaveLength(0);
    expect(cli(p, 1, 'show ipv6 neighbors')).toContain('REACH');
    advance(p, 31000);
    expect(solicit().length).toBeGreaterThan(0);
  });
  it('admits return packets for an inspected exchange, then expires the session', () => {
    const p = lab(87),
      [inside, outside] = pcs(p);
    expect(networkPing(p, inside.id, outside.address.ip, 1, undefined, undefined, 'tcp', 443).replies).toBe(1);
    expect(cli(p, 1, 'show policy-map type inspect zone-pair sessions')).toContain(':443');
    expect(networkPing(p, outside.id, inside.address.ip, 1, undefined, undefined, 'tcp', 443).replies).toBe(0);
    advance(p, 301000);
    expect(p.runtime!.sessions).toHaveLength(0);
    setParameter(p, 'action', 'Pass');
    expect(networkPing(p, inside.id, outside.address.ip, 1, undefined, undefined, 'tcp', 443).replies).toBe(0);
  });
  it('rejects an inconsistent ARP binding at an untrusted edge', () => {
    const p = lab(39),
      [pc] = pcs(p);
    expect(ping(p, pc.id, pc.address.gateway).replies).toBe(4);
    pc.address.ip = '192.168.10.30';
    p.arp = [];
    expect(ping(p, pc.id, pc.address.gateway).replies).toBe(0);
    expect(cli(p, 2, 'show ip arp inspection statistics')).toContain('drop');
    setParameter(p, 'edge', 'Trusted');
    expect(ping(p, pc.id, pc.address.gateway).replies).toBe(4);
  });
  it('allocates from an arbitrary CLI pool, skipping reservations and aging only the lease', () => {
    const p = emptyProject();
    addDevice(p, 'router', 20, 20);
    const pc = addDevice(p, 'pc', 70, 50) as PC;
    connect(p, { device: 1, port: 0 }, { device: 2, port: 0 });
    cli(
      p,
      1,
      'conf t',
      'int gi0/0',
      'ip address 10.33.0.1 255.255.255.240',
      'no shut',
      'exit',
      'ip dhcp excluded-address 10.33.0.1 10.33.0.6',
      'ip dhcp pool TEST',
      'network 10.33.0.0 255.255.255.240',
      'default-router 10.33.0.1',
      'lease 0 0 1',
    );
    expect(renewLease(p, pc).text).toContain('ACK · 10.33.0.7');
    expect(cli(p, 1, 'show ip dhcp binding')).toContain('10.33.0.7');
    expect(ping(p, 2, '10.33.0.1').replies).toBe(4);
    advance(p, 60000);
    expect(pc.address.ip).toBe('');
  });
  it('uses a private snapshot for grading without changing timers, leases, counters or traffic', () => {
    const p = lab(86);
    const before = JSON.stringify(p);
    expect(networkChecks(p, p.lesson!).every((c) => c.pass)).toBe(true);
    expect(JSON.stringify(p)).toBe(before);
    const client = pcs(p)[2];
    expect(http(p, client, '203.0.113.10')).toContain('DMZ-Web');
    setParameter(p, 'acl', 'Detached');
    expect(() => http(p, client, '203.0.113.10')).toThrow();
  });
});

it('floods router LSAs only within an area and lists EIGRP and BGP advertisements separately from the RIB', () => {
  const p = lab(68);
  expect(cli(p, 1, 'show ip ospf database')).toContain('advertising router 3.3.3.3');
  cli(p, 1, 'conf t', 'router ospf 1', 'passive-interface default');
  expect(cli(p, 1, 'show ip ospf database')).not.toContain('advertising router 3.3.3.3');
  const q = lab(72);
  expect(cli(q, 1, 'show ip eigrp topology')).toContain('10.30.0.0/24 via 10.0.12.2 (33280/30720) · successor');
  const bgp = lab(77);
  expect(cli(bgp, 1, 'show ip bgp')).toContain('*> 172.16.200.0/24 203.0.113.13 65100');
  setParameter(bgp, 'network', 'None');
  expect(cli(bgp, 1, 'show ip bgp')).not.toContain('172.16.200.0/24');
});

it('copies real configuration into a virtual file and validates it again before restoring', () => {
  const p = start(activity(25));
  const original = router(p, 1).running.name;
  const target = 'tftp://192.168.1.250/r1.cfg';
  expect(cli(p, 1, 'copy running-config ' + target)).toContain('Stored r1.cfg');
  cli(p, 1, 'conf t', 'hostname DISASTER');
  expect(cli(p, 1, 'copy ' + target + ' startup-config')).toContain('restored');
  expect(router(p, 1).running.name).toBe('DISASTER');
  expect(router(p, 1).startup?.name).toBe(original);
  cli(p, 1, 'copy ' + target + ' running-config');
  expect(router(p, 1).running.name).toBe(original);
  p.runtime!.records.find((r) => r.kind === 'tftp.r1.cfg')!.value = '{}';
  expect(() => cli(p, 1, 'copy ' + target + ' running-config')).toThrow();
  expect(router(p, 1).running.name).toBe(original);
});
