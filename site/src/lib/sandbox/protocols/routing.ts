import { type Project, type Device, deviceName } from '../model';
import { prefixLength } from '../routes';
import { graph, type Graph, type Segment, type Nic } from './links';
import { processFor, forwarding, fixed } from './profiles';
import { bits, contains, idOf, lab, prefixOf, type Node } from './shared';
import type { Family, InterfaceOptions, Process } from './schema';

import { neighborTimers } from './timers';
import { nextHopTimers } from './next-hop';
export interface Adjacency {
  remaining?: number;
  link: Segment;
  family: Family;
  state: string;
  reason: string;
  rid: string;
  role?: string;
  area: number;
  cost: number;
  bandwidth: number;
  delay: number;
  summary?: string;
  process: Process;
  remote: Process;
}
export interface Route {
  prefix: string;
  via?: string;
  egress?: Nic;
  distance: number;
  metric: number;
  code: string;
  path: number[];
  family?: Family;
  area?: number;
  bandwidth?: number;
  delay?: number;
  asPath?: number[];
  tunnel?: Segment;
  internalCost?: number;
}
interface RouterLsa {
  area: number;
  router: number;
  rid: string;
  prefixes: { network: string; cost: number }[];
  links: Adjacency[];
}
interface Advertisement {
  route: Route;
  reported: number;
}
export interface Protocols extends Graph {
  database: Map<number, RouterLsa[]>;
  learned: Map<number, Advertisement[]>;
  table: Map<number, Route[]>;
  adj: Adjacency[];
  overlay: Segment[];
  six: boolean;
}
export function enabledPorts(proc: Process, nic: Nic) {
  const cfg: InterfaceOptions = proc.interfaces?.find((a) => a.index === nic.port) ?? { index: nic.port };
  const statement = proc.networks?.find((n) => contains(n.prefix, nic.ip));
  return {
    ...cfg,
    enabled: !proc.shutdown && (cfg.enabled ?? !!statement),
    area: cfg.area ?? statement?.area ?? 0,
    passive: cfg.passive ?? proc.passive ?? false,
  };
}
function adjacency(link: Segment, family: Family, proc: Process, remote: Process): Adjacency | undefined {
  const { src, dst } = link;
  const a = enabledPorts(proc, src),
    b = enabledPorts(remote, dst);
  const bgp = family === 'bgp',
    ospf = family.startsWith('ospf');
  let reason = '';
  if (bgp) {
    const x = proc.peers?.find((e) => e.ip === dst.ip),
      y = remote.peers?.find((e) => e.ip === src.ip);
    if (!x && !y) return;
    if (!x || !y || x.asn !== remote.asn || y.asn !== proc.asn) reason = 'Remote AS or neighbor mismatch';
    if (proc.shutdown || remote.shutdown) reason = 'BGP stopped';
  } else {
    if (!a.enabled && !b.enabled) return;
    if (!a.enabled || !b.enabled) reason = 'Interface not participating';
    else if (a.passive || b.passive) reason = 'Passive interface';
    else if (ospf && a.area !== b.area) reason = 'Area mismatch';
    else if (ospf && ((a.hello ?? 10) !== (b.hello ?? 10) || (a.dead ?? 40) !== (b.dead ?? 40)))
      reason = 'Hello/dead interval mismatch';
    else if (ospf && src.network !== dst.network) reason = 'Network mask mismatch';
    else if ((a.auth ?? '') !== (b.auth ?? '')) reason = 'Authentication mismatch';
    else if (!ospf && proc.asn !== remote.asn) reason = 'AS mismatch';
    else if (!ospf && (proc.weights ?? 'Default') !== (remote.weights ?? 'Default')) reason = 'K-value mismatch';
  }
  if (proc.rid === remote.rid) reason = 'Duplicate router ID';
  const bandwidth = a.bandwidth ?? 100000;
  return {
    link,
    family,
    state: reason ? 'DOWN' : bgp ? 'Established' : ospf ? 'FULL' : 'UP',
    reason,
    rid: remote.rid!,
    area: a.area,
    cost: a.cost ?? Math.max(1, Math.floor(100000 / bandwidth)),
    bandwidth,
    delay: a.delay ?? 10,
    summary: b.summary ?? undefined,
    process: proc,
    remote,
  };
}
const compare = (a: Route, b: Route) =>
  bits(b.prefix) - bits(a.prefix) ||
  a.distance - b.distance ||
  a.metric - b.metric ||
  (a.internalCost ?? 0) - (b.internalCost ?? 0);
