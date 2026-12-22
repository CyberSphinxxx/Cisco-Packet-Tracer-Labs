import { configureVtp, database, advertise } from './protocols/vtp';
import { privileged } from './protocols/ios';
import { simulationCommand, synchronize, pollTime } from './protocols/clock';
import { transfer, management, resolveTarget } from './protocols/services';
import { configureProtocol, showProtocol, protocolHelp, controlLines } from './protocols/commands';
import type { Family } from './protocols/schema';
import { usesProtocols, event } from './protocols/shared';
import { configureRoute } from './routes';
import { labCommand, setParameter, syncParameters } from './networks/parameters';
import { parseIpv6Cidr } from '../tools/ipv6';
import { ping, traceRoute } from './ethernet';
import { editRouterPort, showRouter, routerConfig, interfaceBrief } from './router';
import { discoveryConfig, portConfig, showDiscovery, setDiscovery } from './discovery';
import {
  type Router,
  initialManagement,
  mark,
  routerDefaults,
  numberOf,
  type Project,
  type Switch,
  type Settings,
  PORTS,
  clearTables,
  defaults,
  deviceName,
  getDevice,
  label,
  macOf,
  portName,
  physicalLink,
  securityShutdown,
  up,
  validAddress,
} from './model';

export type Session =
  | { mode: 'modulus' }
  | { mode: 'isakmp' | 'cryptomap' }
  | { mode: 'process'; family: Family }
  | { mode: 'acl'; name: string }
  | { mode: 'pool'; name: string }
  | { mode: 'user' | 'exec' | 'config' | 'copy' | 'reload' | 'closed' | 'login' | 'secret' }
  | { mode: 'line'; line: 'console' | 'vty' }
  | { mode: 'routed'; index: number; vlan?: number }
  | { mode: 'vlan' | 'svi'; vlan: number }
  | { mode: 'port'; ports: number[]; range: boolean };

export function prompt(sw: Switch | Router, session: Session) {
  if (session.mode === 'login' || session.mode === 'secret') return 'Password:';
  if (session.mode === 'modulus') return 'How many bits in the modulus [512]:';
  if (session.mode === 'closed') return 'Press Enter';
  if (session.mode === 'reload') return 'Proceed with reload? [confirm]';
  const suffix =
    session.mode === 'port'
      ? session.range
        ? '(config-if-range)'
        : '(config-if)'
      : {
          user: '',
          exec: '',
          config: '(config)',
          process: '(config-router)',
          isakmp: '(config-isakmp)',
          cryptomap: '(config-crypto-map)',
          acl: '(config-ext-nacl)',
          pool: '(dhcp-config)',
          vlan: '(config-vlan)',
          svi: '(config-if)',
          routed: '(config-if)',
          line: '(config-line)',
          copy: '',
        }[session.mode];
  return session.mode === 'copy'
    ? 'Destination filename [startup-config]?'
    : sw.running.name + suffix + (session.mode === 'user' ? '>' : '#');
}

function portIndex(kind: string, raw: string) {
  const index = PORTS.indexOf((kind.toLowerCase().startsWith('f') ? 'Fa0/' : 'Gi0/') + raw);
  if (index < 0) throw new Error('Use Fa0/1–24 or Gi0/1–2.');
  return index;
}
function portsOf(raw: string, range: boolean) {
  const match = /^(f|fa(?:stEthernet)?|g|gig|gi(?:gabitEthernet)?)\s*0\/(\d+)(?:\s*-\s*(\d+))?$/i.exec(raw);
  if (!match || (!range && match[3])) throw new Error('Use Fa0/1 or interface range Fa0/1 - 10.');
  const first = portIndex(match[1], match[2]);
  const last = match[3] ? portIndex(match[1], match[3]) : first;
  if (last < first) throw new Error('Interface range must be ascending.');
  return PORTS.slice(first, last + 1).map((_, i) => first + i);
}

export function configuration(cfg: Settings) {
  const lines = ['hostname ' + cfg.name, ...discoveryConfig(cfg)];
  const a = cfg.admin;
  if (a) {
    if (a.secret && !cfg.control?.enableProfile) lines.push('enable secret [protected · simulation]');
    if (a.encryption) lines.push('service password-encryption');
    if (a.banner) lines.push('banner motd #' + a.banner + '#');
    for (const key of ['console', 'vty'] as const) {
      const line = a[key];
      lines.push(key === 'console' ? 'line console 0' : 'line vty 0 15');
      if (line.password)
        lines.push(a.encryption ? ' password 7 [masked · simulation]' : ' password [lab value · encryption off]');
      if (line.login) lines.push(' login');
      if (line.synchronous) lines.push(' logging synchronous');
      lines.push(' exit');
    }
  }
  if (cfg.gateway) lines.push('ip default-gateway ' + cfg.gateway);
  if (cfg.routing) lines.push('ip routing');
  cfg.ports.forEach((s, i) => {
    if (
      !s.trunk &&
      !s.explicit &&
      !s.down &&
      !s.description &&
      s.vlan === 1 &&
      !s.speed &&
      !s.duplex &&
      !portConfig(s).length
    )
      return;
    lines.push('interface ' + PORTS[i], ...portConfig(s));
    if (s.speed) lines.push(' speed ' + s.speed);
    if (s.duplex) lines.push(' duplex ' + s.duplex);
    if (s.description) lines.push(' description ' + s.description);
    if (s.trunk) {
      lines.push(' switchport mode trunk');
      if (s.native) lines.push(' switchport trunk native vlan ' + s.native);
      if (s.allowed) lines.push(' switchport trunk allowed vlan ' + s.allowed.join(','));
    } else if (s.explicit) lines.push(' switchport mode access');
    if (s.vlan !== 1) lines.push(' switchport access vlan ' + s.vlan);
    if (s.down) lines.push(' shutdown');
    lines.push(' exit');
  });
  for (const s of cfg.svis) {
    lines.push('interface vlan ' + s.vlan);
    if (s.v6) lines.push(' ipv6 address ' + s.v6 + '/' + (s.prefix6 ?? 64));
    if (s.ip) lines.push(' ip address ' + s.ip + ' ' + s.mask);
    lines.push(s.down ? ' shutdown' : ' no shutdown', ' exit');
  }
  return [...lines, ...controlLines(cfg.control), 'end'].join('\n');
}

