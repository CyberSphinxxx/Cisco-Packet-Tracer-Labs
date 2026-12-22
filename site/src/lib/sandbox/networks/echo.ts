import { getDevice, type Project } from '../model';
import { pcPing, spacedPings, type Probe } from '../ethernet';
import { converge, type Protocols } from '../protocols/routing';
import { canonical, type Segment } from '../protocols/links';
import { learnNeighbors, learnSender, neighborKnown } from '../protocols/next-hop';
import { setTimed, tick } from '../protocols/clock';
import { networkPing } from './forward';
import { defaultPingMode, pairedPingTiming, type PingMode } from './ping-timing';

export interface EchoSource {
  source: number;
  target: string;
  // Omit for the activity schedule. An explicit zero forces a simultaneous start.
  startMs?: number;
}

// Shared by the browser worker and the offline comparison. Startup takes
// one snapshot, then advances the live clock for subsequent retries.
export function sendPings(p: Project, sources: EchoSource[], mode: PingMode = defaultPingMode(p)): Probe[] {
  if (!sources.length) return [];
  if (mode === 'arp' && sources.every((s) => !s.target.includes(':'))) return echoBatch(p, sources);
  if (mode === 'spaced' && p.runtime?.timed) return spacedPings(p, sources);
  if (mode === 'startup') setTimed(p, true);
  const packets = sources.map(({ source, target }) => pcPing(p, source, target));
  if (mode === 'startup') {
    const state = p.runtime!;
    state.autoPing = true;
    tick(p, 2000);
    // LACP can start a spanning-tree transition. Wait for those ports
    // before the next round, but let negotiations continue during it.
    const bridges = state.timers.filter((t) => t.kind === 'stp' || t.kind === 'lacp');
    tick(p, Math.max(0, ...bridges.map((t) => t.ready - p.clock)));
  }
  return packets;
}

// A converged network has already exchanged control traffic, even if
// none of the PCs has sent an echo yet. Only learn live, adjacent peers.
function controlTraffic(p: Project, c: Protocols) {
  const learn = (leg: Segment) => {
    if (!neighborKnown(p, leg)) learnNeighbors(p, leg);
  };
  for (const a of c.adj)
    if (!a.reason && ['FULL', 'UP', 'Established'].includes(a.state))
      for (const hop of a.link.underlay ?? [a.link]) learn(hop);
  for (const [nic, links] of c.links) {
    if (nic.d.type === 'pc') continue;
    for (const link of links) {
      const other = link.dst.d;
      if (other.type === 'pc' || !nic.contains(link.dst.ip)) continue;
      const relay = p.runtime?.leases.some(
        (lease) => lease.server === other.id && c.all.some((a) => a.d === nic.d && a.ip === lease.gateway),
      );
      if (relay || (nic.d.type === 'switch' && nic.d.running.routing && c.table.has(other.id))) learn(link);
    }
  }
}

// Each send time is a separate ARP resolution window. Gateways hear
// their clients' requests first. Peers that try the same unresolved
// egress together must both wait for the reply before they can retry.
export function echoBatch(p: Project, sources: EchoSource[]): Probe[] {
  const start = p.clock;
  const results = sources.map((): Probe => ({ sent: 4, replies: 0, hops: [], reason: '' }));
  const next = sources.map(({ startMs = 0 }) => start + startMs);
  const order = sources.map((_, i) => i);
  for (const { source, target, startMs = 0 } of sources) {
    if (getDevice(p, source).type !== 'pc' || canonical(target).includes(':'))
      throw new Error('Select a PC and an IPv4 destination for ARP discovery.');
    if (!Number.isSafeInteger(startMs) || startMs < 0 || startMs > 60000) throw new Error('Invalid echo timing.');
  }
  // Dispatch in the activity's order, but keep results and traces indexed
  // by the caller's selection. Manual timings always take precedence.
  if (sources.length === 2 && sources.every((s) => s.startMs === undefined && s.target === sources[0].target)) {
    const [a, b] = sources;
    const timing = pairedPingTiming(p, a.source, b.source, a.target);
    if (timing) {
      if (timing.first === b.source) order.reverse();
      next[order[1]] += timing.gapMs;
    }
  }
  const reasons = results.map(() => new Set<string>());
  const attempts = sources.map(() => 0);
  while (next.some(Number.isFinite)) {
    const at = Math.min(...next);
    const group = order.filter((i) => next[i] === at);
    if (p.clock < at) tick(p, at - p.clock);
    const c = converge(p, false, true);
    controlTraffic(p, c);
    for (const i of group) {
      const { source, target } = sources[i];
      const nic = c.all.find((a) => a.d.id === source);
      if (!nic?.gateway || nic.contains(target)) continue;
      const links = c.links.get(nic) ?? [];
      const link = links.find((l) => l.dst.ip === nic.gateway || l.dst.virtual === nic.gateway);
      if (!link || neighborKnown(p, { ...link, dst: { ...link.dst, ip: nic.gateway } })) continue;
      learnSender(p, link);
      // All members hear the broadcast, even if a different gateway
      // owns the virtual IP on the return path.
      if (link.dst.virtual === nic.gateway)
        for (const peer of links) if (peer !== link && peer.dst.group?.ip === nic.gateway) learnSender(p, peer);
    }
    const pending: Segment[] = [];
    for (const i of group) {
      const { source, target } = sources[i];
      const packet = networkPing(p, source, target, 1, undefined, undefined, 'icmp', 0, c, pending);
      // Each PC times its next request from its own first transmitted
      // frame. A failed gateway lookup has not sent an echo yet.
      const sent = packet.hops.find((hop) => hop.frame.protocol === 'Echo request')?.at ?? at;
      next[i] = ++attempts[i] < results[i].sent ? sent + 1000 : Infinity;
      const result = results[i];
      result.replies += packet.replies;
      if (packet.ttl !== undefined) result.ttl = packet.ttl;
      result.hops.push(...packet.hops);
      reasons[i].add(packet.reason);
    }
    for (const link of pending) learnNeighbors(p, link);
  }
  for (const [i, result] of results.entries()) result.reason = [...reasons[i]].join(' → ');
  return results;
}
