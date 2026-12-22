import { lookup } from './routes';
import { networkPing } from './networks/forward';
import { usesProtocols } from './protocols/shared';
import { tick } from './protocols/clock';
import {
  type Device,
  type Endpoint,
  type Project,
  type Switch,
  deviceName,
  physicalLink,
  getDevice,
  macOf,
  neighbor,
  portName,
  sameSubnet,
  sviUp,
  numberOf,
  up,
} from './model';

export interface Frame {
  protocol:
    | 'Neighbor solicitation'
    | 'Neighbor advertisement'
    | 'ARP request'
    | 'ARP reply'
    | 'Echo request'
    | 'Echo reply'
    | 'Time exceeded'
    | 'TCP SYN'
    | 'TCP SYN-ACK'
    | 'TCP ACK'
    | 'TCP request'
    | 'TCP reply'
    | 'UDP request'
    | 'UDP reply';
  from: number;
  fromPort: number;
  to: number | null; // null is Ethernet broadcast
  toPort: number;
  sourceIP: string;
  targetIP: string;
  ttl?: number;
}
export interface Hop {
  at: number;
  frame: Frame;
  from: Endpoint;
  to: Endpoint;
  detail: string;
  vlan?: number;
  forwarding?: 'broadcast' | 'unknown unicast' | 'known unicast';
}
export interface Probe {
  expiredAt?: string;
  hops: Hop[];
  reason: string;
  replies: number;
  sent: number;
  ttl?: number;
}

export function advance(p: Project, ms: number) {
  tick(p, ms);
}
function learn(p: Project, sw: Switch, port: number, vlan: number, f: Frame) {
  p.mac = p.mac.filter(
    (e) => e.device !== sw.id || e.vlan !== vlan || e.source !== f.from || (e.sourcePort ?? 0) !== f.fromPort,
  );
  p.mac.push({ device: sw.id, port, vlan, source: f.from, sourcePort: f.fromPort, at: p.clock });
}
function remember(p: Project, d: Device, f: Frame) {
  p.arp = p.arp.filter((e) => e.device !== d.id || e.ip !== f.sourceIP);
  p.arp.push({ device: d.id, ip: f.sourceIP, source: f.from, sourcePort: f.fromPort, at: p.clock });
}

type Datagram = Pick<Frame, 'sourceIP' | 'targetIP' | 'ttl' | 'protocol'>;
interface Egress {
  device: Device;
  port: number;
  vlan: number;
  ip: string;
  nextIP: string;
}

// A burst samples the current state. With spacing enabled the same PC
// can lose some requests while a route or security association comes up.
export function pcPing(p: Project, source: number, target: string, spaced = false): Probe {
  if (!spaced || !p.runtime?.timed) return ping(p, source, target);
  return spacedPings(p, [{ source, target }])[0];
}

// Retry all PCs on the same clock. One PC must not finish its entire
// four-second sequence before another PC gets its first request.
export function spacedPings(p: Project, sources: { source: number; target: string }[]): Probe[] {
  const start = p.clock;
  const results = sources.map((): Probe => ({ sent: 4, replies: 0, reason: '', hops: [] }));
  const reasons = sources.map(() => new Set<string>());
  for (let i = 0; i < 4; i++) {
    if (i) advance(p, Math.max(0, start + i * 1000 - p.clock));
    for (const [j, { source, target }] of sources.entries()) {
      const result = results[j];
      const packet = ping(p, source, target, 1);
      result.replies += packet.replies;
      if (packet.ttl !== undefined) result.ttl = packet.ttl;
      result.hops.push(...packet.hops);
      reasons[j].add(packet.reason);
    }
  }
  for (const [i, result] of results.entries()) result.reason = [...reasons[i]].join(' → ');
  return results;
}

