import { deviceName, getDevice, portName, type Project } from '../model';
import type { Frame, Probe } from '../ethernet';
import { converge, path, type Protocols } from '../protocols/routing';
import { session } from '../protocols/sessions';
import { age, count as recordPacket } from '../protocols/shared';
import { canonical, type Segment } from '../protocols/links';
import { learnNeighbors, neighborKnown } from '../protocols/next-hop';
import { inbound, mappings, transit, type Packet, type Traffic } from './policy';
export { canonical };

function pendingNeighbor(path: Segment[]) {
  for (const leg of path) for (const hop of leg.underlay ?? [leg]) if (hop.pending) return hop.pending;
}

export function networkPing(
  p: Project,
  source: number,
  raw: string,
  count = 4,
  sourceIP?: string,
  ttlLimit?: number,
  protocol: Traffic = 'icmp',
  service = 0,
  context?: Protocols,
  resolving?: Segment[],
): Probe {
  if (resolving && (count !== 1 || protocol !== 'icmp' || raw.includes(':')))
    throw new Error('ARP discovery forwards one IPv4 echo at a time.');
  age(p);
  const address = canonical(raw),
    v6 = address.includes(':'),
    c = context ?? converge(p, v6, true),
    d = getDevice(p, source);
  const all = c.all;
  const request: Packet = { src: '', dst: address, protocol, port: protocol === 'icmp' ? source : 49152, service };
  const translation = inbound(p, request);
  const target = translation?.inside ?? address;
  const probe: Probe = { replies: 0, sent: count, reason: '', hops: [] };
  const fail = (reason: string) => ({ ...probe, reason });
  if (c.blocked.has(d.id)) return fail(c.blocked.get(d.id)!);
  const src = all.filter((a) => a.d === d);
  if (!src.length) return fail('Assign an active ' + (v6 ? 'IPv6' : 'IPv4') + ' address to ' + deviceName(d) + '.');
  if (src.some((a) => a.ip === target || a.virtual === target))
    return { ...probe, replies: count, reason: 'Local address. No cable used.' };
  if (d.type === 'pc' && !src[0].contains(target) && !src[0].gateway)
    return fail('No default gateway for this network.');
  const forward = path(c, d, target);
  if (!forward || (translation && !forward.some((l) => l.src.d.id === translation.router)))
    return fail('No active route to ' + address + '. Check interfaces, VLANs, gateways and neighbor tables.');
  const origin = sourceIP
    ? src.find(
        (a) =>
          a.ip === sourceIP ||
          portName(d, a.port).toLowerCase() === sourceIP.toLowerCase().replace('gigabitethernet', 'gi'),
      )
    : forward[0].src;
  if (!origin) return fail('Source interface unavailable.');
  const pending = pendingNeighbor(forward);
  if (pending) return fail(pending);
  const dest = forward.at(-1)!.dst.d;

  const tcp =
    protocol === 'tcp' &&
    !p.runtime?.connections.some(
      (t) =>
        t.kind === 'TCP' &&
        t.from === source &&
        t.to === dest.id &&
        t.local === origin.ip &&
        t.remote === address + ':' + service &&
        t.expires > p.clock,
    );
  // During discovery the policy walk and transmission are interleaved.
  // A router waiting for ARP cannot run policy on the next router or
  // transmit a reply for a packet that never reached the destination.
  const transmit = (leg: Segment, index: number, header: Packet) => {
    let hop = leg;
    const reply = !!header.reply;
    const proxy = reply && published && leg.dst.d === published.src.d && leg.src.contains(last.src);
    if (proxy) hop = { ...leg, dst: { ...leg.dst, ip: last.src } };
    const vip = !reply && !index && leg.dst.virtual && leg.dst.virtual === leg.src.gateway;
    if (vip) hop = { ...leg, dst: { ...leg.dst, ip: leg.dst.virtual! } };
    const management = (leg.dst.d.type === 'switch' && !leg.dst.d.running.routing) || leg.dst.d.role === 'Controller';
    const toPublishedHost = !reply && translation?.router === leg.src.d.id && leg.src.d.role === 'Firewall';
    const forwarded = index > 0 && !toPublishedHost;
    if (!leg.tunnel && (forwarded || vip || management) && !neighborKnown(p, hop)) {
      resolve(hop, resolving);
      return 'Request timed out while resolving ' + hop.dst.ip + ' on ' + deviceName(hop.src.d) + '.';
    }
    const pkt = { ...header };
    if (!reply && translation && index < forward.findIndex((l) => l.src.d.id === translation.router)) pkt.dst = address;
    if (reply && outside && index < outside.length) pkt.dst = last.src;
    if (reply && translation && index >= back!.findIndex((l) => l.src.d.id === translation.router)) pkt.src = address;
    send(hop, reply, (reply && dest.type !== 'pc' ? 255 : 128) - index, pkt);
  };
  const outbound = transit(
    p,
    forward,
    {
      ...request,
      src: origin.ip,
      dst: target,
      translated: !!translation,
      service: translation?.service ?? service,
    },
    resolving ? transmit : undefined,
  );
  if (outbound.fault) return fail(outbound.fault);
  const last = outbound.headers.at(-1)!;
  const translated = last.src !== origin.ip;
  const reverse =
    translated &&
    p.runtime?.nat.find(
      (t) =>
        t.public === last.src &&
        t.external === last.port &&
        t.remote === last.dst &&
        t.protocol === protocol &&
        t.service === last.service &&
        t.inside === origin.ip &&
        t.expires > p.clock,
    );
  const published = translated
    ? forward.find((l) =>
        mappings(p, l.src.d).some((t) => !t.protocol && t.public === last.src && t.inside === origin.ip),
      )
    : undefined;
  if (translated && !reverse && !published) return fail('No matching reverse translation.');
  const outside = translated ? path(c, dest, published?.src.ip ?? last.src) : undefined;
  const inside = outside && path(c, outside.at(-1)!.dst.d, origin.ip);
  const back = translated ? (outside && inside ? [...outside, ...inside] : undefined) : path(c, dest, origin.ip);
  const waiting = back && pendingNeighbor(back);
  if (waiting) return fail(waiting);
  const inboundReply =
    back &&
    transit(
      p,
      back,
      {
        src: target,
        dst: origin.ip,
        protocol,
        port: request.service,
        service: request.port,
        reply: true,
      },
      resolving ? transmit : undefined,
    );
  function emit(leg: Segment, protocol: Frame['protocol'], sourceIP: string, targetIP: string, ttl?: number) {
    const { src, dst, wires } = leg;
    const frame: Frame = {
      from: src.d.id,
      to: protocol === 'ARP request' ? null : dst.d.id,
      fromPort: src.port,
      toPort: dst.port,
      protocol,
      sourceIP,
      targetIP,
      ttl,
    };
    for (const { from, to, vlan, outer } of wires) {
      const sw = getDevice(p, to.device);
      if (sw.type === 'switch') {
        p.mac = p.mac.filter(
          (e) => e.device !== sw.id || e.vlan !== vlan || e.source !== src.d.id || e.sourcePort !== src.port,
        );
        p.mac.push({ ...to, source: src.d.id, sourcePort: src.port, vlan, at: p.clock });
      }
      probe.hops.push({
        at: ++p.clock,
        frame,
        from,
        to,
        vlan,
        detail:
          (outer ? outer + ' · ' : '') +
          (vlan ? 'VLAN ' + vlan + ' · ' : '') +
          deviceName(src.d) +
          ' → ' +
          deviceName(dst.d) +
          ' · next hop ' +
          dst.ip,
      });
    }
  }
  function resolve(hop: Segment, defer?: Segment[]) {
    const { src, dst, wires } = hop;
    emit(hop, v6 ? 'Neighbor solicitation' : 'ARP request', src.ip, dst.ip);
    emit(
      { src: dst, dst: src, wires: wires.map((w) => ({ from: w.to, to: w.from, vlan: w.vlan })).reverse() },
      v6 ? 'Neighbor advertisement' : 'ARP reply',
      dst.ip,
      src.ip,
    );
    if (defer) defer.push(hop);
    else learnNeighbors(p, hop);
  }
  function send(leg: Segment, reply: boolean, ttl: number, header: Packet) {
    for (const hop of leg.underlay ?? [leg])
      if (!neighborKnown(p, hop)) resolve(hop, leg.tunnel ? resolving : undefined);

    emit(
      leg,
      protocol === 'icmp'
        ? reply
          ? 'Echo reply'
          : 'Echo request'
        : protocol === 'tcp'
          ? reply
            ? tcp
              ? 'TCP SYN-ACK'
              : 'TCP reply'
            : tcp
              ? 'TCP SYN'
              : 'TCP request'
          : reply
            ? 'UDP reply'
            : 'UDP request',
      header.src,
      header.dst,
      ttl,
    );
  }
  for (let j = 0; j < count; j++) {
    if (resolving) {
      if (!back || !inboundReply)
        return fail('Request reached ' + deviceName(dest) + '. No return path to ' + origin.ip + '.');
      if (inboundReply.fault) return fail(inboundReply.fault);
      probe.replies++;
      continue;
    }
    // transit accounts for the first request and response when it checks
    // the security policies. Repeated echoes reuse that same tunnel.
    const account = (leg: Segment) => {
      if (j && leg.tunnel) {
        recordPacket(p, leg.src.d.id, leg.tunnel + ' encapsulated');
        recordPacket(p, leg.dst.d.id, leg.tunnel + ' decapsulated');
      }
    };
    for (const [i, leg] of forward.entries()) {
      account(leg);
      const ttl = (ttlLimit ?? 128) - i;
      const header = { ...outbound.headers[i] };
      if (translation && i < forward.findIndex((l) => l.src.d.id === translation.router)) header.dst = address;
      send(leg, false, ttl, header);
      if (ttl === 1 && leg.dst.d !== dest) return { ...probe, expiredAt: leg.dst.ip, reason: 'Time exceeded.' };
    }
    if (!back || !inboundReply)
      return fail('Request reached ' + deviceName(dest) + '. No return path to ' + origin.ip + '.');
    if (inboundReply.fault) return fail(inboundReply.fault);
    for (const [i, leg] of back.entries()) {
      account(leg);
      const header = { ...inboundReply.headers[i] };
      if (outside && i < outside.length) header.dst = last.src;
      if (translation && i >= back.findIndex((l) => l.src.d.id === translation.router)) header.src = address;
      send(leg, true, (dest.type === 'pc' ? 128 : 255) - i, header);
    }
    if (protocol === 'tcp') {
      if (tcp) {
        for (const [i, leg] of forward.entries()) {
          const header = outbound.headers[i];
          emit(
            leg,
            'TCP ACK',
            header.src,
            translation && i < forward.findIndex((l) => l.src.d.id === translation.router) ? address : header.dst,
            128 - i,
          );
        }
      }
      session(
        p,
        'TCP',
        source,
        dest.id,
        String(request.port),
        ['SYN', 'SYN-ACK', 'ACK', 'ESTABLISHED'],
        300000,
        origin.ip,
        address + ':' + service,
        true,
      );
    }
    probe.replies++;
  }
  probe.ttl = (dest.type === 'pc' ? 128 : 255) - (back?.length ?? 1) + 1;
  probe.reason = 'Reachable · TTL=' + probe.ttl;
  p.mac = p.mac.slice(-2048);
  p.arp = p.arp.slice(-2048);
  return probe;
}
