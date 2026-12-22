import {
  deviceName,
  getDevice,
  neighbor,
  portName,
  up,
  type Device,
  type Endpoint,
  type Project,
  type Switch,
} from '../model';
import type { Check } from '../activities';
import { converge, type Protocols } from '../protocols/routing';
import { POLICY_DENIAL } from './policy';
import { buildNetwork, type Address } from './build';
import { liveProbes } from '../protocols/verification';
import { networkPing, canonical } from './forward';

const endpoint = (p: Project, e: Endpoint) => {
  const d = getDevice(p, e.device);
  return deviceName(d) + ' ' + portName(d, e.port);
};
function ips(a: Address) {
  return [
    a.ip && a.ip + ' ' + a.mask,
    a.v6 && canonical(a.v6) + '/' + (a.prefix6 ?? 64),
    a.virtual && 'VIP ' + a.virtual,
  ]
    .filter(Boolean)
    .join(' · ');
}
function config(d: Device) {
  if (d.type === 'pc') {
    const a = d.address;
    return [ips(a), a.gateway && 'Gateway ' + a.gateway, a.gateway6 && 'Gateway ' + canonical(a.gateway6)]
      .filter(Boolean)
      .join(' · ');
  }
  if (d.type === 'switch')
    return [
      d.running.routing ? 'IP routing' : '',
      d.running.gateway,
      ...d.running.svis.map((a) => 'VLAN ' + a.vlan + ' ' + ips(a) + (a.down ? ' down' : '')).sort(),
    ]
      .filter(Boolean)
      .join('\n');
  return d.running.ports
    .map((a, i) =>
      [
        ips(a),
        ...(a.tags ?? [])
          .map((tag) => '.' + tag.vlan + ' VLAN ' + (tag.encapsulation ?? tag.vlan) + ' ' + ips(tag))
          .sort(),
      ]
        .filter(Boolean)
        .map((text) => portName(d, i) + ' ' + text + (a.down ? ' down' : ''))
        .join('\n'),
    )
    .filter(Boolean)
    .join('\n');
}
function access(d: Switch, i: number) {
  const port = d.running.ports[i];
  return port.trunk
    ? 'trunk · native ' + (port.native ?? 1) + ' · ' + (port.allowed?.join(',') ?? 'all')
    : 'access VLAN ' + port.vlan;
}
export function equipmentList(p: Project) {
  return [
    ...p.links.map((l) =>
      [l.a, l.b]
        .map((e) => {
          const d = getDevice(p, e.device);
          return endpoint(p, e) + (d.type === 'switch' ? ' (' + access(d, e.port) + ')' : '');
        })
        .join(' ↔ '),
    ),
    '',
    ...p.devices.map((d) => deviceName(d) + '\n' + config(d)),
  ].join('\n');
}

