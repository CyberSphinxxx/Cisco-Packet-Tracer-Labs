import { formatIpv4, parseIpv4, prefixToMask } from '../../tools/ipv4';
import { parseIpv6, compressIpv6 } from '../../tools/ipv6';
import { getDevice, clearTables, type Project, type PC, type Device } from '../model';
import { networkPing } from '../networks/forward';
import { radioSettings, wireless } from './wireless';
import type { Radio } from './schema';
import { listening } from './sessions';
import { prefixLength } from '../routes';
import { graph, type Segment } from './links';
import { forwarding } from './profiles';
import { bridgePort, snoopingEnabled } from './fabric';
import { age, count, bits, contains, event, lab, machine, runtime } from './shared';

export function releaseLease(p: Project, pc: PC, six = false) {
  const state = runtime(p);
  state.leases = state.leases.filter((t) => t.client !== pc.id || t.ip.includes(':') !== six);
  if (six) {
    delete pc.address.v6;
    delete pc.address.gateway6;
  } else {
    pc.address.ip = '';
    pc.address.gateway = '';
  }
  clearTables(p);
  event(p, pc.id, 'RELEASE');
}
function number(ip: string) {
  const parsed = parseIpv4(ip);
  if (!parsed.ok) throw new Error('Invalid DHCP address.');
  return parsed.data;
}
// DISCOVER and router solicitation travel on the local broadcast domain before
// the client owns a unicast address. A temporary source never enters the RIB.
function broadcast(p: Project, pc: PC, six: boolean) {
  const source = { ...pc, address: { ...pc.address, ip: '0.0.0.0', mask: '255.255.255.0', v6: '::', prefix6: 64 } };
  const g = graph({ ...p, devices: p.devices.map((d) => (d === pc ? source : d)) }, six);
  const nic = g.all.find((a) => a.d === source);
  return ((nic && g.links.get(nic)) || []).filter(
    (l) =>
      !!l.dst.d.services?.staticPool ||
      l.dst.d.type === 'router' ||
      (l.dst.d.type === 'switch' && l.dst.d.running.routing),
  );
}
function snooping(p: Project, path: Segment) {
  for (const w of path.wires) {
    const sw = getDevice(p, w.from.device);
    if (sw.type === 'switch' && !acceptDhcp(p, sw, w.from.port, true, w.vlan)) return false;
  }
  return true;
}
export function acceptDhcp(
  p: Project,
  sw: Extract<Device, { type: 'switch' }>,
  port: number,
  offer = false,
  vlan = sw.running.ports[port]?.vlan,
) {
  age(p);
  const control = sw.running.control;
  if (!snoopingEnabled(p, sw) || !(control?.snoopingVlans ?? [10]).includes(vlan)) return true;
  const cfg = bridgePort(p, sw, port);
  if (offer && !cfg.trust) {
    count(p, sw.id, 'Untrusted DHCP server');
    return false;
  }
  if (!cfg.rate || cfg.trust) return true;
  const state = runtime(p);
  let bucket = state.bursts.find((t) => t.device === sw.id && t.port === port);
  if (!bucket) {
    if (state.bursts.length >= 64) state.bursts.shift();
    bucket = { device: sw.id, port, at: p.clock, packets: 0 };
    state.bursts.push(bucket);
  }
  if (++bucket.packets <= cfg.rate) return true;
  count(p, sw.id, 'DHCP rate limit');
  return false;
}
// Link-local fallback is for DHCP stations only. Keep a valid lease during
// ordinary renew/rebind retries, and never replace a manually configured IP.
function linkLocal(p: Project, pc: PC) {
  const taken = new Set(p.devices.flatMap((d) => (d.type === 'pc' && d !== pc ? [d.address.ip] : [])));
  for (let i = 0; i <= taken.size; i++) {
    const seed = pc.id * 997 + i;
    const ip = '169.254.' + (1 + (Math.floor(seed / 254) % 254)) + '.' + (1 + (seed % 254));
    if (taken.has(ip)) continue;
    Object.assign(pc.address, { ip, mask: '255.255.0.0', gateway: '' });
    clearTables(p);
    return ip;
  }
}
// Preserve manually entered IPv4 settings when trying a saved radio
// profile. Restoring them must not replace any IPv6 configuration.
export function setRadio(p: Project, device: Device, settings?: Radio) {
  const before = radioSettings(p, device);
  if (settings) device.radio = { ...settings };
  else delete device.radio;
  const after = radioSettings(p, device);
  if (device.type === 'pc') {
    const { ip, mask, gateway } = device.address;
    if (after?.dhcp && device.radio) {
      device.radio.manual = before?.manual ?? (before?.dhcp ? undefined : { ip, mask, gateway });
    } else if (before?.dhcp && !after?.dhcp) {
      releaseLease(p, device);
      Object.assign(device.address, before.manual ?? { ip, mask, gateway });
      if (device.radio) delete device.radio.manual;
    }
  }
  associateDhcp(p, true);
}
export function associateDhcp(p: Project, force = false) {
  if (!p.devices.some((d) => d.radio?.dhcp) && p.lesson !== 'PTL-0035') return;
  const air = wireless(p, true);
  for (const { pc, error } of air.clients.values()) {
    if (!radioSettings(p, pc)?.dhcp) continue;
    const fallback = pc.address.ip.startsWith('169.254.');
    if (!force && !pc.address.ip) continue;
    if (error) {
      if (!fallback) {
        releaseLease(p, pc);
        event(p, pc.id, 'DHCP failed · APIPA ' + linkLocal(p, pc));
      }
    } else if (force || fallback || !p.runtime?.leases.some((t) => t.client === pc.id && t.ip === pc.address.ip)) {
      renewLease(p, pc);
    }
  }
}
export function renewLease(p: Project, pc: PC, six = false, stage: 'select' | 'renew' | 'rebind' = 'select') {
  age(p);
  const { n, v, lesson } = lab(p),
    state = runtime(p);
  const log: string[] = [];
  const note = (text: string, who = pc.id) => {
    log.push(text);
    event(p, who, text);
  };
  const stop = (text: string) => {
    note(text);
    if (
      !six &&
      stage === 'select' &&
      (radioSettings(p, pc)?.dhcp ||
        ((n === 52 || lesson === 'school-computer-lab-network' || lesson === 'networking-1-small-network') &&
          (!pc.address.ip || pc.address.ip.startsWith('169.254.')))) &&
      !state.leases.some((t) => t.client === pc.id && t.ip === pc.address.ip)
    ) {
      note('DHCP failed. APIPA is being used · ' + linkLocal(p, pc));
    }
    return { ok: false, text: log.join(' → ') };
  };
  const lease = (server: Device, ip: string, gateway: string, seconds: number) => {
    state.leases = state.leases.filter((t) => t.client !== pc.id || t.ip.includes(':') !== six);
    state.leases.push({
      client: pc.id,
      ip,
      gateway,
      server: server.id,
      expires: p.clock + 1000 * seconds,
      renew: p.clock + 500 * seconds,
      rebind: p.clock + Math.floor(875 * seconds),
    });
    clearTables(p);
  };
  const assigned = state.leases.find((t) => t.client === pc.id && t.ip === pc.address.ip);
  const renewing = !six && assigned && stage !== 'select';
  if (renewing && stage === 'renew') {
    const dest =
      graph(p).all.find(
        (t) => t.d.id === assigned.server && (t.contains(pc.address.ip) || t.ip === assigned.gateway),
      ) ?? graph(p).all.find((t) => t.d.id === assigned.server);
    if (!dest || !listening(dest.d, 'dhcp', true)) return stop('No reply from lease owner.');
    note('DHCPREQUEST · unicast ' + dest.ip);
    if (!networkPing(structuredClone(p), pc.id, dest.ip, 1, undefined, undefined, 'udp', 67).replies)
      return stop('Lease owner unreachable.');
  } else note(six ? 'Router Solicitation' : renewing ? 'DHCPREQUEST · broadcast rebind' : 'DISCOVER · 255.255.255.255');
  // Discard blocked server offers before selecting a lease. A second
  // server on a trusted uplink can still complete this exchange.
  const paths = broadcast(p, pc, six).filter((l) => {
    if (six || !l.dst.d.services?.staticPool) return true;
    if (!listening(l.dst.d, 'dhcp', true)) return false;
    if (snooping(p, l)) return true;
    note('OFFER discarded on an untrusted port.');
    return false;
  });
  const path =
    (renewing && stage === 'renew' ? paths.find((l) => l.dst.d.id === assigned.server) : undefined) ??
    (!six ? paths.find((l) => l.dst.d.services?.staticPool && listening(l.dst.d, 'dhcp', true)) : undefined) ??
    paths.find(
      (l) =>
        l.dst.d.type !== 'pc' && l.dst.d.running.control?.pools?.some((t) => t.prefix && contains(t.prefix, l.dst.ip)),
    ) ??
    paths[0];
  if (!path || (path.dst.d.type === 'pc' && (!path.dst.d.services?.staticPool || six)))
    return stop('No gateway or server on this VLAN.');
  if (n === 38 || p.devices.some((d) => d.type === 'switch' && d.running.control?.snooping)) {
    const ingress = path.wires[0]?.to;
    const sw = ingress && getDevice(p, ingress.device);
    if (sw?.type === 'switch' && !acceptDhcp(p, sw, ingress.port)) return stop('DHCP rate limit reached.');
    if (sw?.type === 'switch' && (sw.running.control?.option82 ?? v.opt === 'Insert'))
      note('Option 82 · circuit ' + ingress.device + '/' + ingress.port);
  }
  const { d: router, ip: gateway, port, vlan, network } = path.dst;
  if (six) {
    if (v.ra === 'Off' || !forwarding(p, router, true)) return stop('No router advertisement.');
    const prefix = Number(v.prefix ?? bits(network));
    note('RA · ' + network + ' · ' + (v.flags ?? 'Autonomous'), router.id);
    if (prefix !== 64 && v.flags !== 'Managed') return stop('SLAAC requires a /64 here.');
    const base = parseIpv6(network.split('/')[0]);
    if (!base.ok) return stop('Invalid prefix.');
    const ip =
      pc.address.v6 && contains(network, pc.address.v6)
        ? pc.address.v6
        : compressIpv6(base.data + BigInt(0x100 + pc.id));
    if (v.flags === 'Managed') {
      note('SOLICIT · UDP 547');
      if (v.pool !== 'Address and DNS') return stop('No address pool.');
      note('ADVERTISE → REQUEST → REPLY', router.id);
    }
    if (p.devices.some((d) => d !== pc && d.type === 'pc' && d.address.v6 === ip) || ip === gateway)
      return stop('Duplicate address detected.');
    Object.assign(pc.address, { v6: ip, prefix6: prefix, gateway6: gateway });
    lease(router, ip, gateway, 3600);
    note('DAD complete · ' + ip);
    if (v.flags === 'Other') {
      note('INFORMATION-REQUEST');
      if (v.pool === 'None' || v.relay === 'None') return stop('No DNS options.');
      if (
        v.relay === 'Central relay' &&
        !networkPing(p, router.id, '2001:db8:20::53', 1, gateway, undefined, 'udp', 547).replies
      )
        return stop('DHCPv6 relay unreachable.');
      note('REPLY · DNS options', router.id);
    }
    return { ok: true, text: log.join(' → ') };
  }
  const subnet = gateway.split('.')[2];
  const serverAddr =
    n === 12 ? '10.0.0.2' : n === 52 ? '10.0.0.1' : n === 97 ? '10.99.0.2' : n === 55 ? '10.0.1.100' : '';
  const relay = !!serverAddr && !(n === 12 && subnet === '20');
  const manual =
    router.type === 'pc' ? undefined : router.running.control?.helper?.find((a) => a.index === port && a.vlan === vlan);
  const helper =
    manual?.ip ??
    (relay ? (n === 55 ? (v.relay === 'On' ? serverAddr : 'None') : subnet === '20' ? v.b : v.a) : undefined);
  let server: Device = router;
  if (helper) {
    note('Relay · giaddr ' + gateway + ' → ' + helper, router.id);
    if (helper === 'None' || !forwarding(p, router, false)) return stop('Relay disabled.');
    const target = graph(p).all.find((a) => a.ip === helper)?.d;
    if (!target || target === router || !networkPing(p, router.id, helper, 1, gateway, undefined, 'udp', 67).replies)
      return stop('No reply from DHCP server.');
    server = target;
  } else if (relay) return stop('Missing helper address.');
  if (renewing && stage === 'renew' && server.id !== assigned.server) return stop('Lease owner unreachable.');
  if (!listening(server, 'dhcp', true)) return stop('DHCP service disabled.');
  const range = server.services?.staticPool;
  if (range) {
    const mask = prefixToMask(prefixLength(range.mask)),
      base = number(range.start) & mask;
    const last = base + (0xffffffffn ^ mask);
    if (
      number(range.start) <= base ||
      number(range.end) >= last ||
      number(range.end) < number(range.start) ||
      number(range.gateway) <= base ||
      number(range.gateway) >= last
    )
      return stop('Invalid address pool.');
    if (number(gateway) <= base || number(gateway) >= last)
      return stop('Server pool does not cover the client subnet.');
    const used = new Set([
      ...graph(p)
        .all.filter((a) => a.d !== pc)
        .flatMap((a) => [a.ip, a.virtual]),
      ...state.leases.filter((t) => t.client !== pc.id).map((t) => t.ip),
      range.gateway,
    ]);
    const current = state.leases.find((x) => x.client === pc.id && x.server === server.id && !x.ip.includes(':'))?.ip;
    let ip =
      current && !used.has(current) && number(current) >= number(range.start) && number(current) <= number(range.end)
        ? current
        : '';
    for (let x = number(range.start); !ip && x <= number(range.end); x++)
      if (!used.has(formatIpv4(x))) ip = formatIpv4(x);
    if (!ip) return stop('Pool exhausted.');
    if (renewing && ip !== assigned.ip) return stop('NAK · previous lease no longer valid.');
    if (!renewing) {
      note('OFFER · ' + ip, server.id);
      note('REQUEST · ' + ip);
    }
    Object.assign(pc.address, { ip, mask: range.mask, gateway: range.gateway });
    lease(server, ip, range.gateway, range.seconds);
    state.leases.at(-1)!.dns = range.dns;
    note('ACK · ' + ip + ' · gateway ' + range.gateway, server.id);
    return { ok: true, text: log.join(' → ') };
  }
  const cfg = server.type === 'pc' ? undefined : server.running.control;
  const pool = cfg?.pools?.find((x) => x.prefix && contains(x.prefix, gateway));
  if (!pool) {
    const available =
      (n === 59 && network === '192.168.50.0/24') ||
      ([12, 52, 97].includes(n) && v.pool.includes(subnet) && server === machine(p, n === 12 ? 2 : 1)) ||
      (n === 55 && helper === serverAddr) ||
      (n === 35 && v.dhcp === 'On') ||
      (n === 88 && network === '192.168.50.0/24') ||
      (lesson === 'secure-home-small-office-network' && network === '192.168.0.0/24') ||
      (n === 38 && (v.opt === 'Omit' || v.server === 'On')) ||
      (n === 39 && v.binding === 'On') ||
      (n === 65 && v.power === 'On') ||
      (!!lesson && v.lease === 'On');
    if (cfg?.pools?.length || !available) return stop('No matching pool for ' + network + '.');
  }
  if (!snooping(p, path)) return stop('OFFER discarded on an untrusted port.');
  const prefix = pool?.prefix ?? network;
  const mask = prefixToMask(bits(prefix)),
    base = number(prefix.split('/')[0]);
  const end = base + (0xffffffffn ^ mask) - 1n;
  const excluded = BigInt(pool ? 0 : Number(v.excluded ?? v.exclude ?? 10));
  const max = pool ? end : base + BigInt(v.max ?? 254);
  const occupied = new Set([
    ...graph(p)
      .all.filter((a) => a.d !== pc)
      .flatMap((a) => [a.ip, a.virtual]),
    ...state.leases.filter((t) => t.client !== pc.id).map((t) => t.ip),
    pool?.gateway,
  ]);
  const skip = (cfg?.exclusions ?? []).map((e) => [number(e.start), number(e.end)]);
  let offered = '';
  for (let a = base + excluded + 1n; a <= end && a <= max; a++) {
    const reserved = skip.find(([start, stop]) => start <= a && a <= stop);
    if (reserved) {
      a = reserved[1];
      continue;
    }
    if (!occupied.has(formatIpv4(a))) {
      offered = formatIpv4(a);
      break;
    }
  }
  if (!offered) return stop('Pool exhausted.');
  const previous = state.leases.find((t) => t.client === pc.id && t.server === server.id && !t.ip.includes(':'));
  if (previous) {
    const a = number(previous.ip);
    if (
      a > base + excluded &&
      a <= end &&
      a <= max &&
      !occupied.has(previous.ip) &&
      !skip.some(([start, stop]) => start <= a && a <= stop)
    )
      offered = previous.ip;
  }
  const gw = pool?.gateway ?? gateway;
  if (renewing && offered !== assigned.ip) return stop('NAK · previous lease no longer valid.');
  if (!renewing) {
    note('OFFER · ' + offered, server.id);
    note('REQUEST · ' + offered);
  }
  Object.assign(pc.address, { ip: offered, mask: formatIpv4(mask), gateway: gw });
  lease(server, offered, gw, pool?.seconds ?? 3600);
  if (pool?.dns) state.leases.at(-1)!.dns = pool.dns;
  note('ACK · ' + offered + ' · gateway ' + gw + (pool?.dns ? ' · DNS ' + pool.dns : ''), server.id);
  return { ok: true, text: log.join(' → ') };
}
