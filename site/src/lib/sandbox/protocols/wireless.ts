import { getDevice, neighbor, up, deviceName, type PC, type Project, type Switch, type Device } from '../model';
import { event, lab, runtime, idOf } from './shared';
import { heartbeat, paused } from './timers';
import { session, removeSession, listening } from './sessions';
import { networkPing } from '../networks/forward';
import type { Radio } from './schema';

export const isAP = (d: Device): d is Switch => d.type === 'switch' && (d.role === 'Access point' || !!d.radio);
function attached(p: Project, d: PC) {
  const ep = neighbor(p, { device: d.id, port: 0 });
  const ap = ep && getDevice(p, ep.device);
  if (!ep || !ap || !isAP(ap)) return;
  if (
    d.role !== 'Wireless client' &&
    d.role !== 'IoT' &&
    lab(p).n !== 36 &&
    p.lesson !== 'healthcare-clinic-secure-network' &&
    !d.radio
  )
    return;
  return { ap, port: ep.port };
}
export function radioSettings(p: Project, d: Device): Radio | undefined {
  if (d.radio) return d.radio;
  const { n, v } = lab(p),
    slot = idOf(d);
  if (isAP(d)) {
    const east = n === 88 && slot === 4;
    const hotel = p.lesson === 'hospitality-hotel-wifi-vlan-network';
    const ssid =
      n === 35
        ? 'Office'
        : n === 36
          ? slot === 2
            ? 'Staff'
            : 'Guest'
          : n === 88
            ? east
              ? v.ssid
              : 'CORP-WIFI'
            : n === 89
              ? 'Enterprise'
              : n === 67
                ? 'SmartIoT'
                : d.running.name;
    const mode =
      n === 35 && v.auth === 'Open' ? 'Open' : n === 89 && v.profile === '802.1X' ? '802.1X' : 'WPA2-Personal';
    const port = d.running.ports.find((_, i) => {
      const ep = neighbor(p, { device: d.id, port: i });
      return ep && getDevice(p, ep.device).type === 'pc';
    });
    return {
      enabled: true,
      ssid: hotel ? 'Hotel-Guest' : ssid,
      mode,
      profile: east && v.profile !== 'Matching' ? 'different' : 'lab',
      channel: hotel ? (slot === 7 ? 11 : 1) : n === 88 ? Number(east ? v.east : v.west) : n === 67 ? 1 : 6,
      power: 20,
      vlan: port?.vlan ?? 1,
    };
  }
  if (d.type !== 'pc') return;
  const home = attached(p, d);
  if (!home) return;
  const beacon = radioSettings(p, home.ap)!;
  return {
    enabled: true,
    ssid: n === 35 ? (slot === 6 ? 'Office' : v.ssid) : n === 88 ? v.client : beacon.ssid,
    mode: n === 89 ? '802.1X' : n === 35 && v.auth === 'Open' ? 'Open' : 'WPA2-Personal',
    dhcp: n === 35 || undefined,
    profile:
      (n === 35 && (slot === 6 || v.profile !== 'Matching')) || v.wireless === 'Mismatched' ? 'different' : 'lab',
    channel: 0,
    power: 20,
    vlan: home.ap.running.ports[home.port].vlan,
    identity: 'student',
    ap: home.ap.id,
  };
}
export const cipherOf = (r: Radio) =>
  r.mode === 'Open' ? 'None' : (r.cipher ?? (r.mode === 'WPA-Personal' ? 'TKIP' : 'AES'));

