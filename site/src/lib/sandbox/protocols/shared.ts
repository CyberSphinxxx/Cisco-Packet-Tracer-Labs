import { parseIpv4, formatIpv4, prefixToMask } from '../../tools/ipv4';
import { parseIpv6, compressIpv6, prefixToIpv6Mask } from '../../tools/ipv6';
import { type Project, type Device, type Router, type Switch, up } from '../model';
import { protocolState } from './schema';
export type Node = Switch | Router;
export const idOf = (d: Device) => d.slot ?? d.id;
export function machine(p: Project, id: number) {
  return p.devices.find((d) => idOf(d) === id);
}
export function runtime(p: Project) {
  return (p.runtime ??= protocolState.parse({}));
}
export function forgetDevice(p: Project, id: number) {
  const s = p.runtime;
  if (!s) return;
  for (const d of p.devices) if (d.radio?.ap === id) delete d.radio.ap;
  s.connections = s.connections.filter((t) => t.from !== id && t.to !== id);
  s.timers = s.timers.filter((t) => t.device !== id && t.peer !== id);
  s.dns = s.dns.filter((t) => t.client !== id && t.server !== id);
  s.phones = s.phones.filter((t) => t.server !== id && t.device !== id);
  s.iot = s.iot.filter((t) => t.device !== id && t.controller !== id);
  s.secure = s.secure.filter((t) => t.device !== id && t.client !== id);
  s.sessions = s.sessions.filter((t) => t.router !== id);
  s.nat = s.nat.filter((t) => t.router !== id);
  s.leases = s.leases.filter((t) => t.client !== id);
  s.records = s.records.filter((t) => t.server !== id);
  s.vtp = s.vtp.filter((t) => t.device !== id);
  s.sync = s.sync.filter((t) => t.device !== id);
  s.counters = s.counters.filter((t) => t.device !== id);
  s.paused = s.paused.filter((t) => t.device !== id);
  s.bursts = s.bursts.filter((t) => t.device !== id);
  age(p);
}
export function age(p: Project) {
  const s = p.runtime;
  if (!s) return;
  s.connections = s.connections.filter((t) => {
    if (t.expires > p.clock) return true;
    if (t.kind !== 'TCP') event(p, t.from, t.kind + ' expired · #' + t.to);
    return false;
  });
  s.phones = s.phones.filter((t) => t.expires > p.clock);
  for (const t of s.phones)
    if (t.peer && !s.phones.some((other) => other.device === t.peer)) {
      delete t.peer;
      delete t.incoming;
      delete t.answered;
    }
  s.connections = s.connections.filter(
    (c) => c.kind !== 'RTP' || s.phones.some((t) => t.device === c.from && t.peer === c.to),
  );
  s.dns = s.dns.filter((t) => t.expires > p.clock);
  s.sessions = s.sessions.filter((t) => t.expires > p.clock);
  s.nd = s.nd.filter((t) => t.expires > p.clock);
  s.bursts = s.bursts.filter((t) => p.clock - t.at < 1000);
  s.nat = s.nat.filter((t) => t.expires > p.clock);
  s.leases = s.leases.filter((t) => {
    if (t.expires > p.clock) return true;
    const d = p.devices.find((d) => d.id === t.client);
    if (d?.type === 'pc') {
      if (t.ip === d.address.ip) {
        d.address.ip = '';
        d.address.gateway = '';
      }
      if (t.ip === d.address.v6) {
        delete d.address.v6;
        delete d.address.gateway6;
      }
    }
    event(p, t.client, 'Lease expired · ' + t.ip);
    return false;
  });
}
export function event(p: Project, device: number, message: string, at = p.clock) {
  const s = runtime(p);
  // A large clock step can cross several phases on more than one device.
  // Insert each transition by its scheduled time, preserving equal-time order.
  const item = { at, device, message: message.slice(0, 400) };
  const later = s.events.findIndex((e) => e.at > at);
  if (later < 0) s.events.push(item);
  else s.events.splice(later, 0, item);
  if (s.events.length > 96) s.events.shift();
}
export function count(p: Project, device: number, key: string) {
  const s = runtime(p);
  const found = s.counters.find((t) => t.device === device && t.key === key);
  if (found) found.hits++;
  else s.counters.push({ device, key, hits: 1 });
  if (s.counters.length > 512) s.counters.shift();
}
export function prefixOf(ip: string, length: number) {
  const v6 = ip.includes(':'),
    a = v6 ? parseIpv6(ip) : parseIpv4(ip);
  if (!a.ok || !Number.isInteger(length) || length < 0 || length > (v6 ? 128 : 32))
    throw new Error('Invalid IP prefix.');
  return (
    (v6 ? compressIpv6(a.data & prefixToIpv6Mask(length)) : formatIpv4(a.data & prefixToMask(length))) + '/' + length
  );
}
export function cidr(raw: string) {
  const [ip, len, ...extra] = raw.split('/');
  if (!len || !/^\d+$/.test(len) || extra.length) throw new Error('Use a network address and prefix length.');
  return prefixOf(ip, +len);
}
export const bits = (net: string) => Number(net.split('/')[1]);
export function contains(net: string, ip: string) {
  return net.includes(':') === ip.includes(':') && prefixOf(ip, bits(net)) === net;
}
export function active(p: Project, d: Device, index: number) {
  return (d.type === 'pc' ? index === 0 : !!d.running.ports[index]) && up(p, { device: d.id, port: index });
}
export function lab(p: Project) {
  return { n: Number(p.lesson?.slice(4)), lesson: p.lesson, v: p.exercise?.values ?? {} };
}
export function usesProtocols(p: Project) {
  return (
    !!p.exercise ||
    (!p.lesson && (!!p.runtime?.timed || p.devices.some((d) => d.radio || d.services))) ||
    (!p.lesson &&
      p.devices.some(
        (d) =>
          d.type !== 'pc' &&
          (d.running.control ||
            d.running.ports.some(
              (t) => ('trunk' in t && t.trunk) || ('tags' in t && t.tags?.length) || ('v6' in t && t.v6),
            )),
      ))
  );
}
