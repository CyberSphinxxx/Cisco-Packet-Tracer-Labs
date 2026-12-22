import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  activitySchema,
  start,
  readProject,
  clearTables,
  mark,
  attachConsole,
  type Project,
  type Router,
  type Switch,
  type PC,
} from '../../src/lib/sandbox/model';
import { execute, configuration, networkNotes, type Session } from '../../src/lib/sandbox/cli';
import { ping, advance, traceRoute } from '../../src/lib/sandbox/ethernet';
import { observePing, checkActivity, ageSwitchTables } from '../../src/lib/sandbox/activities';

const dir = '../labs/network-fundamentals/';
const ios = 'ios-navigation-and-initial-config';
const load = (name: string) => activitySchema.parse(JSON.parse(readFileSync(dir + name + '/sandbox.json', 'utf8')));
const consoleLab = load(ios);
const mac = load('mac-learning-and-arp');
const gateway = load('default-gateway-troubleshooting');

function terminal(p: Project, d: Switch | Router) {
  let session: Session = { mode: 'user' };
  return (lines: string) => {
    let text = '';
    for (const cmd of lines.split(/\r?\n/)) {
      const result = execute(p, d, session, cmd);
      session = result.session;
      text += result.output;
    }
    return { mode: session.mode, text };
  };
}
describe('PTL-0008 console', () => {
  it('keeps serial access out of Ethernet and saves, reloads and challenges on both prompts', () => {
    const p = start(consoleLab);
    const sw = p.devices[0] as Switch;
    const send = terminal(p, sw);
    expect(p.serial).toEqual([{ pc: 2, sw: 1 }]);
    expect(() => attachConsole(p, 2, 1)).toThrow();
    expect(() => send('conf t')).toThrow();
    mark(p, 'serial');
    const result = send(readFileSync(dir + ios + '/configs/S1.txt', 'utf8').trimEnd() + '\n');
    expect(result.mode).toBe('exec');
    expect(sw.running.name).toBe('S1');
    expect(sw.startup).toEqual(sw.running);
    expect(send('show run').text).toEqual(send('show start').text);
    expect(send('show running-config | include password|secret').text).toContain('password 7 [masked');
    expect(JSON.stringify(p) + networkNotes(p)).not.toMatch(/\b(cisco|class)\b/i);
    expect(send('conf t\nhostname Unsaved\nend\nreload').mode).toBe('reload');
    expect(send('').mode).toBe('closed');
    expect(send('').text).toContain('Authorized Access Only!');
    expect(send('invalid').mode).toBe('login');
    expect(send('cisco').mode).toBe('user');
    expect(send('enable\nwrong').mode).toBe('secret');
    expect(send('class').mode).toBe('exec');
    expect(sw.running.name).toBe('S1');
    expect(checkActivity(p, consoleLab).filter((c) => !c.pass)).toEqual([]);
    expect(readProject(JSON.parse(JSON.stringify(p)), consoleLab)).toEqual(p);
    p.links = [];
    expect(ping(p, 2, '192.168.1.5').replies).toBe(0);
    expect(
      checkActivity(p, consoleLab)
        .filter((c) => !c.pass)
        .map((c) => c.title),
    ).toEqual(['Management network']);
  });
  it('rejects non-training values and discards unsaved configuration', () => {
    const p = start(consoleLab, false);
    const sw = p.devices[0] as Switch;
    const send = terminal(p, sw);
    send('en\nconf t\nhostname Unsaved');
    expect(() => send('enable secret something')).toThrow();
    send('line con 0');
    expect(() => send('password another')).toThrow();
    expect(() => send('login')).toThrow();
    expect(configuration(sw.running)).not.toContain('password');
    send('end\nreload\n');
    expect(sw.running.name).toBe('Switch');
    expect(() => readProject({ ...p, serial: [{ pc: 1, sw: 2 }] }, consoleLab)).toThrow();
  });
});
describe('PTL-0014 two directly connected LANs', () => {
  it('checks missing and incorrect gateways, forwarding, ARP locality, TTL, shutdown and restoration', () => {
    const p = start(gateway);
    const r = p.devices[0] as Router;
    const a = p.devices[2] as PC;
    const remote = p.devices[5] as PC;
    const send = terminal(p, r);
    const test = (ip = remote.address.ip) => ping(p, a.id, ip);
    const local = () => test('192.168.10.11');
    expect(local().ttl).toBe(128);
    expect(test().hops).toHaveLength(0);
    expect(checkActivity(p, gateway).some((c) => !c.pass)).toBe(true);
    a.address.gateway = '192.168.10.254';
    expect(test().reason).toContain('No ARP reply from 192.168.10.254');
    expect(local().replies).toBe(4);
    expect(test('192.168.10.1').ttl).toBe(255);
    a.address.gateway = '192.168.10.1';
    clearTables(p);
    const routed = test();
    expect(routed.ttl).toBe(127);
    expect(routed.replies).toBe(4);
    expect(p.arp.filter((e) => e.device === a.id).map((e) => e.ip)).toEqual(['192.168.10.1']);
    expect(p.arp.find((e) => e.device === remote.id)?.sourcePort).toBe(1);
    expect(
      routed.hops
        .filter((e) => e.frame.protocol === 'ARP request' && e.from.device === r.id)
        .map((e) => e.frame.targetIP),
    ).toEqual([remote.address.ip]);
    expect(test('192.168.20.2').ttl).toBe(254);
    const farInterface = test('192.168.20.1');
    expect(farInterface.ttl).toBe(255);
    expect(farInterface.hops.some((hop) => hop.from.device === r.id && hop.from.port === 1)).toBe(false);
    const before = structuredClone(p);
    expect(checkActivity(p, gateway).every((c) => c.pass)).toBe(true);
    expect(p).toEqual(before);
    expect(readProject(JSON.parse(JSON.stringify(p)), gateway)).toEqual(p);
    expect(send('en\nshow ip route').text).toContain('192.168.10.0/24');
    send('conf t\ninterface GigabitEthernet0/0/0\nshutdown');
    expect(send('do show ip interface brief').text).toContain('administratively down');
    expect(send('do show ip route').text).not.toContain('192.168.10.0/24');
    expect(test().replies).toBe(0);
    expect(local().replies).toBe(4);
    send('no shut');
    expect(test().replies).toBe(4);
    send('int gi0/0/1\nshut');
    expect(test().reason).toContain('No active route');
    expect(test('192.168.20.1').replies).toBe(0);
    expect(() => send('ip address 192.168.10.3 255.255.255.0')).toThrow(/Overlapping/);
    send('no shut');
    remote.address.gateway = '';
    expect(test().reason).toContain('No return gateway');
    expect(checkActivity(p, gateway).find((c) => c.title === 'Round trip')?.pass).toBe(false);
  });
});
describe('PTL-0016 observed learning', () => {
  it('keeps host ARP through a MAC clear, floods one unknown unicast, then forwards and ages', () => {
    const p = start(mac);
    const sw = p.devices[1] as Switch;
    const send = terminal(p, sw);
    const test = (id: number, ip: string) => {
      const probe = ping(p, id, ip);
      observePing(p, mac, id, ip, probe);
      return probe;
    };
    const before = structuredClone(p);
    expect(checkActivity(p, mac).every((c) => c.pass)).toBe(false);
    expect(p).toEqual(before);
    send('en\nshow mac address-table dynamic');
    mark(p, 'empty-arp');
    const cold = test(3, '192.168.1.20');
    expect(cold.hops.filter((h) => h.frame.protocol === 'ARP request').map((h) => h.to.device)).toEqual([2, 4, 5, 1]);
    expect(p.mac.map((e) => e.port).sort()).toEqual([0, 1]);
    mark(p, 'read-arp');
    test(3, '192.168.1.1');
    test(5, '192.168.1.10');
    expect(send('show mac address-table').text).toContain('Gi0/1');
    expect(test(3, '192.168.1.99').replies).toBe(0);
    expect(p.arp.some((e) => e.ip === '192.168.1.99')).toBe(false);
    const arp = structuredClone(p.arp);
    send('clear mac address-table dynamic');
    expect(p.mac).toHaveLength(0);
    expect(p.arp).toEqual(arp);
    const warm = test(3, '192.168.1.20');
    expect(warm.hops[0].frame.protocol).toBe('Echo request');
    expect(
      warm.hops.filter((h) => h.to.device === sw.id && h.frame.protocol === 'Echo request').map((h) => h.forwarding),
    ).toEqual(['unknown unicast', 'known unicast', 'known unicast', 'known unicast']);
    expect(ageSwitchTables(p)).toBe(2);
    expect(p.arp).toEqual(arp);
    mark(p, 'clear-arp');
    expect(checkActivity(p, mac).filter((c) => !c.pass)).toEqual([]);
  });
});