// Saved radio profiles observed on reopening the Packet Tracer 9.0.1 files.
// This changes radio settings only. Association and address assignment still
// run through the normal scan, authentication and DHCP paths.
export function savedRadio(p: Project, d: Device, kind: 'starter' | 'completed'): Radio | undefined {
  const { n } = lab(p),
    slot = idOf(d);
  const home = p.lesson === 'secure-home-small-office-network';
  const hotel = p.lesson === 'hospitality-hotel-wifi-vlan-network' && isAP(d);
  if (![35, 36, 67, 88].includes(n) && !home && !hotel) return;
  const base = radioSettings(p, d);
  if (!base || (n === 36 && slot !== 3 && slot !== 7)) return;
  if (hotel)
    return {
      ...base,
      enabled: true,
      ssid: 'Hotel-Guest',
      mode: 'WPA2-Personal',
      cipher: 'AES',
      channel: slot === 7 ? 11 : 2,
      profile: 'lab',
    };
  if (d.type === 'pc')
    return {
      ...base,
      enabled: true,
      ssid: 'Default',
      mode: 'Open',
      cipher: undefined,
      channel: 0,
      ap: undefined,
      dhcp: true,
    };
  const secure = home || n === 88 || n === 67 || kind === 'completed';
  return {
    ...base,
    enabled: true,
    ssid: home ? 'HOME-SECURE' : n === 88 ? 'CORP-WIFI' : n === 67 ? 'SmartIoT' : 'Default',
    mode: secure ? 'WPA2-Personal' : 'Open',
    cipher: secure ? 'AES' : undefined,
    channel: home ? 7 : n === 88 && slot === 4 && kind === 'completed' ? 11 : 1,
    profile: 'lab',
  };
}
export interface Beacon {
  ap: Switch;
  settings: Radio;
  signal: number;
  quality: number;
  overlap: number;
}
export function scan(p: Project, pc: PC) {
  const radios = p.devices
    .filter(isAP)
    .map((ap) => ({ ap, settings: radioSettings(p, ap)! }))
    .filter((x) => x.settings.enabled);
  return radios
    .map(({ ap, settings }): Beacon => {
      const distance = Math.max(1, Math.hypot(pc.x - ap.x, pc.y - ap.y));
      const signal = Math.round(settings.power - 39 - 30 * Math.log10(distance));
      const overlap = radios.filter(
        (other) =>
          other.ap !== ap &&
          Math.abs(other.settings.channel - settings.channel) < 5 &&
          Math.hypot(other.ap.x - ap.x, other.ap.y - ap.y) < 80,
      ).length;
      const quality = Math.min(100, Math.max(0, Math.round((signal + 90) * 2.2) - overlap * 12));
      return { ap, settings, signal, quality, overlap };
    })
    .sort((a, b) => b.quality - a.quality || b.signal - a.signal || a.ap.id - b.ap.id);
}
const wiredOnly = new WeakSet<Project>();
// Validate the management network without recursively associating the station
// whose admission depends on that network.
function controlPath(p: Project, src: Device, dst: PC, port: number) {
  if (!dst.address.ip || !up(p, { device: dst.id, port: 0 })) return false;
  const copy = structuredClone(p);
  wiredOnly.add(copy);
  return !!networkPing(copy, src.id, dst.address.ip, 1, undefined, undefined, 'udp', port).replies;
}
function authenticate(p: Project, pc: PC, client: Radio, b: Beacon, remember: boolean) {
  const { ap, settings: cfg } = b,
    { n, v } = lab(p);
  const stages = ['Probe response', 'Authentication', 'Association'];
  if (!client.enabled) return 'Radio disabled';
  if (cfg.ssid !== client.ssid || (client.channel && client.channel !== cfg.channel)) return 'SSID or channel mismatch';
  if (b.signal < -85 || b.quality <= 0) return 'Out of range';
  const locate = (ip: string) => p.devices.find((t) => t.type === 'pc' && t.address.ip === ip);
  const managed = n === 66 || n === 89;
  const wlc = cfg.controller
    ? locate(cfg.controller)
    : managed
      ? p.devices.find((t) => t.role === 'Controller')
      : undefined;
  if (managed || cfg.controller) {
    if (
      (n === 66 && v.power !== 'no shutdown') ||
      wlc?.type !== 'pc' ||
      (n === 66 && v.option !== wlc.address.ip) ||
      !listening(wlc, 'capwap', managed) ||
      !controlPath(p, ap, wlc, 5246)
    ) {
      if (remember && p.runtime)
        p.runtime.timers = p.runtime.timers.filter((t) => t.kind !== 'capwap' || t.device !== ap.id);
      return 'CAPWAP discovery failed';
    }
    if (remember) {
      const steps = ['Discovery', 'Join', 'Configuration', 'Run'];
      if (p.runtime?.timed) {
        const timer = heartbeat(
          p,
          ap.id,
          wlc.id,
          'capwap',
          wlc.address.ip,
          30000,
          90000,
          steps.map((phase, i) => [i * 500, phase]),
          paused(p, ap.id, 'capwap'),
        );
        if (timer.phase !== 'Run') return 'CAPWAP ' + timer.phase;
      }
      session(
        p,
        'CAPWAP',
        ap.id,
        wlc.id,
        wlc.address.ip,
        p.runtime?.timed ? ['Run'] : steps,
        90000,
        '',
        wlc.address.ip,
        true,
      );
    }
    if (n === 66 && v.profile !== 'On') return 'WLAN disabled';
  }
  if (cfg.mode !== client.mode) return 'Wireless security mode mismatch';
  if (cipherOf(cfg) !== cipherOf(client)) return 'Wireless cipher mismatch';
  if (cfg.mode === '802.1X') {
    const controller = wlc ?? ap;
    const server = cfg.radius
      ? locate(cfg.radius)
      : n === 89
        ? locate(v.radius)
        : p.devices.find((t) => t.type === 'pc' && t.services?.servers?.some((s) => s.name === 'radius' && s.on));
    if (
      !controller ||
      server?.type !== 'pc' ||
      (n === 89 && !cfg.radius && v.radius !== server.address.ip) ||
      !listening(server, 'radius', true) ||
      !controlPath(p, controller, server, 1812)
    )
      return 'RADIUS timeout';
    if (!(server.services?.users ?? ['student']).includes(client.identity ?? '')) return 'RADIUS Access-Reject';
    stages.push('EAPOL Start', 'EAP Identity', 'RADIUS Access-Challenge', 'RADIUS Access-Accept', 'EAP Success');
  }
  if (cfg.mode !== 'Open') {
    if (client.profile !== cfg.profile) return 'EAPOL key confirmation failed';
    stages.push('EAPOL-Key 1/4', 'EAPOL-Key 2/4', 'EAPOL-Key 3/4', 'EAPOL-Key 4/4');
  }
  stages.push('Associated');
  if (remember) {
    const signature = [
      cfg.ssid,
      cfg.mode,
      cipherOf(cfg),
      cfg.mode === 'Open' ? '' : cfg.profile,
      cfg.channel,
      cfg.vlan,
      cfg.controller ?? '',
      cfg.radius ?? '',
      cfg.mode === '802.1X' ? (client.identity ?? '') : '',
    ].join('/');
    const old = p.runtime?.connections.find((t) => t.kind === 'WLAN' && t.from === pc.id);
    if (old && old.to !== ap.id) {
      event(p, pc.id, 'Roam #' + old.to + ' → #' + ap.id);
      removeSession(p, 'WLAN', pc.id);
    }
    if (p.runtime?.timed) {
      const s = runtime(p);
      s.timers = s.timers.filter(
        (t) => t.kind !== 'wifi' || t.device !== pc.id || t.key === 'wifi:' + pc.id + ':' + ap.id + ':' + signature,
      );
      const t = heartbeat(
        p,
        pc.id,
        ap.id,
        'wifi',
        signature,
        100,
        3000,
        stages.map((text, i) => [i * 250, text]),
        paused(p, ap.id, 'wifi'),
      );
      if (t.phase !== 'Associated') return t.phase;
    }
    const prior = p.runtime?.connections.find((t) => t.kind === 'WLAN' && t.from === pc.id);
    if (prior && (prior.to !== ap.id || prior.profile !== signature)) {
      removeSession(p, 'WLAN', pc.id);
    }
    session(
      p,
      'WLAN',
      pc.id,
      ap.id,
      signature,
      p.runtime?.timed ? ['Associated'] : stages,
      3600000,
      cfg.ssid,
      'ch' + cfg.channel,
    );
  }
}
export interface Association {
  pc: PC;
  beacon?: Beacon;
  error?: string;
  port?: number;
}
export function wireless(p: Project, remember = false) {
  const clients = new Map<number, Association>();
  if (wiredOnly.has(p) || !p.devices.some((d) => d.radio || d.role === 'Access point')) return { net: p, clients };
  const net = { ...p, links: [...p.links] };
  for (const pc of p.devices) {
    if (pc.type !== 'pc') continue;
    const client = radioSettings(p, pc);
    if (!client) continue;
    const home = attached(p, pc);
    const choices = scan(p, pc);
    const beacon = choices.find((b) =>
      client.ap
        ? b.ap.id === client.ap
        : b.settings.ssid === client.ssid &&
          b.settings.mode === client.mode &&
          cipherOf(b.settings) === cipherOf(client) &&
          (!client.channel || client.channel === b.settings.channel),
    );
    const item: Association = { pc, beacon };
    clients.set(pc.id, item);
    net.links = net.links.filter((l) => l.a.device !== pc.id && l.b.device !== pc.id);
    if (!beacon) item.error = 'No matching beacon';
    else {
      const { ap, settings } = beacon;
      const port =
        home?.ap === ap
          ? home.port
          : ap.running.ports.findIndex(
              (t, i) => !t.down && !t.trunk && t.vlan === settings.vlan && !neighbor(net, { device: ap.id, port: i }),
            );
      item.port = port;
      if (
        port < 0 ||
        ap.running.ports[port].down ||
        ap.running.ports[port].vlan !== settings.vlan ||
        !ap.vlans.some((t) => t.id === settings.vlan)
      )
        item.error = 'WLAN VLAN unavailable';
      else item.error = authenticate(p, pc, client, beacon, remember);
      if (!item.error) net.links.push({ a: { device: pc.id, port: 0 }, b: { device: ap.id, port } });
    }
    if (remember && item.error) {
      if (item.error.startsWith('CAPWAP') && beacon) removeSession(p, 'CAPWAP', beacon.ap.id);
      removeSession(p, 'WLAN', pc.id);
      if (!beacon || /CAPWAP|failed|mismatch|disabled|timeout|reject|range|unavailable/i.test(item.error)) {
        const s = runtime(p);
        s.timers = s.timers.filter((t) => t.kind !== 'wifi' || t.device !== pc.id);
      }
    }
  }
  if (remember && p.runtime) {
    const targets = new Map([...clients.values()].map((t) => [t.pc.id, t.beacon?.ap.id]));
    const aps = new Set(targets.values());
    p.runtime.timers = p.runtime.timers.filter((t) =>
      t.kind === 'wifi' ? targets.get(t.device) === t.peer : t.kind !== 'capwap' || aps.has(t.device),
    );
    p.runtime.connections = p.runtime.connections.filter((t) =>
      t.kind === 'WLAN' ? targets.get(t.from) === t.to : t.kind !== 'CAPWAP' || aps.has(t.from),
    );
  }
  net.runtime = p.runtime;
  return { net, clients };
}
export function wifiTable(p: Project) {
  return (
    [...wireless(p, true).clients.values()]
      .map(({ pc, beacon: b, error }) =>
        [
          deviceName(pc),
          b
            ? deviceName(b.ap) +
              ' · ' +
              b.settings.ssid +
              ' · ch ' +
              b.settings.channel +
              ' · ' +
              b.settings.mode +
              ' · ' +
              cipherOf(b.settings)
            : '',
          b ? b.signal + ' dBm · ' + b.quality + '% · ' + b.overlap + ' overlapping' : '',
          error ?? 'Associated',
        ]
          .filter(Boolean)
          .join(' · '),
      )
      .join('\n') || 'No wireless clients.'
  );
}