// A human-readable handoff for rebuilding a lab. Include the VLAN database,
// which is intentionally separate from each switch's running configuration.
export function networkNotes(p: Project) {
  const lines = [
    'NetWaypoint · ' + (p.lesson ?? 'Free practice'),
    'Manual setup notes for a fresh simulated network. Check port names and verify each device.',
    'Use the .nwp project to resume in NetWaypoint.',
    '',
    'Ethernet cables',
  ];
  for (const { a, b } of p.links) {
    const ends = [a, b].map((end) => {
      const d = getDevice(p, end.device);
      return deviceName(d) + ' (#' + d.id + ') ' + portName(d, end.port);
    });
    lines.push(ends.join(' <-> '));
  }
  for (const c of p.serial)
    lines.push(deviceName(getDevice(p, c.pc)) + ' RS-232 <-> ' + deviceName(getDevice(p, c.sw)) + ' Console');
  lines.push('', 'PC | IPv4 | Mask | Gateway');
  for (const d of p.devices) {
    if (d.type !== 'pc') continue;
    const { ip, mask, gateway } = d.address;
    lines.push([d.name + ' (#' + d.id + ')', ip || 'Unassigned', mask, gateway || 'None'].join(' | '));
    if (d.address.v6)
      lines.push('IPv6 ' + d.address.v6 + '/' + (d.address.prefix6 ?? 64) + ' | ' + (d.address.gateway6 ?? 'None'));
  }
  for (const d of p.devices) {
    if (d.type === 'router') {
      lines.push(
        '',
        'Router ' + deviceName(d) + ' · current settings',
        '',
        'enable',
        'configure terminal',
        routerConfig(d.running),
      );
      continue;
    }
    if (d.type !== 'switch') continue;
    if (d.running.admin) lines.push('Training passwords are omitted. Enter the exercise values manually where marked.');
    lines.push(
      '',
      'Switch ' + deviceName(d) + ' (#' + d.id + ') · current settings',
      '',
      'enable',
      'configure terminal',
    );
    for (const v of d.vlans) {
      if (v.id !== 1) lines.push('vlan ' + v.id, ' name ' + v.name, ' exit');
    }
    lines.push(configuration(d.running));
    const missing = new Set(d.running.ports.map((port) => port.vlan).filter((id) => !d.vlans.some((v) => v.id === id)));
    if (missing.size)
      lines.push(
        '',
        'Review inactive VLANs before rebuilding. Port assignment can recreate VLANs ' + [...missing].join(', ') + '.',
      );
  }
  if (p.exercise)
    lines.push(
      '',
      'Protocol settings',
      labCommand(p, 'show lab') ?? '',
      'Baseline',
      ...Object.entries(p.exercise.baseline).map(([k, v]) => k + ' · ' + v),
      '',
      labCommand(p, 'lab test') ?? '',
      'Lab notes',
      p.exercise.notes,
    );
  return lines.join('\n') + '\n';
}

export function vlanTable(sw: Switch) {
  return [
    'VLAN  Name                 Status   Ports',
    ...[...sw.vlans]
      .sort((a, b) => a.id - b.id)
      .map((v) => {
        const ports = PORTS.filter((_, i) => !sw.running.ports[i].trunk && sw.running.ports[i].vlan === v.id);
        return String(v.id).padEnd(6) + v.name.padEnd(21) + 'active   ' + ports.join(', ');
      }),
  ].join('\n');
}

