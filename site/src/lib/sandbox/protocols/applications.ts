import { type PC, type Project, deviceName, getDevice } from '../model';
import { runtime, event, lab, type Node, age } from './shared';
import { exchange, lookupHost, management, resolveTarget, store } from './services';
import { connections, listening, removeSession, session } from './sessions';
import { scan, wifiTable } from './wireless';
import { networkPing } from '../networks/forward';
import { graph } from './links';
import { renewLease } from './dhcp';

function authorize(p: Project, d: Node, user: string) {
  const c = d.running.control,
    { v, n } = lab(p);
  const method =
    c?.authMethod ??
    (n === 63
      ? v.method === 'RADIUS then local'
        ? 'radius-local'
        : v.method === 'RADIUS'
          ? 'radius'
          : 'local'
      : 'local');
  const ip = c?.radius ?? v.host;
  if (method !== 'local') {
    const server = ip && ip !== 'Unset' ? graph(p).all.find((x) => x.ip === ip)?.d : undefined;
    if (
      server &&
      listening(server, 'radius', true) &&
      networkPing(p, d.id, ip, 1, undefined, undefined, 'udp', 1812).replies
    ) {
      const ok = (server.services?.users ?? ['student', 'admin']).includes(user);
      event(p, server.id, 'RADIUS ' + (ok ? 'Access-Accept' : 'Access-Reject') + ' · ' + user);
      if (!ok) throw new Error('RADIUS Access-Reject.');
      return 'RADIUS';
    }
    event(p, d.id, 'RADIUS timeout');
    if (method === 'radius') throw new Error('RADIUS timeout.');
  }
  if (c?.localLogin === false || !(c?.users ?? (n === 63 && v.local !== 'On' ? [] : ['admin'])).includes(user))
    throw new Error('Local identity rejected.');
  return 'Local';
}
const idleTime = (d: Node) => ((d.running.control?.idle ?? 300) || 86400) * 1000;
// Only exercise tokens are recognized. No entered password is stored in a project.
const trainingValues = { console: 'cisco', enable: 'class', practice: 'training', management: 'adminpass123' } as const;
export function remoteLogin(p: Project, client: PC, ip: string, user: string, answer?: string) {
  const d = lookupHost(p, ip);
  if (d.type === 'pc') throw new Error('Select a router or switch.');
  const { n, v } = lab(p),
    cfg = d.running.control;
  if (!/^[\w.-]{1,64}$/.test(user)) throw new Error('Enter a training identity.');
  if (!cfg?.ssh && n !== 3 && n !== 63 && v.ssh !== 'Management only' && v.ssh !== 'All VLANs' && v.transport !== 'SSH')
    throw new Error('SSH disabled.');
  if (v.ssh === 'Management only' && !client.address.ip.startsWith('192.168.10.'))
    throw new Error('Management access denied.');
  management(p, client, ip, 'ssh');
  const name = user.toLowerCase();
  const account = cfg?.accounts?.find((a) => a.user === name);
  if (answer === undefined) {
    removeSession(p, 'SSH-AUTH', client.id);
    removeSession(p, 'SSH', client.id);
    event(p, d.id, 'SSH-2.0 · Key exchange → host identity → NEWKEYS');
    if (cfg?.accounts?.some((a) => a.challenge)) {
      session(p, 'SSH-AUTH', client.id, d.id, name, ['Password:'], (cfg.sshTimeout ?? 120) * 1000, name, ip);
      throw new PasswordRequired(cfg.sshRetries ?? 3);
    }
  } else {
    const pending = p.runtime?.connections.find(
      (t) =>
        t.kind === 'SSH-AUTH' &&
        t.from === client.id &&
        t.to === d.id &&
        t.local === name &&
        t.remote === ip &&
        t.expires > p.clock,
    );
    if (!pending) throw new Error('SSH session closed or timed out.');
    if (!account?.challenge || trainingValues[account.challenge] !== answer) {
      event(p, d.id, 'SSH USERAUTH_FAILURE');
      if (pending.packets++ <= (cfg?.sshRetries ?? 3))
        throw new PasswordRequired((cfg?.sshRetries ?? 3) - pending.packets + 1, true);
      removeSession(p, 'SSH-AUTH', client.id);
      throw new Error('SSH session closed. Authentication failed.');
    }
    removeSession(p, 'SSH-AUTH', client.id);
  }
  const auth = authorize(p, d, name);
  removeSession(p, 'SSH', client.id);
  session(p, 'SSH', client.id, d.id, user, ['USERAUTH_SUCCESS · ' + auth, 'Channel open'], idleTime(d), user, ip);
  return d;
}
export class PasswordRequired extends Error {
  constructor(
    readonly retries: number,
    readonly retry = false,
  ) {
    super(retry ? 'Login invalid' : 'Password:');
  }
}
export function remoteDevice(p: Project, client: PC, ip: string) {
  age(p);
  const c = p.runtime?.connections.find((t) => t.kind === 'SSH' && t.from === client.id && t.remote === ip);
  if (c) {
    const d = graph(p, ip.includes(':')).all.find((a) => a.ip === ip && a.d.id === c.to)?.d;
    if (
      d &&
      d.type !== 'pc' &&
      d.running.control?.ssh !== false &&
      !['telnet', 'none'].includes(d.running.control?.vty ?? '') &&
      networkPing(p, client.id, ip, 1, undefined, undefined, 'tcp', 22).replies
    ) {
      c.expires = p.clock + idleTime(d);
      return d;
    }
  }
  removeSession(p, 'SSH', client.id);
  throw new Error('SSH session closed or timed out.');
}
export function registerPhone(p: Project, d: PC, extension?: string) {
  const { v } = lab(p),
    s = runtime(p);
  if (d.role !== 'Phone' || v.power === 'Off' || !v.tftp || v.tftp === 'None')
    throw new Error('Check phone power and option 150.');
  const assigned =
    extension ?? d.services?.extension ?? String(1001 + p.devices.filter((t) => t.role === 'Phone').indexOf(d));
  if (!/^\d{1,12}$/.test(assigned) || s.phones.some((x) => x.extension === assigned && x.device !== d.id))
    throw new Error('Invalid or duplicate extension.');
  if (!d.address.ip && !renewLease(p, d).ok) throw new Error('Phone has no lease.');
  management(p, d, v.tftp, 'tftp');
  exchange(p, d, v.tftp, 'tcp', 2000);
  s.phones = s.phones.filter((x) => x.device !== d.id);
  s.phones.push({ device: d.id, extension: assigned, server: lookupHost(p, v.tftp).id, expires: p.clock + 180000 });
  event(p, d.id, 'SCCP · registered ' + assigned);
  return 'Registered ' + assigned;
}
export function phoneAction(p: Project, d: PC, action: string, extension?: string) {
  age(p);
  const s = runtime(p);
  if (action === 'register' && s.phones.some((t) => t.device === d.id && t.peer))
    throw new Error('Hang up before re-registering.');
  if (action === 'register') return registerPhone(p, d, extension);
  const a = s.phones.find((t) => t.device === d.id);
  if (!a) throw new Error('Register this phone first.');
  const b = s.phones.find(
    (t) => t.server === a.server && (action === 'call' ? t.extension === extension : t.device === a.peer),
  );
  if (!b || b === a) throw new Error('No matching registration or call.');
  const peer = getDevice(p, b.device);
  if (peer.type !== 'pc') throw new Error('Unavailable phone.');
  if (action === 'hangup') {
    delete a.peer;
    delete b.peer;
    delete a.incoming;
    delete b.incoming;
    a.answered = b.answered = false;
    removeSession(p, 'RTP', d.id);
    removeSession(p, 'RTP', b.device);
    return 'Call ended.';
  }
  const ip = lab(p).v.tftp;
  exchange(p, d, ip, 'tcp', 2000);
  exchange(p, peer, ip, 'tcp', 2000);
  if (action === 'call') {
    if (a.peer || b.peer) throw new Error('Line busy.');
    a.peer = b.device;
    b.peer = d.id;
    a.incoming = false;
    b.incoming = true;
    event(p, b.device, 'Ringing · ' + a.extension);
    return 'Ringing ' + extension;
  }
  if (a.answered || !a.peer || b.peer !== a.device) throw new Error('No incoming call.');
  if (!a.incoming) throw new Error('Answer on the ringing phone.');
  exchange(p, d, peer.address.ip, 'udp', 16384);
  a.answered = b.answered = true;
  session(p, 'RTP', d.id, peer.id, 'voice', ['Call connected'], 180000, a.extension, b.extension);
  return 'Connected · ' + a.extension + ' ↔ ' + b.extension;
}
export function endpointCommand(p: Project, d: PC, cmd: string) {
  let m: RegExpExecArray | null;
  if (/^ipconfig \/flushdns$/i.test(cmd)) {
    const s = runtime(p);
    s.dns = s.dns.filter((x) => x.client !== d.id);
    return 'DNS cache cleared.';
  }
  if (/^ipconfig \/displaydns$/i.test(cmd))
    return (
      p.runtime?.dns
        .filter((t) => t.client === d.id && t.expires > p.clock)
        .map((t) => t.name + ' ' + t.ip + ' · ' + Math.ceil((t.expires - p.clock) / 1000) + ' s')
        .join('\n') || 'No cached records.'
    );
  if (/^netstat(?: -a)?$/i.test(cmd)) return connections(p, d.id);
  if (/^wifi scan$/i.test(cmd))
    return (
      scan(p, d)
        .map(
          (b) =>
            deviceName(b.ap) +
            ' · ' +
            b.settings.ssid +
            ' · ' +
            b.settings.mode +
            ' · ch ' +
            b.settings.channel +
            ' · ' +
            b.signal +
            ' dBm',
        )
        .join('\n') || 'No access points.'
    );
  if (/^wifi status$/i.test(cmd)) return wifiTable(p);
  if ((m = /^(register|call|answer|hangup)(?: (\d+))?$/i.exec(cmd))) return phoneAction(p, d, m[1].toLowerCase(), m[2]);
  if ((m = /^iot (register|on|off|status) (\S+)$/i.exec(cmd))) {
    const ip = resolveTarget(p, d, m[2]),
      server = lookupHost(p, ip);
    if (server.role !== 'IoT' || d.role !== 'IoT' || server.id === d.id) throw new Error('Choose an IoT endpoint.');
    exchange(p, d, ip, 'tcp', 1883);
    const s = runtime(p);
    let state = s.iot.find((t) => t.device === server.id);
    if (m[1].toLowerCase() === 'register' && !state) {
      if (s.iot.length >= 32) throw new Error('Controller registry full.');
      state = { device: server.id, controller: d.id, on: false };
      s.iot.push(state);
    }
    if (!state || state.controller !== d.id) throw new Error('Register with this controller first.');
    if (/^(on|off)$/i.test(m[1])) state.on = m[1].toLowerCase() === 'on';
    const text = deviceName(server) + ' · ' + (state.on ? 'ON' : 'OFF');
    event(p, server.id, text);
    return text;
  }
  if ((m = /^(ftp|tftp) (\S+) (get|put|dir)(?: ([\w.-]{1,64})(?: (.+))?)?$/i.exec(cmd))) {
    const protocol = m[1].toLowerCase() as 'ftp' | 'tftp',
      ip = resolveTarget(p, d, m[2]),
      server = lookupHost(p, ip);
    const op = m[3].toLowerCase(),
      file = m[4];
    exchange(p, d, ip, protocol === 'ftp' ? 'tcp' : 'udp', protocol === 'ftp' ? 21 : 69);
    if (server.type !== 'pc' || !listening(server, protocol, false)) throw new Error('Service unavailable.');
    if (protocol === 'ftp') {
      // The passive data channel is a separate flow with its own ACL decision.
      const dataPort = 49152 + (server.id % 16000);
      event(p, d.id, 'FTP · PASV · port ' + dataPort);
      exchange(p, d, ip, 'tcp', dataPort);
      event(p, server.id, 'FTP · ' + (op === 'dir' ? 'LIST' : op === 'put' ? 'STOR' : 'RETR') + ' ' + (file ?? ''));
    } else if (file) {
      event(p, server.id, 'TFTP · ' + (op === 'put' ? 'WRQ' : 'RRQ') + ' ' + file);
    }
    const entries = runtime(p).records.filter((t) => t.kind.startsWith('file.') && t.server === server.id);
    if (op === 'dir') return entries.map((t) => t.kind.slice(5)).join('\n') || 'No files.';
    if (!file) throw new Error('Enter a file name.');
    const record = entries.find((t) => t.kind === 'file.' + file);
    if (op === 'put') {
      if (!m[5]) throw new Error('Supply text after the file name.');
      if (record) record.value = m[5].slice(0, 2000);
      else store(p, server, d, 'file.' + file, m[5]);
      return 'Stored ' + file;
    }
    if (!record) throw new Error('File not found.');
    return record.value;
  }
  if (/^show (files|logs|mail)$/i.test(cmd)) {
    const kind = cmd.split(' ')[1].toLowerCase();
    return (
      p.runtime?.records
        .filter(
          (r) =>
            r.server === d.id &&
            (kind === 'logs'
              ? ['HTTP', 'syslog', 'radius', 'ntp'].includes(r.kind)
              : kind === 'mail'
                ? r.kind.startsWith('mail.')
                : r.kind.includes('.') && !r.kind.startsWith('mail.')),
        )
        .map((t) => t.at + ' ms · #' + t.from + ' · ' + t.kind + (kind === 'logs' ? ' · ' + t.value : ''))
        .join('\n') || 'No records.'
    );
  }
}
