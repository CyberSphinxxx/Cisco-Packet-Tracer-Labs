import { getDevice, neighbor, up, sviUp, type Device, type Endpoint, type Project, type Switch } from '../model';
import { compressIpv6, parseIpv6 } from '../../tools/ipv6';
import { parseIpv4 } from '../../tools/ipv4';
import { prefixLength } from '../routes';
import { type Address } from '../networks/build';
import { groupFor } from './profiles';
import { active, contains, idOf, lab, prefixOf, runtime } from './shared';
import { wireless } from './wireless';
import { paused } from './timers';
import { accessFault, carries, spanningTree, type Tree } from './fabric';

export interface Nic {
  d: Device;
  port: number;
  vlan: number;
  ip: string;
  gateway?: string;
  virtual?: string;
  network: string;
  loopback?: boolean;
  group?: ReturnType<typeof groupFor>;
  contains: (addr: string) => boolean;
}
export interface Wire {
  from: Endpoint;
  to: Endpoint;
  vlan: number;
  outer?: string;
}
export interface Segment {
  src: Nic;
  dst: Nic;
  wires: Wire[];
  tunnel?: string;
  underlay?: Segment[];
  pending?: string;
}
export interface Graph {
  all: Nic[];
  links: Map<Nic, Segment[]>;
  trees: Map<number, Tree>;
  blocked: Map<number, string>;
}
export function canonical(ip: string) {
  if (!ip.includes(':')) {
    if (!parseIpv4(ip).ok) throw new Error('Enter an IPv4 or IPv6 address.');
    return ip;
  }
  const parsed = parseIpv6(ip);
  if (!parsed.ok) throw new Error('Invalid IPv6 address.');
  return compressIpv6(parsed.data);
}
function interfaces(p: Project, v6: boolean) {
  const { n, v } = lab(p),
    all: Nic[] = [];
  for (const d of p.devices) {
    const i = idOf(d);
    function add(a: Address, port: number, vlan = 0, gateway?: string, loopback = false) {
      let ip = v6 ? a.v6 : a.ip;
      if (!ip) return;
      let prefix = v6 ? (a.prefix6 ?? 64) : prefixLength(a.mask);
      if (!v6 && n === 77 && i === 2 && port === 1 && v.rib !== 'None') {
        prefix = +v.rib.split('/')[1];
      }
      if (!v6 && n === 77 && i === 2 && port === 2) prefix = 32;
      const network = prefixOf(ip, prefix);
      const group = !v6 && d.type === 'router' ? groupFor(p, d, port, vlan, a.virtual) : undefined;
      all.push({
        d,
        port,
        vlan,
        ip: canonical(ip),
        gateway: gateway && canonical(gateway),
        group,
        network,
        loopback,
        contains: (host) => contains(network, host),
      });
    }
    if (d.type === 'pc') add(d.address, 0, 0, v6 ? d.address.gateway6 : d.address.gateway);
    else if (d.type === 'router')
      d.running.ports.forEach((a, index) => {
        if (a.down) return;
        const loopback =
          (n === 68 && i === 3 && index === 3) ||
          ((n === 69 || n === 70) && i === 1 && index >= 2) ||
          (n === 77 && i === 2 && index === 2) ||
          (n === 29 && index === 1) ||
          (n === 27 && index === 2) ||
          (n === 26 && index === 1) ||
          (n === 28 && index === 3) ||
          (n === 73 && index >= 2);
        if (!loopback && !active(p, d, index)) return;
        add(a, index, 0, undefined, loopback);
        for (const tag of a.tags ?? []) add(tag, index, tag.encapsulation ?? tag.vlan);
      });
    else
      for (const s of d.running.svis)
        if (sviUp(p, d, s.vlan)) {
          if (n === 19 && i === 2 && s.vlan === 1 && (v.mode !== 'no switchport' || s.ip !== v.ip)) continue;
          add(s, 0, s.vlan, v6 ? undefined : d.running.gateway);
        }
  }
  return all;
}
export function graph(p: Project, v6 = false, remember = false): Graph {
  const radio = wireless(p, remember || !!p.runtime?.timed);
  p = radio.net;
  const all = interfaces(p, v6),
    trees = new Map<number, Tree>(),
    links = new Map<Nic, Segment[]>(),
    blocked = new Map<number, string>();
  for (const d of p.devices) {
    const fault = radio.clients.get(d.id)?.error ?? accessFault(p, d);
    if (fault) blocked.set(d.id, fault);
    if (v6 && p.lesson === 'PTL-0091' && d.type === 'pc' && idOf(d) === 3 && p.exercise?.values.ra === 'Off')
      blocked.set(d.id, 'No router advertisement for SLAAC.');
  }
  function forwards(ep: Endpoint, vlan: number) {
    if (!trees.has(vlan)) trees.set(vlan, spanningTree(p, vlan));
    const t = trees.get(vlan)!;
    return !!t.ports.find((e) => e.device === ep.device && e.port === ep.port)?.forward;
  }
  // Traverse one broadcast domain at a time, observing both STP endpoints.
  for (const src of all) {
    const result: Segment[] = [];
    links.set(src, result);
    if (src.loopback || blocked.has(src.d.id)) continue;
    const pending: { device: Switch; vlan: number; via: Wire[] }[] = [],
      seen = new Set<string>();
    const visit = (device: Switch, vlan: number, via: Wire[]) => {
      const key = device.id + '-' + vlan;
      if (seen.has(key) || !device.vlans.some((v) => v.id === vlan)) return;
      seen.add(key);
      pending.push({ device, vlan, via });
    };
    function cross(from: Endpoint, tag: number, local: number, via: Wire[]) {
      const to = neighbor(p, from);
      if (!to || !up(p, from) || blocked.has(to.device)) return;
      const peer = getDevice(p, to.device);
      if (peer.type === 'switch') {
        const port = peer.running.ports[to.port];
        if (tag && !port.trunk) return;
        const vlan = tag || (port.trunk ? (port.native ?? 1) : port.vlan);
        if (!carries(port, vlan)) return;
        if (getDevice(p, from.device).type === 'switch' && (!forwards(from, local) || !forwards(to, vlan))) return;
        visit(peer, vlan, [...via, { from, to, vlan }]);
      } else
        for (const dst of all)
          if (dst.d === peer && dst.port === to.port && dst.vlan === tag && peer !== src.d)
            result.push({ src, dst, wires: [...via, { from, to, vlan: local || tag }] });
    }
    if (src.d.type === 'switch') visit(src.d, src.vlan, []);
    else cross({ device: src.d.id, port: src.port }, src.vlan, src.vlan, []);
    for (const { device, vlan, via } of pending) {
      for (const dst of all)
        if (dst.d === device && dst.vlan === vlan && dst.d !== src.d) result.push({ src, dst, wires: via });
      for (const [i, port] of device.running.ports.entries()) {
        if (!carries(port, vlan) || via.at(-1)?.to.port === i) continue;
        const tag = port.trunk && vlan !== (port.native ?? 1) ? vlan : 0;
        cross({ device: device.id, port: i }, tag, vlan, via);
      }
    }
  }
  if (radio.clients.size)
    for (const segments of links.values())
      for (const l of segments)
        for (const w of l.wires) {
          const b = (radio.clients.get(w.from.device) ?? radio.clients.get(w.to.device))?.beacon;
          if (b) w.outer = 'Wi-Fi ' + b.settings.ssid + ' · ch ' + b.settings.channel + ' · ' + b.signal + ' dBm';
        }
  const done = new Set<Nic>();
  for (const nic of all) {
    const g = nic.group;
    if (!g || done.has(nic) || !nic.contains(g.ip)) continue;
    const members = [
      nic,
      ...(links.get(nic) ?? [])
        .map((l) => l.dst)
        .filter(
          (a) => a.group?.version === g.version && a.group.group === g.group && a.group.ip === g.ip && a.contains(g.ip),
        ),
    ];
    for (const m of members) done.add(m);
    members.sort(
      (a, b) => b.group!.effective - a.group!.effective || b.ip.localeCompare(a.ip, 'en', { numeric: true }),
    );
    // Different HSRP versions cannot hear one another's hellos. Retain a
    // separate hold timer for each election even when the VIP is the same.
    const previous = p.runtime?.active.find(
      (e) => e.ip === g.ip && (e.group ?? g.group) === g.group && (e.version ?? 1) === g.version,
    );
    const eligible = members.filter((m) => !paused(p, m.d.id, 'hsrp'));
    if (!eligible.length) continue;
    const incumbent = eligible.find((m) => m.d.id === previous?.device);
    let winner = eligible[0];
    if (incumbent && !winner.group?.preempt) winner = incumbent;
    if (previous && !incumbent && p.clock - previous.at < g.hold) continue;
    winner.virtual = g.ip;
    if (remember) {
      if (previous) {
        const interval = winner.group!.hello;
        previous.at =
          p.runtime?.timed && previous.device === winner.d.id
            ? previous.at + Math.floor((p.clock - previous.at) / interval) * interval
            : p.clock;
        previous.device = winner.d.id;
        previous.group = g.group;
        previous.version = g.version;
      } else if (runtime(p).active.length < 64)
        runtime(p).active.push({ device: winner.d.id, ip: g.ip, at: p.clock, group: g.group, version: g.version });
    }
  }
  return { all, links, trees, blocked };
}