function show(p: Project, sw: Switch | Router, arg: string): string {
  if (/^ver(?:sion)?$/i.test(arg)) {
    const hours = Math.floor(p.clock / 3600000),
      minutes = Math.floor(p.clock / 60000) % 60;
    return [
      'NetWaypoint · simulated IOS console',
      sw.running.name + ' uptime is ' + hours + ' hours, ' + minutes + ' minutes',
      (sw.type === 'switch' ? 'Layer 2/3 switch' : 'Router') + ' · ' + sw.running.ports.length + ' Ethernet interfaces',
      sw.startup ? 'Startup configuration present' : 'Startup configuration is empty.',
    ].join('\n');
  }
  arg = arg
    .replace(
      /^(ip(?:v6)? )?(?:int|inte|inter|interf|interfa|interfac) (?=br|st|tr|desc)/i,
      (_, prefix) => (prefix ?? '') + 'interfaces ',
    )
    .replace(/^interfaces? st(?:a|at|atu)?$/i, 'interfaces status')
    .replace(/^interfaces? tr(?:u|un)?$/i, 'interfaces trunk')
    .replace(/^(ip(?:v6)? (?:ospf|eigrp|bgp)) nei(?:g|gh|ghb|ghbo)?$/i, '$1 neighbor')
    .replace(/^(ip(?:v6)? bgp) sum(?:m|ma|mar)?$/i, '$1 summary')
    .replace(/^(ip(?:v6)?) rou(?:t)?$/i, '$1 route')
    .replace(/^ip int(?:erfaces?)? b(?:ri|rie)?$/i, 'ip interface brief')
    .replace(/^vla br(?:ief)?$/i, 'vlan brief')
    .replace(/^mac add(?:r|re|res|ress)?-t(?:a|ab|abl)?$/i, 'mac address-table')
    .replace(/^etherch(?:a|an|ann|anne|annel)? sum(?:m|ma|mar)?$/i, 'etherchannel summary')
    .replace(/^crypto isa(?:k|km)? sa$/i, 'crypto isakmp sa')
    .replace(/^crypto ips(?:e)? sa$/i, 'crypto ipsec sa')
    .replace(
      /\|\s*(inc|exc|beg) /i,
      (_, action: string) =>
        '| ' + ({ inc: 'include', exc: 'exclude', beg: 'begin' } as Record<string, string>)[action.toLowerCase()] + ' ',
    );
  const pipe = /^([^|]+)\|\s*(include|exclude|begin)\s+(.+)$/i.exec(arg);
  if (pipe) {
    const lines = show(p, sw, pipe[1].trim()).split('\n'),
      terms = pipe[3].toLowerCase().split('|').filter(Boolean),
      matches = (line: string) => terms.some((term) => line.toLowerCase().includes(term));
    const action = pipe[2].toLowerCase();
    return (
      action === 'begin'
        ? lines.slice(lines.findIndex(matches) < 0 ? lines.length : lines.findIndex(matches))
        : lines.filter((line) => matches(line) !== (action === 'exclude'))
    ).join('\n');
  }
  if (usesProtocols(p)) {
    const output = showProtocol(p, sw, arg);
    if (output !== undefined) return output;
  }
  if ((p.exercise || !p.lesson) && sw.type === 'switch' && /^int(?:erfaces?)? trunk$/i.test(arg))
    return [
      'Port     Status       Native   Allowed VLANs',
      ...sw.running.ports.flatMap((s, i) =>
        s.trunk
          ? [
              PORTS[i].padEnd(9) +
                (up(p, { device: sw.id, port: i }) ? 'trunking' : 'down').padEnd(13) +
                (s.native ?? 1) +
                '        ' +
                (s.allowed?.join(',') ?? 'all'),
            ]
          : [],
      ),
    ].join('\n');
  const report = showDiscovery(p, sw, arg);
  if (report !== undefined) return report;
  if (sw.type === 'router') return showRouter(p, sw, arg);
  if (/^run(?:ning-config)?\s*\|\s*include password\|secret$/i.test(arg))
    return configuration(sw.running)
      .split('\n')
      .filter((l) => /password|secret/.test(l))
      .join('\n');
  if (/^vl(?:an)?(?: br(?:ief)?)?$/i.test(arg)) {
    p.evidence.inspectedVlans = true;
    return vlanTable(sw);
  }
  if (/^run(?:ning-config)?$/i.test(arg)) return configuration(sw.running);
  if (/^start(?:up-config)?$/i.test(arg))
    return sw.startup ? configuration(sw.startup) : 'Startup configuration is empty.';
  const table = /^mac address-table(?: dynamic| address ([0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}))?$/i.exec(arg);
  if (table) {
    const entries = p.mac.filter((e) => e.device === sw.id);
    mark(p, entries.length ? 'read-mac' : 'empty-mac');
    return [
      'VLAN   MAC address     Port',
      ...entries
        .filter((e) => !table[1] || macOf(e.source, e.sourcePort) === table[1].toLowerCase())
        .map((e) => String(e.vlan).padEnd(7) + macOf(e.source, e.sourcePort) + '  ' + PORTS[e.port]),
    ].join('\n');
  }
  if (/^ip int(?:erfaces?)? br(?:ief)?$/i.test(arg)) return interfaceBrief(p, sw);
  const physical = /^int(?:erfaces?)? ((?:fa|gi)\w*\s*0\/\d+)$/i.exec(arg);
  if (physical) {
    const i = portsOf(physical[1], false)[0],
      end = { device: sw.id, port: i };
    const link = physicalLink(p, end),
      active = up(p, end);
    mark(p, 'inspect-physical');
    return [
      PORTS[i] +
        ' is ' +
        (sw.running.ports[i].down ? 'administratively down' : active ? 'up' : 'down') +
        ', line protocol is ' +
        (active ? 'up' : 'down'),
      (link.duplex === 'half' ? 'Half' : 'Full') +
        '-duplex, ' +
        link.rate +
        'Mb/s' +
        (link.mismatch ? ' · duplex mismatch' : ''),
      'Access VLAN ' + sw.running.ports[i].vlan,
    ].join('\n');
  }
  const match = /^int(?:erfaces?)?(?: (.+?))? (switchport|status)$/i.exec(arg);
  if (match) {
    const ports = match[1] ? portsOf(match[1], false) : PORTS.map((_, i) => i);
    const detail = match[2].toLowerCase() === 'switchport';
    if (detail) p.evidence.inspectedPorts = true;
    return ports
      .map((i) => {
        const port = sw.running.ports[i];
        const v = sw.vlans.find((v) => v.id === port.vlan);
        const status = port.down
          ? 'disabled'
          : securityShutdown(p, sw.id, i)
            ? 'err-disabled'
            : !v
              ? 'inactive'
              : up(p, { device: sw.id, port: i })
                ? 'connected'
                : 'notconnect';
        if (port.trunk)
          return detail
            ? `Name: ${PORTS[i]}\nAdministrative Mode: trunk\nOperational Mode: ${status === 'connected' ? 'trunk' : status}\nNative VLAN: ${port.native ?? 1}\nAllowed VLANs: ${port.allowed?.join(',') ?? 'all'}`
            : `${PORTS[i].padEnd(8)} ${status.padEnd(12)} trunk  ${port.description}`;
        if (!detail) return `${PORTS[i].padEnd(8)} ${status.padEnd(12)} VLAN ${port.vlan}  ${port.description}`;
        return `Name: ${PORTS[i]}\nAdministrative Mode: ${port.explicit ? 'static access' : 'default'}\nOperational Mode: ${status === 'connected' ? 'static access' : status}\nAccess Mode VLAN: ${port.vlan} (${v?.name ?? 'inactive'})`;
      })
      .join('\n');
  }
  throw new Error('Unsupported show command. Try show ?');
}