export function lookup(c: Protocols, id: number, ip: string) {
  return c.table.get(id)?.find((r) => contains(r.prefix, ip));
}
// Each area has its own router advertisements. Only a bidirectional
// FULL adjacency carries the database, including passive stub prefixes.
// A router with several areas runs SPF independently in each one.
function shortestPaths(
  p: Project,
  c: Protocols,
  config: Map<number, Map<Family, Process>>,
  install: (id: number, r: Route) => boolean,
) {
  const family = c.six ? 'ospf6' : 'ospf';
  const areas = new Map<number, Map<number, RouterLsa>>();
  function advertise(router: number, area: number, proc: Process) {
    let db = areas.get(area);
    if (!db) {
      db = new Map();
      areas.set(area, db);
    }
    let lsa = db.get(router);
    if (!lsa) {
      lsa = { area, router, rid: proc.rid!, prefixes: [], links: [] };
      db.set(router, lsa);
    }
    return lsa;
  }
  const peers = c.adj.filter(
    (a) =>
      a.family === family &&
      a.state === 'FULL' &&
      forwarding(p, a.link.src.d, c.six) &&
      forwarding(p, a.link.dst.d, c.six),
  );
  for (const a of peers) {
    if (!peers.some((b) => b.link.src === a.link.dst && b.link.dst === a.link.src && b.area === a.area)) continue;
    advertise(a.link.src.d.id, a.area, a.process).links.push(a);
  }
  for (const nic of c.all) {
    const local = nic.d.id;
    const proc = config.get(local)?.get(family) ?? peers.find((a) => a.link.src.d === nic.d)?.process;
    if (!proc || !forwarding(p, nic.d, c.six)) continue;
    const port = enabledPorts(proc, nic);
    if (!port.enabled) continue;
    const cost = port.cost ?? Math.max(1, Math.floor(100000 / (port.bandwidth ?? 100000)));
    advertise(local, port.area, proc).prefixes.push({ network: nic.network, cost });
  }
  for (const [area, db] of areas)
    for (const root of db.keys()) {
      const visited = new Set<number>();
      const frontier = new Map<number, { cost: number; first?: Segment; path: number[] }>();
      frontier.set(root, { cost: 0, path: [root] });
      const lsdb = c.database.get(root) ?? [];
      c.database.set(root, lsdb);
      while (frontier.size) {
        const [router, current] = [...frontier].sort((a, b) => a[1].cost - b[1].cost || a[0] - b[0])[0];
        frontier.delete(router);
        visited.add(router);
        const lsa = db.get(router);
        if (!lsa) continue;
        lsdb.push(lsa);
        const hop = current.first;
        if (hop)
          for (const stub of lsa.prefixes) {
            install(root, {
              prefix: stub.network,
              via: hop.dst.ip,
              egress: hop.src,
              area,
              code: 'O',
              distance: 110,
              metric: current.cost + stub.cost,
              family,
              path: current.path,
              tunnel: hop.tunnel ? hop : undefined,
            });
          }
        for (const edge of lsa.links) {
          const peer = edge.link.dst.d.id;
          const cost = current.cost + edge.cost;
          if (visited.has(peer) || cost >= (frontier.get(peer)?.cost ?? Infinity)) continue;
          frontier.set(peer, { cost, first: current.first ?? edge.link, path: [...current.path, peer] });
        }
      }
    }
}
export function converge(p: Project, six = false, remember = false): Protocols {
  const g = graph(p, six, remember),
    { n, v, lesson } = lab(p);
  const c: Protocols = { ...g, six, adj: [], table: new Map(), overlay: [], database: new Map(), learned: new Map() };
  const nodes = p.devices.filter((d): d is Node => d.type !== 'pc' && (d.type === 'router' || !!d.running.routing));
  const families: Family[] = six ? ['ospf6', 'eigrp6'] : ['ospf', 'eigrp', 'bgp'];
  const config = new Map<number, Map<Family, Process>>();
  const deviceNics = (d: Device) => g.all.filter((a) => a.d === d);
  // Each recomputation starts with only the active connected and static
  // prefixes. A withdrawn origin cannot survive in a neighbor's old table.
  function install(id: number, r: Route) {
    const table = c.table.get(id)!;
    const existing = table.find((a) => a.prefix === r.prefix);
    if (existing && compare(existing, r) <= 0) return false;
    if (existing) table.splice(table.indexOf(existing), 1);
    table.push(r);
    return true;
  }
  for (const d of nodes) {
    c.table.set(d.id, []);
    const protocols = new Map<Family, Process>();
    config.set(d.id, protocols);
    for (const f of families) {
      const proc = processFor(p, d, f);
      if (proc) protocols.set(f, proc);
    }
    const ports = deviceNics(d);
    for (const a of ports)
      install(d.id, { prefix: a.network, egress: a, distance: 0, metric: 0, code: 'C', path: [d.id] });
    const entries = fixed(p, d, six);
    if (!six && d.type === 'router')
      entries.unshift(
        ...(d.running.routes ?? []).map((r) => ({
          prefix: r.network + '/' + prefixLength(r.mask),
          via: r.via,
          distance: r.distance,
        })),
      );
    for (const r of entries) {
      const egress = ports.find((a) => a.contains(r.via) && a.ip !== r.via);
      if (egress) install(d.id, { ...r, egress, metric: 0, code: 'S', path: [d.id] });
    }
  }
  for (const [src, segments] of g.links)
    for (const link of segments) {
      const dst = link.dst;
      if (!src.contains(dst.ip) || !dst.contains(src.ip) || !config.has(src.d.id) || !config.has(dst.d.id)) continue;
      for (const [family, proc] of config.get(src.d.id)!) {
        const peer = config.get(dst.d.id)!.get(family);
        if (peer) {
          const adj = adjacency(link, family, proc, peer);
          if (adj) c.adj.push(adj);
        }
      }
    }
  // Election is per live broadcast segment, not per router. An existing DR
  // in the election exercise has precedence while still eligible.
  for (const a of c.adj) {
    if (!a.family.startsWith('ospf') || a.reason) continue;
    const group = c.adj.filter((b) => b.family === a.family && !b.reason && b.link.src === a.link.src);
    const ranked = [{ nic: a.link.src, proc: a.process }, ...group.map((b) => ({ nic: b.link.dst, proc: b.remote }))]
      .map((x) => ({ ...x, priority: enabledPorts(x.proc, x.nic).priority ?? 1 }))
      .filter((x) => x.priority > 0);
    ranked.sort(
      (x, y) =>
        (n === 29 && v.start.startsWith('R2') ? Number(idOf(y.nic.d) === 2) - Number(idOf(x.nic.d) === 2) : 0) ||
        y.priority - x.priority ||
        y.proc.rid!.localeCompare(x.proc.rid!, 'en', { numeric: true }),
    );
    const rank = (x: Nic) => ranked.findIndex((e) => e.nic === x);
    const role = rank(a.link.dst);
    a.role = role === 0 ? 'DR' : role === 1 ? 'BDR' : 'DROTHER';
    if ((rank(a.link.src) < 0 || rank(a.link.src) > 1) && (role < 0 || role > 1)) a.state = '2WAY';
  }
  // GRE/IPsec links require bidirectional underlay delivery. Their inner
  // addresses are never installed on the provider router.
  if (
    !six &&
    (n === 74 ||
      n === 75 ||
      n === 76 ||
      lesson === 'business-hq-branch-network' ||
      lesson === 'multi-branch-retail-gre-eigrp')
  ) {
    const retail = lesson === 'multi-branch-retail-gre-eigrp';
    for (const b of retail ? [3, 4] : [3]) {
      const endpoint = (i: number, j: number) => g.all.find((a) => idOf(a.d) === i && a.port === j);
      const local = endpoint(1, 1),
        remote = endpoint(b, 0);
      if (!local || !remote || v.wan === 'Off') continue;
      const via = (a: Nic, z: Nic) =>
        g.links
          .get(a)
          ?.find(
            (s) =>
              idOf(s.dst.d) === 2 &&
              a.contains(s.dst.ip) &&
              s.dst.contains(a.ip) &&
              deviceNics(s.dst.d).some((r) => r.contains(z.ip)),
          );
      const l = via(local, remote),
        r = via(remote, local);
      if (!l || !r) continue;
      let mode = 'GRE',
        valid = false;
      if (n === 74) valid = v.peer === remote.ip && v.lan === 'Tunnel0';
      else if (n === 75) {
        valid = v.peer === 'Site B' && v.ospf === 'Area 0';
        mode = 'GRE + OSPF';
      } else if (n === 76) {
        valid = v.peer === local.ip && v.binding === 'Gi0/0' && v.profile === 'Matching' && v.traffic !== 'None';
        mode = 'IPsec';
      } else if (retail) {
        valid = (b === 3 ? v.a : v.b) === 'HQ' && v.as === 'Matching';
        mode = 'GRE + EIGRP';
      } else valid = v.tunnel === 'HQ' && v.policy === 'Internet-bound only';
      if (!valid) continue;
      for (const [a, z] of [
        [l, r],
        [r, l],
      ]) {
        const outer = mode + ' · ' + a.src.ip + ' → ' + z.src.ip;
        const forward = a.wires.map((w) => ({ ...w, outer })),
          back = z.wires.map((w) => ({ ...w, from: w.to, to: w.from, outer })).reverse();
        // Resolve the two physical next hops, never the far tunnel endpoint
        // as if it were on the local Ethernet segment.
        const onward = g.links.get(z.dst)?.find((l) => l.dst === z.src);
        if (!onward) continue;
        const link = { src: a.src, dst: z.src, wires: [...forward, ...back], tunnel: mode, underlay: [a, onward] };
        c.overlay.push(link);
        const f = retail ? 'eigrp' : n === 75 ? 'ospf' : undefined;
        if (f) {
          const proc = (nic: Nic): Process => ({
            family: f,
            asn: 100,
            rid: '10.0.0.' + nic.d.id,
            interfaces: deviceNics(nic.d).map((t) => ({ index: t.port, enabled: true })),
          });
          c.adj.push({
            link,
            family: f,
            state: retail ? 'UP' : 'FULL',
            reason: '',
            area: 0,
            rid: proc(z.src).rid!,
            cost: 100,
            bandwidth: 10000,
            delay: 500,
            process: proc(a.src),
            remote: proc(z.src),
          });
        } else
          for (const t of deviceNics(z.src.d))
            if (t !== z.src)
              install(a.src.d.id, {
                prefix: t.network,
                via: z.src.ip,
                egress: a.src,
                code: 'S',
                metric: 0,
                distance: 1,
                path: [a.src.d.id, z.src.d.id],
                tunnel: link,
              });
      }
    }
  }
  neighborTimers(p, six, c.adj);
  shortestPaths(p, c, config, install);
  // Relax only prefixes which the neighbor can advertise. Keep the origin
  // path to reject feedback through a redistribution boundary.
  for (let step = 0; step < nodes.length; step++) {
    let changed = false;
    c.learned.clear();
    for (const a of c.adj) {
      if (a.reason || a.state === '2WAY') continue;
      const { src, dst } = a.link,
        remote = a.remote;
      if (!forwarding(p, dst.d, six)) continue;
      const rib = c.table.get(dst.d.id)!;
      for (const previous of rib) {
        if (previous.path.includes(src.d.id)) continue;
        const bgp = a.family === 'bgp',
          ospf = a.family.startsWith('ospf');
        let prefix = previous.prefix,
          external = false,
          area = previous.area,
          metric = previous.metric;
        let asPath = previous.asPath;
        let code = '',
          distance = 0,
          bandwidth = previous.bandwidth,
          delay = previous.delay;
        if (bgp) {
          if (previous.family !== 'bgp' && !remote.networks?.some((net) => net.prefix === prefix)) continue;
          const internal = a.process.asn === remote.asn;
          if (internal && previous.distance === 200) continue;
          asPath = [...(internal ? [] : [remote.asn!]), ...(previous.asPath ?? [])];
          if (asPath.includes(a.process.asn!)) continue;
          metric = asPath.length;
          code = 'B';
          distance = internal ? 200 : 20;
        } else {
          if (previous.code === 'C') {
            const port = enabledPorts(remote, previous.egress!);
            if (!port.enabled && !remote.redistribute?.includes('connected')) continue;
            area = port.area;
            metric = port.cost ?? Math.max(1, Math.floor(100000 / (port.bandwidth ?? 100000)));
            bandwidth = port.bandwidth ?? 100000;
            delay = port.delay ?? 10;
          } else if (previous.family !== a.family) {
            const source = previous.family === 'ospf' ? 'ospf' : previous.family === 'eigrp' ? 'eigrp' : 'static';
            if (!(ospf && prefix === '0.0.0.0/0' && remote.originate) && !remote.redistribute?.includes(source))
              continue;
            external = true;
            metric = prefix === '0.0.0.0/0' && remote.originate ? 1 : 20;
          } else external = previous.code.endsWith('E2') || previous.code === 'D EX';
          if (a.summary && contains(a.summary, prefix.split('/')[0]) && bits(prefix) >= bits(a.summary))
            prefix = a.summary;
          if (ospf) {
            // Intra-area paths have already been selected from router LSAs.
            if (!external && area === a.area && previous.code !== 'O IA' && !a.summary) continue;
            const summary = area !== a.area;
            code = external ? 'O E2' : summary || previous.code === 'O IA' ? 'O IA' : 'O';
            distance = 110;
            if (!external) metric += a.cost;
          } else {
            if (remote.auto && !six) {
              const ip = prefix.split('/')[0],
                first = Number(ip.split('.')[0]),
                major = prefixOf(ip, first < 128 ? 8 : first < 192 ? 16 : 24);
              if (!contains(major, dst.ip) && bits(major) < bits(prefix)) prefix = major;
            }
            bandwidth = Math.min(bandwidth ?? 100000, a.bandwidth);
            delay = (delay ?? 10) + a.delay;
            metric = 256 * (Math.floor(10000000 / bandwidth) + delay);
            code = external ? 'D EX' : 'D';
            distance = external ? 170 : 90;
          }
        }
        const next: Route = {
          prefix,
          via: dst.ip,
          egress: src,
          code,
          distance,
          metric,
          asPath,
          area,
          bandwidth,
          delay,
          family: a.family,
          path: [src.d.id, ...previous.path],
          tunnel: a.link.tunnel ? a.link : undefined,
        };
        if (ospf && external) next.internalCost = (previous.internalCost ?? 0) + a.cost;
        if (!ospf) {
          const learned = c.learned.get(src.d.id) ?? [];
          const reported =
            previous.code === 'C' && !bgp
              ? 256 *
                (Math.floor(
                  10000000 / (previous.bandwidth ?? enabledPorts(remote, previous.egress!).bandwidth ?? 100000),
                ) +
                  (enabledPorts(remote, previous.egress!).delay ?? 10))
              : previous.metric;
          learned.push({ route: next, reported });
          c.learned.set(src.d.id, learned);
        }
        if (install(src.d.id, next)) changed = true;
      }
    }
    if (!changed) break;
  }
  // Explicit site-to-site maps use the installed IPv4 underlay. A map
  // protects matching routes, without creating reachability to the far LAN.
  if (!six && !p.lesson) {
    const overlays: { id: number; link: Segment }[] = [];
    for (const d of nodes) {
      const policy = d.running.control?.ike;
      if (!policy?.peer || !policy.attached || policy.binding === undefined) continue;
      const src = deviceNics(d).find((a) => a.port === policy.binding),
        dst = g.all.find((a) => a.ip === policy.peer);
      if (!src || !dst || dst.d.type !== 'router') continue;
      const other = dst.d.running.control?.ike;
      if (!other?.attached || other.peer !== src.ip || other.binding !== dst.port) continue;
      const out = path(c, d, dst.ip),
        back = path(c, dst.d, src.ip);
      if (!out || !back || out[0]?.src !== src || back[0]?.src !== dst) continue;
      const outer = 'IPsec · ' + src.ip + ' → ' + dst.ip;
      overlays.push({
        id: d.id,
        link: {
          src,
          dst,
          tunnel: 'IPsec',
          underlay: out,
          wires: out.flatMap((l) => l.wires.map((w) => ({ ...w, outer }))),
        },
      });
    }
    for (const { id, link } of overlays) {
      c.overlay.push(link);
      const rules = link.src.d.type === 'router' ? (link.src.d.running.control?.filters ?? []) : [];
      const name = link.src.d.type === 'router' ? link.src.d.running.control?.ike?.list : undefined;
      for (const r of c.table.get(id) ?? []) {
        if (r.code === 'C' || r.egress !== link.src) continue;
        const destination = r.prefix.split('/')[0];
        if (
          !rules.some(
            (x) =>
              x.name === name &&
              x.action === 'permit' &&
              (!x.dst || contains(x.dst, destination) || contains(r.prefix, x.dst.split('/')[0])),
          )
        )
          continue;
        if (deviceNics(link.dst.d).some((nic) => nic !== link.dst && nic.network === r.prefix)) r.tunnel = link;
      }
    }
  }
  for (const routes of c.table.values()) routes.sort(compare);
  if (p.runtime?.timed) nextHopTimers(p, c);
  return c;
}

