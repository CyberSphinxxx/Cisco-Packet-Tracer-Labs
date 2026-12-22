import { getDevice, neighbor, up, physicalLink, type Project, type Switch, type Endpoint, type Device } from '../model';
import { lab, idOf } from './shared';
import type { BridgePort } from './schema';
export type Port = Switch['running']['ports'][number];
export function snoopingEnabled(p: Project, sw: Switch) {
  const { n, v } = lab(p);
  return (
    sw.running.control?.snooping ?? (n === 38 ? v.up === 'On' || v.edge === 'Off' : n === 39 && v.binding === 'On')
  );
}
export function carries(port: Port, vlan: number) {
  return port.trunk ? !port.allowed || port.allowed.includes(vlan) : port.vlan === vlan;
}
export function bridgePriority(p: Project, sw: Switch, vlan: number) {
  const { n, v } = lab(p),
    i = idOf(sw);
  const manual = sw.running.control?.priorities?.find((x) => x.vlan === vlan);
  if (manual) return manual.priority;
  if (n === 17 || n === 45) return Number(v[['a', 'b', 'c'][i - 1]] ?? 32768);
  if (n === 79) return i === 3 ? +(vlan === 20 ? v.b : v.a) : i === (vlan === 20 ? 2 : 1) ? 8192 : 16384;
  if (n === 95) return i === 1 ? 8192 : i === 2 ? +v.priority : 32768;
  if (n === 81) return i === 1 ? 4096 : i === 3 ? 0 : 32768;
  return 32768;
}
export function bridgePort(p: Project, sw: Switch, index: number): BridgePort {
  const { n, v, lesson } = lab(p),
    i = idOf(sw),
    a: BridgePort = { index };
  if ([6, 46, 78].includes(n) && index < 2 && i <= 2) {
    const mode = i === 1 ? v.local : v.peer;
    if (mode !== 'off') {
      a.group = 1;
      a.mode = mode as BridgePort['mode'];
    }
  }
  if (lesson === 'hospitality-hotel-wifi-vlan-network' && i >= 3 && i <= 5 && index < (i === 3 ? 4 : 2)) {
    a.group = i === 3 ? 1 + Math.floor(index / 2) : i - 3;
    a.mode = i === 3 ? 'active' : 'passive';
  }
  if ([17, 45].includes(n) && i === 3 && index === 24) a.cost = +v.cost;
  if (n === 81) {
    if (i === 1 && index === 0 && v['0'] === 'Root guard') a.guard = 'root';
    if (i === 2 && index === 24 && v['1'] === 'Loop guard') a.guard = 'loop';
    if (index === 1 && v['2'] === 'BPDU Guard') a.guard = 'bpdu';
  }
  if (n === 7 && index === 0 && v.edge.includes('Guard')) a.guard = 'bpdu';
  if (n === 38) {
    a.trust = sw.running.control?.snooping === undefined && (index === 24 ? v.up : v.edge) === 'On';
    if (v.rate !== 'Unlimited') a.rate = +v.rate;
  }
  if (n === 39) a.trust = index === 24;
  if (n === 39) a.inspectTrust = (index === 24 ? v.up : v.edge) === 'Trusted';
  if (
    (n === 4 && index === 0) ||
    (n === 40 && index === 9 && !p.devices.some((d) => d.type === 'pc' && d.name === 'PC-1'))
  ) {
    a.secure = v.sticky !== 'Disabled';
    a.sticky = a.secure;
    a.limit = +v.limit;
    a.violation = v.mode as BridgePort['violation'];
  }
  if (n === 40 && index < 3 && p.devices.some((d) => d.type === 'pc' && d.name === 'PC-1')) {
    a.secure = index !== 0 || v.sticky !== 'Disabled';
    a.sticky = a.secure;
    a.limit = +v.limit;
    a.violation = index === 2 ? (v.mode as BridgePort['violation']) : 'shutdown';
  }
  if (v.access?.startsWith('Sticky') && index < 24) {
    a.secure = true;
    a.sticky = true;
    a.limit = v.access.endsWith('1') ? 1 : 2;
    a.violation = 'shutdown';
  }
  const result = { ...a, ...sw.running.control?.bridge?.find((t) => t.index === index) };
  if (result.mode === 'off') delete result.group;
  return result;
}
export function channel(p: Project, a: Endpoint, b: Endpoint) {
  const left = getDevice(p, a.device),
    right = getDevice(p, b.device);
  if (left.type !== 'switch' || right.type !== 'switch') return;
  const x = bridgePort(p, left, a.port),
    y = bridgePort(p, right, b.port);
  if (!x.group && !y.group) return;
  const { n, v, lesson } = lab(p);
  const manual = [left, right].some((sw) => sw.running.control?.bridge?.some((t) => t.mode));
  let reason = '';
  if (!up(p, a)) reason = 'Link down';
  else if (!x.group || !y.group || !x.mode || !y.mode || x.mode === 'off' || y.mode === 'off') reason = 'No peer group';
  else if (x.mode === 'on' || y.mode === 'on') {
    if (x.mode !== y.mode) reason = 'Static and negotiated modes differ';
  } else if (x.mode === 'passive' && y.mode === 'passive') reason = 'No active LACP partner';
  if (!manual && [6, 46].includes(n) && a.port === 1 && v.member !== 'trunk VLAN 10,20') reason = 'Member VLANs differ';
  if (n === 78 && (v.po !== 'On' || (a.port === 0 ? v.first : v.member) !== 'no switchport'))
    reason = 'Not a routed member';
  if (
    lesson === 'hospitality-hotel-wifi-vlan-network' &&
    (v.uplink === 'Neither' || (v.uplink === 'One' && a.port % 2 === 1))
  )
    reason = 'Member disabled';
  const sig = (s: Port) =>
    [!!s.trunk, s.trunk ? (s.native ?? 1) : s.vlan, s.allowed?.join(',') ?? 'all', s.speed, s.duplex].join('/');
  for (const [d, ep, g] of [
    [left, a, x],
    [right, b, y],
  ] as const) {
    const first = d.running.ports.findIndex((_, idx) => bridgePort(p, d, idx).group === g.group);
    if (g.group && first >= 0 && sig(d.running.ports[first]) !== sig(d.running.ports[ep.port]))
      reason = 'Local member settings differ';
  }
  return { group: x.group, peerGroup: y.group, mode: x.mode, reason };
}
import { bridgeTimers } from './timers';
export interface TreePort {
  device: number;
  port: number;
  peer: number;
  role: string;
  forward: boolean;
  cost: number;
  group?: number;
}
export interface Tree {
  ports: TreePort[];
  root: Map<number, number>;
  cost: Map<number, number>;
}
export function spanningTree(p: Project, vlan: number): Tree {
  const nodes = p.devices.filter((d): d is Switch => d.type === 'switch' && d.vlans.some((v) => v.id === vlan));
  const priority = (id: number) => bridgePriority(p, getDevice(p, id) as Switch, vlan) * 65536 + id;
  const ports: TreePort[] = [],
    root = new Map<number, number>(),
    cost = new Map<number, number>(),
    best = new Map<number, TreePort>();
  for (const sw of nodes) {
    root.set(sw.id, sw.id);
    cost.set(sw.id, 0);
    for (let index = 0; index < sw.running.ports.length; index++) {
      const local = { device: sw.id, port: index },
        remote = neighbor(p, local);
      if (!remote || !up(p, local) || !carries(sw.running.ports[index], vlan)) continue;
      const peer = nodes.find((d) => d.id === remote.device);
      if (!peer || !carries(peer.running.ports[remote.port], vlan)) continue;
      const a = bridgePort(p, sw, index),
        b = bridgePort(p, peer, remote.port),
        bundle = channel(p, local, remote);
      let role = bundle?.reason ? 'Suspended' : '';
      if (a.guard === 'bpdu' || b.guard === 'bpdu') role = 'Err-disabled';
      if (
        (a.guard === 'root' && priority(peer.id) < priority(sw.id)) ||
        (b.guard === 'root' && priority(sw.id) < priority(peer.id))
      )
        role = 'Root-inconsistent';
      const speed = physicalLink(p, local).rate;
      ports.push({
        device: sw.id,
        port: index,
        peer: peer.id,
        role,
        forward: false,
        cost: a.cost ?? (speed >= 1000 ? 4 : speed >= 100 ? 19 : 100),
        group: bundle?.group,
      });
    }
  }
  // Each bridge compares the received root, path cost, sender BID and port.
  for (let round = 0; round < nodes.length; round++) {
    let changed = false;
    for (const e of ports) {
      if (e.role) continue;
      const dest = e.device,
        r = root.get(e.peer)!,
        dist = cost.get(e.peer)! + e.cost;
      const old = best.get(dest),
        rid = priority(root.get(dest)!);
      if (
        priority(r) < rid ||
        (priority(r) === rid &&
          (dist < cost.get(dest)! ||
            (dist === cost.get(dest)! &&
              old &&
              (priority(e.peer) < priority(old.peer) || (e.peer === old.peer && e.port < old.port)))))
      ) {
        root.set(dest, r);
        cost.set(dest, dist);
        best.set(dest, e);
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const e of ports) {
    if (e.role) continue;
    const b = best.get(e.device);
    const isRoot = b === e || (b?.peer === e.peer && !!e.group && b.group === e.group);
    const designated =
      cost.get(e.device)! < cost.get(e.peer)! ||
      (cost.get(e.device) === cost.get(e.peer) && priority(e.device) < priority(e.peer));
    e.role = isRoot ? 'Root' : designated ? 'Designated' : 'Alternate';
    e.forward = isRoot || designated;
    if (p.runtime?.timed) {
      const sw = nodes.find((d) => d.id === e.device)!;
      bridgeTimers(p, sw, vlan, e, bridgePort(p, sw, e.port));
    }
  }
  if (p.runtime?.timed)
    p.runtime.timers = p.runtime.timers.filter((t) => {
      if (!['stp', 'lacp'].includes(t.kind)) return true;
      const [v, port, role] = (t.key.split(':')[3] ?? '').split('/');
      if (+v !== vlan) return true;
      const e = ports.find((e) => e.device === t.device && e.peer === t.peer && e.port === +port);
      return (
        !!e &&
        (t.kind === 'lacp'
          ? !!e.group
          : e.role === role || ['Listening', 'Learning', 'Loop-inconsistent'].includes(e.role))
      );
    });
  return { ports, root, cost };
}

export function accessFault(p: Project, host: Device) {
  if (host.type !== 'pc') return;
  const { n, v } = lab(p);
  const ep = neighbor(p, { device: host.id, port: 0 });
  if (!ep) return 'Link down';
  const sw = getDevice(p, ep.device);
  if (sw.type !== 'switch') return;
  const i = idOf(sw);
  if (n === 7 && v.edge === 'Shutdown') return 'Edge port disabled';
  if (n === 65 && host.role === 'Phone' && v.power === 'Off') return 'No PoE power';
  if (n === 80 && i === 3 && !sw.vlans.some((t) => t.id === sw.running.ports[ep.port].vlan))
    return 'VTP database unavailable';
}