export function setupChecks(p: Project, id: string) {
  const ex = p.exercise;
  if (!ex || p.lesson !== id || ex.lesson !== id) throw new Error('Open the matching lab first.');
  const ref = buildNetwork(id, true, structuredClone(ex), p);
  // The earlier ticket placed the pruning fault on the distribution
  // switch and cabled the two floors together on Fa0/24.
  if (id === 'PTL-0095' && p.links.some(({ a, b }) => a.port === 23 && b.port === 23)) {
    const [dist, floor] = ref.devices;
    if (dist.type === 'switch' && floor.type === 'switch') {
      const old = dist.running.ports[24],
        current = floor.running.ports[0];
      old.allowed = current.allowed;
      old.native = current.native;
      delete current.allowed;
      delete current.native;
    }
  }
  // Older .nwp files used a two-station triangle and alternate host
  // addresses. Grade those layouts in place without rewriting student data.
  if (id === 'PTL-0045' && !p.devices.some((d) => d.slot === 6 || deviceName(d) === 'PC-2')) {
    ref.devices = ref.devices.filter((d) => d.id !== 6);
    ref.links = ref.links.filter((l) => l.a.device !== 6 && l.b.device !== 6);
  }
  const alternate =
    id === 'PTL-0038'
      ? ['Rogue-Server', '192.168.10.50']
      : id === 'PTL-0040'
        ? ['Rogue-Laptop', '192.168.10.50']
        : id === 'small-office-network'
          ? ['PC-Admin', '192.168.10.11']
          : undefined;
  if (alternate) {
    const [host, ip] = alternate;
    const expected = ref.devices.find((d) => deviceName(d) === host);
    if (
      expected?.type === 'pc' &&
      p.devices.some((d) => d.type === 'pc' && deviceName(d) === host && d.address.ip === ip)
    ) {
      expected.address.ip = ip;
      if (id === 'PTL-0038') {
        expected.address.gateway = '192.168.10.1';
        delete expected.services;
      }
    }
  }
  const paired = new Map<number, Device>();
  const equipment: string[] = [],
    wiring: string[] = [],
    addresses: string[] = [],
    ports: string[] = [];
  for (const required of ref.devices) {
    const name = deviceName(required);
    const matches = p.devices.filter((d) => deviceName(d) === name);
    if (matches.length !== 1 || matches[0].type !== required.type) {
      equipment.push(name + ' · expected one ' + required.type);
      continue;
    }
    const actual = matches[0];
    paired.set(required.id, actual);
    if (config(required) !== config(actual))
      addresses.push(name + ' · expected ' + (config(required) || 'no interface addresses'));
    if (required.type === 'switch' && actual.type === 'switch') {
      for (const vlan of required.vlans)
        if (!actual.vlans.some((v) => v.id === vlan.id)) ports.push(name + ' · create VLAN ' + vlan.id);
    }
  }
  for (const { a, b } of ref.links) {
    const left = paired.get(a.device),
      right = paired.get(b.device);
    const link = endpoint(ref, a) + ' ↔ ' + endpoint(ref, b);
    if (!left || !right) {
      wiring.push(link);
      continue;
    }
    const local = { device: left.id, port: a.port };
    const remote = neighbor(p, local);
    if (remote?.device !== right.id || remote.port !== b.port) wiring.push(link);
    else if (!up(p, local)) ports.push(link + ' · link down');
    for (const ep of [a, b]) {
      const wanted = getDevice(ref, ep.device),
        actual = paired.get(ep.device);
      if (wanted.type === 'switch' && actual?.type === 'switch' && access(wanted, ep.port) !== access(actual, ep.port))
        ports.push(endpoint(ref, ep) + ' · expected ' + access(wanted, ep.port));
    }
  }
  const tests: Check[] = [
    check('Equipment', equipment, 'All required devices are present.'),
    check('Cables', wiring, 'All required Ethernet endpoints match.'),
    check('Interface addresses', addresses, 'Host, gateway and interface settings match the network plan.'),
    check('Links and VLANs', ports, 'Required links are up and VLAN assignments match.'),
  ];
  return { tests, ref, paired, ex };
}
function check(title: string, issues: string[], success: string): Check {
  return { title, pass: !issues.length, detail: issues.length ? issues.join(' · ') : success };
}
export function networkChecks(p: Project, id: string): Check[] {
  p = structuredClone(p);
  // Grade the same converged configuration before and after an automatic
  // startup probe. Manual timers and deliberately paused peers stay live.
  if (p.runtime?.autoPing && !p.runtime.paused.length) p.runtime.timed = false;
  const { tests, ref, paired } = setupChecks(p, id);
  const live = liveProbes(p, ref);
  // Exercise the student's live paths, including both families in dual-stack
  // networks. A missing path never earns credit as a successful policy denial.
  const failures: string[] = [];
  const cache = new Map<Project, Map<boolean, Protocols>>();
  function probe(net: Project, source: number, ip: string) {
    const six = ip.includes(':');
    if (!cache.has(net)) cache.set(net, new Map());
    const family = cache.get(net)!;
    if (!family.has(six)) family.set(six, converge(net, six));
    return networkPing(net, source, ip, 1, undefined, undefined, 'icmp', 0, family.get(six));
  }
  let attempts = 0,
    blocked = 0;
  for (const host of ref.devices) {
    if (host.type !== 'pc') continue;
    const targets = new Set([host.address.gateway, host.address.gateway6]);
    for (const peer of ref.devices) {
      if (host === peer) continue;
      if (peer.type === 'pc') {
        targets.add(peer.address.ip);
        targets.add(peer.address.v6);
      }
      if (peer.type === 'switch')
        for (const svi of peer.running.svis) {
          targets.add(svi.ip);
          targets.add(svi.v6);
        }
    }
    for (const ip of targets) {
      if (!ip) continue;
      const expected = probe(ref, host.id, ip);
      if (!expected.replies && expected.reason !== POLICY_DENIAL) continue;
      const src = paired.get(host.id);
      const actual = src && probe(p, src.id, ip);
      if (!expected.replies) {
        blocked++;
        if (actual?.reason !== expected.reason)
          failures.push(
            host.name + ' → ' + ip + ' · expected a policy denial, received ' + (actual?.reason ?? 'missing source'),
          );
        continue;
      }
      attempts++;
      if (!actual?.replies) failures.push(host.name + ' → ' + ip + ' · ' + (actual?.reason ?? 'missing source'));
    }
  }
  if (attempts || blocked)
    tests.push(
      check(
        'Live reachability',
        failures,
        attempts +
          ' expected paths returned an echo reply.' +
          (blocked ? ' Policy blocked ' + blocked + ' restricted paths.' : ''),
      ),
    );
  for (const probe of live) {
    tests.push({ title: probe.title, pass: probe.pass, detail: probe.events.map((e) => e.message).join(' → ') });
  }
  return tests;
}
