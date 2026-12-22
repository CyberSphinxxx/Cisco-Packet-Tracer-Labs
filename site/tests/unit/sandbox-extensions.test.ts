import { describe, it, expect } from 'vitest';
import {
  start,
  getDevice,
  readProject,
  type Project,
  type PC,
  type Switch,
  type Router,
  type Activity,
} from '../../src/lib/sandbox/model';
import { execute, type Session } from '../../src/lib/sandbox/cli';
import { ping, advance } from '../../src/lib/sandbox/ethernet';
import { setParameter } from '../../src/lib/sandbox/networks/parameters';
import { clientCommand, http, resolveName, management } from '../../src/lib/sandbox/protocols/services';
import { associateDhcp, renewLease, setRadio } from '../../src/lib/sandbox/protocols/dhcp';
import { remoteLogin, remoteDevice } from '../../src/lib/sandbox/protocols/applications';
import { converge, lookup } from '../../src/lib/sandbox/protocols/routing';
import { setTimed } from '../../src/lib/sandbox/protocols/clock';
import { savedRadio, wireless, scan, radioSettings, wifiTable } from '../../src/lib/sandbox/protocols/wireless';

const setup: Record<number, Record<string, string>> = {
  80: { mode: 'Client', domain: 'NETWAY', rev: '0', middle: 'Forward' },
  23: { ntp: 'NTP', host: 'Remote', level: '5' },
  64: { r: 'Read only', sw: 'Read only', nms: '10.50.0.100' },
  '3': { svi: 'On', ssh: '2', vty: 'SSH', login: 'Local' },
  '6': { local: 'passive', peer: 'active', member: 'trunk VLAN 10,20' },
  '17': { a: '4096', b: '8192', c: '32768', cost: '4', guard: 'On' },
  '22': { client: '192.168.20.50', dns: 'On', record: '192.168.20.80', alias: 'www.corp.local', http: 'On' },
  '32': { hold: '10 s', priority: '110', preempt: 'On' },
  '35': { ssid: 'Office', auth: 'WPA2-Personal', profile: 'Matching', dhcp: 'On' },
  '59': { excluded: '10', max: '254' },
  '60': { mx: 'MAIL', domain: 'corp.local', smtp: 'On', pop: 'On', users: 'Alice and Bob' },
  '62': { bind: 'Applied', scope: 'Corp-PC only', sequence: 'Exceptions first', final: 'Permit', nd: 'Permit' },
  '63': { host: '192.168.10.50', method: 'RADIUS then local', local: 'On' },
  '65': { power: 'On', voice: '20', data: '10', tftp: '192.168.20.1' },
  '66': { power: 'no shutdown', option: '192.168.100.5', profile: 'On' },
  '67': { vlan: '30', acl: 'Gi0/0.30 inbound' },
  '68': { a: '100', b: '100', route: 'On', orig: 'On' },
  '70': { as: '100', passive: 'Active', range: '172.16.0.0/22', auto: 'Off' },
  '72': { as: '50', weights: 'Default', passive: 'Active' },
  '76': { peer: '203.0.113.10', profile: 'Matching', binding: 'Gi0/0', traffic: 'Private LANs' },
  '77': { remote: '65100', rib: '172.16.200.0/24', network: '172.16.200.0/24' },
  '88': { west: '1', client: 'CORP-WIFI', east: '11', ssid: 'CORP-WIFI', profile: 'Matching' },
  '89': { power: 'no shutdown', radius: '192.168.20.50', profile: '802.1X' },
};
function activity(n: number): Activity {
  const id = 'PTL-' + String(n).padStart(4, '0');
  return { kind: 'network', id, title: id, revision: 1 };
}
function lab(n: number) {
  const p = start(activity(n));
  for (const [k, v] of Object.entries(setup[n])) setParameter(p, k, v);
  return p;
}
function restore(p: Project, n: number) {
  return readProject(JSON.parse(JSON.stringify(p)), activity(n));
}
function cli(p: Project, id: number, ...cmds: string[]) {
  const d = getDevice(p, id);
  if (d.type === 'pc') throw new Error('Choose IOS');
  let s: Session = { mode: 'exec' },
    out = '';
  for (const cmd of cmds) {
    const result = execute(p, d, s, cmd);
    s = result.session;
    out = result.output;
  }
  return out;
}
const pcs = (p: Project) => p.devices.filter((d) => d.type === 'pc') as PC[];
const route = (p: Project, ip = '10.30.0.10') => lookup(converge(p), 1, ip);
describe('protocol clocks', () => {
  it('steps through OSPF, holds a silent peer, reroutes and resynchronizes on resume', () => {
    const p = lab(68);
    expect(cli(p, 1, 'simulation timers on')).toContain('INIT');
    expect(route(p)).toBeUndefined();
    expect(cli(p, 1, 'simulation advance 3')).toContain('EXCHANGE');
    const q = restore(p, 68);
    advance(q, 2000);
    expect(route(q)?.via).toBe('10.0.12.2');
    cli(q, 2, 'simulation pause ospf');
    advance(q, 34999);
    expect(route(q)?.via).toBe('10.0.12.2');
    advance(q, 1);
    expect(route(q)?.via).toBe('10.0.13.2');
    cli(q, 2, 'simulation resume ospf');
    advance(q, 5000);
    expect(route(q)?.via).toBe('10.0.12.2');
    cli(q, 1, 'clear ip ospf process');
    expect(route(q)).toBeUndefined();
    cli(q, 1, 'simulation timers off');
    expect(route(q)?.via).toBe('10.0.12.2');
  });
  it.each([
    [72, 'eigrp', 2, 15, '10.30.0.10', 'D'],
    [77, 'bgp', 3, 180, '172.16.200.10', 'B'],
  ] as const)('withdraws %i at the advertised hold deadline', (n, kind, ready, hold, dst, code) => {
    const p = lab(n);
    setTimed(p, true);
    advance(p, ready * 1000 - 1);
    expect(route(p, dst)).toBeUndefined();
    advance(p, 1);
    expect(route(p, dst)?.code).toBe(code);
    cli(p, 2, 'simulation pause ' + kind);
    advance(p, (hold - ready) * 1000 - 1);
    expect(route(p, dst)?.code).toBe(code);
    advance(p, 1);
    expect(route(p, dst)).toBeUndefined();
    cli(p, 2, 'simulation resume ' + kind);
    advance(p, ready * 1000);
    expect(route(p, dst)?.code).toBe(code);
  });
  it('negotiates the lower BGP hold time and rejects unusable intervals', () => {
    const p = lab(77),
      d = getDevice(p, 1) as Router;
    const asn = converge(p).adj.find((a) => a.link.src.d.id === d.id)!.process.asn;
    cli(p, 1, 'conf t', 'router bgp ' + asn, 'timers bgp 2 9', 'end');
    expect(() => cli(p, 1, 'conf t', 'router bgp ' + asn, 'timers bgp 5 4')).toThrow();
    setTimed(p, true);
    expect(p.runtime!.timers.filter((t) => t.kind === 'bgp').map((t) => t.hold)).toEqual([9000, 9000]);
  });
  it('progresses through STP states and times out a silent LACP partner', () => {
    const p = lab(17);
    setTimed(p, true);
    expect(cli(p, 1, 'show timers')).toContain('Listening');
    advance(p, 15000);
    expect(cli(p, 1, 'show timers')).toContain('Learning');
    advance(p, 15000);
    expect(cli(p, 1, 'show timers')).toContain('Forwarding');
    const q = lab(6);
    setTimed(q, true);
    advance(q, 2000);
    expect(cli(q, 1, 'show timers')).toContain('Distributing');
    cli(q, 2, 'simulation pause lacp');
    advance(q, 90000);
    expect(cli(q, 1, 'show timers')).toContain('DOWN');
  });
  it('holds the active gateway through the HSRP timeout and preempts when it returns', () => {
    const p = lab(32);
    setTimed(p, true);
    const owner = () => p.runtime!.active[0]?.device;
    const first = owner();
    expect(first).toBeDefined();
    cli(p, first!, 'simulation pause hsrp');
    advance(p, 9999);
    expect(owner()).toBe(first);
    advance(p, 1);
    expect(owner()).not.toBe(first);
    cli(p, first!, 'simulation resume hsrp');
    expect(owner()).toBe(first);
  });
  it('uses T1, retries at T2 and drops an unrenewed address on expiry', () => {
    const p = lab(59),
      [client, server] = pcs(p);
    server.services = {
      staticPool: {
        start: '192.168.50.20',
        end: '192.168.50.22',
        mask: '255.255.255.0',
        gateway: '192.168.50.1',
        seconds: 60,
      },
    };
    setTimed(p, true);
    expect(renewLease(p, client).text).toContain('ACK · 192.168.50.20');
    advance(p, 30000);
    expect(p.runtime?.leases.find((x) => x.client === client.id)?.expires).toBe(90000);
    server.services.servers = [{ name: 'dhcp', on: false }];
    (getDevice(p, 1) as Router).services = { servers: [{ name: 'dhcp', on: false }] };
    advance(p, 52500);
    expect(p.runtime?.events.some((t) => t.message.startsWith('T2'))).toBe(true);
    expect(client.address.ip).toBe('192.168.50.20');
    advance(p, 7500);
    expect(client.address.ip).toBe('');
  });
});
describe('radio admission and mobility', () => {
  it('uses a projected AP link, overlap, movement and key confirmation', () => {
    const p = lab(88),
      [server, a] = pcs(p),
      original = structuredClone(p.links);
    const west = getDevice(p, 3),
      east = getDevice(p, 4);
    a.radio = { ...radioSettings(p, a)!, ap: undefined };
    a.x = west.x;
    a.y = west.y;
    expect(wireless(p, true).clients.get(a.id)?.beacon?.ap.id).toBe(3);
    a.x = east.x;
    a.y = east.y;
    expect(wireless(p, true).clients.get(a.id)?.beacon?.ap.id).toBe(4);
    expect(p.runtime!.events.some((t) => t.message.includes('Roam'))).toBe(true);
    expect(ping(p, a.id, server.address.ip).replies).toBe(4);
    east.radio = { ...radioSettings(p, east)!, channel: 1 };
    expect(scan(p, a)[0].overlap).toBeGreaterThan(0);
    a.radio.profile = 'wrong';
    expect(wifiTable(p)).toContain('key confirmation failed');
    expect(ping(p, a.id, server.address.ip).replies).toBe(0);
    expect(p.links).toEqual(original);
    expect(wifiTable(restore(p, 88))).toContain('failed');
  });
  it('requires a reachable controller and RADIUS acceptance before four-way confirmation', () => {
    const p = lab(89),
      [controller, radius, , laptop] = pcs(p);
    setTimed(p, true);
    expect(wifiTable(p)).toContain('CAPWAP discovery failed');
    advance(p, 30000);
    expect(wifiTable(p)).toContain('CAPWAP Discovery');
    advance(p, 1500);
    expect(wifiTable(p)).toContain('Probe response');
    advance(p, 2000);
    expect(wifiTable(p)).toContain('EAPOL-Key');
    advance(p, 1000);
    expect(wifiTable(p)).toContain('Associated');
    expect(ping(p, laptop.id, controller.address.ip).replies).toBe(4);
    radius.services = { users: ['other'] };
    expect(wifiTable(p)).toContain('Access-Reject');
    expect(ping(p, laptop.id, controller.address.ip).replies).toBe(0);
    radius.services.servers = [{ name: 'radius', on: false }];
    expect(wifiTable(p)).toContain('RADIUS timeout');
    controller.services = { servers: [{ name: 'capwap', on: false }] };
    expect(wifiTable(p)).toContain('CAPWAP discovery failed');
  });
  it('requires a fresh association when the radio comes back', () => {
    const p = lab(35),
      [server, a] = pcs(p);
    setTimed(p, true);
    advance(p, 30000);
    expect(ping(p, a.id, server.address.ip).replies).toBe(4);
    a.radio = { ...radioSettings(p, a)!, enabled: false };
    expect(wifiTable(p)).toContain('disabled');
    a.radio.enabled = true;
    expect(wifiTable(p)).toContain('Probe response');
    advance(p, 2000);
    expect(ping(p, a.id, server.address.ip).replies).toBe(4);
  });
});
describe('sessions and application transactions', () => {
  it('uses resolver answers and alias TTLs, checks the requested HTTPS name and keeps page text inert', () => {
    const p = lab(22),
      [pc, , dns, web] = pcs(p);
    pc.services = { resolver: dns.address.ip };
    dns.services = {
      zone: [
        { name: 'learn.test', type: 'CNAME', value: 'srv.test', ttl: 10 },
        { name: 'srv.test', type: 'A', value: web.address.ip, ttl: 100 },
      ],
    };
    web.services = {
      servers: [{ name: 'https', on: true }],
      certificate: 'learn.test',
      pages: [{ path: '/one', text: '<p>hello</p>' }],
    };
    expect(http(p, pc, 'https://learn.test/one')).toContain('200 OK · <p>hello</p>');
    expect(clientCommand(p, pc, 'netstat')).toContain('TLS');
    expect(() => http(p, pc, 'https://srv.test')).toThrow(/certificate/);
    expect(http(p, pc, 'https://learn.test/other')).toContain('404');
    dns.services.servers = [{ name: 'dns', on: false }];
    expect(resolveName(p, pc, 'learn.test').answer).toContain('cached');
    const restored = restore(p, 22);
    advance(restored, 10000);
    expect(() => resolveName(restored, pcs(restored)[0], 'learn.test')).toThrow(/respond/);
    dns.services.servers = [];
    dns.services.zone![0].value = 'learn.test';
    clientCommand(p, pc, 'ipconfig /flushdns');
    expect(() => resolveName(p, pc, 'learn.test')).toThrow(/alias loop/);
  });
  it('checks RADIUS reject vs timeout, local fallback and SSH idle expiry', () => {
    const p = lab(63),
      [client, server] = pcs(p),
      ip = '192.168.10.1';
    server.services = { users: ['student'] };
    expect(() => remoteLogin(p, client, ip, 'admin')).toThrow(/Access-Reject/);
    expect(remoteLogin(p, client, ip, 'student').id).toBe(1);
    expect(cli(p, 1, 'show ssh')).toContain('student');
    server.services.servers = [{ name: 'radius', on: false }];
    expect(remoteLogin(p, client, ip, 'admin').id).toBe(1);
    advance(p, 300000);
    expect(() => remoteDevice(p, client, ip)).toThrow(/closed/);
    cli(p, 1, 'conf t', 'aaa authentication login default group radius', 'end');
    expect(() => remoteLogin(p, client, ip, 'admin')).toThrow(/timeout/);
  });
  it('checks IPsec proposals on traffic, expires and clears negotiated state', () => {
    const p = lab(76),
      [a, b] = pcs(p);
    const send = () => ping(p, a.id, b.address.ip).replies;
    cli(p, 3, 'conf t', 'crypto isakmp policy 10', 'encryption aes 256', 'lifetime 30', 'end');
    expect(send()).toBe(0);
    expect(p.runtime?.events.some((e) => e.message.includes('proposal'))).toBe(true);
    cli(p, 1, 'conf t', 'crypto isakmp policy 10', 'encryption aes 256', 'end');
    expect(send()).toBe(4);
    expect(cli(p, 1, 'show crypto isakmp sa')).toContain('QM_IDLE');
    advance(p, 30000);
    expect(cli(p, 1, 'show crypto isakmp sa')).not.toContain('QM_IDLE');
    expect(send()).toBe(4);
    cli(p, 3, 'clear crypto sa');
    expect(cli(p, 1, 'show crypto isakmp sa')).not.toContain('QM_IDLE');
  });
  it('sends and retrieves a virtual file, respecting service shutdown', () => {
    const p = lab(22),
      [a, , , web] = pcs(p);
    web.services = { servers: [{ name: 'ftp', on: true }] };
    const run = (cmd: string) => clientCommand(p, a, 'ftp ' + web.address.ip + ' ' + cmd);
    expect(run('put notes.txt lesson one')).toContain('Stored');
    expect(run('dir')).toContain('notes.txt');
    expect(run('get notes.txt')).toBe('lesson one');
    web.services.servers![0].on = false;
    expect(() => run('dir')).toThrow(/unavailable/);
  });
  it('registers SCCP extensions, rings, connects and hangs up', () => {
    const p = lab(65),
      [a, , b] = pcs(p);
    const run = (d: PC, cmd: string) => clientCommand(p, d, cmd);
    expect(run(a, 'register')).toContain('1001');
    expect(run(b, 'register')).toContain('1002');
    expect(run(a, 'call 1002')).toContain('Ringing');
    expect(() => run(a, 'answer')).toThrow();
    expect(run(b, 'answer')).toContain('Connected');
    expect(run(b, 'netstat')).toContain('RTP');
    expect(run(a, 'hangup')).toContain('ended');
    expect(run(b, 'netstat')).not.toContain('RTP');
  });
  it('keeps wired IoT peers connected while the mobile AP is in the wrong VLAN', () => {
    const p = start(activity(67));
    const [, db, ctrl, led, mobile] = pcs(p);
    const ap = getDevice(p, 3);
    expect(savedRadio(p, ap, 'completed')?.ssid).toBe('SmartIoT');
    expect(ping(p, ctrl.id, led.address.ip).replies).toBe(4);
    expect(ping(p, ctrl.id, db.address.ip).replies).toBe(4);
    expect(ping(p, ctrl.id, mobile.address.ip).replies).toBe(0);
    cli(p, 2, 'conf t', 'interface fa0/13', 'switchport access vlan 30', 'end');
    expect(p.exercise?.values.vlan).toBe('30');
    expect(ping(p, ctrl.id, mobile.address.ip).replies).toBe(4);
    setParameter(p, 'acl', 'Gi0/0.30 inbound');
    expect(ping(p, ctrl.id, db.address.ip).replies).toBe(0);
    setRadio(p, mobile, savedRadio(p, mobile, 'starter'));
    expect(mobile.address.ip).toMatch(/^169\.254\./);
    setRadio(p, mobile);
    expect(ping(p, ctrl.id, mobile.address.ip).replies).toBe(4);
  });
  it('requires an IoT registration and persists output state', () => {
    const p = lab(67),
      [, , ctrl, led] = pcs(p);
    const run = (cmd: string) => clientCommand(p, ctrl, 'iot ' + cmd + ' ' + led.address.ip);
    expect(() => run('on')).toThrow(/Register/);
    expect(run('register')).toContain('OFF');
    expect(run('on')).toContain('ON');
    expect(restore(p, 67).runtime?.iot[0].on).toBe(true);
    expect(run('off')).toContain('OFF');
  });
});
describe('IOS controls use the forwarding path', () => {
  it('polls NTP, recovers after listener loss and forwards configuration events to the collector', () => {
    const p = lab(23),
      server = pcs(p).find((d) => d.address.ip === '192.168.1.100')!;
    cli(p, 1, 'conf t', 'ntp server 192.168.1.100', 'logging host 192.168.1.100', 'logging trap notifications', 'end');
    expect(cli(p, 1, 'show ntp status')).toContain('synchronized to 192.168.1.100');
    expect(clientCommand(p, server, 'show logs')).toContain('%SYS-5');
    server.services = { servers: [{ name: 'ntp', on: false }] };
    setTimed(p, true);
    advance(p, 64000);
    expect(cli(p, 1, 'show ntp status')).toContain('unsynchronized');
    server.services.servers![0].on = true;
    advance(p, 64000);
    expect(cli(p, 1, 'show ntp status')).toContain('synchronized to 192.168.1.100');
  });
  it('restricts a read-only SNMP agent by source ACL', () => {
    const p = lab(64),
      manager = pcs(p).find((d) => d.address.ip === '10.50.0.100')!;
    const query = () => management(p, manager, '10.50.0.1', 'snmp');
    cli(p, 1, 'conf t', 'snmp-server community lab ro 10', 'snmp-server location branch', 'end');
    expect(query).toThrow(/denied/);
    cli(p, 1, 'conf t', 'access-list 10 permit host 10.50.0.100', 'end');
    expect(query()).toContain('sysLocation.0 = branch');
    expect(cli(p, 1, 'show snmp')).toContain('1 reads');
  });
  it('negotiates on selected traffic and denies a mismatched map', () => {
    const p = lab(76),
      [a, b] = pcs(p);
    cli(
      p,
      3,
      'conf t',
      'crypto ipsec transform-set vpn esp-aes esp-sha-hmac',
      'crypto map outside 10 ipsec-isakmp',
      'set peer 203.0.113.10',
      'set transform-set vpn',
      'match address 110',
      'exit',
      'interface gi0/0',
      'crypto map outside',
      'end',
    );
    const send = () => ping(p, b.id, a.address.ip, 1).replies;
    expect(send()).toBe(0);
    cli(p, 3, 'conf t', 'access-list 110 permit ip 192.168.200.0 0.0.0.255 192.168.100.0 0.0.0.255', 'end');
    setTimed(p, true);
    expect(send()).toBe(0);
    advance(p, 2000);
    expect(cli(p, 3, 'show crypto isakmp sa')).toContain('Peer authentication');
    advance(p, 2000);
    expect(send()).toBe(1);
    expect(cli(p, 3, 'show crypto ipsec sa')).toContain('encapsulated');
    cli(p, 3, 'conf t', 'no access-list 110', 'end');
    expect(send()).toBe(0);
  });
  it('delivers mail using custom accounts and an explicit server with independent POP3 state', () => {
    const p = lab(22),
      [sender, reader, , server] = pcs(p);
    server.services = {
      users: ['reader'],
      domain: 'demo.test',
      servers: [
        { name: 'smtp', on: true },
        { name: 'pop3', on: false },
      ],
    };
    sender.services = { mailServer: server.address.ip };
    reader.services = { mailServer: server.address.ip, mailbox: 'reader' };
    expect(() => clientCommand(p, sender, 'mail nobody@demo.test message')).toThrow(/550/);
    expect(clientCommand(p, sender, 'mail reader@demo.test message')).toContain('250');
    expect(() => clientCommand(p, reader, 'pop3')).toThrow(/unavailable/);
    server.services.servers![1].on = true;
    expect(clientCommand(p, reader, 'pop3')).toContain('message');
  });
});
it('learns VTP databases through live trunks and retains the last database if the server is silent', () => {
  const p = lab(80),
    client = getDevice(p, 3) as Switch;
  expect(cli(p, 3, 'show vtp status')).toContain('revision 7');
  expect(client.vlans.map((t) => t.name)).toEqual(['default', 'ENG', 'HR', 'FIN']);
  expect(() => cli(p, 3, 'conf t', 'vlan 40')).toThrow(/VTP client/);
  setTimed(p, true);
  cli(p, 1, 'simulation pause vtp', 'conf t', 'vlan 40', 'name Marketing', 'end');
  advance(p, 5000);
  expect(client.vlans.some((x) => x.id === 40)).toBe(false);
  cli(p, 1, 'simulation resume vtp');
  advance(p, 1000);
  expect(cli(p, 3, 'show timers')).toContain('Request');
  advance(p, 1000);
  expect(client.vlans.find((x) => x.id === 40)?.name).toBe('Marketing');
  cli(p, 2, 'conf t', 'vtp mode off', 'end');
  cli(p, 1, 'conf t', 'no vlan 40', 'end');
  advance(p, 3000);
  expect(client.vlans.some((x) => x.id === 40)).toBe(true);
});
it('enforces the VTY source list, role, idle timer and host key status', () => {
  const p = lab(3),
    [client] = pcs(p),
    ip = '192.168.1.2';
  cli(
    p,
    1,
    'conf t',
    'username student',
    'ip domain-name demo.test',
    'crypto key generate rsa modulus 2048',
    'ip ssh version 2',
    'line vty 0 4',
    'login local',
    'transport input ssh',
    'access-class 20 in',
    'exec-timeout 0 10',
    'end',
  );
  expect(() => remoteLogin(p, client, ip, 'student')).toThrow(/VTY/);
  cli(p, 1, 'conf t', 'access-list 20 permit host 192.168.1.10', 'end');
  expect(() => remoteLogin(p, client, ip, 'other')).toThrow(/identity/);
  expect(remoteLogin(p, client, ip, 'student').id).toBe(1);
  advance(p, 10000);
  expect(() => remoteDevice(p, client, ip)).toThrow(/timed out/);
  cli(p, 1, 'conf t', 'crypto key zeroize rsa', 'end');
  expect(() => remoteLogin(p, client, ip, 'student')).toThrow();
});
it('negotiates explicit site-to-site maps in free practice with no lab profile', () => {
  const p = lab(76),
    [a, b] = pcs(p);
  delete p.exercise;
  p.lesson = null;
  for (const [id, iface, local, remote, peer, next] of [
    [1, 1, 100, 200, '198.51.100.10', '203.0.113.9'],
    [3, 0, 200, 100, '203.0.113.10', '198.51.100.9'],
  ] as const) {
    cli(
      p,
      id,
      'conf t',
      'ip route ' + peer + ' 255.255.255.255 ' + next,
      'ip route 192.168.' + remote + '.0 255.255.255.0 ' + next,
      'access-list 110 permit ip 192.168.' + local + '.0 0.0.0.255 192.168.' + remote + '.0 0.0.0.255',
      'crypto isakmp key lab address ' + peer,
      'crypto ipsec transform-set vpn esp-aes esp-sha-hmac',
      'crypto map outside 10 ipsec-isakmp',
      'set peer ' + peer,
      'set transform-set vpn',
      'match address 110',
      'exit',
      'interface gi0/' + iface,
      'crypto map outside',
      'end',
    );
  }
  expect(converge(p).overlay).toHaveLength(2);
  expect(ping(p, a.id, b.address.ip).replies).toBe(4);
  expect(cli(p, 1, 'show crypto ipsec sa')).toContain('QM_IDLE');
  cli(p, 1, 'conf t', 'crypto isakmp key mismatch address 198.51.100.10', 'end');
  expect(ping(p, a.id, b.address.ip).replies).toBe(0);
});
it('advances short leases over an hour and restores timers on older projects', () => {
  const p = lab(59),
    [client, server] = pcs(p);
  server.services = {
    staticPool: {
      start: '192.168.50.20',
      end: '192.168.50.22',
      mask: '255.255.255.0',
      gateway: '192.168.50.1',
      seconds: 2,
    },
  };
  expect(renewLease(p, client).ok).toBe(true);
  const lease = p.runtime!.leases.find((t) => t.client === client.id)!;
  delete lease.renew;
  delete lease.rebind;
  const q = restore(p, 59);
  setTimed(q, true);
  advance(q, 3600000);
  expect(pcs(q)[0].address.ip).toBe('192.168.50.20');
  expect(q.runtime!.leases.find((x) => x.client === client.id)?.expires).toBe(3602000);
});
it('steps from a hello to the next hold or state transition', () => {
  const p = lab(68);
  setTimed(p, true);
  expect(cli(p, 1, 'simulation next')).toContain('2WAY');
  expect(p.clock).toBe(1000);
  cli(p, 1, 'simulation advance 500 ms');
  cli(p, 1, 'simulation next');
  expect(p.clock).toBe(2000);
});
it('distinguishes A, AAAA and MX for the same name and uses the MX for delivery', () => {
  const p = lab(22),
    [a, b, dns, mail] = pcs(p);
  a.services = { resolver: dns.address.ip };
  dns.services = {
    zone: [
      { name: 'example.test', type: 'A', value: dns.address.ip, ttl: 45 },
      { name: 'example.test', type: 'AAAA', value: '2001:db8::20', ttl: 10 },
      { name: 'example.test', type: 'MX', value: 'mail.example.test', ttl: 20 },
      { name: 'mail.example.test', type: 'A', value: mail.address.ip, ttl: 100 },
    ],
  };
  mail.services = {
    domain: 'example.test',
    users: ['receiver'],
    servers: [
      { name: 'smtp', on: true },
      { name: 'pop3', on: true },
    ],
  };
  b.services = { mailbox: 'receiver', domain: 'example.test', resolver: dns.address.ip };
  expect(clientCommand(p, a, 'nslookup example.test')).toContain(dns.address.ip);
  expect(clientCommand(p, a, 'nslookup -type=AAAA example.test')).toContain('2001:db8::20');
  expect(clientCommand(p, a, 'nslookup -type=MX example.test')).toContain('mail.example.test');
  expect(clientCommand(p, a, 'mail receiver@example.test Test message')).toContain('250');
  expect(clientCommand(p, b, 'pop3')).toContain('Test message');
  expect(restore(p, 22).runtime!.dns.filter((x) => x.client === a.id)).toHaveLength(3);
});
it('uses static and dynamic IOS host entries for named pings', () => {
  const p = lab(22),
    [, , dns, web] = pcs(p);
  dns.services = { zone: [{ name: 'server.test', type: 'A', value: web.address.ip, ttl: 45 }] };
  cli(p, 1, 'conf t', 'ip name-server ' + dns.address.ip, 'ip host local.test ' + dns.address.ip, 'end');
  expect(cli(p, 1, 'ping server.test')).toContain('5/5');
  expect(cli(p, 1, 'show hosts')).toContain('server.test');
  cli(p, 1, 'clear host *', 'conf t', 'no ip domain lookup', 'end');
  expect(cli(p, 1, 'show hosts')).not.toContain('server.test');
  expect(() => cli(p, 1, 'ping server.test')).toThrow(/disabled/);
  expect(cli(p, 1, 'ping local.test')).toContain('5/5');
});
it('expires the controller session when keepalives stop and rejoins on recovery', () => {
  const p = lab(66);
  setTimed(p, true);
  advance(p, 45000);
  expect(wifiTable(p)).toContain('Associated');
  cli(p, 3, 'simulation pause capwap');
  advance(p, 90000);
  expect(wifiTable(p)).toContain('CAPWAP DOWN');
  cli(p, 3, 'simulation resume capwap');
  advance(p, 4000);
  expect(wifiTable(p)).toContain('Associated');
});
it('keeps timed events in chronological order with a single controller Run transition', () => {
  const p = lab(89);
  setTimed(p, true);
  advance(p, 40000);
  const events = p.runtime!.events;
  expect(events.filter((t) => /^CAPWAP #\d+ · Run$/.test(t.message))).toHaveLength(1);
  const times = events.map((e) => e.at);
  expect(times).toEqual([...times].sort((a, b) => a - b));
});
describe('Packet Tracer device observations', () => {
  it('restores the controller port and discovers the AP using DHCP option 43', () => {
    const p = start(activity(66));
    const [controller, admin, laptop] = pcs(p);
    const probe = () => ping(p, admin.id, controller.address.ip).replies;
    expect(probe()).toBe(0);
    cli(p, 2, 'conf t', 'int fa0/1', 'no shut', 'end');
    expect(probe()).toBe(4);
    expect(wifiTable(p)).toContain('CAPWAP discovery failed');
    cli(p, 1, 'conf t', 'ip dhcp pool CAPWAP_MGMT', 'option 43 ip 192.168.100.5', 'end');
    expect(p.exercise?.values.option).toBe(controller.address.ip);
    setParameter(p, 'profile', 'On');
    expect(ping(p, laptop.id, controller.address.ip).replies).toBe(4);
    cli(p, 1, 'conf t', 'ip dhcp pool CAPWAP_MGMT', 'no option 43', 'end');
    expect(probe()).toBe(4);
    expect(wifiTable(p)).toContain('CAPWAP discovery failed');
  });
  it('distinguishes a down authentication server port from an unavailable controller', () => {
    const p = start(activity(89));
    const [controller, radius, admin, laptop] = pcs(p);
    setParameter(p, 'radius', radius.address.ip);
    setParameter(p, 'profile', '802.1X');
    expect(ping(p, admin.id, radius.address.ip).replies).toBe(0);
    expect(ping(p, admin.id, controller.address.ip).replies).toBe(4);
    expect(wifiTable(p)).toContain('RADIUS timeout');
    cli(p, 2, 'conf t', 'int fa0/10', 'no shutdown', 'end');
    expect(ping(p, admin.id, radius.address.ip).replies).toBe(4);
    expect(ping(p, laptop.id, controller.address.ip).replies).toBe(4);
    cli(p, 2, 'conf t', 'int fa0/1', 'shutdown', 'end');
    expect(wifiTable(p)).toContain('CAPWAP discovery failed');
  });
  it('restores the actual trunk and spanning tree on SW-Floor1 with the ticket commands', () => {
    const p = start(activity(95));
    const [a, b] = pcs(p);
    expect(ping(p, a.id, b.address.ip).replies).toBe(0);
    cli(
      p,
      2,
      'conf t',
      'no spanning-tree vlan 10 priority 4096',
      'interface FastEthernet0/1',
      'no switchport trunk native vlan 99',
      'switchport trunk allowed vlan 10,20',
      'end',
    );
    expect(p.exercise?.values).toMatchObject({ priority: '32768', native: '1', list: '10,20' });
    expect(ping(p, a.id, b.address.ip).replies).toBe(4);
  });
  it('elects the HSRP gateway after configuring a shared group and version', () => {
    const p = start(activity(32));
    const [a, , web] = pcs(p);
    expect(ping(p, a.id, web.address.ip).replies).toBe(0);
    for (const id of [1, 2])
      cli(
        p,
        id,
        'conf t',
        'interface gi0/0/1',
        'standby version 2',
        'standby 1 ip 192.168.1.1',
        'standby 1 priority ' + (id === 1 ? '110' : '100'),
        'standby 1 preempt',
        'end',
      );
    expect(cli(p, 1, 'show standby')).toMatch(/Active 192\.168\.1\.1 .*version 2/);
    expect(cli(p, 2, 'show standby')).toContain('Standby 192.168.1.1');
    expect(ping(p, a.id, web.address.ip).replies).toBe(4);
    cli(p, 2, 'conf t', 'int gi0/0/1', 'standby version 1', 'end');
    expect(cli(p, 2, 'show standby')).toContain('Active 192.168.1.1');
  });
  it('replays the guide on S1 with protected local login, retries, idle timeout and privilege', () => {
    const p = start(activity(3)),
      client = pcs(p)[0],
      target = '192.168.1.2';
    const sw = getDevice(p, 1) as Switch;
    let state: Session = { mode: 'user' };
    const run = (line: string) => {
      const r = execute(p, sw, state, line);
      state = r.session;
      return r.output;
    };
    for (const line of [
      'en',
      'conf t',
      'hostname S1',
      'interface vlan 1',
      'ip address 192.168.1.2 255.255.255.0',
      'no shutdown',
      'exit',
      'ip default-gateway 192.168.1.1',
      'ip domain-name lab.local',
      'crypto key generate rsa',
    ])
      run(line);
    expect(run('0')).toContain('Choose');
    expect(run('1024')).toContain('[OK]');
    for (const line of [
      'ip ssh version 2',
      'ip ssh time-out 10',
      'ip ssh authentication-retries 1',
      'username admin privilege 15 secret adminpass123',
      'enable secret cisco123',
      'line vty 0 15',
      'transport input ssh',
      'login local',
      'exec-timeout 0 10',
      'exit',
      'service password-encryption',
      'banner motd # Authorized Administrative Access Only! #',
      'end',
      'copy running-config startup-config',
      '',
    ])
      run(line);
    expect(run('show ip ssh')).toContain('version 2.0');
    expect(run('show run | inc username')).toContain('privilege 15');
    expect(run('sh ip int br')).toMatch(/Vlan1\s+192\.168\.1\.2/);
    const auth = (a?: string) => remoteLogin(p, client, target, 'admin', a);
    expect(() => auth()).toThrow(/Password/);
    expect(() => remoteDevice(p, client, target)).toThrow(/closed/);
    expect(() => auth('incorrect-example')).toThrow(/invalid/);
    expect(() => auth('incorrect-example')).toThrow(/closed/);
    expect(() => auth()).toThrow(/Password/);
    advance(p, 11000);
    expect(() => auth('adminpass123')).toThrow(/closed/);
    expect(() => auth()).toThrow(/Password/);
    expect(auth('adminpass123').id).toBe(sw.id);
    expect(remoteDevice(p, client, target)).toBe(sw);
    advance(p, 11000);
    expect(() => remoteDevice(p, client, target)).toThrow(/closed/);
    run('disable');
    run('en');
    expect(run('class')).toContain('Bad secrets');
    run('cisco123');
    expect(run('sh run')).toContain('username admin');
    const saved = restore(p, 3);
    expect(JSON.stringify(saved)).not.toMatch(/adminpass123|incorrect-example|cisco123/);
    expect(cli(saved, 1, 'show crypto key mypubkey rsa')).toContain('1024');
  });
  it('displays physical interfaces even after an administrative shutdown and matches abbreviated shows', () => {
    const p = lab(68);
    expect(cli(p, 1, 'sh ip ospf nei')).toMatch(/Neighbor ID\s+Pri\s+State\s+Dead Time/);
    expect(cli(p, 1, 'sh ip ospf nei')).toContain('FULL/');
    expect(cli(p, 1, 'conf t', 'int g0/1', 'shut', 'do sh ip int br')).toMatch(
      /GigabitEthernet0\/1\s+.*administratively down\s+down/,
    );
    expect(cli(p, 1, 'sh ip int br')).toEqual(cli(p, 1, 'show ip interface brief'));
  });
  it('separates the saved radio profiles, failed DHCP, and repaired associations', () => {
    const p = lab(35),
      [server, a, b] = pcs(p),
      ap = getDevice(p, 3);
    expect(ping(p, a.id, server.address.ip).replies).toBe(4);
    expect(ping(p, b.id, server.address.ip).replies).toBe(0);
    for (const kind of ['starter', 'completed'] as const) {
      for (const d of [ap, a, b]) d.radio = savedRadio(p, d, kind);
      associateDhcp(p, true);
      for (const d of [a, b]) {
        expect(ping(p, d.id, server.address.ip).replies).toBe(kind === 'starter' ? 4 : 0);
        if (kind === 'completed') expect(d.address.ip).toMatch(/^169\.254\./);
      }
      expect(a.address.ip).not.toBe(b.address.ip);
    }
    a.radio = { ...a.radio!, mode: 'WPA2-Personal', cipher: 'TKIP' };
    expect(wifiTable(p)).toContain('No matching beacon');
    a.radio.ap = ap.id;
    expect(wifiTable(p)).toContain('cipher mismatch');
    a.radio.cipher = 'AES';
    associateDhcp(p);
    expect(a.address.ip).toMatch(/^192\.168\.10\./);
    expect(ping(p, a.id, server.address.ip).replies).toBe(4);
    expect(restore(p, 35).runtime!.leases.some((t) => t.client === b.id)).toBe(false);
    expect(cli(p, 1, 'lab test')).toMatch(/Review.*Laptop-2/);
    for (const d of [ap, a]) d.radio = { ...d.radio!, mode: 'WPA-Personal', cipher: 'TKIP' };
    expect(ping(p, a.id, server.address.ip).replies).toBe(4);
    expect(cli(p, 1, 'lab test')).toMatch(/Review.*Laptop-1/);
  });
  it('shows idle state and separate packet counters on the VPN peers', () => {
    const p = lab(76),
      [a, b] = pcs(p);
    expect(cli(p, 1, 'sh crypto isa sa')).not.toContain('QM_IDLE');
    expect(ping(p, a.id, b.address.ip).replies).toBe(4);
    expect(cli(p, 1, 'sh crypto isa sa')).toMatch(/198\.51\.100\.10\s+203\.0\.113\.10\s+QM_IDLE/);
    expect(cli(p, 3, 'sh crypto ips sa')).toContain('#pkts decaps: 4, #pkts decrypt: 4');
    expect(cli(p, 1, 'show crypto ipsec sa')).toContain('#pkts encaps: 4, #pkts encrypt: 4');
  });
  it('restores a static address after testing a saved laptop profile and reopening the project', () => {
    const p = lab(88),
      [, client] = pcs(p),
      manual = structuredClone(client.address);
    setRadio(p, client, savedRadio(p, client, 'completed'));
    expect(client.address.ip).toMatch(/^169\.254\./);
    const reopened = restore(p, 88),
      [server, station] = pcs(reopened);
    setRadio(reopened, station);
    expect(station.address).toEqual(manual);
    expect(ping(reopened, station.id, server.address.ip).replies).toBe(4);
  });
  it('separates IKE lifetime and quick mode settings and rejects a PFS mismatch', () => {
    const p = lab(76),
      [a, b] = pcs(p);
    for (const [id, peer, port, local, remote] of [
      [1, '198.51.100.10', 1, 100, 200],
      [3, '203.0.113.10', 0, 200, 100],
    ] as const) {
      cli(
        p,
        id,
        'conf t',
        'crypto isakmp policy 10',
        'lifetime 900',
        'exit',
        'access-list 110 permit ip 192.168.' + local + '.0 0.0.0.255 192.168.' + remote + '.0 0.0.0.255',
        'crypto isakmp key lab address ' + peer,
        'crypto ipsec transform-set vpn esp-aes esp-sha-hmac',
        'crypto map out 10 ipsec-isakmp',
        'set peer ' + peer,
        'set transform-set vpn',
        'set security-association lifetime seconds 60',
        'set pfs ' + (id === 1 ? 'group2' : 'group5'),
        'match address 110',
        'exit',
        'int gi0/' + port,
        'crypto map out',
        'end',
      );
    }
    expect(ping(p, a.id, b.address.ip).reason).toContain('PFS group mismatch');
    cli(p, 3, 'conf t', 'crypto map out 10 ipsec-isakmp', 'set pfs group2', 'end');
    expect(ping(p, a.id, b.address.ip).replies).toBe(4);
    expect(cli(p, 1, 'show crypto isakmp policy')).toContain('lifetime 900');
    expect(cli(p, 1, 'show crypto ipsec sa')).toContain('QM_IDLE · 60 s');
    advance(p, 60000);
    expect(cli(p, 1, 'show crypto ipsec sa')).not.toContain('QM_IDLE');
  });
  it('applies DHCP snooping and inspection commands to the switch VLAN and uplink', () => {
    const p = start(activity(38));
    const [client, , rogue] = pcs(p);
    expect(client.address.ip).toBe('10.66.66.100');
    expect(ping(p, client.id, rogue.address.ip).replies).toBe(4);
    expect(cli(p, 2, 'show ip dhcp snooping')).toContain('snooping is disabled');
    cli(
      p,
      2,
      'conf t',
      'ip dhcp snooping',
      'ip dhcp snooping vlan 10',
      'no ip dhcp snooping information option',
      'int g0/1',
      'ip dhcp snooping trust',
      'exit',
      'int f0/10',
      'no ip dhcp snooping trust',
      'ip dhcp snooping limit rate 15',
      'end',
    );
    const table = cli(p, 2, 'show ip dhcp snooping');
    expect(table).toMatch(/GigabitEthernet0\/1\s+yes/);
    expect(table).toMatch(/FastEthernet0\/10\s+no\s+15/);
    expect(renewLease(p, pcs(p)[0]).ok).toBe(true);
    expect(client.address.ip).toMatch(/^192\.168\.10\./);
    expect(ping(p, client.id, rogue.address.ip).replies).toBe(0);
    cli(p, 2, 'conf t', 'int g0/1', 'no ip dhcp snooping trust', 'end');
    expect(renewLease(p, pcs(p)[0]).text).toContain('untrusted port');
    cli(p, 2, 'conf t', 'ip arp inspection vlan 10', 'ip arp inspection validate src-mac dst-mac ip', 'end');
    expect(cli(p, 2, 'show ip arp inspection')).toMatch(/10\s+Enabled\s+Active/);
  });
  it('permits ICMP through the published ASA mapping only with the outside list applied', () => {
    const p = start(activity(86)),
      outside = pcs(p)[2];
    expect(ping(p, outside.id, '203.0.113.10').replies).toBe(0);
    setParameter(p, 'acl', 'Outside inbound');
    expect(cli(p, 1, 'show nat')).toContain('203.0.113.10');
    expect(ping(p, outside.id, '203.0.113.10').replies).toBe(4);
    setParameter(p, 'acl', 'Detached');
    expect(ping(p, outside.id, '203.0.113.10').replies).toBe(0);
  });
});
