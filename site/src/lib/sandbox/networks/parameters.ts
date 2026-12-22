import { advertise, prepareDatabase } from '../protocols/vtp';
import { renewLease, releaseLease, associateDhcp } from '../protocols/dhcp';
import { liveProbes } from '../protocols/verification';
import { buildNetwork } from './build';
import { workshops } from '../workshops/catalog';
import { defaults } from '../workshops/core';
import { clearTables, deviceName, validAddress, type Project, type Switch, type Router, type PC } from '../model';
import { formatIpv4, prefixToMask } from '../../tools/ipv4';
import { prefixLength } from '../routes';
import { planFor } from './catalog';
import { runtime } from '../protocols/shared';

type LinkSetting = { read: () => string; write: (value: string) => void };
// Logical controls shared by the lab panel, settings editor and CLI. Only
// apply the changed control so unrelated manual edits survive every action.
function bindings(p: Project) {
  const out = new Map<string, LinkSetting>();
  const bind = (name: string, read: LinkSetting['read'], write: LinkSetting['write']) => out.set(name, { read, write });
  const n = Number(p.lesson?.slice(4));
  const plan = planFor(p.lesson!);
  // Bind by the planned equipment name so removing a device never silently
  // retargets its controls to the next device in the project array.
  const sw = plan.switches.map(([name]) =>
    p.devices.find((d): d is Switch => d.type === 'switch' && deviceName(d) === name),
  );
  const r = plan.routers.map(([name]) =>
    p.devices.find((d): d is Router => d.type === 'router' && deviceName(d) === name),
  );
  const pc = plan.stations.map(([name]) => p.devices.find((d): d is PC => d.type === 'pc' && deviceName(d) === name));
  const state = (key: string, port?: { down: boolean }, off = 'shutdown', on = 'no shutdown') => {
    if (port)
      bind(
        key,
        () => (port.down ? off : on),
        (v) => (port.down = v === off),
      );
  };
  const access = (key: string, s: number, port: number) => {
    const a = sw[s]?.running.ports[port - 1];
    if (a)
      bind(
        key,
        () => String(a.vlan),
        (v) => {
          a.vlan = Number(v);
          a.explicit = true;
          a.trunk = false;
        },
      );
  };
  const trunk = (key: string, s: number, port: number, mode: 'list' | 'native') => {
    const a = sw[s]?.running.ports[port - 1];
    if (!a) return;
    if (mode === 'native')
      bind(
        key,
        () => String(a.native ?? 1),
        (v) => (a.native = Number(v)),
      );
    else
      bind(
        key,
        () => a.allowed?.join(',') ?? 'All',
        (v) => {
          a.trunk = true;
          a.allowed = v === 'All' ? undefined : v.split(',').map(Number);
        },
      );
  };
  const routing = (key: string) => {
    const cfg = sw[0]?.running;
    if (cfg)
      bind(
        key,
        () => (cfg.routing ? 'On' : 'Off'),
        (v) => (cfg.routing = v === 'On'),
      );
  };
  if (n === 1 || n === 54) {
    const bindRoute = (key: string, index: number, network: string) => {
      const router = r[index];
      if (!router) return;
      const mask = '255.255.255.0';
      bind(
        key,
        () => router.running.routes?.find((route) => route.network === network && route.mask === mask)?.via ?? 'None',
        (v) => {
          const keep = (router.running.routes ?? []).filter(
            (route) => route.network !== network || route.mask !== mask,
          );
          if (v !== 'None') {
            if (keep.length >= 64) throw new Error('Route table full.');
            keep.push({ network, mask, via: v, distance: 1 });
          }
          router.running.routes = keep;
        },
      );
    };
    bindRoute('a', n === 1 ? 0 : 1, n === 1 ? '10.1.1.0' : '192.168.20.0');
    bindRoute('b', 1, '192.168.10.0');
  }
  if ([2, 5].includes(n)) {
    state('a', r[0]?.running.ports[0]);
    state('b', r[0]?.running.ports[1]);
    for (const [i, key] of ['left', 'right'].entries()) {
      const host = pc[i];
      if (host)
        bind(
          key,
          () => host.address.gateway,
          (v) => {
            if (host.address.ip)
              host.address.gateway =
                v.split('.').slice(0, 3).join('.') === host.address.ip.split('.').slice(0, 3).join('.') ? v : '';
          },
        );
    }
  }
  if (n === 3) state('svi', sw[0]?.running.svis[0], 'Off', 'On');
  if (n === 7) {
    trunk('trunk', 0, 25, 'native');
    trunk('allowed', 0, 25, 'list');
  }
  if (n === 10) {
    access('a', 0, 1);
    access('b', 0, 11);
    trunk('trunk', 0, 25, 'list');
    for (const [i, key] of ['x', 'y'].entries()) {
      const a = r[0]?.running.ports[0].tags?.find((t) => t.vlan === (i + 1) * 10);
      if (a)
        bind(
          key,
          () => String(a.encapsulation ?? a.vlan),
          (v) => (a.encapsulation = Number(v)),
        );
    }
  }
  if (n === 18) {
    trunk('native', 1, 25, 'native');
    for (const [i, key] of ['a', 'b'].entries()) {
      const port = sw[i]?.running.ports[24];
      if (port)
        bind(
          key,
          () => (port.trunk ? 'trunk' : 'auto'),
          (v) => (port.trunk = v !== 'auto'),
        );
    }
  }
  if (n === 19) {
    state('a', sw[0]?.running.svis[0]);
    state('b', sw[0]?.running.svis[1]);
    routing('route');
  }
  if (n === 17 && pc[0] && pc[1]) {
    const stations = [pc[0], pc[1]];
    bind(
      'subnet',
      () => {
        for (const base of ['192.168.1.', '192.168.10.']) {
          if (stations.every((d, i) => d.address.ip === base + (i + 1) * 10)) return base + '0/24';
        }
        return '';
      },
      (value) => {
        const base = value.slice(0, -4);
        for (const [i, station] of stations.entries()) {
          if (station.address.ip) station.address.ip = base + (i + 1) * 10;
        }
      },
    );
  }
  if (n === 36) {
    access('staff', 1, 1);
    access('guest', 2, 1);
  }
  if (n === 40 && sw[0] && pc[0] && pc[1]) {
    const device = sw[0].id;
    const clients = [pc[0], pc[1]];
    const disabled = () => p.runtime?.secure.some((row) => row.device === device && row.port < 2 && row.down);
    bind(
      'reset',
      () => (disabled() ? 'Reconnect only' : 'shutdown → no shutdown'),
      (setting) => {
        const state = runtime(p);
        for (const [port, client] of clients.entries()) {
          const row = state.secure.find((entry) => entry.device === device && entry.port === port);
          if (setting === 'Reconnect only') {
            if (row) row.down = true;
            else if (state.secure.length < 256) state.secure.push({ device, port, client: client.id, down: true });
          } else if (row) row.down = false;
        }
      },
    );
  }
  if (n === 95) {
    const old = p.links.some(({ a, b }) => a.port === 23 && b.port === 23);
    trunk('list', old ? 0 : 1, old ? 25 : 1, 'list');
    trunk('native', old ? 0 : 1, old ? 25 : 1, 'native');
  }
  if ([44, 49].includes(n)) {
    trunk('list', 0, 25, 'list');
    trunk('native', 0, 25, 'native');
  }
  if (n === 49) routing('l3');
  if (n === 47) {
    for (const [key, port] of [
      ['Engineering', r[0]?.running.ports[0]],
      ['Sales', r[0]?.running.ports[1]],
      ['WAN', r[0]?.running.ports[2]],
      ['DMZ', r[1]?.running.ports[0]],
    ] as const) {
      if (!port) continue;
      bind(
        key,
        () => String(prefixLength(port.mask)),
        (value) => {
          const mask = formatIpv4(prefixToMask(+value));
          if (validAddress(port.ip, mask)) port.mask = mask;
          const sales = pc[1]?.address;
          if (key === 'Sales' && sales && ['192.168.100.70', '192.168.100.85'].includes(sales.ip))
            sales.ip = value === '28' ? '192.168.100.85' : '192.168.100.70';
        },
      );
    }
    const workstation = pc[0]?.address;
    if (workstation)
      bind(
        'host',
        () => workstation.ip,
        (value) => {
          // Keep a broadcast or network address visible in the exercise, but
          // never install it as a usable host address or serialize an invalid IP.
          const gateway = '192.168.100.1';
          const usable = validAddress(value, workstation.mask, gateway);
          workstation.ip = usable ? value : '';
          workstation.gateway = usable ? gateway : '';
        },
      );
  }
  if (n === 55) trunk('trunk', 0, 25, 'list');
  if (n === 65) {
    access('voice', 0, 1);
    access('data', 0, 2);
  }
  if (n === 46 && sw[1] && !p.devices.some((d) => d.type === 'pc' && d.name === 'PC-Eng1')) {
    const port = sw[1].running.ports[1];
    bind(
      'member',
      () =>
        !port.trunk ? 'access' : port.allowed && !port.allowed.includes(20) ? 'trunk VLAN 10' : 'trunk VLAN 10,20',
      (value) => {
        port.explicit = true;
        port.trunk = value !== 'access';
        port.vlan = port.trunk ? 1 : 10;
        port.allowed = value === 'trunk VLAN 10' ? [10, 99] : [10, 20, 99];
      },
    );
  }
  if (n === 66 || n === 89) state('power', sw[0]?.running.ports[n === 66 ? 0 : 9]);
  if (n === 67) access('vlan', 0, sw[1] ? 13 : 11);
  if (n === 94) access('vlan', 0, 1);
  if (n === 97) {
    state('svi', sw[0]?.running.svis[1]);
    routing('routing');
  }
  if (n === 99) access('access', 0, 1);
  if (n === 101) trunk('trunk', 0, 25, 'list');
  return out;
}
function allocateLeases(p: Project, initial = false) {
  if (p.lesson === 'PTL-0035') associateDhcp(p, true);
  if (p.lesson === 'PTL-0038') {
    const values = p.exercise!.values;
    const ready = values.edge === 'Off' && values.up === 'On' && (values.opt === 'Omit' || values.server === 'On');
    for (const pc of p.devices) {
      if (pc.type !== 'pc' || !['Client-1', 'Client-2'].includes(pc.name)) continue;
      if (initial) releaseLease(p, pc);
      if (ready || (initial && pc.name === 'Client-1')) renewLease(p, pc);
    }
  }
  if (
    p.lesson &&
    ['PTL-0012', 'PTL-0052', 'school-computer-lab-network', 'networking-1-small-network'].includes(p.lesson)
  ) {
    // A relay client only has an address after a successful offer. Retry
    // unconfigured clients when settings change, preserving working leases
    // and any static addresses entered by the student.
    const names = planFor(p.lesson)
      .stations.map(([name]) => name)
      .filter((name) => (p.lesson === 'networking-1-small-network' ? name === 'PC-Student' : name.startsWith('PC-')));
    for (const pc of p.devices) {
      if (pc.type !== 'pc' || !names.includes(pc.name)) continue;
      if (initial) releaseLease(p, pc);
      if (!pc.address.ip || pc.address.ip.startsWith('169.254.')) renewLease(p, pc);
    }
    return;
  }
  if (!p.exercise || p.lesson !== 'PTL-0059') return;
  const clients = p.devices.filter((d) => d.type === 'pc');
  for (const d of clients) releaseLease(p, d);
  for (const d of clients) renewLease(p, d);
}
export function initializeParameters(p: Project, wired = true) {
  if (!p.exercise) return;
  for (const [key, b] of bindings(p)) b.write(p.exercise.values[key]);
  prepareDatabase(p);
  if (wired) allocateLeases(p, true);
}
export function syncParameters(before: Project, after: Project) {
  if (!after.exercise || !before.exercise || after.devices.length !== before.devices.length) return;
  const old = bindings(before),
    next = bindings(after),
    { lesson, values } = after.exercise;
  for (const [key, b] of next) {
    const v = b.read();
    if (
      values[key] === before.exercise.values[key] &&
      old.get(key)?.read() !== v &&
      workshops.get(lesson)?.fields[key]?.options.includes(v)
    )
      values[key] = v;
  }
}
export function setParameter(p: Project, key: string, value: string) {
  const e = p.exercise;
  if (!e || !workshops.get(e.lesson)?.fields[key]?.options?.includes(value))
    throw new Error('Use show lab for the available settings and choices.');
  e.values[key] = value;
  if (key === 'domain' || key === 'rev') prepareDatabase(p, false);
  else if (p.lesson === 'PTL-0080') advertise(p);
  bindings(p).get(key)?.write(value);
  allocateLeases(p);
  clearTables(p);
}
export function resetParameters(p: Project) {
  if (!p.exercise) return;
  p.exercise.values = defaults(workshops.get(p.exercise.lesson)!);
  initializeParameters(p);
  clearTables(p);
}
export function labCommand(p: Project, cmd: string) {
  const e = p.exercise;
  if (!e) return;
  const s = workshops.get(e.lesson)!;
  if (/^show lab$/i.test(cmd))
    return [
      s.goal,
      'lab set <key> <value>',
      ...Object.entries(s.fields).map(
        ([k, f]) => k + ' · ' + f.label + ' = ' + e.values[k] + '  [' + f.options.join(' | ') + ']',
      ),
    ].join('\n');
  if (/^lab test$/i.test(cmd))
    return liveProbes(p, buildNetwork(e.lesson, true, structuredClone(e), p))
      .map((x) => (x.pass ? 'Pass' : 'Review') + ' · ' + x.title + ' · ' + x.events.map((t) => t.message).join(' → '))
      .join('\n');
  const m = /^lab set (\S+) (.+)$/i.exec(cmd);
  if (m) {
    const key = Object.keys(s.fields).find((k) => k.toLowerCase() === m[1].toLowerCase());
    const value = key && s.fields[key].options.find((v) => v.toLowerCase() === m[2].trim().toLowerCase());
    if (!key || !value) throw new Error('Use show lab for available choices.');
    setParameter(p, key, value);
    return s.fields[key].label + ' · ' + value;
  }
}
