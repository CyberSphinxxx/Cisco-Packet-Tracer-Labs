import { type Project, type Switch } from '../model';
import { event, runtime } from './shared';
import type { Adjacency } from './routing';
import type { TreePort } from './fabric';
import type { BridgePort } from './schema';

export const paused = (p: Project, id: number, kind: string) =>
  p.runtime?.paused.some((x) => x.device === id && x.kind === kind) ?? false;
export function silence(p: Project, id: number, kind: string, on: boolean) {
  const state = runtime(p);
  state.paused = state.paused.filter((x) => x.device !== id || x.kind !== kind);
  if (on && state.paused.length < 96) state.paused.push({ device: id, kind });
  event(p, id, kind + ' transmission ' + (on ? 'paused' : 'resumed'));
}
type Stage = [number, string];
// Events use the project clock. Skipping a quiet hour costs one calculation
// per neighbor, independently of the number of periodic packets in the gap.
export function heartbeat(
  p: Project,
  device: number,
  peer: number,
  kind: string,
  scope: string,
  hello: number,
  hold: number,
  steps: Stage[],
  lost = false,
) {
  const state = runtime(p),
    key = kind + ':' + device + ':' + peer + ':' + scope;
  const ready = steps.at(-1)![0];
  let t = state.timers.find((t) => t.key === key);
  if (!t) {
    if (state.timers.length >= 1024) state.timers.shift();
    t = {
      key,
      device,
      peer,
      kind,
      start: p.clock,
      last: p.clock,
      hello,
      hold,
      ready: p.clock + ready,
      phase: '',
      missed: lost,
    };
    state.timers.push(t);
  }
  const set = (value: string, at: number) => {
    if (t!.phase === value) return;
    t!.phase = value;
    event(p, device, kind.toUpperCase() + ' #' + peer + ' · ' + value, at);
  };
  if (t.hello !== hello || t.hold !== hold || t.ready - t.start !== ready) {
    t.start = p.clock;
    t.last = p.clock;
    t.ready = p.clock + ready;
    t.phase = '';
    t.hello = hello;
    t.hold = hold;
  }
  if (lost) {
    t.missed = true;
    t.next = t.last + t.hold;
    if (!t.phase || p.clock >= t.last + t.hold || t.ready > p.clock) set('DOWN', Math.min(p.clock, t.last + t.hold));
    return t;
  }
  if (t.phase === 'DOWN') {
    t.start = p.clock;
    t.last = p.clock;
    t.ready = p.clock + ready;
    t.phase = '';
  }
  t.hello = hello;
  t.hold = hold;
  if (t.missed) t.last = p.clock;
  t.missed = false;
  t.last += Math.floor((p.clock - t.last) / hello) * hello;
  const elapsed = p.clock - t.start;
  const upcoming = steps.find(([ms]) => ms > elapsed);
  t.next = upcoming ? t.start + upcoming[0] : t.last + hello;
  const current = steps.findIndex((x) => x[1] === t!.phase);
  steps.forEach(([ms, phase], i) => {
    if (elapsed >= ms && i > current) set(phase, t!.start + ms);
  });
  return t;
}
export function neighborTimers(p: Project, six: boolean, adj: Adjacency[]) {
  const state = p.runtime;
  if (!state?.timed) return;
  const current = new Set<string>();
  for (const a of adj) {
    const { src, dst } = a.link;
    const left = a.process.interfaces?.find((x) => x.index === src.port);
    const right = a.remote.interfaces?.find((x) => x.index === dst.port);
    const bgp = a.family === 'bgp',
      ospf = a.family.startsWith('ospf');
    const hold = bgp
      ? Math.min(a.process.hold ?? 180, a.remote.hold ?? 180)
      : ospf
        ? (left?.dead ?? 40)
        : (right?.dead ?? 15);
    const hello = bgp
      ? Math.min(a.remote.keepalive ?? 60, Math.max(1, Math.floor(hold / 3)))
      : (right?.hello ?? (ospf ? 10 : 5));
    const scope = [
      src.ip,
      dst.ip,
      src.port,
      dst.port,
      a.area,
      a.process.asn,
      a.remote.asn,
      a.process.rid,
      a.rid,
      hello,
      hold,
    ].join('/');
    if (a.reason) continue;
    const phases: Stage[] = bgp
      ? [
          [0, 'Connect'],
          [1000, 'OpenSent'],
          [2000, 'OpenConfirm'],
          [3000, 'Established'],
        ]
      : ospf
        ? [
            [0, 'INIT'],
            [1000, '2WAY'],
            [2000, 'EXSTART'],
            [3000, 'EXCHANGE'],
            [4000, 'LOADING'],
            [5000, a.state],
          ]
        : [
            [0, 'PENDING'],
            [1000, 'SYNC'],
            [2000, 'UP'],
          ];
    const t = heartbeat(
      p,
      src.d.id,
      dst.d.id,
      a.family,
      scope,
      hello * 1000,
      hold * 1000,
      phases,
      paused(p, dst.d.id, a.family),
    );
    current.add(t.key);
    if (t.phase !== a.state || p.clock < t.ready) {
      a.state = t.phase;
      a.reason = t.phase === 'DOWN' ? 'Hold expired' : 'Synchronizing';
    }
    a.remaining = Math.max(0, t.last + t.hold - p.clock);
  }
  const kinds = six ? ['ospf6', 'eigrp6'] : ['ospf', 'eigrp', 'bgp'];
  state.timers = state.timers.filter((t) => {
    if (!kinds.includes(t.kind) || current.has(t.key)) return true;
    event(p, t.device, t.kind.toUpperCase() + ' #' + t.peer + ' · adjacency withdrawn');
    return false;
  });
}
export function bridgeTimers(p: Project, sw: Switch, vlan: number, e: TreePort, port: BridgePort) {
  if (!p.runtime?.timed) return;
  const stp = sw.running.control?.stp;
  const scope = vlan + '/' + e.port;
  if (e.group && port.mode !== 'on') {
    const period = port.fast ? 1000 : 30000;
    const timer = heartbeat(
      p,
      e.device,
      e.peer,
      'lacp',
      scope,
      period,
      period * 3,
      [
        [0, 'Waiting'],
        [1000, 'Collecting'],
        [2000, 'Distributing'],
      ],
      paused(p, e.peer, 'lacp'),
    );
    if (timer.phase !== 'Distributing') {
      e.forward = false;
      e.role = timer.phase === 'DOWN' ? 'Expired' : timer.phase;
      return;
    }
  }
  const delay = (stp?.rapid ? 1 : (stp?.delay ?? 15)) * 1000;
  const pausedBpdu = paused(p, e.peer, 'stp');
  const timer = heartbeat(
    p,
    e.device,
    e.peer,
    'stp',
    scope + '/' + e.role,
    (stp?.hello ?? 2) * 1000,
    (stp?.max ?? 20) * 1000,
    port.portfast
      ? [[0, 'Forwarding']]
      : [
          [0, 'Listening'],
          [delay, 'Learning'],
          [2 * delay, 'Forwarding'],
        ],
    pausedBpdu,
  );
  if (timer.phase === 'DOWN' && port.guard === 'loop') {
    e.role = 'Loop-inconsistent';
    e.forward = false;
    return;
  }
  if (e.forward && timer.phase !== 'Forwarding' && timer.phase !== 'DOWN') {
    e.role = timer.phase;
    e.forward = false;
  }
}
export function timingTable(p: Project, device?: number) {
  const rows = p.runtime?.timers.filter((t) => !device || t.device === device) ?? [];
  if (!p.runtime?.timed) return 'Immediate convergence. Start timers to step through protocol events.';
  const data = rows.map((t) =>
    [
      '#' + t.device + ' ← #' + t.peer,
      t.kind.toUpperCase(),
      t.phase,
      t.missed ? 'silent' : 'interval ' + t.hello / 1000 + ' s',
      t.ready > p.clock
        ? 'ready in ' + ((t.ready - p.clock) / 1000).toFixed(1) + ' s'
        : 'hold ' + Math.max(0, (t.last + t.hold - p.clock) / 1000).toFixed(1) + ' s',
    ].join(' · '),
  );
  for (const t of p.runtime.active)
    if (!device || t.device === device)
      data.push(
        'HSRP · #' +
          t.device +
          ' · ' +
          t.ip +
          ' · ' +
          (paused(p, t.device, 'hsrp') ? 'silent' : 'active') +
          ' · last hello ' +
          ((p.clock - t.at) / 1000).toFixed(1) +
          ' s ago',
      );
  for (const t of p.runtime.leases)
    if (!device || [t.client, t.server].includes(device))
      data.push(
        'DHCP · #' +
          t.client +
          ' · ' +
          t.ip +
          ' · ' +
          (t.renew ? 'request in ' + Math.max(0, (t.renew - p.clock) / 1000) + ' s · ' : '') +
          'expires in ' +
          Math.max(0, (t.expires - p.clock) / 1000) +
          ' s',
      );
  return data.join('\n') || 'No active neighbors.';
}