const showHelp = [
  'show vlan brief',
  'show interfaces switchport',
  'show interfaces status',
  'show interfaces Fa0/1',
  'show cdp',
  'show cdp interface',
  'show cdp neighbors',
  'show cdp neighbors detail',
  'show cdp entry',
  'show lldp',
  'show lldp interface',
  'show lldp neighbors',
  'show lldp neighbors detail',
  'show ip interface brief',
  'show mac address-table',
  'show running-config',
  'show startup-config',
];
export function suggestions(s: Session, text: string, router = false) {
  const config = [
    'interface',
    'interface range',
    'interface vlan',
    'vlan',
    'no vlan',
    'hostname',
    'end',
    'exit',
    'do show',
    'ip default-gateway',
    'line console 0',
    'line vty 0 15',
    'enable secret',
    'banner motd',
    'service password-encryption',
  ];
  const options = {
    user: ['enable', 'show vlan brief', 'show interfaces status'],
    exec: [
      'configure terminal',
      'copy running-config startup-config',
      'write memory',
      'clear mac address-table dynamic',
      'disable',
      'reload',
      'exit',
      ...showHelp,
    ],
    config,
    vlan: ['name', ...config],
    port: [
      'switchport mode access',
      'switchport access vlan',
      'no switchport access vlan',
      'speed auto',
      'speed 10',
      'speed 100',
      'duplex auto',
      'duplex full',
      'duplex half',
      'description',
      'shutdown',
      'no shutdown',
      ...config,
    ],
    svi: ['ip address', 'no ip address', 'shutdown', 'no shutdown', ...config],
    copy: ['startup-config'],
    reload: [],
    login: [],
    secret: [],
    modulus: ['512', '1024', '2048', '4096'],
    closed: [],
    line: ['login', 'password', 'logging synchronous', 'exit', 'end'],
    isakmp: ['encryption aes', 'authentication pre-share', 'group', 'hash sha', 'lifetime', 'exit', 'end'],
    cryptomap: [
      'set peer',
      'set transform-set',
      'set pfs',
      'set security-association lifetime seconds',
      'match address',
      'exit',
      'end',
    ],
    pool: ['network', 'default-router', 'dns-server', 'lease', 'exit', 'end'],
    process: [
      'network',
      'router-id',
      'passive-interface',
      'no passive-interface',
      'redistribute',
      'neighbor',
      'end',
      'exit',
    ],
    acl: ['permit', 'deny', 'exit', 'end'],
    routed: ['ip address', 'description', 'shutdown', 'no shutdown', 'exit', 'end'],
  };
  let values: string[] = [...options[s.mode]];
  if (router) {
    if (s.mode === 'user') values = ['enable', 'show ip interface brief'];
    if (s.mode === 'exec')
      values = [...values.filter((x) => !/(mac|vlan|interfaces )/.test(x)), 'show ip route', 'show arp'];
    if (s.mode === 'config')
      values = [
        'interface GigabitEthernet0/0/0',
        'interface GigabitEthernet0/0/1',
        'ip route',
        'no ip route',
        'hostname',
        'end',
        'exit',
        'do show',
      ];
  }
  if (s.mode === 'exec')
    values = [
      ...values,
      ...protocolHelp,
      'show simulation',
      'show users',
      'show ip ssh',
      'show ip dhcp pool',
      'show tcp brief',
      'show dot11 associations',
      'show crypto isakmp sa',
      'show ephone registered',
      'simulation timers on',
      'simulation timers off',
      'simulation advance',
      'simulation next',
      'simulation pause',
      'simulation resume',
      'traceroute',
      'clear ip ospf process',
      'clear ip bgp *',
      'clear ip eigrp neighbors',
    ];
  if (s.mode === 'config')
    values = [
      ...values,
      'router ospf',
      'router eigrp',
      'router bgp',
      'ipv6 router ospf',
      'ipv6 unicast-routing',
      'ipv6 route',
      'ip access-list',
    ];
  if (s.mode === 'config') values = [...values, 'cdp run', 'no cdp run', 'lldp run', 'no lldp run'];
  if (s.mode === 'port' || s.mode === 'routed')
    values = [
      ...values,
      'cdp enable',
      'no cdp enable',
      'lldp transmit',
      'no lldp transmit',
      'lldp receive',
      'no lldp receive',
    ];
  if (s.mode === 'line' && s.line === 'vty')
    values.push('login local', 'access-class', 'exec-timeout', 'transport input ssh', 'transport input none');
  if (s.mode === 'config')
    values.push(
      'vtp domain',
      'vtp mode',
      'crypto key generate rsa',
      'ip domain-name',
      'ip host',
      'ip name-server',
      'ip domain-lookup',
      'username',
      'ip ssh version 2',
      'aaa new-model',
      'aaa authentication login default',
      'radius-server host',
      'ntp server',
      'logging host',
      'logging trap',
      'snmp-server community',
      'crypto isakmp policy',
      'crypto ipsec transform-set',
      'crypto map',
      'spanning-tree mode',
    );
  if (s.mode === 'routed')
    values.push(
      'ip ospf hello-interval',
      'ip ospf dead-interval',
      'ip hello-interval eigrp',
      'ip hold-time eigrp',
      'standby',
      'crypto map',
    );
  if (s.mode === 'port') values.push('lacp rate fast', 'spanning-tree portfast', 'ip dhcp snooping limit rate');
  if (s.mode === 'process' && s.family === 'bgp') values.push('timers bgp', 'neighbor');
  return [...new Set(values)].filter((o) => o.toLowerCase().startsWith(text.toLowerCase().trimStart()));
}

