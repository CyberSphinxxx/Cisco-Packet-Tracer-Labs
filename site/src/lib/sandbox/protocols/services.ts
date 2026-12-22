import { type Project, type Device, type PC, deviceName, clearTables, settings, routerSettings } from '../model';
import { networkPing } from '../networks/forward';
import { inbound, matchFilter, type Traffic } from '../networks/policy';
import { event, lab, runtime } from './shared';
import { listening, session, removeSession } from './sessions';
import { endpointCommand } from './applications';
import { graph, canonical } from './links';
import { releaseLease, renewLease } from './dhcp';

export function exchange(p: Project, d: Device, address: string, protocol: Traffic, port: number) {
  if (protocol !== 'icmp' && (!Number.isInteger(port) || port < 1 || port > 65535))
    throw new Error('Enter a port from 1 to 65535.');
  const reply = networkPing(p, d.id, address, 1, undefined, undefined, protocol, port);
  const line =
    protocol.toUpperCase() +
    ' ' +
    address +
    (port ? ' port ' + port : '') +
    ' · ' +
    (reply.replies ? 'Return traffic received' : reply.reason);
  event(p, d.id, line);
  if (!reply.replies) throw new Error(line);
  return line;
}
export function lookupHost(p: Project, ip: string) {
  const d = graph(p, ip.includes(':')).all.find((a) => a.ip === ip)?.d;
  if (!d) throw new Error('No active interface at ' + ip + '.');
  return d;
}
export function store(p: Project, server: Device, d: Device, kind: string, value: string) {
  const r = runtime(p);
  r.records.push({ server: server.id, from: d.id, kind, at: p.clock, value: value.slice(0, 50000) });
  r.records = r.records.slice(-48);
  event(p, server.id, kind + ' · ' + deviceName(d));
}
type Query = 'A' | 'AAAA' | 'MX' | 'AUTO';
export function resolveName(p: Project, client: Device, raw: string, query: Query = 'AUTO') {
  const name = raw.trim().toLowerCase().replace(/\.$/, '');
  if (!/^[a-z\d][a-z\d.-]{0,127}$/.test(name)) throw new Error('Invalid DNS name.');
  const { n, v } = lab(p);
  const cfg = client.type === 'pc' ? undefined : client.running.control;
  const host = cfg?.hosts?.find((t) => t.name === name);
  if (host) return { ip: host.ip, answer: name + ' ' + host.ip + ' · static' };
  if (cfg?.lookup === false) throw new Error('Domain lookup is disabled.');
  const records = new Map<string, string>();
  const alias = new Map<string, string>();
  let server = '',
    resolver = '';
  if (n === 22 || n === 37) {
    server = n === 22 ? '192.168.20.50' : '192.168.2.10';
    resolver = v.client;
    const host = n === 22 ? 'web.corp.local' : 'corpweb.local';
    if (v.record !== 'Missing') {
      records.set(host, v.record);
      if (n === 37) records.set('portal.corpweb.local', v.record);
    }
    if (v.alias !== 'Missing')
      alias.set(n === 22 ? 'www.corp.local' : 'www.corpweb.local', v.alias === 'Unknown host' ? 'unknown' : host);
  } else if (n === 60) {
    server = '172.16.20.50';
    if (v.mx === 'MAIL') records.set('mail.corp.local', server);
  } else if (n === 96 || n === 101 || n === 94 || v.dns === 'Published') {
    const targets = p.devices.filter((t) => t.type === 'pc' && t.address.ip);
    const endpoint = targets.find((t) => t.type === 'pc' && /dns|server|srv|web/i.test(t.name));
    if (endpoint?.type === 'pc') server = endpoint.address.ip;
    resolver = n === 96 ? v.dns : server;
    if (v.dns !== 'Missing')
      for (const t of targets) if (t.type === 'pc') records.set(t.name.toLowerCase() + '.local', t.address.ip);
  }
  const lease = p.runtime?.leases.find((t) => t.client === client.id && t.expires > p.clock && t.dns);
  const configured = client.services?.resolver ?? cfg?.resolver ?? lease?.dns;
  const candidate = configured ?? (resolver || server);
  const cache = p.runtime?.dns.find(
    (t) => t.client === client.id && t.name === name && (t.query ?? 'AUTO') === query && t.expires > p.clock,
  );
  if (cache)
    return {
      ip: cache.ip,
      answer: name + ' ' + (cache.ip.includes(':') ? 'AAAA' : 'A') + ' ' + cache.ip + ' · cached',
    };
  let queried = false;
  if (candidate) {
    const endpoint = graph(p, candidate.includes(':')).all.find((a) => a.ip === candidate)?.d;
    if (
      endpoint?.services?.zone !== undefined ||
      configured ||
      endpoint?.services?.servers?.some((x) => x.name === 'dns')
    ) {
      exchange(p, client, candidate, 'udp', 53);
      if (
        !endpoint ||
        !listening(endpoint, 'dns', !!endpoint.services?.zone || (candidate === server && v.dns !== 'Off'))
      )
        throw new Error('DNS server did not respond.');
      if (endpoint.services?.zone) {
        const zones = endpoint.services.zone;
        const path: string[] = [],
          visited = new Set<string>();
        let key = name,
          ttl = 604800;
        while (!visited.has(key) && visited.size < 16) {
          visited.add(key);
          const matches = zones.filter((t) => t.name.toLowerCase() === key);
          const type = query === 'MX' && key !== name ? 'AUTO' : query;
          const r =
            matches.find((t) => t.type === 'CNAME') ??
            matches.find((t) => t.type === (type === 'AUTO' ? 'A' : type)) ??
            (type === 'AUTO' ? matches.find((t) => t.type === 'AAAA') : undefined);
          if (!r) throw new Error('NXDOMAIN · ' + key);
          ttl = Math.min(ttl, r.ttl);
          path.push(key + ' ' + r.type + ' ' + r.value);
          if (r.type === 'CNAME' || r.type === 'MX') {
            key = r.value.toLowerCase();
            continue;
          }
          const ip = canonical(r.value);
          if ((r.type === 'AAAA') !== ip.includes(':')) throw new Error('Record family mismatch.');
          if (ttl) {
            const s = runtime(p);
            s.dns = s.dns.filter((x) => x.client !== client.id || x.name !== name || x.query !== query).slice(-255);
            s.dns.push({ client: client.id, server: endpoint.id, name, ip, query, expires: p.clock + 1000 * ttl });
          }
          const answer = path.join(' → ');
          event(p, endpoint.id, answer);
          return { ip, answer };
        }
        throw new Error('DNS alias loop.');
      }
      if (candidate !== server) throw new Error('NXDOMAIN · ' + name);
      queried = true;
      resolver = candidate;
    }
  }
  if (!server) throw new Error('No DNS server configured for this network.');
  if (!queried) exchange(p, client, resolver || server, 'udp', 53);
  if ((!queried && v.dns === 'Off') || (resolver && resolver !== server))
    throw new Error('DNS server did not respond.');
  if (query === 'AAAA' || (query === 'MX' && !(n === 60 && name === v.domain && v.mx === 'MAIL')))
    throw new Error('NXDOMAIN · ' + name);
  const key = query === 'MX' ? 'mail.corp.local' : (alias.get(name) ?? name);
  const ip = records.get(key);
  if (!ip) throw new Error('NXDOMAIN · ' + name);
  const answer = (key !== name ? name + (query === 'MX' ? ' MX ' : ' CNAME ') + key + ' → ' : '') + key + ' A ' + ip;
  event(p, lookupHost(p, server).id, answer);
  return { ip, answer };
}
export function resolveTarget(p: Project, d: Device, value: string) {
  if (/^[\d.]+$/.test(value) || value.includes(':')) return canonical(value);
  return resolveName(p, d, value).ip;
}
export function http(p: Project, d: Device, raw: string) {
  const secure = /^https:\/\//i.test(raw);
  const match = /^(?:https?:\/\/)?(\[[\da-f:]+\]|[\w.-]+)(?::(\d+))?(\/[^\s]*)?$/i.exec(raw);
  if (!match) throw new Error('Enter a hostname, IPv4 address or bracketed IPv6 address.');
  const host = match[1].replace(/^\[|\]$/g, ''),
    ip = resolveTarget(p, d, host),
    port = Number(match[2] ?? (secure ? 443 : 80));
  const page = match[3] ?? '/';
  if (!host || host.length > 128 || page.length > 128) throw new Error('Host or path is too long.');
  const map = inbound(p, { src: '', dst: ip, protocol: 'tcp', port: 49152, service: port });
  const server = lookupHost(p, map?.inside ?? ip),
    { n, v } = lab(p);
  const preset =
    server.type === 'pc' &&
    v.http !== 'Off' &&
    (n !== 22 || ip === '192.168.20.80') &&
    (n !== 37 || ip === '192.168.2.20') &&
    (/web|server|portal|app|srv|intranet|nas/i.test(deviceName(server)) || server.role === 'Server');
  const line = exchange(p, d, ip, 'tcp', port);
  if (
    (map?.service ?? port) !== (secure ? 443 : 80) ||
    !listening(server, secure ? 'https' : 'http', secure ? false : preset)
  ) {
    removeSession(p, 'TCP', d.id, server.id);
    event(p, server.id, 'TCP RST · service closed');
    throw new Error('HTTP service unavailable on ' + host + '.');
  }
  if (secure) {
    const cert = server.services?.certificate;
    if (!cert || cert.toLowerCase() !== host.toLowerCase()) {
      removeSession(p, 'TLS', d.id, server.id);
      event(p, d.id, 'TLS alert · certificate name mismatch');
      throw new Error('TLS certificate name mismatch.');
    }
    session(
      p,
      'TLS',
      d.id,
      server.id,
      cert,
      ['ClientHello', 'ServerHello', 'Certificate · ' + cert, 'Certificate name accepted', 'Finished'],
      300000,
      host,
      ip,
      true,
    );
  }
  const content =
    server.services?.pages?.find((x) => x.path === page)?.text ??
    (page === '/' || page === '/index.html' ? deviceName(server) : undefined);
  const status = content === undefined ? '404 Not Found' : '200 OK';
  store(p, server, d, 'HTTP', 'GET ' + page + ' · ' + status);
  return line + '\n' + (secure ? 'HTTPS' : 'HTTP') + ' ' + status + ' · ' + (content ?? page);
}
function mailHost(p: Project, d: PC, domain: string) {
  const addr = d.services?.mailServer ?? resolveName(p, d, domain, 'MX').ip;
  return { ip: addr, server: lookupHost(p, addr) };
}
export function clientCommand(p: Project, d: PC, cmd: string): string | undefined {
  const result = endpointCommand(p, d, cmd);
  if (result !== undefined) return result;
  let m: RegExpExecArray | null;
  if ((m = /^ipconfig \/(release|renew)(6?)$/i.exec(cmd))) {
    if (m[1].toLowerCase() === 'renew') return renewLease(p, d, !!m[2]).text;
    releaseLease(p, d, !!m[2]);
    return 'Released.';
  }
  if ((m = /^nslookup (?:-type=(A|AAAA|MX) )?(\S+)$/i.exec(cmd)))
    return resolveName(p, d, m[2], m[1]?.toUpperCase() as Query | undefined).answer;
  if ((m = /^(https?) (\S+)$/i.exec(cmd))) return http(p, d, /^https?\:\/\//i.test(m[2]) ? m[2] : m[1] + '://' + m[2]);
  if ((m = /^(tcp|udp) (\S+) (\d+)$/i.exec(cmd)))
    return exchange(p, d, resolveTarget(p, d, m[2]), m[1].toLowerCase() as Traffic, +m[3]);
  if ((m = /^mail ([\w.-]{1,64})@([\w.-]+) (.+)$/i.exec(cmd))) {
    const user = m[1].toLowerCase(),
      domain = m[2].toLowerCase();
    const { ip, server } = mailHost(p, d, domain);
    const { v } = lab(p);
    exchange(p, d, ip, 'tcp', 25);
    if (!listening(server, 'smtp', v.smtp === 'On')) throw new Error('SMTP unavailable.');
    const users = server.services?.users ?? v.users?.toLowerCase().split(' and ') ?? [];
    if (domain !== (server.services?.domain ?? v.domain) || !users.includes(user))
      throw new Error('550 Unknown mailbox.');
    event(p, d.id, 'SMTP · EHLO → MAIL FROM → RCPT TO → DATA');
    store(p, server, d, 'mail.' + user, m[3]);
    return '250 Message queued for ' + user + '@' + domain;
  }
  if (/^pop3$/i.test(cmd)) {
    const { v, n } = lab(p);
    const { ip, server } = mailHost(p, d, d.services?.domain ?? 'corp.local');
    exchange(p, d, ip, 'tcp', 110);
    const user =
      d.services?.mailbox ??
      (n === 60 && d.address.ip === '192.168.10.20'
        ? 'bob'
        : n === 60 && d.address.ip === '192.168.10.10'
          ? 'alice'
          : '');
    const users = server.services?.users ?? v.users?.toLowerCase().split(' and ') ?? [];
    if (!listening(server, 'pop3', v.pop === 'On') || !user || !users.includes(user))
      throw new Error('POP3 unavailable.');
    const messages = runtime(p).records.filter((t) => t.server === server.id && t.kind === 'mail.' + user);
    event(p, d.id, 'POP3 · STAT ' + messages.length + ' → RETR → QUIT');
    return messages.map((t) => 'From #' + t.from + ' · ' + t.value).join('\n') || 'Mailbox empty.';
  }
}
export function management(
  p: Project,
  d: Device,
  ip: string,
  service: 'ntp' | 'syslog' | 'radius' | 'snmp' | 'tftp' | 'ftp' | 'capwap' | 'ssh',
) {
  const port = { ntp: 123, syslog: 514, radius: 1812, snmp: 161, tftp: 69, ftp: 21, capwap: 5246, ssh: 22 }[service];
  const response = exchange(p, d, ip, service === 'ssh' || service === 'ftp' ? 'tcp' : 'udp', port);
  const server = lookupHost(p, ip),
    { v, n } = lab(p);
  if (!listening(server, service, true)) throw new Error(service.toUpperCase() + ' service unavailable.');
  const cfg = d.type === 'pc' ? undefined : d.running.control;
  let data = '';
  switch (service) {
    case 'ntp':
      if ((cfg?.ntp ? cfg.ntp !== ip : v.ntp && v.ntp !== 'NTP') || v.time === 'Off' || (n === 85 && v.key !== '1'))
        throw new Error('Time source unavailable.');
      data = 'Synced at ' + p.clock + ' ms';
      break;
    case 'syslog':
      if (
        (cfg?.collector ? cfg.collector !== ip : v.host && v.host !== 'Remote') ||
        v.log === 'Off' ||
        (cfg?.level ?? Number(v.level)) < 5
      )
        throw new Error('Syslog message filtered.');
      data = '%SYS-5-CONFIG_I · ' + deviceName(d);
      break;
    case 'radius':
      if ((n === 63 && (v.host !== ip || !v.method.startsWith('RADIUS'))) || (n === 89 && v.radius !== ip))
        throw new Error('RADIUS server unavailable.');
      if (server.services?.users && !server.services.users.includes('student'))
        throw new Error('RADIUS Access-Reject.');
      data = 'Access-Accept';
      break;
    case 'snmp': {
      if (d.type !== 'pc') throw new Error('Select a manager and network device.');
      if (server.type === 'pc') {
        if (!listening(server, 'snmp', false)) throw new Error('SNMP access denied.');
        data = 'sysName.0 = ' + deviceName(server) + ' · sysUpTime.0 = ' + Math.floor(p.clock / 10);
        break;
      }
      const agent = server.running.control?.snmp;
      if (!agent ? v.nms !== d.address.ip || (server.type === 'switch' ? v.sw : v.r) !== 'Read only' : !agent.on)
        throw new Error('SNMP access denied.');
      if (agent?.list) {
        const rules = server.running.control?.filters ?? [];
        const hit = matchFilter(rules, agent.list, {
          src: d.address.ip,
          dst: ip,
          protocol: 'udp',
          port: 49152,
          service: 161,
        });
        if (rules[hit]?.action !== 'permit') throw new Error('SNMP access denied.');
      }
      data =
        'sysName.0 = ' +
        deviceName(server) +
        ' · sysUpTime.0 = ' +
        Math.floor(p.clock / 10) +
        (agent?.location ? ' · sysLocation.0 = ' + agent.location : '');
      break;
    }
    case 'ftp':
      if (n === 85 && v.user !== 'Backup') throw new Error('FTP write permission denied.');
      if (d.type === 'pc' || server.type !== 'pc') throw new Error('Choose a router or switch and a file server.');
      data = JSON.stringify({ ...d.running, admin: undefined });
      break;
    case 'tftp':
      if (v.network === 'Off' || (n === 65 && v.tftp !== ip)) throw new Error('TFTP unavailable.');
      data = d.type === 'pc' ? 'Phone configuration' : JSON.stringify({ ...d.running, admin: undefined });
      break;
    case 'capwap':
      if (
        (v.power !== undefined
          ? (n === 66 && v.power !== 'no shutdown') || !listening(server, 'capwap', true)
          : !listening(server, 'capwap', false)) ||
        (v.option && v.option !== ip)
      )
        throw new Error('Controller discovery failed.');
      data = 'AP joined';
      break;
    case 'ssh':
      if (
        server.type === 'pc' ||
        server.running.control?.ssh === false ||
        server.running.control?.vty === 'none' ||
        server.running.control?.vty === 'telnet'
      )
        throw new Error('SSH unavailable.');
      if (server.running.control?.keySize === 0) throw new Error('Missing SSH host key.');
      const vty = server.running.control?.accessClass;
      if (vty) {
        const rules = server.running.control?.filters ?? [];
        const src = graph(p).all.find((a) => a.d.id === d.id)?.ip;
        if (
          !src ||
          rules[matchFilter(rules, vty, { src, dst: ip, protocol: 'tcp', port: 49152, service: 22 })]?.action !==
            'permit'
        )
          throw new Error('VTY access denied.');
      }
      if (
        !server.running.control?.ssh &&
        n !== 3 &&
        n !== 63 &&
        v.ssh !== 'Management only' &&
        v.ssh !== 'All VLANs' &&
        v.transport !== 'SSH'
      )
        throw new Error('SSH disabled.');
      if (n === 3 && (v.vty !== 'SSH' || v.login !== 'Local' || v.ssh !== '2')) throw new Error('SSH unavailable.');
      data = 'SSH service available';
      break;
  }
  if (data.length > 50000) throw new Error('Configuration exceeds the virtual file limit.');
  store(p, server, d, service, data);
  return response + ' · ' + (['tftp', 'ftp'].includes(service) ? 'Transfer complete' : data);
}

// A file stays on the simulated server. Validate it again before restoration
// because .nwp projects and their virtual files can be edited outside the site.
export function transfer(p: Project, d: Exclude<Device, PC>, line: string) {
  const write = /^copy run(?:ning-config)? (tftp|ftp):\/\/([\d.]+)\/([\w.-]{1,64})$/i.exec(line);
  const read = /^copy (tftp|ftp):\/\/([\d.]+)\/([\w.-]{1,64}) (running-config|startup-config)$/i.exec(line);
  const match = write ?? read;
  if (!match) return;
  const service = match[1].toLowerCase() as 'ftp' | 'tftp',
    ip = match[2],
    file = match[3];
  const server = lookupHost(p, ip);
  if (server.type !== 'pc') throw new Error('Choose an end device as the file server.');
  const kind = service + '.' + file;
  if (write) {
    management(p, d, ip, service);
    const state = runtime(p);
    const entry = state.records.at(-1)!;
    state.records = state.records.filter((t) => t.kind !== kind || t.server !== server.id);
    entry.kind = kind;
    return 'Stored ' + file + ' · ' + entry.value.length + ' characters';
  }
  if (lab(p).v.network === 'Off') throw new Error('File server unavailable.');
  exchange(p, d, ip, service === 'ftp' ? 'tcp' : 'udp', service === 'ftp' ? 21 : 69);
  if (!listening(server, service, true)) throw new Error('File server unavailable.');
  const entry = p.runtime?.records.find((t) => t.server === server.id && t.kind === kind);
  if (!entry) throw new Error('File not found on ' + ip + '.');
  const startup = match[4].toLowerCase() === 'startup-config';
  const destination = startup ? 'startup' : 'running';
  const parsed: unknown = JSON.parse(entry.value);
  if (d.type === 'router') d[destination] = routerSettings.parse(parsed);
  else {
    const saved = settings.parse(parsed);
    d[destination] = { ...saved, admin: d.running.admin };
  }
  if (!startup) clearTables(p);
  event(p, d.id, 'Read ' + file + ' into ' + match[4]);
  return file + ' restored to ' + match[4] + '.';
}
