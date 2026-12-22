import { advertise } from './vtp';
import type { Project } from '../model';
import { age, event, runtime, type Node } from './shared';
import { management } from './services';
import { progressNegotiations } from './sessions';
import { converge } from './routing';
import { renewLease, associateDhcp } from './dhcp';
import { spanningTree } from './fabric';
import { silence, timingTable } from './timers';

// Poll in an isolated packet trace so a background request cannot move the project clock.
export function pollTime(p: Project, d: Node) {
  const s = runtime(p),
    ip = d.running.control?.ntp;
  s.sync = s.sync.filter((t) => t.device !== d.id);
  s.records = s.records.filter((t) => t.kind !== 'ntp' || t.from !== d.id);
  if (!ip) return;
  const snapshot = structuredClone(p);
  let success = false;
  try {
    management(
      snapshot,
      snapshot.devices.find((t) => t.id === d.id)!,
      ip,
      'ntp',
    );
    success = true;
  } catch {
    /* Retry at the next poll. */
  }
  s.sync.push({ device: d.id, ip, at: p.clock, success });
  event(p, d.id, 'NTP · ' + ip + (success ? ' synchronized' : ' unavailable'));
}
export function synchronize(p: Project) {
  advertise(p);
  associateDhcp(p);
  if (!p.runtime?.timed) return;
  // Observe Layer 2 even in a lab whose hosts have no IP configuration yet.
  const vlans = new Set(p.devices.flatMap((d) => (d.type === 'switch' ? d.vlans.map((x) => x.id) : [])));
  for (const vlan of vlans) spanningTree(p, vlan);
  converge(p, false, true);
  converge(p, true, true);
  progressNegotiations(p);
  for (const d of p.devices)
    if (
      d.type !== 'pc' &&
      d.running.control?.ntp &&
      !p.runtime.sync.some((t) => t.device === d.id && t.ip === d.running.control!.ntp && p.clock - t.at < 64000)
    )
      pollTime(p, d);
}
export function setTimed(p: Project, on: boolean) {
  const s = runtime(p);
  s.timed = on;
  s.autoPing = false;
  s.timers = [];
  s.paused = [];
  s.active = [];
  if (on)
    for (const lease of s.leases)
      if (!lease.renew && !lease.rebind && lease.expires > p.clock) {
        const remaining = lease.expires - p.clock;
        lease.renew = p.clock + Math.ceil(remaining / 2);
        lease.rebind = p.clock + Math.ceil((remaining * 7) / 8);
      }
  s.connections = s.connections.filter(
    (t) => t.kind !== 'CAPWAP' && t.kind !== 'WLAN' && t.kind !== 'IPsec' && t.kind !== 'IKE',
  );
  event(p, p.devices[0]?.id ?? 1, on ? 'Stepped clock started' : 'Immediate convergence enabled');
  synchronize(p);
}
export function tick(p: Project, ms: number) {
  if (!Number.isSafeInteger(ms) || ms < 0 || p.clock + ms > 1e12 - 1e8) throw new Error('Invalid simulation interval.');
  p.mac = p.mac.filter((t) => p.clock + ms - t.at < 300000);
  p.arp = p.arp.filter((t) => p.clock + ms - t.at < 1200000);
  if (!p.runtime?.timed) {
    p.clock += ms;
    age(p);
    return;
  }
  const end = p.clock + ms;
  const confirmed = new Set<string>();
  synchronize(p);
  // Stop at each dependency (e.g. a forwarding port before the first hello).
  // Limit work for unusually large user-entered jumps or short leases.
  for (let round = 0; round < 512 && p.clock < end; round++) {
    // Coalesce repeated ACKs and polls in an unchanged, converged network.
    // Keep the final renewal in the event log and never skip a failed renewal.
    const stable = p.runtime.timers.every((t) => !t.missed && t.ready <= p.clock) && !p.runtime.paused.length;
    if (round >= 2 && stable) {
      for (const lease of p.runtime.leases) {
        if (!confirmed.has(lease.ip) || !lease.renew || !lease.rebind || lease.renew >= lease.rebind) continue;
        const period = lease.expires - lease.renew;
        if (period <= 0) continue;
        const jump = Math.max(0, Math.floor((end - lease.renew!) / period)) * period;
        lease.expires += jump;
        lease.renew += jump;
        lease.rebind += jump;
      }
      for (const poll of p.runtime.sync) poll.at += Math.max(0, Math.floor((end - poll.at) / 64000) - 1) * 64000;
    }
    const next = [
      ...p.runtime.sync
        .filter((x) => p.devices.some((d) => d.id === x.device && d.type !== 'pc' && d.running.control?.ntp === x.ip))
        .map((x) => x.at + 64000),
      ...p.runtime.timers.flatMap((t) => [t.ready, t.missed ? t.last + t.hold : 0]),
      ...p.runtime.leases.flatMap((t) => [t.renew ?? 0, t.rebind ?? 0, t.expires]),
    ];
    p.clock = Math.min(end, ...next.filter((n) => n > p.clock));
    age(p);
    synchronize(p);
    for (const lease of [...p.runtime.leases]) {
      if (!lease.renew || lease.renew > p.clock) continue;
      const pc = p.devices.find((d) => d.id === lease.client);
      if (pc?.type !== 'pc' || ![pc.address.ip, pc.address.v6].includes(lease.ip)) {
        delete lease.renew;
        continue;
      }
      const rebind = !!lease.rebind && p.clock >= lease.rebind;
      event(p, pc.id, (rebind ? 'T2 · REBIND ' : 'T1 · RENEW ') + lease.ip);
      const result = renewLease(p, pc, lease.ip.includes(':'), rebind ? 'rebind' : 'renew');
      if (!result.ok) lease.renew = rebind ? undefined : lease.rebind;
      else confirmed.add(lease.ip);
    }
  }
  if (p.clock < end) throw new Error('Too many events for a single step. Advance a shorter interval.');
  age(p);
  synchronize(p);
}
export function nextEvent(p: Project) {
  const s = p.runtime;
  if (!s) return 1000;
  const times = [
    ...s.timers.map((t) => t.next ?? t.ready),
    ...s.leases.flatMap((t) => [t.renew ?? 0, t.expires]),
    ...s.sync.map((t) => t.at + 64000),
    ...s.dns.map((t) => t.expires),
    ...s.connections.map((t) => t.expires),
    ...s.phones.map((t) => t.expires),
  ].filter((t) => t > p.clock);
  return times.length ? Math.min(...times) - p.clock : 1000;
}
export function simulationCommand(p: Project, device: number, cmd: string) {
  let m: RegExpExecArray | null;
  if (cmd.toLowerCase() === 'simulation next') tick(p, nextEvent(p));
  else if ((m = /^simulation timers (on|off)$/i.exec(cmd))) setTimed(p, m[1].toLowerCase() === 'on');
  else if ((m = /^simulation advance (\d{1,5})(?: (ms|s))?$/i.exec(cmd)))
    tick(p, +m[1] * (m[2]?.toLowerCase() === 'ms' ? 1 : 1000));
  else if ((m = /^simulation (pause|resume) (ospf6?|eigrp6?|bgp|lacp|hsrp|stp|vtp|capwap|wifi)$/i.exec(cmd))) {
    if (!p.runtime?.timed) throw new Error('Enable simulation timers first.');
    silence(p, device, m[2].toLowerCase(), m[1].toLowerCase() === 'pause');
    synchronize(p);
  } else if (!/^show (?:simulation|timers)$/i.test(cmd)) return;
  return 'Clock ' + p.clock + ' ms\n' + timingTable(p, device);
}