// ARP resolution suspends only the packet waiting for that neighbor.
export function ping(
  p: Project,
  source: number,
  target: string,
  count = 4,
  sourceIP?: string,
  ttlLimit?: number,
): Probe {
  if (usesProtocols(p)) return networkPing(p, source, target, count, sourceIP, ttlLimit);
  const pc = getDevice(p, source);
  if (pc.type === 'switch') throw new Error('Select a PC or router to send traffic.');
  numberOf(target);
  const result: Probe = { hops: [], replies: 0, sent: count, reason: '' };
  const fail = (reason: string) => ({ ...result, reason });
  let origin: Egress;
  if (pc.type === 'pc') {
    const { ip, mask, gateway } = pc.address;
    if (!ip) return fail('Set an IPv4 address on ' + pc.name + ' first.');
    const local = sameSubnet(ip, target, mask);
    if (!local && !gateway) return fail('Different subnet. No default gateway is configured.');
    origin = { device: pc, port: 0, vlan: 0, ip, nextIP: local ? target : gateway };
  } else {
    const route = lookup(p, pc, target);
    if (!route) return fail('No active route to ' + target + '.');
    const address = pc.running.ports[route.index].ip;
    const src = sourceIP?.toLowerCase().replace('gigabitethernet', 'gi');
    const sourcePort = src
      ? pc.running.ports.findIndex((port, i) => port.ip === src || portName(pc, i).toLowerCase() === src)
      : route.index;
    if (sourcePort < 0 || !pc.running.ports[sourcePort].ip || !up(p, { device: source, port: sourcePort }))
      return fail('Source interface unavailable.');
    sourceIP = pc.running.ports[sourcePort].ip;
    origin = { device: pc, port: route.index, vlan: 0, ip: address, nextIP: route.nextIP };
  }
  const ip = sourceIP ?? origin.ip;
  if (target === ip)
    return { ...result, replies: count, reason: 'Local address. No cable used.', ttl: pc.type === 'pc' ? 128 : 255 };
  const queue: Hop[] = [];
  const pending = new Map<string, { out: Egress; data: Datagram }>();
  const send = (from: Endpoint, frame: Frame) => {
    const to = neighbor(p, from);
    if (!to || !up(p, from)) return false;
    const link = physicalLink(p, from);
    queue.push({ at: p.clock + (link.rate === 10 ? 10 : 1), frame, from, to, detail: '' });
    return true;
  };
  const transmit = (d: Device, port: number, vlan: number, frame: Frame, ingress?: Hop) => {
    if (d.type !== 'switch') return Number(send({ device: d.id, port }, frame));
    const learned = p.mac.find(
      (e) => e.device === d.id && e.vlan === vlan && e.source === frame.to && (e.sourcePort ?? 0) === frame.toPort,
    );
    if (ingress) ingress.forwarding = frame.to === null ? 'broadcast' : learned ? 'known unicast' : 'unknown unicast';
    let copies = 0;
    d.running.ports.forEach((s, i) => {
      if (s.vlan !== vlan || i === ingress?.to.port || (learned && learned.port !== i)) return;
      if (send({ device: d.id, port: i }, frame)) copies++;
    });
    return copies;
  };
  // Routing changes Ethernet endpoints at every hop. IP endpoints stay intact.
  const deliver = (out: Egress, data: Datagram) => {
    const { device: d, port, vlan, nextIP } = out;
    const entry = p.arp.find((e) => e.device === d.id && e.ip === nextIP);
    const src = { from: d.id, fromPort: d.type === 'router' ? port : 0 };
    if (!entry) {
      pending.set(d.id + '/' + nextIP, { out, data });
      return transmit(d, port, vlan, {
        protocol: 'ARP request',
        ...src,
        to: null,
        toPort: 0,
        sourceIP: out.ip,
        targetIP: nextIP,
      });
    }
    return transmit(d, port, vlan, { ...data, ...src, to: entry.source, toPort: entry.sourcePort ?? 0 });
  };
  const drain = () => {
    for (let i = 0; i < queue.length; i++) {
      if (result.hops.length >= 1024) throw new Error('Packet history limit reached. Try a smaller network.');
      // A slower branch of a flood can arrive after later enqueued frames.
      let next = i;
      for (let j = i + 1; j < queue.length; j++) if (queue[j].at < queue[next].at) next = j;
      if (next !== i) queue.splice(i, 0, ...queue.splice(next, 1));
      const hop = queue[i];
      const { frame: f, to } = hop;
      advance(p, hop.at - p.clock);
      const d = getDevice(p, to.device);
      result.hops.push(hop);
      let vlan = 0;
      let address;
      if (d.type === 'switch') {
        vlan = d.running.ports[to.port].vlan;
        hop.vlan = vlan;
        if (!d.vlans.some((v) => v.id === vlan)) {
          hop.detail = 'Inactive VLAN. Frame discarded.';
          continue;
        }
        learn(p, d, to.port, vlan, f);
        if (f.to !== d.id) {
          const copies = transmit(d, 0, vlan, f, hop);
          hop.detail = `VLAN ${vlan} · ${hop.forwarding} · learned ${macOf(f.from, f.fromPort)} on ${portName(d, to.port)}. Sent to ${copies} other port(s).`;
        }
        address = d.running.svis.find((s) => s.vlan === vlan && sviUp(p, d, vlan));
      } else address = d.type === 'router' ? d.running.ports[to.port] : d.address;
      if (f.to !== null && (f.to !== d.id || (d.type === 'router' && f.toPort !== to.port))) {
        if (!hop.detail) hop.detail = 'Different destination MAC. Ignored.';
        continue;
      }
      // ARP is link-local. An echo sent to another live address on this
      // router terminates here and returns through the sender's LAN.
      const mine =
        f.targetIP === address?.ip ||
        (d.type === 'router' &&
          f.ttl !== undefined &&
          d.running.ports.some((s, i) => s.ip === f.targetIP && up(p, { device: d.id, port: i })));
      if (f.ttl !== undefined && d.type === 'router' && !mine) {
        if (f.ttl <= 1) {
          hop.detail = result.reason = 'TTL expired.';
          const reverse = lookup(p, d, f.sourceIP);
          if (f.protocol === 'Echo request' && reverse) {
            const exit = d.running.ports[reverse.index];
            deliver(
              { device: d, port: reverse.index, vlan: 0, ip: exit.ip, nextIP: reverse.nextIP },
              { protocol: 'Time exceeded', sourceIP: exit.ip, targetIP: f.sourceIP, ttl: 255 },
            );
          }
          continue;
        }
        const route = lookup(p, d, f.targetIP);
        if (!route || route.index === to.port) {
          hop.detail = result.reason = 'No active route to ' + f.targetIP + '. Check the router interfaces.';
          continue;
        }
        const index = route.index;
        const ttl = f.ttl - 1;
        hop.detail = `${d.running.name} routed via ${portName(d, index)} · TTL ${ttl}.`;
        deliver(
          { device: d, port: index, vlan: 0, ip: d.running.ports[index].ip, nextIP: route.nextIP },
          { protocol: f.protocol, sourceIP: f.sourceIP, targetIP: f.targetIP, ttl },
        );
        continue;
      }
      if (!mine || !address?.ip) {
        if (!hop.detail) hop.detail = 'Different IP address. No reply.';
        continue;
      }
      const name = deviceName(d);
      const port = d.type === 'router' ? to.port : 0;
      if (f.protocol === 'ARP request') {
        remember(p, d, f);
        transmit(d, port, vlan, {
          protocol: 'ARP reply',
          from: d.id,
          fromPort: port,
          to: f.from,
          toPort: f.fromPort,
          sourceIP: address.ip,
          targetIP: f.sourceIP,
        });
        hop.detail = 'ARP reply sent by ' + name + '.';
      } else if (f.protocol === 'ARP reply') {
        remember(p, d, f);
        hop.detail = `Resolved ${f.sourceIP} to ${macOf(f.from, f.fromPort)}.`;
        const key = d.id + '/' + f.sourceIP;
        const waiting = pending.get(key);
        if (waiting) {
          pending.delete(key);
          deliver(waiting.out, waiting.data);
        }
      } else if (f.protocol === 'Echo request') {
        const reverse = d.type === 'router' ? lookup(p, d, f.sourceIP) : undefined;
        const gw = d.type === 'pc' ? d.address.gateway : d.type === 'switch' ? d.running.gateway : undefined;
        const nextIP = reverse?.nextIP ?? (sameSubnet(address.ip, f.sourceIP, address.mask) ? f.sourceIP : gw);
        if (!nextIP) {
          hop.detail = result.reason = 'No return gateway on ' + name + '.';
          continue;
        }
        deliver(
          {
            device: d,
            port: reverse?.index ?? port,
            vlan,
            ip: d.type === 'router' && reverse ? d.running.ports[reverse.index].ip : address.ip,
            nextIP,
          },
          { protocol: 'Echo reply', sourceIP: f.targetIP, targetIP: f.sourceIP, ttl: d.type === 'pc' ? 128 : 255 },
        );
        hop.detail = 'Echo reply from ' + name + ' via ' + nextIP + '.';
      } else if (d.id === source && f.protocol === 'Time exceeded') {
        result.expiredAt = f.sourceIP;
        hop.detail = 'Time exceeded from ' + f.sourceIP;
      } else if (d.id === source && f.sourceIP === target) {
        result.replies++;
        result.ttl = f.ttl;
        hop.detail = 'Echo reply received. TTL=' + f.ttl;
      }
    }
    queue.length = 0;
  };
  for (let i = 0; i < count; i++) {
    advance(p, i ? 1000 : 1);
    pending.clear();
    if (
      !deliver(origin, {
        protocol: 'Echo request',
        sourceIP: ip,
        targetIP: target,
        ttl: ttlLimit ?? (pc.type === 'pc' ? 128 : 255),
      })
    )
      return fail('No active link. Check the cable and switch port.');
    drain();
    for (const { out } of pending.values()) {
      result.reason = `No ARP reply from ${out.nextIP}. Check the link, IP address and VLAN.`;
    }
  }
  result.reason =
    result.replies === count
      ? 'Reachable · TTL=' + result.ttl
      : result.reason || 'No echo reply. Check the return path and VLAN membership.';
  return result;
}

export function traceRoute(p: Project, source: number, target: string) {
  const trace: string[] = [];
  const limit = p.devices.filter((d) => d.type === 'router' || (d.type === 'switch' && d.running.routing)).length + 1;
  for (let ttl = 1; ttl <= limit; ttl++) {
    const packet = ping(p, source, target, 1, undefined, ttl);
    trace.push(packet.replies ? target : (packet.expiredAt ?? '*'));
    if (packet.replies) break;
  }
  return trace;
}