function vlanId(raw: string) {
  const id = Number(raw);
  if (id < 1 || id > 4094) throw new Error('Use a VLAN ID from 1 to 4094.');
  return id;
}
function ensureVlan(sw: Switch, id: number) {
  if (sw.vlans.some((v) => v.id === id)) return '';
  if (sw.vlans.length >= 128) throw new Error('VLAN limit reached.');
  const name = 'VLAN' + String(id).padStart(4, '0');
  if (sw.vlans.some((v) => v.name === name)) throw new Error('The default VLAN name is already taken.');
  sw.vlans.push({ id, name });
  return 'Created ' + name;
}

export function reload(p: Project, sw: Switch | Router) {
  if (sw.type === 'router') sw.running = sw.startup ? structuredClone(sw.startup) : routerDefaults();
  else {
    sw.running = sw.startup ? structuredClone(sw.startup) : defaults();
    p.evidence.observed = p.evidence.observed.filter((e) => !['login', 'enable', 'reboot'].includes(e));
    if (sw.startup?.admin?.console.login && sw.startup.admin.secret) mark(p, 'reboot');
  }
  clearTables(p);
}

export function openConsole(sw: Switch | Router): { session: Session; output: string } {
  const admin = sw.type === 'switch' ? sw.running.admin : undefined;
  const login = !!admin?.console.login;
  return {
    session: { mode: login ? 'login' : 'user' },
    output: [admin?.banner, login ? 'User Access Verification' : ''].filter(Boolean).join('\n'),
  };
}

