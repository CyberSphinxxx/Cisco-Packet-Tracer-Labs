import { type Project, portName, macOf } from '../model';
import { type Session } from '../cli';
import { type Control } from './schema';
import { runtime, event, lab, type Node } from './shared';
import { connections } from './sessions';
import { timingTable } from './timers';
import { converge, lookup } from './routing';
import { canonical } from './links';
import { wifiTable } from './wireless';
import { management } from './services';
import { synchronize } from './clock';

export function configureExtra(
  d: Node,
  s: Session,
  cmd: string,
  c: Control,
  bind: (k: string, v: string) => void,
): Session | undefined {
  let m: RegExpExecArray | null;
  if (s.mode === 'line' && s.line === 'vty') {
    if ((m = /^(no )?access-class ([\w.-]+) in$/.exec(cmd))) c.accessClass = m[1] ? undefined : m[2];
    else if ((m = /^exec-timeout (\d+)(?: (\d+))?$/.exec(cmd))) c.idle = 60 * Number(m[1]) + Number(m[2] ?? 0);
    else if ((m = /^transport input (ssh|all|none|telnet)$/.exec(cmd))) {
      c.vty = m[1] as Control['vty'];
      bind('vty', m[1] === 'ssh' ? 'SSH' : m[1] === 'all' ? 'All' : 'Telnet');
      bind('transport', m[1] === 'ssh' ? 'SSH' : 'Telnet');
    } else if ((m = /^(no )?login local$/.exec(cmd))) {
      c.localLogin = !m[1];
      bind('login', m[1] ? 'None' : 'Local');
    } else return;
    return s;
  }
  if (s.mode === 'isakmp') {
    const policy = (c.ike ??= {});
    if ((m = /^encr(?:yption)? (aes(?: 128| 192| 256)?)$/.exec(cmd)))
      policy.encryption = m[1].replace(' ', '-').replace('aes-128', 'aes');
    else if ((m = /^group (2|5|14|19|20)$/.exec(cmd))) policy.group = +m[1];
    else if ((m = /^lifetime (\d+)$/.exec(cmd))) policy.lifetime = +m[1];
    else if ((m = /^hash (sha|sha256|sha384)$/.exec(cmd))) policy.hash = m[1];
    else if (cmd === 'authentication pre-share') policy.enabled = true;
    else throw new Error('Choose encryption, authentication, group, hash or lifetime.');
    return s;
  }
  if (s.mode === 'cryptomap') {
    const policy = (c.ike ??= {});
    if ((m = /^set peer ([\d.]+)$/.exec(cmd))) {
      policy.peer = m[1];
      if ((d.slot ?? d.id) === 3) bind('peer', m[1]);
    } else if ((m = /^set transform-set ([\w-]+)$/.exec(cmd))) policy.selected = m[1];
    else if ((m = /^match address ([\w-]+)$/.exec(cmd))) policy.list = m[1];
    else if ((m = /^set security-association lifetime seconds (\d+)$/.exec(cmd))) policy.espLifetime = +m[1];
    else if (cmd === 'no set security-association lifetime seconds') delete policy.espLifetime;
    else if ((m = /^set pfs(?: (group(?:2|5|14|19|20)))?$/.exec(cmd)))
      policy.pfs = (m[1] ?? 'group2') as typeof policy.pfs;
    else if (cmd === 'no set pfs') delete policy.pfs;
    else return;
    return s;
  }
  if (s.mode === 'routed' && (m = /^(no )?crypto map ([\w-]+)$/.exec(cmd))) {
    const policy = (c.ike ??= {});
    policy.enabled = !m[1];
    policy.binding = m[1] ? undefined : s.index;
    policy.attached = m[1] ? undefined : m[2];
    if ((d.slot ?? d.id) === 3) bind('binding', m[1] ? 'None' : 'Gi0/' + s.index);
    return s;
  }
  if (s.mode === 'process' && s.family === 'bgp' && (m = /^timers bgp (\d+) (\d+)$/.exec(cmd))) {
    if (+m[2] < 3 || +m[1] >= +m[2])
      throw new Error('Hold time must be at least 3 seconds and exceed the keepalive interval.');
    const proc = c.processes?.find((t) => t.family === 'bgp');
    if (proc) {
      proc.keepalive = +m[1];
      proc.hold = +m[2];
      return s;
    }
  }
  if (s.mode !== 'config') return;
  if ((m = /^(no )?snmp-server community (?:lab|public|training)(?: ro(?: ([\w-]+))?)?$/.exec(cmd))) {
    c.snmp = { ...c.snmp, on: !m[1], list: m[2] };
    bind(d.type === 'router' ? 'r' : 'sw', m[1] ? 'Off' : 'Read only');
    return s;
  }
  if ((m = /^snmp-server location ([\w .-]{1,80})$/.exec(cmd))) {
    (c.snmp ??= { on: false }).location = m[1];
    return s;
  }
  if ((m = /^(no )?ip domain[- ]lookup$/.exec(cmd))) {
    c.lookup = !m[1];
    return s;
  }
  if ((m = /^(no )?ip name-server ([\da-f.:]+)$/.exec(cmd))) {
    c.resolver = m[1] ? undefined : m[2];
    return s;
  }
  if ((m = /^(no )?ip host ([\w.-]+)(?: ([\da-f.:]+))?$/.exec(cmd))) {
    c.hosts = (c.hosts ?? []).filter((x) => x.name !== m![2]);
    if (!m[1]) c.hosts.push({ name: m[2], ip: canonical(m[3] ?? '') });
    return s;
  }
  if ((m = /^(no )?enable secret(?: (class|cisco123))?$/.exec(cmd)) && (m[1] || m[2])) {
    c.enableProfile = m[1] ? undefined : m[2] === 'class' ? 'console' : 'management';
    if (d.type === 'switch' && d.running.admin) d.running.admin.secret = !m[1];
    return s;
  }
  if ((m = /^(no )?ip ssh (time-out|authentication-retries)(?: (\d+))?$/.exec(cmd)) && (m[1] || m[3])) {
    const key = m[2] === 'time-out' ? 'sshTimeout' : 'sshRetries';
    c[key] = m[1] ? undefined : +m[3];
    return s;
  }
  if ((m = /^crypto key generate rsa(?: general-keys)?(?: modulus (512|1024|2048|4096))?$/.exec(cmd))) {
    if (!c.domain) throw new Error('Set ip domain-name first.');
    if (!m[1]) return { mode: 'modulus' };
    c.keySize = Number(m[1]);
    return s;
  }
  if (cmd === 'crypto key zeroize rsa') {
    c.keySize = 0;
    c.ssh = false;
    return s;
  }
  if ((m = /^line vty (?:0 (?:4|15)|5 15)$/.exec(cmd))) return { mode: 'line', line: 'vty' };
  if ((m = /^(no )?ip ssh version 2$/.exec(cmd))) {
    c.ssh = !m[1];
    bind('ssh', m[1] ? 'Disabled' : '2');
  } else if ((m = /^ip domain[- ]name ([\w.-]+)$/.exec(cmd))) c.domain = m[1];
  else if (
    (m =
      /^(no )?username ([\w.-]+)(?: privilege (\d+))?(?: (?:secret|password)(?: 0)? (cisco|class|training|adminpass123))?$/.exec(
        cmd,
      ))
  ) {
    const user = m[2];
    c.users = (c.users ?? []).filter((x) => x !== user);
    c.accounts = (c.accounts ?? []).filter((x) => x.user !== user);
    if (!m[1]) {
      c.users.push(user);
      const tokens = { cisco: 'console', class: 'enable', training: 'practice', adminpass123: 'management' } as const;
      c.accounts.push({ user, privilege: Number(m[3] ?? 1), challenge: tokens[m[4] as keyof typeof tokens] });
    }
    bind('local', c.users.length ? 'On' : 'Off');
  } else if ((m = /^(no )?ntp server ([\d.]+)(?: key (\d+))?$/.exec(cmd))) {
    c.ntp = m[1] ? undefined : m[2];
    bind('ntp', m[1] ? 'None' : 'NTP');
    if (m[3]) bind('key', m[3]);
  } else if ((m = /^(no )?logging (?:host )?([\d.]+)$/.exec(cmd))) {
    c.collector = m[1] ? undefined : m[2];
    bind('host', m[1] ? 'Local' : 'Remote');
  } else if (
    (m =
      /^logging trap (emergencies|alerts|critical|errors|warnings|notifications|informational|debugging|[0-7])$/.exec(
        cmd,
      ))
  ) {
    c.level =
      m[1].length === 1
        ? +m[1]
        : [
            'emergencies',
            'alerts',
            'critical',
            'errors',
            'warnings',
            'notifications',
            'informational',
            'debugging',
          ].indexOf(m[1]);
    bind('level', String(c.level));
  } else if ((m = /^(no )?radius-server host ([\d.]+)(?: auth-port 1812)?$/.exec(cmd))) {
    c.radius = m[1] ? undefined : m[2];
    bind('host', m[1] ? 'Unset' : m[2]);
    bind('radius', m[1] ? 'Unset' : m[2]);
  } else if ((m = /^(no )?aaa new-model$/.exec(cmd))) {
    c.authMethod = m[1] ? undefined : 'local';
  } else if ((m = /^aaa authentication login default (local|group radius(?: local)?)$/.exec(cmd))) {
    c.authMethod = m[1] === 'local' ? 'local' : m[1].endsWith(' local') ? 'radius-local' : 'radius';
    bind('method', c.authMethod === 'local' ? 'Local' : c.authMethod === 'radius' ? 'RADIUS' : 'RADIUS then local');
  } else if ((m = /^crypto isakmp policy (\d+)$/.exec(cmd))) {
    (c.ike ??= {}).policy = +m[1];
    return { mode: 'isakmp' };
  } else if (
    (m = /^crypto ipsec transform-set ([\w-]+) (esp-aes(?: 128| 192| 256)?)(?: (esp-sha(?:256)?-hmac))?$/.exec(cmd))
  ) {
    const policy = (c.ike ??= {});
    policy.name = m[1];
    policy.transform = (m[2] + '-' + (m[3] ?? 'none')).replaceAll(' ', '-');
  } else if ((m = /^crypto map ([\w-]+) \d+ ipsec-isakmp$/.exec(cmd))) {
    (c.ike ??= {}).map = m[1];
    return { mode: 'cryptomap' };
  } else if ((m = /^crypto isakmp key (lab|training|mismatch) address ([\d.]+)$/.exec(cmd))) {
    const policy = (c.ike ??= {});
    policy.profile = m[1];
    policy.peer = m[2];
    bind('profile', m[1] === 'mismatch' ? 'Different' : 'Matching');
  } else if ((m = /^(no )?crypto isakmp enable$/.exec(cmd))) (c.ike ??= {}).enabled = !m[1];
  else if (d.type === 'switch' && (m = /^spanning-tree mode (rapid-pvst|pvst)$/.exec(cmd)))
    (c.stp ??= {}).rapid = m[1] === 'rapid-pvst';
  else if (
    d.type === 'switch' &&
    (m = /^spanning-tree (?:vlan \d+ )?(hello-time|max-age|forward-time) (\d+)$/.exec(cmd))
  ) {
    const key = m[1] === 'hello-time' ? 'hello' : m[1] === 'max-age' ? 'max' : 'delay';
    (c.stp ??= {})[key] = +m[2];
  } else return;
  return s;
}
export function additionalShow(p: Project, d: Node, arg: string) {
  const c = d.running.control;
  if (arg === 'snmp')
    return (
      'SNMP agent · ' +
      (c?.snmp?.on ? 'read only' : c?.snmp ? 'disabled' : (lab(p).v[d.type === 'router' ? 'r' : 'sw'] ?? 'disabled')) +
      ' · ' +
      (c?.snmp?.location ?? 'location unset') +
      ' · ' +
      (p.runtime?.records.filter((t) => t.server === d.id && t.kind === 'snmp').length ?? 0) +
      ' reads'
    );
  if (arg === 'hosts') {
    const rows = [
      ...(c?.hosts ?? []).map((x) => x.name + ' ' + x.ip + ' · static'),
      ...(p.runtime?.dns ?? [])
        .filter((x) => x.client === d.id && x.expires > p.clock)
        .map((x) => x.name + ' ' + x.ip + ' · server #' + x.server),
    ];
    return ['Name server · ' + (c?.resolver ?? 'lab default'), ...rows].join('\n');
  }
  if (arg === 'timers' || arg === 'simulation') return timingTable(p, d.id);
  if (arg === 'users' || arg === 'ssh') return connections(p, d.id, 'SSH');
  if (arg === 'crypto isakmp policy') {
    const opt = c?.ike;
    return [
      'ISAKMP policy ' + (opt?.policy ?? 10),
      ' encryption ' + (opt?.encryption ?? 'aes').replace('-', ' '),
      ' hash ' + (opt?.hash ?? 'sha'),
      ' authentication pre-share',
      ' group ' + (opt?.group ?? 2),
      ' lifetime ' + (opt?.lifetime ?? 86400) + ' seconds',
    ].join('\n');
  }
  if (arg === 'crypto key mypubkey rsa')
    return c?.keySize
      ? 'Training host key · ' + c.keySize + ' bit profile · ' + d.running.name + '.' + c.domain
      : 'No configured host key.';
  if (arg === 'ip ssh') {
    const enabled = c?.keySize !== 0 && (c?.ssh ?? lab(p).v.ssh === '2');
    return [
      'SSH ' + (enabled ? 'Enabled - version 2.0' : 'Disabled - version 1.99'),
      'Authentication timeout: ' + (c?.sshTimeout ?? 120) + ' secs; Authentication retries: ' + (c?.sshRetries ?? 3),
      'Transport input ' + (c?.vty ?? lab(p).v.vty ?? 'unset'),
    ].join('\n');
  }
  if (arg === 'tcp brief' || arg === 'sessions') return connections(p, d.id);
  if (arg === 'wireless client summary' || arg === 'dot11 associations' || arg === 'ap summary') return wifiTable(p);
  if (arg === 'crypto map') {
    const m = c?.ike;
    if (!m?.map) return 'No explicit crypto map.';
    return [
      'Crypto map ' +
        m.map +
        ' · ' +
        (m.attached === m.map && m.binding !== undefined ? portName(d, m.binding) : 'unattached'),
      'Peer ' + (m.peer ?? 'unset'),
      'Transform-set ' + (m.selected ?? 'unset'),
      'Match address ' + (m.list ?? 'unset'),
    ].join('\n');
  }
  if (arg === 'ip dhcp pool')
    return (
      c?.pools
        ?.map(
          (t) =>
            t.name +
            ' · ' +
            (t.prefix ?? 'no network') +
            ' · gateway ' +
            (t.gateway ?? 'none') +
            ' · ' +
            (t.seconds ?? 3600) +
            ' s',
        )
        .join('\n') || 'No explicit pools.'
    );
  if (arg === 'ip dhcp server statistics')
    return (
      'Active bindings · ' + (p.runtime?.leases.filter((t) => t.server === d.id && t.expires > p.clock).length ?? 0)
    );
  if (arg === 'ephone registered' && lab(p).n === 65)
    throw new Error("Invalid input detected at '^' marker. Try show telephony-service.");
  if (arg === 'telephony-service' || arg === 'ephone registered')
    return (
      p.runtime?.phones
        .filter((t) => t.server === d.id && t.expires > p.clock)
        .map(
          (t) =>
            t.extension +
            ' · ' +
            macOf(t.device) +
            ' · ' +
            (t.peer ? (t.answered ? 'Connected' : 'Ringing') : 'Registered'),
        )
        .join('\n') || 'No registered phones.'
    );
  if (arg === 'aaa servers' || arg === 'radius statistics')
    return [
      'RADIUS · ' + (c?.radius ?? lab(p).v.host ?? 'none'),
      ...(p.runtime?.events ?? []).filter((t) => t.message.includes('RADIUS')).map((t) => t.message),
    ].join('\n');
  const which = /^(ip|ipv6) route ([\da-f.:]+)$/.exec(arg);
  if (which) {
    const ip = canonical(which[2]);
    const entry = lookup(converge(p, which[1] === 'ipv6'), d.id, ip);
    return entry
      ? 'Routing entry for ' +
          entry.prefix +
          ' · ' +
          entry.code +
          ' [' +
          entry.distance +
          '/' +
          entry.metric +
          '] via ' +
          (entry.via ?? 'direct')
      : 'Network not in table.';
  }
  if (arg === 'ip interface') {
    return (
      converge(p)
        .all.filter((a) => a.d === d)
        .map((a) => portName(d, a.port) + (a.vlan ? '.' + a.vlan : '') + ' · ' + a.ip + ' · ' + a.network + ' · up/up')
        .join('\n') || 'No active IP interfaces.'
    );
  }
}
export function privileged(p: Project, d: Node, cmd: string) {
  let m: RegExpExecArray | null;
  if (
    (m = /^clear (ip ospf process|ipv6 ospf process|ip eigrp neighbors|ipv6 eigrp neighbors|ip bgp \*)$/i.exec(cmd))
  ) {
    const kind = m[1].toLowerCase().split(' ')[1] + (m[1].startsWith('ipv6') ? '6' : '');
    const state = runtime(p);
    state.timers = state.timers.filter((t) => t.kind !== kind || (t.device !== d.id && t.peer !== d.id));
    event(p, d.id, 'Reset ' + kind);
    synchronize(p);
    return 'Neighbors reset.';
  }
  if ((m = /^clear host (\*|[\w.-]+)$/.exec(cmd))) {
    const s = runtime(p);
    s.dns = s.dns.filter((t) => t.client !== d.id || (m![1] !== '*' && t.name !== m![1]));
    return 'Host cache updated.';
  }
  if (/^clear (?:arp-cache|ip arp)$/i.test(cmd)) {
    p.arp = p.arp.filter((t) => t.device !== d.id);
    return 'ARP entries cleared.';
  }
  if (/^clear ipv6 neighbors$/i.test(cmd)) {
    const st = runtime(p);
    st.nd = st.nd.filter((t) => t.device !== d.id);
    return 'IPv6 neighbor entries cleared.';
  }
  if (/^clear (?:crypto (?:ipsec|isakmp) sa|crypto sa)$/i.test(cmd)) {
    const st = runtime(p);
    st.connections = st.connections.filter(
      (t) => !['IKE', 'IPsec'].includes(t.kind) || (t.from !== d.id && t.to !== d.id),
    );
    st.timers = st.timers.filter((x) => x.kind !== 'ike' || (x.device !== d.id && x.peer !== d.id));
    st.counters = st.counters.filter((x) => x.device !== d.id || !x.key.startsWith('IPsec'));
    return 'Security associations cleared.';
  }
  if (/^clear ip dhcp binding \*$/i.test(cmd)) {
    const st = runtime(p);
    st.leases = st.leases.filter((t) => t.server !== d.id);
    return 'Bindings cleared.';
  }
  if (/^clear (?:counters|access-list counters)$/i.test(cmd)) {
    const st = runtime(p);
    st.counters = st.counters.filter((t) => t.device !== d.id);
    return 'Counters cleared.';
  }
  if ((m = /^test (ntp|syslog|radius|snmp|capwap) (\S+)$/i.exec(cmd)))
    return management(p, d, m[2], m[1].toLowerCase() as Parameters<typeof management>[3]);
}