describe('PTL-0057 independent link faults', () => {
  const lab = load('../troubleshooting/physical-interface-duplex-link-diagnostics');
  it('repairs a routed outage independently of negotiated speed and duplex', () => {
    const p = start(lab);
    const r = p.devices[0] as Router,
      sw = p.devices[1] as Switch;
    const cli = terminal(p, sw),
      router = terminal(p, r);
    expect(cli('enable\nshow interfaces FastEthernet0/1').text).toContain('Half-duplex, 10Mb/s');
    expect(router('enable\nshow ip int brief').text).toMatch(/GigabitEthernet0\/1.*administratively down/);
    expect(ping(p, 3, '172.16.10.1').replies).toBe(4);
    expect(ping(p, 3, '172.16.20.10').replies).toBe(0);
    router('conf t\nint gi0/1\nno shut\nend');
    expect(ping(p, 3, '172.16.20.10').replies).toBe(4);
    expect(
      checkActivity(p, lab)
        .filter((x) => !x.pass)
        .map((x) => x.title),
    ).toEqual(['Access port']);
    cli('conf t\nint fa0/1\nspeed 100');
    expect(checkActivity(p, lab).every((x) => x.pass)).toBe(false);
    expect(cli('duplex full\nend\nshow interfaces Fa0/1').text).toContain('Full-duplex, 100Mb/s');
    expect(networkNotes(p)).toContain('duplex full');
    expect(checkActivity(readProject(JSON.parse(JSON.stringify(p)), lab), lab).every((x) => x.pass)).toBe(true);
    cli('conf t\nint fa0/1\nspeed 10');
    expect(checkActivity(p, lab).every((x) => x.pass)).toBe(false);
  });
});
describe('Discovery on live links', () => {
  it('ages one advertisement, refreshes active sources and restores the same mapping', () => {
    const lab = load('cdp-neighbor-discovery-and-topology-audit');
    const p = start(lab);
    const [r, a, b, c] = p.devices.map((d) => terminal(p, d as Router | Switch));
    expect(a('enable\nshow cdp neighbors').text).toContain('Total entries: 3');
    expect(r('show cdp neighbors detail').text).toContain('192.168.1.2');
    expect(b('enable\nshow cdp entry S1').text).toContain('Fa0/1');
    b('conf t\nint fa0/10\nno cdp enable\nend');
    c('enable\nconf t\nno cdp run\nend');
    advance(p, 120000);
    expect(a('show cdp neighbors').text).toMatch(/S3.*60s/);
    advance(p, 60000);
    const after = a('show cdp neighbors').text;
    expect(after).not.toContain('S3');
    expect(after).toContain('Total entries: 2');
    expect(checkActivity(p, lab).every((t) => t.pass)).toBe(false);
    c('conf t\ncdp run\nend');
    expect(a('show cdp neighbors').text).toContain('S3');
    expect(checkActivity(readProject(JSON.parse(JSON.stringify(p)), lab), lab).every((t) => t.pass)).toBe(true);
  });
  it('requires a bidirectional LLDP exchange over the routed triangle', () => {
    const lab = load('lldp-neighbor-discovery-versus-cdp');
    const p = start(lab);
    const [core, east, west] = p.devices.map((d) => terminal(p, d as Router | Switch));
    expect(core('show cdp neighbors').text).toMatch(/SW1-East.*Gi0\/0.*Gi0\/1/);
    expect(core('show lldp neighbors').text).toMatch(/not enabled/);
    for (const cmd of [core, east, west]) cmd('enable\nconf t\nlldp run\nno cdp run\nend');
    expect(east('show lldp neighbors detail').text).toMatch(/SW2-West.*Fa0\/24.*Fa0\/24/);
    expect(checkActivity(p, lab).every((t) => t.pass)).toBe(true);
    west('conf t\nint fa0/24\nno lldp transmit\nend');
    advance(p, 120000);
    expect(east('show lldp neighbors').text).not.toContain('SW2-West');
    expect(west('show lldp neighbors').text).toContain('SW1-East');
    expect(checkActivity(p, lab).every((t) => t.pass)).toBe(false);
    expect(() => readProject(JSON.parse(JSON.stringify(p)), lab)).not.toThrow();
  });
});
describe('Static routes and ICMP', () => {
  const trace = load('../troubleshooting/icmp-ping-traceroute-ttl-investigation');
  const branches = load('../routing/multi-site-routing-with-branch-networks');
  it('returns time exceeded only when the router has a route back to the source', () => {
    const p = start(trace),
      target = '192.168.30.10';
    const r1 = terminal(p, p.devices[0] as Router),
      r3 = terminal(p, p.devices[2] as Router);
    expect(ping(p, 4, target).replies).toBe(0);
    expect(traceRoute(p, 4, target)).toEqual(['192.168.10.1', '10.1.12.2', '*', '*']);
    expect(r1('ping ' + target + ' source 10.1.12.1').text).toContain('5/5');
    expect(r1('ping ' + target + ' source 192.168.10.1').text).toContain('0/5');
    r3('enable\nconf t\nip route 192.168.10.0 255.255.255.0 10.1.23.1\nend');
    expect(ping(p, 4, target).ttl).toBe(125);
    expect(r1('ping ' + target + ' source Gi0/0').text).toContain('5/5');
    expect(traceRoute(p, 4, target)).toEqual(['192.168.10.1', '10.1.12.2', '10.1.23.2', target]);
    expect(checkActivity(p, trace).every((x) => x.pass)).toBe(true);
    r3('conf t\nno ip route 192.168.10.0 255.255.255.0 10.1.23.1');
    expect(checkActivity(p, trace).every((x) => x.pass)).toBe(false);
  });
  it('requires each spoke and the HQ return path and persists a three-port router', () => {
    const p = start(branches),
      hq = terminal(p, p.devices[0] as Router),
      b = terminal(p, p.devices[1] as Router);
    expect(ping(p, 5, '10.10.0.10').replies).toBe(0);
    (p.devices[4] as PC).address.gateway = '10.20.0.1';
    expect(ping(p, 5, '10.10.0.10').replies).toBe(0);
    b('enable\nconf t\nno ip route 0.0.0.0 0.0.0.0 172.16.12.5\nip route 0.0.0.0 0.0.0.0 172.16.12.1\nend');
    expect(ping(p, 5, '10.10.0.10').replies).toBe(4);
    expect(ping(p, 5, '10.30.0.10').replies).toBe(0);
    hq('enable\nconf t\nip route 10.30.0.0 255.255.255.0 172.16.13.2\nend');
    expect(checkActivity(readProject(JSON.parse(JSON.stringify(p)), branches), branches).every((x) => x.pass)).toBe(
      true,
    );
    expect(hq('show ip route static').text).toContain('GigabitEthernet0/0/2');
    hq('conf t\nint gi0/0/2\nshutdown\nend');
    expect(hq('show ip route static').text).not.toContain('10.30.0.0');
    expect(ping(p, 5, '10.30.0.10').replies).toBe(0);
  });
  it('chooses longest prefix first and withdraws the preferred next hop when the port goes down', () => {
    const p = start(branches),
      r = terminal(p, p.devices[0] as Router);
    r(
      'enable\nconf t\nip route 0.0.0.0 0.0.0.0 172.16.12.2\nip route 0.0.0.0 0.0.0.0 172.16.13.2 5\nip route 10.30.0.0 255.255.255.0 172.16.13.2 10\nend',
    );
    expect(ping(p, 4, '10.30.0.10').replies).toBe(4);
    expect(r('show ip route').text).toContain('Gateway of last resort is 172.16.12.2');
    expect(r('conf t\nint gi0/0/1\nshut\nend\nshow ip route').text).toContain('Gateway of last resort is 172.16.13.2');
    r('conf t');
    expect(() => r('ip route 192.168.0.2 255.255.255.0 172.16.13.2')).toThrow();
  });
});
