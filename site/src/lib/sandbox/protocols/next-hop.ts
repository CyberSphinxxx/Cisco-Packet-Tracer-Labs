import type { Project } from '../model';
import type { Protocols } from './routing';
import type { Segment } from './links';
import { heartbeat } from './timers';
import { runtime } from './shared';

export function neighborKnown(p: Project, { src, dst }: Segment) {
  return dst.ip.includes(':')
    ? p.runtime?.nd.some(
        (a) =>
          a.device === src.d.id && a.port === src.port && a.ip === dst.ip && a.peer === dst.d.id && a.expires > p.clock,
      )
    : p.arp.some((a) => a.device === src.d.id && a.ip === dst.ip && a.source === dst.d.id && a.sourcePort === dst.port);
}
export function learnSender(p: Project, { src, dst }: Segment) {
  p.arp = p.arp.filter((e) => e.device !== dst.d.id || e.ip !== src.ip);
  p.arp.push({ device: dst.d.id, ip: src.ip, source: src.d.id, sourcePort: src.port, at: p.clock });
  p.arp = p.arp.slice(-2048);
}
export function learnNeighbors(p: Project, { src, dst, wires }: Segment) {
  for (const [a, b] of [
    [src, dst],
    [dst, src],
  ]) {
    if (b.ip.includes(':')) {
      const state = runtime(p);
      state.nd = state.nd.filter((e) => e.device !== a.d.id || e.ip !== b.ip);
      state.nd.push({ device: a.d.id, ip: b.ip, peer: b.d.id, port: a.port, expires: p.clock + 30000 });
      state.nd = state.nd.slice(-2048);
    } else learnSender(p, { src: b, dst: a, wires });
  }
}

// Start resolution when a static next hop becomes available. Retire a
// pending lookup if the route or physical neighbor disappears before it
// answers. A routing entry may exist while forwarding is still waiting.
export function nextHopTimers(p: Project, c: Protocols) {
  const state = runtime(p);
  const kind = c.six ? 'nd' : 'arp';
  const current = new Set<string>();
  function resolve(link: Segment) {
    if (neighborKnown(p, link)) return;
    const { src, dst } = link;
    const scope = [src.port, src.vlan, src.ip, dst.port, dst.vlan, dst.ip].join('/');
    const timer = heartbeat(p, src.d.id, dst.d.id, kind, scope, 1000, 3000, [
      [0, c.six ? 'Neighbor solicitation' : 'ARP request'],
      [1000, c.six ? 'Neighbor advertisement' : 'ARP reply'],
    ]);
    if (timer.ready <= p.clock) {
      learnNeighbors(p, link);
      return;
    }
    current.add(timer.key);
    link.pending = (c.six ? 'IPv6 neighbor discovery' : 'ARP resolution') + ' in progress for ' + dst.ip + '.';
  }
  for (const routes of c.table.values())
    for (const route of routes) {
      if (route.code !== 'S' || !route.via || !route.egress) continue;
      if (c.six) {
        const link = c.links.get(route.egress)?.find((l) => l.dst.ip === route.via);
        if (link) resolve(link);
      } else if (route.tunnel?.tunnel === 'GRE') {
        for (const leg of route.tunnel.underlay ?? []) resolve(leg);
      }
    }
  state.timers = state.timers.filter((t) => t.kind !== kind || current.has(t.key));
}