// Only successful grammar matches reach a state mutation. Modes belong to the
// console session, while settings, VLAN data and learned entries belong to devices.
export function execute(p: Project, sw: Switch | Router, session: Session, raw: string) {
  const before = p.exercise ? structuredClone(p) : undefined;
  advertise(p);
  const track = sw.type === 'switch' && (p.lesson === 'PTL-0080' || !p.lesson || !!p.exercise);
  const vlans = track ? JSON.stringify(sw.vlans) : '';
  const result = runCommand(p, sw, session, raw);
  if (track) configureVtp(p, sw, vlans);
  if (before) syncParameters(before, p);
  if (p.runtime?.timed) synchronize(p);
  if (session.mode === 'config' && /^(?:no )?ntp server /i.test(raw.trim())) pollTime(p, sw);
  const collector = sw.running.control?.collector;
  if (collector && result.session.mode === 'exec' && !['exec', 'user'].includes(session.mode)) {
    try {
      management(p, sw, collector, 'syslog');
    } catch (e) {
      event(p, sw.id, e instanceof Error ? e.message : 'Syslog unavailable.');
    }
  }
  return result;
}
function runCommand(
  p: Project,
  sw: Switch | Router,
  session: Session,
  raw: string,
): { session: Session; output: string } {
  const done = (output = '', next: Session = session) => ({ session: next, output });
  if (session.mode === 'login' || session.mode === 'secret') {
    const auth = session.mode === 'login';
    if (raw !== (auth ? 'cisco' : sw.running.control?.enableProfile === 'management' ? 'cisco123' : 'class'))
      return done(auth ? '% Login incorrect' : '% Bad secrets');
    mark(p, auth ? 'login' : 'enable');
    return done('', { mode: auth ? 'user' : 'exec' });
  }
  if (session.mode === 'modulus') {
    const size = raw.trim() || '512';
    if (!/^(512|1024|2048|4096)$/.test(size)) return done('% Choose 512, 1024, 2048 or 4096.');
    configureProtocol(p, sw, { mode: 'config' }, 'crypto key generate rsa modulus ' + size);
    return done('% Generating ' + size + ' bit RSA keys (simulation) ...[OK]', { mode: 'config' });
  }
  if (session.mode === 'closed') return openConsole(sw);
  if (session.mode === 'reload') {
    if (raw.trim()) return done('Reload cancelled.', { mode: 'exec' });
    reload(p, sw);
    return done('Reloaded. Press RETURN to get started!', { mode: 'closed' });
  }
  const text = raw
    .trim()
    .replace(/^[\w-]+(?:\([\w-]+\))?[>#]\s*/, '')
    .trim();
  const cmd = text.replace(/\s+/g, ' ');
  const save = () => {
    sw.startup = structuredClone(sw.running);
    return done('Startup configuration saved.', { mode: 'exec' });
  };
  if (cmd.length > 256) throw new Error('Command too long.');
  if (cmd.endsWith('?')) {
    mark(p, 'help');
    return done(suggestions(session, cmd.slice(0, -1), sw.type === 'router').join('\n') || 'No supported completions.');
  }
  if (session.mode === 'copy') {
    if (!cmd || cmd === 'startup-config') return save();
    return done('Copy cancelled.', { mode: 'exec' });
  }
  if (!cmd || cmd.startsWith('!')) return done();
  if (p.exercise) {
    const output = labCommand(p, cmd);
    if (output !== undefined) return done(output);
  }
  if (/^ex(?:it)?$/i.test(cmd) && ['user', 'exec'].includes(session.mode))
    return done('Session ended. Press Enter to reconnect.', { mode: 'closed' });
  if (/^ex(?:it)?$/i.test(cmd))
    return done('', {
      mode: ['user', 'exec'].includes(session.mode) ? 'user' : session.mode === 'config' ? 'exec' : 'config',
    });
  if (session.mode === 'user' || session.mode === 'exec') {
    const probe = /^ping (\S+)(?: source (\S+))?$/i.exec(cmd);
    if ((sw.type === 'router' || usesProtocols(p)) && probe) {
      const result = ping(p, sw.id, usesProtocols(p) ? resolveTarget(p, sw, probe[1]) : probe[1], 5, probe[2]);
      if (probe[2]) mark(p, 'source-ping');
      return done(
        [
          'Type escape sequence to abort.',
          'Sending 5, 100-byte ICMP Echos to ' + probe[1] + ', timeout is 2 seconds:',
          '.'.repeat(5 - result.replies) + '!'.repeat(result.replies),
          'Success rate is ' + result.replies * 20 + ' percent (' + result.replies + '/5)',
          result.replies + '/5 replies · ' + result.reason,
        ].join('\n'),
      );
    }
    if (/^en(?:able)?$/i.test(cmd))
      return done('', {
        mode:
          session.mode === 'user' &&
          (sw.running.control?.enableProfile || (sw.type === 'switch' && sw.running.admin?.secret))
            ? 'secret'
            : 'exec',
      });
    const m = /^sh(?:ow)? (.+)$/i.exec(cmd);
    if (
      m &&
      (session.mode === 'exec' ||
        (usesProtocols(p) && /^(ip|ipv6|spanning|standby|etherchannel|protocols|access-lists)/i.test(m[1])) ||
        /^(vl|int|ip int|cdp|lldp)/i.test(m[1]))
    )
      return done(show(p, sw, m[1]));
    if (session.mode === 'exec') {
      if (p.exercise || !p.lesson) {
        const trace = /^tr(?:ace(?:route)?)? (\S+)$/i.exec(cmd);
        if (trace)
          return done(
            traceRoute(p, sw.id, resolveTarget(p, sw, trace[1]))
              .map((x, i) => i + 1 + '   ' + x)
              .join('\n'),
          );
        const result = simulationCommand(p, sw.id, cmd) ?? privileged(p, sw, cmd.toLowerCase()) ?? transfer(p, sw, cmd);
        if (result !== undefined) return done(result);
      }
      if (usesProtocols(p) && /^clear ip nat translation \*$/i.test(cmd)) {
        if (p.runtime) p.runtime.nat = p.runtime.nat.filter((t) => t.router !== sw.id);
        return done();
      }
      if (usesProtocols(p) && /^clear port-security sticky$/i.test(cmd)) {
        if (p.runtime) p.runtime.secure = p.runtime.secure.filter((t) => t.device !== sw.id);
        return done();
      }
      if (/^disable$/i.test(cmd)) return done('', { mode: 'user' });
      if (/^reload$/i.test(cmd)) return done('Unsaved settings will be lost.', { mode: 'reload' });
      if (/^conf(?:igure)? t(?:erminal)?$/i.test(cmd)) return done('', { mode: 'config' });
      if (/^copy run(?:ning-config)? start(?:up-config)?$/i.test(cmd)) return done('', { mode: 'copy' });
      if (/^wr(?:ite)?(?: mem(?:ory)?)?$/i.test(cmd)) return save();
      if (sw.type === 'switch' && /^clear mac address-table dynamic$/i.test(cmd)) {
        if (p.mac.some((e) => e.device === sw.id)) mark(p, 'clear-mac');
        p.mac = p.mac.filter((e) => e.device !== sw.id);
        return done();
      }
    }
    throw new Error('Unsupported in this mode. Type ? for available commands.');
  }
  if (/^end$/i.test(cmd)) return done('', { mode: 'exec' });
  let m: RegExpExecArray | null;
  if ((m = /^do sh(?:ow)? (.+)$/i.exec(cmd))) return done(show(p, sw, m[1]));
  if (p.exercise || !p.lesson) {
    const next = configureProtocol(p, sw, session, cmd);
    if (next)
      return done(
        next.mode === 'modulus'
          ? 'The name for the keys will be: ' + sw.running.name + '.' + sw.running.control?.domain
          : '',
        next,
      );
    if (sw.type === 'switch' && /^(no )?ip routing$/i.test(cmd)) {
      sw.running.routing = !/^no /i.test(cmd);
      clearTables(p);
      return done();
    }
    if (
      p.exercise &&
      sw.type === 'router' &&
      (m = /^ip dhcp excluded-address (\d+\.\d+\.\d+\.)1 \1(\d+)$/i.exec(cmd))
    ) {
      const id = Number(p.lesson?.slice(4));
      if (id === 59 && m[1] !== '192.168.50.') throw new Error('Check the DHCP pool network.');
      setParameter(p, id === 59 ? 'excluded' : 'exclude', m[2]);
      return done();
    }
  }
  if (
    setDiscovery(p, sw, cmd, session.mode === 'port' ? session.ports : session.mode === 'routed' ? [session.index] : [])
  )
    return done();
  if ((m = /^hostname (.+)$/i.exec(cmd))) {
    sw.running.name = label.parse(m[1]);
    return done();
  }
  if (sw.type === 'router') {
    if (configureRoute(p, sw, cmd)) return done();
    if (
      (m = /^int(?:erface)? (?:g|gi|gig|gigabitethernet)\s*0\/(?:0\/)?([0-7])(?:\.(\d+))?$/i.exec(cmd)) &&
      sw.running.ports[Number(m[1])]
    ) {
      if (m[2] && (p.exercise || !p.lesson))
        return done('', { mode: 'routed', index: Number(m[1]), vlan: vlanId(m[2]) });
      if (m[2]) throw new Error('This exercise uses physical interfaces.');
      return done('', { mode: 'routed', index: Number(m[1]) });
    }
    if (session.mode !== 'routed') throw new Error('Choose interface Gi0/0/0 or Gi0/0/1.');
    if (p.exercise || !p.lesson) {
      const port = sw.running.ports[session.index];
      if (session.vlan && (m = /^encapsulation dot1q (\d+)$/i.exec(cmd))) {
        const vlan = vlanId(m[1]);
        const entry = port.tags?.find((t) => t.vlan === session.vlan);
        if (entry) entry.encapsulation = vlan;
        else {
          if ((port.tags?.length ?? 0) >= 64) throw new Error('Subinterface limit reached.');
          (port.tags ??= []).push({ vlan: session.vlan, encapsulation: vlan, ip: '', mask: '255.255.255.0' });
        }
        clearTables(p);
        return done();
      }
      const a = session.vlan ? port.tags?.find((t) => t.vlan === session.vlan) : port;
      if (!a) throw new Error('Configure encapsulation dot1Q ' + session.vlan + ' first.');
      if ((m = /^ipv6 address (\S+)$/i.exec(cmd))) {
        const parsed = parseIpv6Cidr(m[1]);
        if (!parsed.ok || parsed.data.prefix < 1) throw new Error('Enter IPv6 address/prefix.');
        a.v6 = m[1].split('/')[0];
        a.prefix6 = parsed.data.prefix;
        return done();
      }
      if (/^no ipv6 address$/i.test(cmd)) {
        delete a.v6;
        delete a.prefix6;
        return done();
      }
      if (session.vlan && (m = /^ip add(?:ress)? (\S+) (\S+)$/i.exec(cmd))) {
        if (!validAddress(m[1], m[2], a.virtual)) throw new Error('Invalid subinterface address.');
        a.ip = m[1];
        a.mask = m[2];
        clearTables(p);
        return done();
      }
      if (session.vlan && /^no ip address$/i.test(cmd)) {
        a.ip = '';
        delete a.virtual;
        clearTables(p);
        return done();
      }
      if ((m = /^standby \d+ ip (\S+)$/i.exec(cmd))) {
        if (!validAddress(a.ip, a.mask, m[1])) throw new Error('Choose a virtual address in the interface subnet.');
        a.virtual = m[1];
        return done();
      }
    }
    editRouterPort(p, sw, session.index, cmd);
    return done();
  }
  const cfg = sw.running;
  // Only the fixed training examples are accepted. Never persist a typed
  // password or pretend the exercise produces an IOS credential hash.
  const admin = () => (cfg.admin ??= initialManagement());
  if (/^enable secret /i.test(cmd)) {
    if (cmd.split(' ').slice(2).join(' ') !== 'class') throw new Error('Use only the lab secret shown in Tasks.');
    admin().secret = true;
    return done();
  }
  if (/^(no )?service password-encryption$/i.test(cmd)) {
    admin().encryption = !/^no /i.test(cmd);
    return done();
  }
  if ((m = /^banner motd (\S)(.{1,180})\1$/i.exec(text))) {
    if (!m[2].trim()) throw new Error('Enter a warning banner.');
    admin().banner = m[2].trim();
    return done();
  }
  if ((m = /^line (con(?:sole)? 0|vty 0 15)$/i.exec(cmd))) {
    return done('', { mode: 'line', line: /^v/i.test(m[1]) ? 'vty' : 'console' });
  }
  if (session.mode === 'line') {
    if (/^password /i.test(cmd)) {
      if (cmd.slice('password '.length) !== 'cisco') throw new Error('Use only the lab password shown in Tasks.');
      admin()[session.line].password = true;
    } else if (/^login$/i.test(cmd)) {
      if (!cfg.admin?.[session.line].password) throw new Error('Set the line password before login.');
      admin()[session.line].login = true;
    } else if (/^logging synchronous$/i.test(cmd)) admin()[session.line].synchronous = true;
    else throw new Error('Use password, login, logging synchronous or exit.');
    return done();
  }
  if ((m = /^ip default-gateway (\S+)$/i.exec(cmd))) {
    numberOf(m[1]);
    cfg.gateway = m[1];
    return done();
  }
  if (/^no ip default-gateway$/i.test(cmd)) {
    delete cfg.gateway;
    return done();
  }
  if ((m = /^(no )?vlan (\d+)$/i.exec(cmd))) {
    const id = vlanId(m[2]);
    if (database(p, sw).mode === 'client' && id <= 1005)
      throw new Error('VTP client · change this VLAN on the server.');
    if (m[1]) {
      if (id === 1) throw new Error('VLAN 1 is reserved.');
      sw.vlans = sw.vlans.filter((v) => v.id !== id);
      clearTables(p);
      return done('', { mode: 'config' });
    }
    return done(ensureVlan(sw, id), { mode: 'vlan', vlan: id });
  }
  if (session.mode === 'vlan' && (m = /^name (.+)$/i.exec(cmd))) {
    const name = label.parse(m[1]);
    if (session.vlan === 1 || sw.vlans.some((v) => v.id !== session.vlan && v.name === name))
      throw new Error('Reserved VLAN or duplicate name.');
    sw.vlans.find((v) => v.id === session.vlan)!.name = name;
    return done();
  }
  if ((m = /^int(?:erface)? vlan ?(\d+)$/i.exec(cmd))) {
    const vlan = vlanId(m[1]);
    if (!cfg.svis.some((s) => s.vlan === vlan)) {
      if (cfg.svis.length >= 128) throw new Error('SVI limit reached.');
      cfg.svis.push({ vlan, ip: '', mask: '255.255.255.0', down: true });
    }
    return done('', { mode: 'svi', vlan });
  }
  if ((m = /^int(?:erface)? (range )?(.+)$/i.exec(cmd)))
    return done('', { mode: 'port', ports: portsOf(m[2], !!m[1]), range: !!m[1] });
  const shutdown = /^(no )?shut(?:down)?$/i.exec(cmd);
  if (session.mode === 'svi') {
    const s = cfg.svis.find((s) => s.vlan === session.vlan)!;
    if (shutdown) s.down = !shutdown[1];
    else if (/^no ip address$/i.test(cmd)) s.ip = '';
    else if ((m = /^ip add(?:ress)? (\S+) (\S+)$/i.exec(cmd))) {
      if (!validAddress(m[1], m[2])) throw new Error('Invalid host address or subnet mask.');
      s.ip = m[1];
      s.mask = m[2];
    } else throw new Error('Use ip address <address> <mask>, shutdown or no shutdown.');
    clearTables(p);
    return done();
  }
  if (session.mode === 'port') {
    const ports = session.ports.map((i) => cfg.ports[i]);
    let note = '';
    if (shutdown) {
      for (const i of session.ports) {
        const port = cfg.ports[i];
        if (port.down && shutdown[1]) {
          for (const row of p.runtime?.secure ?? []) if (row.device === sw.id && row.port === i) row.down = false;
        }
        port.down = !shutdown[1];
      }
    } else if ((m = /^(?:speed (10|100|auto)|no speed)$/i.exec(cmd))) {
      for (const port of ports) port.speed = m[1] === '10' ? 10 : m[1] === '100' ? 100 : undefined;
    } else if ((m = /^(?:duplex (full|half|auto)|no duplex)$/i.exec(cmd))) {
      const mode = m[1]?.toLowerCase();
      for (const port of ports) port.duplex = mode === 'full' || mode === 'half' ? mode : undefined;
    } else if (/^sw(?:itchport)? mo(?:de)? acc(?:ess)?$/i.test(cmd))
      ports.forEach((s) => {
        s.explicit = true;
        delete s.trunk;
      });
    else if ((p.exercise || !p.lesson) && /^sw(?:itchport)? mo(?:de)? tr(?:unk)?$/i.test(cmd))
      ports.forEach((s) => (s.trunk = true));
    else if ((p.exercise || !p.lesson) && (m = /^no switchport trunk native vlan(?: (\d+))?$/i.exec(cmd))) {
      if (m[1]) vlanId(m[1]);
      ports.forEach((s) => delete s.native);
    } else if ((p.exercise || !p.lesson) && (m = /^switchport trunk native vlan (\d+)$/i.exec(cmd))) {
      const v = vlanId(m[1]);
      ports.forEach((s) => (s.native = v));
    } else if ((p.exercise || !p.lesson) && (m = /^switchport trunk allowed vlan (all|\d+(?:,\d+)*)$/i.exec(cmd))) {
      const list = m[1].toLowerCase() === 'all' ? undefined : m[1].split(',').map(vlanId);
      if (list && list.length > 128) throw new Error('Choose up to 128 VLANs.');
      ports.forEach((s) => (s.allowed = list));
    } else if (/^no switchport access vlan$/i.test(cmd)) ports.forEach((s) => (s.vlan = 1));
    else if ((m = /^sw(?:itchport)? acc(?:ess)? vlan (\d+)$/i.exec(cmd))) {
      const id = vlanId(m[1]);
      note = database(p, sw).mode === 'client' && id <= 1005 ? '' : ensureVlan(sw, id);
      ports.forEach((s) => (s.vlan = id));
      if (session.range && ports.length > 1 && !p.evidence.ranges.includes(id) && p.evidence.ranges.length < 128)
        p.evidence.ranges.push(id);
    } else if ((m = /^desc(?:ription)? (.{1,96})$/i.exec(cmd))) {
      for (const s of ports) s.description = m[1];
      return done();
    } else if (/^no description$/i.test(cmd)) {
      ports.forEach((s) => (s.description = ''));
      return done();
    } else throw new Error('Unsupported port setting. Type ? for help.');
    clearTables(p);
    return done(note);
  }
  throw new Error('Unsupported command. Type ? for available commands.');
}
