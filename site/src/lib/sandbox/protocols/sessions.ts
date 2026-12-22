import { heartbeat } from './timers';
import { type Device, type Project } from '../model';
import { type Connection, type Service } from './schema';
import { age, event, runtime } from './shared';
export function listening(d: Device, service: Service, fallback: boolean) {
  return d.services?.servers?.find((x) => x.name === service)?.on ?? fallback;
}
export function removeSession(p: Project, kind: string, from: number, to?: number) {
  if (p.runtime)
    p.runtime.connections = p.runtime.connections.filter(
      (c) => c.kind !== kind || c.from !== from || (to !== undefined && c.to !== to),
    );
}
export function session(
  p: Project,
  kind: string,
  from: number,
  to: number,
  profile: string,
  steps: string[],
  lifetime: number,
  local = '',
  remote = '',
  sliding = false,
) {
  const state = runtime(p);
  let c = state.connections.find(
    (x) => x.kind === kind && x.from === from && x.to === to && x.local === local && x.remote === remote,
  );
  if (c && (c.profile !== profile || c.expires <= p.clock)) {
    event(p, from, kind + ' renegotiation · #' + to);
    state.connections.splice(state.connections.indexOf(c), 1);
    c = undefined;
  }
  if (!c) {
    c = {
      kind,
      from,
      to,
      profile,
      since: p.clock,
      expires: p.clock + lifetime,
      local,
      remote,
      packets: 0,
      state: steps.at(-1)!,
    };
    if (state.connections.length >= 256) state.connections.shift();
    state.connections.push(c);
    // With timing enabled, radio transitions are already emitted by heartbeat.
    if (!state.timed || (kind !== 'CAPWAP' && kind !== 'WLAN')) {
      for (const phase of steps) event(p, from, kind + ' #' + to + ' · ' + phase);
    }
  }
  if (sliding) c.expires = p.clock + lifetime;
  c.packets++;
  return c;
}
export function connections(p: Project, id?: number, kind?: string) {
  return (
    p.runtime?.connections
      .filter((c) => c.expires > p.clock && (!id || c.from === id || c.to === id) && (!kind || c.kind === kind))
      .map(
        (c: Connection) =>
          c.kind +
          ' #' +
          c.from +
          ' ' +
          c.local +
          ' → #' +
          c.to +
          ' ' +
          c.remote +
          ' · ' +
          c.state +
          ' · ' +
          Math.ceil((c.expires - p.clock) / 1000) +
          ' s',
      )
      .join('\n') || 'No active sessions.'
  );
}
const ikeStages: [number, string][] = [
  [0, 'Main mode · SA proposals'],
  [1000, 'Key exchange and nonces'],
  [2000, 'Peer authentication'],
  [3000, 'Quick mode · negotiate ESP'],
  [4000, 'QM_IDLE'],
];
export function progressNegotiations(p: Project) {
  const s = p.runtime;
  if (!s) return;
  for (const c of s.connections) {
    if (c.kind !== 'IKE') continue;
    const step = heartbeat(p, c.from, c.to, 'ike', c.profile, 1000, 4000, ikeStages);
    c.state = step.phase;
    if (c.state === 'QM_IDLE') {
      c.kind = 'IPsec';
      c.since = step.ready;
      s.timers = s.timers.filter((t) => t !== step);
    }
  }
}
export function ipsec(p: Project, from: Device, to: Device, local: string, remote: string) {
  if (from.type !== 'router' || to.type !== 'router') return 'IPsec requires two gateways.';
  const a = from.running.control?.ike,
    b = to.running.control?.ike;
  const reason =
    a?.enabled === false || b?.enabled === false
      ? 'IKE disabled'
      : (a?.peer && a.peer !== remote) || (b?.peer && b.peer !== local)
        ? 'Peer mismatch'
        : (a?.profile ?? 'lab') !== (b?.profile ?? 'lab')
          ? 'Peer authentication rejected'
          : (a?.encryption ?? 'aes') !== (b?.encryption ?? 'aes') ||
              (a?.hash ?? 'sha') !== (b?.hash ?? 'sha') ||
              (a?.group ?? 2) !== (b?.group ?? 2)
            ? 'No matching IKE proposal'
            : (a?.map && (!a.selected || !a.list || !a.peer || !a.attached)) ||
                (b?.map && (!b.selected || !b.list || !b.peer || !b.attached)) ||
                (a?.selected && a.selected !== a.name) ||
                (b?.selected && b.selected !== b.name) ||
                (a?.attached && a.attached !== a.map) ||
                (b?.attached && b.attached !== b.map)
              ? 'Incomplete crypto map'
              : a?.pfs !== b?.pfs
                ? 'Quick mode PFS group mismatch'
                : (a?.transform ?? 'esp-aes-esp-sha-hmac') !== (b?.transform ?? 'esp-aes-esp-sha-hmac')
                  ? 'No common transform'
                  : '';
  if (reason) {
    removeSession(p, 'IKE', from.id, to.id);
    removeSession(p, 'IKE', to.id, from.id);
    if (p.runtime)
      p.runtime.timers = p.runtime.timers.filter((t) => t.kind !== 'ike' || ![from.id, to.id].includes(t.device));
    removeSession(p, 'IPsec', from.id, to.id);
    removeSession(p, 'IPsec', to.id, from.id);
    event(p, from.id, 'IKE · ' + reason);
    return reason;
  }
  age(p);
  const lifetime =
    Math.min(a?.lifetime ?? 86400, b?.lifetime ?? 86400, a?.espLifetime ?? 3600, b?.espLifetime ?? 3600) * 1000;
  const profile = [
    a?.profile ?? 'lab',
    a?.transform ?? 'esp-aes-esp-sha-hmac',
    a?.hash ?? 'sha',
    a?.group ?? 2,
    a?.encryption ?? 'aes',
    a?.pfs ?? 'none',
    lifetime,
  ].join('/');
  const reverse = p.runtime?.connections.find(
    (c) =>
      c.kind === 'IPsec' &&
      c.from === to.id &&
      c.to === from.id &&
      c.profile === profile &&
      c.local === remote &&
      c.remote === local,
  );
  if (
    p.runtime?.timed &&
    !reverse &&
    !p.runtime.connections.some(
      (c) =>
        c.kind === 'IPsec' &&
        c.profile === profile &&
        c.from === from.id &&
        c.to === to.id &&
        c.local === local &&
        c.remote === remote,
    )
  ) {
    if (
      !p.runtime.connections.some(
        (c) =>
          c.kind === 'IKE' &&
          c.profile === profile &&
          [c.from, c.to].includes(from.id) &&
          [c.from, c.to].includes(to.id),
      )
    )
      session(p, 'IKE', from.id, to.id, profile, ['Negotiating'], 4000 + lifetime, local, remote);
    progressNegotiations(p);
    return 'IKE negotiation in progress.';
  }
  session(
    p,
    'IPsec',
    from.id,
    to.id,
    profile,
    reverse ? ['QM_IDLE'] : ikeStages.map((x) => x[1]),
    reverse ? reverse.expires - p.clock : lifetime,
    local,
    remote,
  );
}