export function path(c: Protocols, origin: Device, target: string) {
  const steps: Segment[] = [];
  const visited = new Set<number>();
  let d = origin;
  while (!visited.has(d.id)) {
    visited.add(d.id);
    const ports = c.all.filter((a) => a.d === d);
    const route = lookup(c, d.id, target);
    const local = ports.find((a) => a.contains(target));
    const src = route?.egress ?? local ?? ports[0];
    if (!src || (!route && !local && c.table.has(d.id))) return;
    const next = route?.via ?? (local ? target : src.gateway);
    if (!next) return;
    const leg = route?.tunnel ?? c.links.get(src)?.find((l) => l.dst.ip === next || l.dst.virtual === next);
    if (!leg) return;
    steps.push(leg);
    d = leg.dst.d;
    if (c.all.some((a) => a.d === d && (a.ip === target || a.virtual === target))) return steps;
    if (!c.table.has(d.id)) return;
  }
}
export function routeText(c: Protocols, d: Device) {
  return (
    (c.table.get(d.id) ?? [])
      .map(
        (r) =>
          r.code.padEnd(5) +
          r.prefix +
          '  ' +
          (r.via ? '[' + r.distance + '/' + r.metric + '] via ' + r.via : 'directly connected') +
          (r.tunnel ? ' · ' + r.tunnel.tunnel : '') +
          (r.asPath ? ' · AS ' + r.asPath.join(' ') : ''),
      )
      .join('\n') || 'No active routes on ' + deviceName(d)
  );
}
