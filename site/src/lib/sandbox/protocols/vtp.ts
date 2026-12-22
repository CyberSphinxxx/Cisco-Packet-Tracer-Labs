import { getDevice, up, type Project, type Switch } from '../model';
import { idOf, event, lab, runtime } from './shared';
import { heartbeat, paused } from './timers';
import { channel } from './fabric';

export function database(p: Project, sw: Switch) {
  const { n, v } = lab(p),
    slot = idOf(sw),
    config = sw.running.control?.vtp;
  const mode =
    config?.mode ??
    (n === 80
      ? slot === 1
        ? 'server'
        : slot === 2
          ? v.middle === 'Filter'
            ? 'off'
            : 'transparent'
          : v.mode.toLowerCase()
      : 'transparent');
  const domain = config?.domain ?? (n === 80 ? (slot === 3 ? v.domain : 'NETWAY') : '');
  const rev =
    p.runtime?.vtp.find((t) => t.device === sw.id && t.domain === domain)?.revision ??
    (n === 80 ? (slot === 1 ? 7 : slot === 3 ? +v.rev : 0) : 0);
  return { mode, domain, rev };
}
export function describeVtp(p: Project, sw: Switch) {
  const { domain, mode, rev } = database(p, sw);
  return 'Domain ' + (domain || 'unset') + ' · ' + mode + ' · revision ' + rev + ' · ' + sw.vlans.length + ' VLANs';
}
function revision(p: Project, sw: Switch, domain: string, revision: number) {
  const s = runtime(p);
  s.vtp = s.vtp.filter((t) => t.device !== sw.id);
  s.vtp.push({ device: sw.id, domain, revision });
}
export function configureVtp(p: Project, sw: Switch, previous: string) {
  const { domain, mode, rev } = database(p, sw);
  if (previous !== JSON.stringify(sw.vlans) && mode === 'server') revision(p, sw, domain, (rev + 1) >>> 0);
  advertise(p);
}
export function prepareDatabase(p: Project, reset = true) {
  if (p.lesson !== 'PTL-0080') return;
  const server = p.devices.find((d) => idOf(d) === 1),
    client = p.devices.find((d) => idOf(d) === 3);
  if (server?.type === 'switch' && reset) {
    server.vlans = [
      { id: 1, name: 'default' },
      { id: 10, name: 'ENG' },
      { id: 20, name: 'HR' },
      { id: 30, name: 'FIN' },
    ];
  }
  if (client?.type === 'switch') {
    if (p.runtime) p.runtime.vtp = p.runtime.vtp.filter((t) => t.device !== client.id);
    client.vlans = client.vlans.filter((x) => x.id === 1 || x.id > 1005);
  }
  advertise(p);
}
// Advertisements can cross several transparent bridges. Walk each trunk
// once per origin and keep the last installed database after loss of a link.
export function advertise(p: Project) {
  if (p.lesson !== 'PTL-0080' && !p.devices.some((d) => d.type === 'switch' && d.running.control?.vtp)) return;
  const current = new Set<string>();
  for (const origin of p.devices) {
    if (origin.type !== 'switch' || paused(p, origin.id, 'vtp')) continue;
    const { mode, domain, rev } = database(p, origin);
    if (mode !== 'server' || !domain) continue;
    const seen = new Set([origin.id]),
      queue = [origin];
    for (const sw of queue) {
      for (const { a, b } of p.links) {
        if (a.device !== sw.id && b.device !== sw.id) continue;
        const [from, to] = a.device === sw.id ? [a, b] : [b, a];
        if (seen.has(to.device) || !up(p, from)) continue;
        const peer = getDevice(p, to.device);
        if (
          peer.type !== 'switch' ||
          !sw.running.ports[from.port].trunk ||
          !peer.running.ports[to.port].trunk ||
          channel(p, from, to)?.reason
        )
          continue;
        const remote = database(p, peer);
        if (remote.mode === 'off' || (remote.mode !== 'transparent' && remote.domain !== domain)) continue;
        seen.add(peer.id);
        if (!paused(p, peer.id, 'vtp')) queue.push(peer);
        if (remote.mode !== 'client' || remote.rev >= rev) continue;
        if (p.runtime?.timed) {
          const timer = heartbeat(p, peer.id, origin.id, 'vtp', domain + '/' + rev, 300000, 600000, [
            [0, 'Summary'],
            [1000, 'Request'],
            [2000, 'Subset'],
          ]);
          current.add(timer.key);
          if (timer.phase !== 'Subset') continue;
        }
        const next = [...origin.vlans.filter((x) => x.id <= 1005), ...peer.vlans.filter((x) => x.id > 1005)];
        if (next.length > 128 || new Set(next.map((v) => v.name)).size !== next.length) continue;
        peer.vlans = structuredClone(next);
        revision(p, peer, domain, rev);
        event(p, peer.id, 'VTP · ' + domain + ' revision ' + rev + ' · installed ' + next.length + ' VLANs');
      }
    }
  }
  if (p.runtime) p.runtime.timers = p.runtime.timers.filter((t) => t.kind !== 'vtp' || current.has(t.key));
}
