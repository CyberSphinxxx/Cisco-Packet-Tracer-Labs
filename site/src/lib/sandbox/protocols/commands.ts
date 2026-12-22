import { describeVtp } from './vtp';
import { configureExtra, additionalShow } from './ios';
import {
  type Project,
  portName,
  portsOfDevice,
  clearTables,
  neighbor,
  getDevice,
  deviceName,
  up,
  macOf,
  validAddress,
} from '../model';
import { parseIpv4, maskToPrefix } from '../../tools/ipv4';
import { setParameter } from '../networks/parameters';
import { workshops } from '../workshops/catalog';
import { mappings } from '../networks/policy';
import { type Session } from '../cli';
import { controlField, type Control, type Filter, type Process, type Family, type InterfaceOptions } from './schema';
import { idOf, lab, prefixOf, cidr, type Node } from './shared';
import { converge, routeText, enabledPorts, type Protocols } from './routing';
import { bridgePriority, spanningTree, channel, bridgePort, snoopingEnabled } from './fabric';
import { processFor } from './profiles';

export const protocolHelp = [
  'show ip ospf neighbor',
  'show ip ospf database',
  'show ipv6 ospf neighbor',
  'show ip eigrp neighbors',
  'show ip eigrp topology',
  'show ip bgp summary',
  'show standby brief',
  'show spanning-tree',
  'show etherchannel summary',
  'show port-security interface FastEthernet0/1',
  'show ip nat translations',
  'show ip dhcp binding',
  'show ip dhcp snooping',
  'show ip arp inspection',
  'show access-lists',
  'show ipv6 route',
  'show interfaces tunnel0',
  'show logging',
  'show timers',
  'show sessions',
  'show ip ssh',
  'show crypto isakmp sa',
  'show crypto isakmp policy',
  'show crypto ipsec sa',
  'show wireless client summary',
  'show ntp status',
  'show snmp',
  'show protocols',
];
export function routesAndPeers(c: Protocols, d: Node) {
  const peers = c.adj.filter((a) => a.link.src.d === d);
  return [
    routeText(c, d),
    ...peers.map(
      (a) =>
        a.family.toUpperCase() +
        ' · ' +
        a.link.dst.ip +
        ' · ' +
        a.state +
        (a.reason ? ' · ' + a.reason : '') +
        (a.role ? ' / ' + a.role : '') +
        ' · ' +
        (a.link.tunnel ?? portName(d, a.link.src.port)),
    ),
  ].join('\n');
}
export function showProtocol(p: Project, d: Node, raw: string) {
  const arg = raw.toLowerCase().trim();
  const extra = additionalShow(p, d, arg);
  if (extra !== undefined) return extra;
  const six = arg.startsWith('ipv6');
  let m: RegExpExecArray | null;
  if ((m = /^(?:ip|ipv6) route(?: (ospf|eigrp|bgp|connected|static))?$/.exec(arg))) {
    const c = converge(p, six);
    if (m[1]) {
      const code: Record<string, string> = { ospf: 'O', eigrp: 'D', bgp: 'B', connected: 'C', static: 'S' };
      c.table.set(
        d.id,
        (c.table.get(d.id) ?? []).filter((r) => r.code.startsWith(code[m![1]])),
      );
    }
    return routeText(c, d);
  }
  if (/^(ip )?protocols$/.test(arg)) {
    const entries = (['ospf', 'ospf6', 'eigrp', 'eigrp6', 'bgp'] as const).flatMap((f) => {
      const proc = processFor(p, d, f);
      return proc
        ? [f.toUpperCase() + ' ' + proc.asn + ' · ID ' + proc.rid + ' · ' + (proc.shutdown ? 'stopped' : 'running')]
        : [];
    });
    return entries.join('\n') || 'No routing process configured.';
  }
  if (
    (m = /^(?:ip|ipv6) (ospf|eigrp|bgp)(?: (neighbors?|summary|topology|database|interface(?: brief)?|peers))?$/.exec(
      arg,
    ))
  ) {
    const c = converge(p, six),
      f = m[1] + (six ? '6' : '');
    const peers = c.adj.filter((a) => a.link.src.d === d && a.family === f);
    if (f.startsWith('ospf') && m[2]?.startsWith('neighbor')) {
      return [
        'Neighbor ID     Pri   State           Dead Time   Address         Interface',
        ...peers.map((a) => {
          const remote = enabledPorts(a.remote, a.link.dst);
          const seconds = Math.ceil((a.remaining ?? (remote.dead ?? 40) * 1000) / 1000);
          const dead = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
            .map((n) => String(n).padStart(2, '0'))
            .join(':');
          const name =
            a.link.tunnel ??
            portName(d, a.link.src.port).replace(/^Gi/, 'GigabitEthernet').replace(/^Fa/, 'FastEthernet');
          return (
            a.rid.padEnd(16) +
            String(remote.priority ?? 1).padStart(3) +
            '   ' +
            (a.state + '/' + (a.role ?? '-')).padEnd(16) +
            dead +
            '    ' +
            a.link.dst.ip.padEnd(16) +
            name +
            (a.reason ? ' · ' + a.reason : '')
          );
        }),
        ...(!peers.length ? ['No neighbors.'] : []),
      ].join('\n');
    }
    if (f.startsWith('ospf') && m[2] === 'database') {
      const lsas = c.database.get(d.id) ?? [];
      const nonLocal = (c.table.get(d.id) ?? []).filter((r) => r.family === f && r.code !== 'O');
      return (
        [
          ...lsas.flatMap((lsa) => [
            'Router LSA · area ' + lsa.area + ' · advertising router ' + lsa.rid,
            ...lsa.links.map((a) => '  neighbor ' + a.rid + ' · cost ' + a.cost),
            ...lsa.prefixes.map((t) => '  ' + t.network + ' · cost ' + t.cost),
          ]),
          ...nonLocal.map((t) => t.code + ' ' + t.prefix + ' via ' + t.via),
        ].join('\n') || 'No router advertisements.'
      );
    }
    if (f.startsWith('eigrp') && m[2] === 'topology') {
      const learned = c.learned.get(d.id)?.filter((a) => a.route.family === f) ?? [];
      return (
        learned
          .map(({ route: r, reported }) => {
            const best = c.table.get(d.id)?.find((t) => t.prefix === r.prefix);
            const successor = best?.family === f && best.via === r.via;
            const feasible = best?.family === f && reported < best.metric;
            return (
              r.prefix +
              ' via ' +
              r.via +
              ' (' +
              r.metric +
              '/' +
              reported +
              ') · ' +
              (successor ? 'successor' : feasible ? 'feasible successor' : 'alternate')
            );
          })
          .join('\n') || 'No prefixes received.'
      );
    }
    if (f === 'bgp' && !m[2]) {
      const learned = c.learned.get(d.id)?.filter((a) => a.route.family === f) ?? [];
      const local =
        processFor(p, d, 'bgp')?.networks?.filter((n) =>
          c.table.get(d.id)?.some((r) => r.prefix === n.prefix && r.family !== 'bgp'),
        ) ?? [];
      return [
        'Status · Network · Next hop · AS path',
        ...local.map((n) => '*> ' + n.prefix + ' 0.0.0.0 i'),
        ...learned.map(({ route: r }) => {
          const best = c.table.get(d.id)?.find((t) => t.prefix === r.prefix);
          return (
            (best?.family === f && best.via === r.via ? '*> ' : '*  ') +
            r.prefix +
            ' ' +
            r.via +
            ' ' +
            r.asPath?.join(' ') +
            ' i'
          );
        }),
      ].join('\n');
    }
    if (['topology', 'database'].includes(m[2])) {
      const rows = (c.table.get(d.id) ?? []).filter((r) => r.family === f || r.code === 'C');
      return (
        rows
          .map(
            (r) =>
              r.code +
              ' ' +
              r.prefix +
              ' [' +
              r.metric +
              '] ' +
              (r.via ?? 'local') +
              ' · ' +
              (r.asPath?.join(' ') ?? r.path.map((id) => deviceName(getDevice(p, id))).join(' → ')),
          )
          .join('\n') || 'No prefixes.'
      );
    }
    return [
      'Interface · Peer · Router ID · State · Parameters',
      ...peers.map((a) =>
        [
          a.link.tunnel ?? portName(d, a.link.src.port),
          a.link.dst.ip,
          a.rid,
          a.state +
            (a.role ? '/' + a.role : '') +
            (a.remaining === undefined ? '' : ' · hold ' + Math.ceil(a.remaining / 1000) + ' s'),
          a.reason || (f.startsWith('ospf') ? 'area ' + a.area + ' cost ' + a.cost : 'AS ' + a.remote.asn),
        ].join(' · '),
      ),
      ...(!peers.length ? ['No neighbors.'] : []),
    ].join('\n');
  }
  if (/^standby( brief)?$/.test(arg)) {
    return (
      converge(p)
        .all.filter((a) => a.d === d && a.group)
        .map(
          (a) =>
            portName(d, a.port) +
            ' Grp ' +
            a.group!.group +
            ' priority ' +
            a.group!.effective +
            ' ' +
            (a.virtual ? 'Active' : 'Standby') +
            ' ' +
            a.group!.ip +
            (arg === 'standby' ? ' · version ' + a.group!.version : ''),
        )
        .join('\n') || 'No active groups.'
    );
  }
  if (/^crypto (ipsec|isakmp) sa$/.test(arg)) {
    const overlay = converge(p).overlay.find((l) => l.src.d === d && l.tunnel === 'IPsec');
    const stats = p.runtime?.counters.filter((t) => t.device === d.id && t.key.startsWith('IPsec')) ?? [];
    const sa = p.runtime?.connections.find(
      (t) => t.kind === 'IPsec' && (t.from === d.id || t.to === d.id) && t.expires > p.clock,
    );
    const negotiation = p.runtime?.timers.find((t) => t.kind === 'ike' && (t.device === d.id || t.peer === d.id));
    const state = negotiation?.phase ?? sa?.state;
    if (lab(p).n === 76 && idOf(d) === 2 && !d.running.control?.ike)
      throw new Error("Invalid input detected at '^' marker.");
    if (arg === 'crypto isakmp sa') {
      const header = ['IPv4 Crypto ISAKMP SA', 'dst             src             state          conn-id slot status'];
      if (!overlay || !state) return [...header, 'No active security association.'].join('\n');
      const src = sa?.local ?? overlay.src.ip,
        dst = sa?.remote ?? overlay.dst.ip;
      return [
        ...header,
        dst.padEnd(16) + src.padEnd(16) + state.padEnd(16) + ' ' + (sa ? sa.from : 0) + '    0 ACTIVE',
        'IPv6 Crypto ISAKMP SA',
      ].join('\n');
    }
    if (!overlay || !sa || !stats.length) return 'No active security association.';
    const total = (name: string) => stats.find((t) => t.key === 'IPsec ' + name)?.hits ?? 0;
    const out = total('encapsulated'),
      incoming = total('decapsulated');
    return [
      'interface: ' + portName(d, overlay.src.port).replace(/^Gi/, 'GigabitEthernet'),
      '    current_peer ' + overlay.dst.ip + ' port 500',
      '    #pkts encaps: ' + out + ', #pkts encrypt: ' + out + ', #pkts digest: ' + out,
      '    #pkts decaps: ' + incoming + ', #pkts decrypt: ' + incoming + ', #pkts verify: ' + incoming,
      '    local crypto endpt.: ' + overlay.src.ip + ', remote crypto endpt.: ' + overlay.dst.ip,
      '    transform: ' + (d.running.control?.ike?.transform ?? 'esp-aes-esp-sha-hmac'),
      '    PFS (Y/N): ' + (d.running.control?.ike?.pfs ? 'Y, DH group: ' + d.running.control.ike.pfs : 'N'),
      sa.state + ' · ' + Math.ceil((sa.expires - p.clock) / 1000) + ' s',
      ...stats.map((t) => t.key + ' ' + t.hits),
    ].join('\n');
  }
  if (/^interfaces? tunnel\s*\d+$/.test(arg))
    return (
      converge(p)
        .overlay.filter((l) => l.src.d === d)
        .map((l) => l.tunnel + ' up · ' + l.src.ip + ' → ' + l.dst.ip)
        .join('\n') || 'No operational tunnel.'
    );
  if (d.type === 'switch') {
    if ((m = /^spanning-tree(?: vlan (\d+))?$/.exec(arg))) {
      return (
        d.vlans
          .filter((t) => !m![1] || t.id === +m![1])
          .map((t) => {
            const tree = spanningTree(p, t.id),
              id = tree.root.get(d.id)!;
            return [
              'VLAN ' +
                t.id +
                ' · Root ' +
                deviceName(getDevice(p, id)) +
                ' · Priority ' +
                bridgePriority(p, d, t.id) +
                ' · Root cost ' +
                tree.cost.get(d.id),
              ...tree.ports
                .filter((e) => e.device === d.id)
                .map((e) => portName(d, e.port) + ' ' + e.role + ' ' + (e.forward ? 'FWD' : 'BLK') + ' cost ' + e.cost),
            ].join('\n');
          })
          .join('\n') || 'No matching VLAN.'
      );
    }
    if (/^etherchannel( summary)?$|^lacp neighbors?$/.test(arg)) {
      return (
        d.running.ports
          .flatMap((_, port) => {
            const a = { device: d.id, port },
              b = neighbor(p, a);
            const g = b && channel(p, a, b);
            if (!bridgePort(p, d, port).group) return [];
            return [
              portName(d, port) +
                ' Po' +
                bridgePort(p, d, port).group +
                ' · ' +
                (g ? g.mode + ' ' + (g.reason || '(P) bundled') : 'down'),
            ];
          })
          .join('\n') || 'No groups.'
      );
    }
    if ((m = /^port-security int(?:erface)? (fa(?:stethernet)?|gi(?:gabitethernet)?)\s*0\/(\d+)$/.exec(arg))) {
      const index = portsOfDevice(d).findIndex((name) => name.toLowerCase() === m![1].slice(0, 2) + '0/' + m![2]);
      if (index < 0) throw new Error('Invalid input. Choose a switch interface.');
      const cfg = bridgePort(p, d, index);
      const entries = p.runtime?.secure.filter((row) => row.device === d.id && row.port === index) ?? [];
      const violations = p.runtime?.counters.find(
        (row) => row.device === d.id && row.key === 'Port security ' + (index + 1),
      );
      const mode = cfg.violation ?? 'shutdown';
      const status = entries.some((row) => row.down)
        ? 'Secure-shutdown'
        : cfg.secure && up(p, { device: d.id, port: index })
          ? 'Secure-up'
          : 'Secure-down';
      return [
        'Port Security              : ' + (cfg.secure ? 'Enabled' : 'Disabled'),
        'Port Status                : ' + status,
        'Violation Mode             : ' + mode[0].toUpperCase() + mode.slice(1),
        'Maximum MAC Addresses      : ' + (cfg.limit ?? 1),
        'Total MAC Addresses        : ' + entries.length,
        'Sticky MAC Addresses       : ' + (cfg.sticky ? entries.length : 0),
        'Security Violation Count   : ' + (violations?.hits ?? 0),
      ].join('\n');
    }
    if (arg === 'port-security address')
      return [
        'Vlan    Mac Address       Type                Ports',
        ...(p.runtime?.secure ?? [])
          .filter((row) => row.device === d.id)
          .map(
            (row) =>
              String(d.running.ports[row.port].vlan).padEnd(8) +
              macOf(row.client).padEnd(18) +
              (bridgePort(p, d, row.port).sticky ? 'SecureSticky' : 'SecureDynamic').padEnd(20) +
              portName(d, row.port),
          ),
      ].join('\n');
    if (arg === 'port-security')
      return (
        p.runtime?.secure
          .filter((a) => a.device === d.id)
          .map((a) => portName(d, a.port) + ' · ' + (a.down ? 'err-disabled' : 'secure-up') + ' · client #' + a.client)
          .join('\n') || 'No secured addresses.'
      );
    if (arg === 'vtp status') return describeVtp(p, d);
  }
  if (arg === 'nat' && d.role === 'Firewall') {
    const { v } = lab(p);
    return [
      'Auto NAT Policies (Section 2)',
      ...mappings(p, d).map((t, i) => i + 1 + ' (dmz) to (outside) source static ' + t.inside + ' ' + t.public),
      ...(v.nat === 'On' ? ['(inside) to (outside) source dynamic INSIDE_NET interface'] : []),
    ].join('\n');
  }
  if (/^ip nat (translations|statistics)/.test(arg) || (arg === 'xlate' && d.role === 'Firewall')) {
    const entries = (p.runtime?.nat ?? []).filter((t) => t.router === d.id && t.expires > p.clock);
    return [
      'Protocol · Inside local · Inside global · Outside',
      ...mappings(p, d).map(
        (t) => 'static ' + t.inside + ':' + (t.localPort ?? '*') + ' → ' + t.public + ':' + (t.globalPort ?? '*'),
      ),
      ...entries.map(
        (t) =>
          t.protocol +
          ' ' +
          t.inside +
          ':' +
          t.port +
          ' → ' +
          t.public +
          ':' +
          t.external +
          ' · ' +
          t.remote +
          ':' +
          t.service,
      ),
    ].join('\n');
  }
  if (/^(ip )?access-lists?/.test(arg))
    return (
      [
        ...(d.running.control?.filters ?? []).map((f, i) =>
          [i + 1, f.name, f.action, f.protocol, f.src ?? 'any', f.dst ?? 'any', f.port ?? ''].join(' '),
        ),
        ...(p.runtime?.counters ?? []).filter((t) => t.device === d.id).map((t) => t.key + ' · ' + t.hits + ' matches'),
      ].join('\n') || 'No explicit entries or hits.'
    );
  if (d.type === 'switch' && /^(ip dhcp snooping|ip arp inspection)( interfaces)?$/.test(arg)) {
    const { n, v } = lab(p),
      c = d.running.control;
    const arp = arg.startsWith('ip arp'),
      vlans = arp
        ? (c?.inspectionVlans ?? (v.dai === 'On' ? [10] : []))
        : (c?.snoopingVlans ?? (n === 38 || n === 39 ? [10] : []));
    const enabled = snoopingEnabled(p, d);
    const validation = c?.validation ?? (n === 39 && v.dai === 'On' ? ['src-mac', 'dst-mac', 'ip'] : []);
    const flag = (on: boolean) => (on ? 'Enabled' : 'Disabled');
    const lines = arp
      ? [
          'Source Mac Validation      : ' + flag(validation.includes('src-mac')),
          'Destination Mac Validation : ' + flag(validation.includes('dst-mac')),
          'IP Address Validation      : ' + flag(validation.includes('ip')),
          ' Vlan     Configuration    Operation',
          ...vlans.map(
            (vlan) =>
              String(vlan).padStart(5) +
              '     Enabled          ' +
              (d.vlans.some((t) => t.id === vlan) ? 'Active' : 'Inactive'),
          ),
        ]
      : [
          'Switch DHCP snooping is ' + flag(enabled).toLowerCase(),
          'DHCP snooping is configured on following VLANs:',
          vlans.join(',') || 'none',
          'Insertion of option 82 is ' + flag(c?.option82 ?? v.opt !== 'Omit').toLowerCase(),
        ];
    const rows = d.running.ports.flatMap((_, index) => {
      const cfg = bridgePort(p, d, index),
        trusted = arp ? cfg.inspectTrust : cfg.trust;
      if (!trusted && !cfg.rate && !neighbor(p, { device: d.id, port: index })) return [];
      return [
        portName(d, index).replace(/^Fa/, 'FastEthernet').replace(/^Gi/, 'GigabitEthernet').padEnd(27) +
          (trusted ? 'yes' : 'no').padEnd(12) +
          (cfg.rate ?? 'unlimited'),
      ];
    });
    return [...lines, 'Interface            Trusted     Rate limit (pps)', ...rows].join('\n');
  }
  if (arg === 'ip arp inspection statistics' || arg === 'ip dhcp snooping statistics')
    return (
      p.runtime?.counters
        .filter((t) => t.device === d.id && /ARP|DHCP/.test(t.key))
        .map((t) => t.key + ' · ' + t.hits)
        .join('\n') || 'No drops.'
    );
  if (/^ip(v6)? dhcp (snooping )?bindings?$/.test(arg))
    return (
      (p.runtime?.leases ?? [])
        .filter((t) => t.expires > p.clock && (t.server === d.id || d.type === 'switch'))
        .map((t) => t.ip + ' · client #' + t.client + ' · expires in ' + Math.ceil((t.expires - p.clock) / 1000) + ' s')
        .join('\n') || 'No active leases.'
    );
  if (arg === 'ipv6 neighbors')
    return (
      p.runtime?.nd
        .filter((t) => t.device === d.id && t.expires > p.clock)
        .map((t) => t.ip + ' · ' + portName(d, t.port) + ' · #' + t.peer + ' REACH')
        .join('\n') || 'No IPv6 neighbors.'
    );
  if (/^policy-map type inspect|^conn/.test(arg))
    return (
      p.runtime?.sessions
        .filter((t) => t.router === d.id && t.expires > p.clock)
        .map(
          (t) =>
            t.protocol +
            ' ' +
            t.inside +
            ':' +
            t.port +
            ' → ' +
            t.remote +
            ':' +
            t.service +
            ' · ' +
            Math.ceil((t.expires - p.clock) / 1000) +
            ' s',
        )
        .join('\n') || 'No active sessions.'
    );
  if (/^(clock|ntp associations|ntp status)$/.test(arg)) {
    const sync = p.runtime?.records
      .slice()
      .reverse()
      .find(
        (t) =>
          t.from === d.id &&
          t.kind === 'ntp' &&
          p.clock - t.at < 256000 &&
          (!d.running.control?.ntp || p.runtime?.sync.find((a) => a.device === d.id)?.ip === d.running.control.ntp),
      );
    const poll = p.runtime?.sync.find((t) => t.device === d.id && t.ip === d.running.control?.ntp);
    if (poll) {
      const now = new Date((poll.success ? 43200000 : 0) + p.clock).toISOString().slice(11, 23);
      return poll.success
        ? now + ' · synchronized to ' + poll.ip + ' · last update ' + Math.floor((p.clock - poll.at) / 1000) + ' s ago'
        : '*' + now + ' · unsynchronized · ' + poll.ip + ' unreachable';
    }
    const now = new Date((sync ? 43200000 : 0) + p.clock);
    const value = now.toISOString().slice(11, 23);
    return sync
      ? value +
          ' · synchronized to #' +
          sync.server +
          ' · last update ' +
          Math.floor((p.clock - sync.at) / 1000) +
          ' s ago'
      : '*' + value + ' · unsynchronized';
  }
  if (arg === 'logging')
    return (
      p.runtime?.events
        .filter((t) => t.device === d.id)
        .map((t) => t.at + ' ms · ' + t.message)
        .join('\n') || 'No events.'
    );
}
const title = (f: Family) => (f.endsWith('6') ? 'ipv6 ' : '') + 'router ' + f.replace('6', '');
export function controlLines(cfg?: Control) {
  if (!cfg) return [];
  const lines: string[] = [];
  if (cfg.vtp?.domain) lines.push('vtp domain ' + cfg.vtp.domain);
  if (cfg.vtp?.mode) lines.push('vtp mode ' + cfg.vtp.mode);
  if (cfg.resolver) lines.push('ip name-server ' + cfg.resolver);
  if (cfg.snooping !== undefined) lines.push((cfg.snooping ? '' : 'no ') + 'ip dhcp snooping');
  if (cfg.option82 !== undefined) lines.push((cfg.option82 ? '' : 'no ') + 'ip dhcp snooping information option');
  if (cfg.snoopingVlans?.length) lines.push('ip dhcp snooping vlan ' + cfg.snoopingVlans.join(','));
  if (cfg.inspectionVlans?.length) lines.push('ip arp inspection vlan ' + cfg.inspectionVlans.join(','));
  if (cfg.validation?.length) lines.push('ip arp inspection validate ' + cfg.validation.join(' '));
  if (cfg.lookup === false) lines.push('no ip domain-lookup');
  for (const h of cfg.hosts ?? []) lines.push('ip host ' + h.name + ' ' + h.ip);
  if (cfg.domain) lines.push('ip domain-name ' + cfg.domain);
  if (cfg.enableProfile) lines.push('enable secret [protected · simulation]');
  for (const u of cfg.users ?? []) {
    const a = cfg.accounts?.find((x) => x.user === u);
    lines.push(
      'username ' +
        u +
        (a && a.privilege !== 1 ? ' privilege ' + a.privilege : '') +
        (a?.challenge ? ' secret [protected · simulation]' : ''),
    );
  }
  if (cfg.sshTimeout !== undefined) lines.push('ip ssh time-out ' + cfg.sshTimeout);
  if (cfg.sshRetries !== undefined) lines.push('ip ssh authentication-retries ' + cfg.sshRetries);
  if (cfg.ssh !== undefined) lines.push((cfg.ssh ? '' : 'no ') + 'ip ssh version 2');
  if (cfg.keySize) lines.push('! training host key · ' + cfg.keySize + ' bit profile');
  if (cfg.accessClass || cfg.idle !== undefined)
    lines.push(
      'line vty 0 4',
      ...(cfg.accessClass ? [' access-class ' + cfg.accessClass + ' in'] : []),
      ...(cfg.idle !== undefined ? [' exec-timeout ' + Math.floor(cfg.idle / 60) + ' ' + (cfg.idle % 60)] : []),
      ' exit',
    );
  if (cfg.vty || cfg.localLogin)
    lines.push(
      'line vty 0 4',
      ...(cfg.vty ? [' transport input ' + cfg.vty] : []),
      ...(cfg.localLogin ? [' login local'] : []),
      ' exit',
    );
  if (cfg.radius) lines.push('radius-server host ' + cfg.radius);
  if (cfg.authMethod)
    lines.push(
      'aaa new-model',
      'aaa authentication login default ' +
        (cfg.authMethod === 'local' ? 'local' : cfg.authMethod === 'radius' ? 'group radius' : 'group radius local'),
    );
  if (cfg.snmp?.on) lines.push('snmp-server community [training] RO' + (cfg.snmp.list ? ' ' + cfg.snmp.list : ''));
  if (cfg.snmp?.location) lines.push('snmp-server location ' + cfg.snmp.location);
  if (cfg.ntp) lines.push('ntp server ' + cfg.ntp);
  if (cfg.collector) lines.push('logging host ' + cfg.collector);
  if (cfg.level !== undefined) lines.push('logging trap ' + cfg.level);
  if (cfg.ike) {
    const x = cfg.ike;
    lines.push(
      'crypto isakmp policy ' + (x.policy ?? 10),
      ' encryption ' + (x.encryption ?? 'aes').replace('-', ' '),
      ' authentication pre-share',
      ' group ' + (x.group ?? 2),
      ' hash ' + (x.hash ?? 'sha'),
      ' lifetime ' + (x.lifetime ?? 86400),
      ' exit',
    );
    if (x.peer) lines.push('! peer ' + x.peer + ' · training key omitted');
    if (x.name && x.transform)
      lines.push(
        'crypto ipsec transform-set ' +
          x.name +
          ' ' +
          x.transform
            .replace(/-esp-/g, ' esp-')
            .replace(/aes-(128|192|256)/, 'aes $1')
            .replace(/-none$/, ''),
      );
    if (x.map)
      lines.push(
        'crypto map ' + x.map + ' 10 ipsec-isakmp',
        ...(x.peer ? [' set peer ' + x.peer] : []),
        ...(x.selected ? [' set transform-set ' + x.selected] : []),
        ...(x.pfs ? [' set pfs ' + x.pfs] : []),
        ...(x.espLifetime ? [' set security-association lifetime seconds ' + x.espLifetime] : []),
        ...(x.list ? [' match address ' + x.list] : []),
        ' exit',
      );
    if (x.binding !== undefined && x.attached)
      lines.push('interface GigabitEthernet0/' + x.binding, ' crypto map ' + x.attached, ' exit');
    if (x.enabled === false) lines.push('no crypto isakmp enable');
  }
  if (cfg.stp?.rapid !== undefined) lines.push('spanning-tree mode ' + (cfg.stp.rapid ? 'rapid-pvst' : 'pvst'));
  for (const [k, v] of Object.entries(cfg.stp ?? {}))
    if (k !== 'rapid')
      lines.push(
        'spanning-tree ' + (k === 'hello' ? 'hello-time' : k === 'max' ? 'max-age' : 'forward-time') + ' ' + v,
      );
  for (const x of cfg.exclusions ?? []) lines.push('ip dhcp excluded-address ' + x.start + ' ' + x.end);
  for (const x of cfg.pools ?? []) {
    lines.push('ip dhcp pool ' + x.name);
    if (x.prefix) lines.push(' network ' + x.prefix);
    if (x.gateway) lines.push(' default-router ' + x.gateway);
    if (x.dns) lines.push(' dns-server ' + x.dns);
    if (x.controller) lines.push(' option 43 ip ' + x.controller);
    if (x.seconds)
      lines.push(
        ' lease ' +
          Math.floor(x.seconds / 86400) +
          ' ' +
          (Math.floor(x.seconds / 3600) % 24) +
          ' ' +
          (Math.floor(x.seconds / 60) % 60),
      );
    lines.push(' exit');
  }
  if (cfg.ipv6 !== undefined) lines.push((cfg.ipv6 ? '' : 'no ') + 'ipv6 unicast-routing');
  for (const c of cfg.processes ?? []) {
    lines.push(title(c.family) + ' ' + (c.asn ?? 1));
    if (c.keepalive && c.hold) lines.push(' timers bgp ' + c.keepalive + ' ' + c.hold);
    if (c.passive) lines.push(' passive-interface default');
    if (c.originate) lines.push(' default-information originate');
    for (const f of c.redistribute ?? []) lines.push(' redistribute ' + f);
    if (c.rid) lines.push(' router-id ' + c.rid);
    if (c.shutdown) lines.push(' shutdown');
    for (const n of c.networks ?? [])
      lines.push(' network ' + n.prefix + (c.family.startsWith('ospf') ? ' area ' + n.area : ''));
    for (const peer of c.peers ?? []) lines.push(' neighbor ' + peer.ip + ' remote-as ' + peer.asn);
    for (const a of c.interfaces ?? [])
      lines.push(
        ' ! port ' +
          a.index +
          ' ' +
          Object.entries(a)
            .filter(([k]) => k !== 'index')
            .map(([k, v]) => k + ' ' + v)
            .join(' '),
      );
    lines.push(' exit');
  }
  for (const r of cfg.routes6 ?? []) lines.push('ipv6 route ' + r.prefix + ' ' + r.via + ' ' + r.distance);
  for (const r of cfg.filters ?? [])
    lines.push(
      'access-list ' +
        r.name +
        ' ' +
        r.action +
        ' ' +
        r.protocol +
        ' ' +
        (r.src ?? 'any') +
        ' ' +
        (r.dst ?? 'any') +
        (r.port ? ' eq ' + r.port : ''),
    );
  for (const r of cfg.priorities ?? []) lines.push('spanning-tree vlan ' + r.vlan + ' priority ' + r.priority);
  for (const g of cfg.groups ?? [])
    lines.push('! port ' + g.index + ' standby ' + g.group + ' ' + (g.vip ?? '') + ' priority ' + (g.priority ?? 100));
  return lines;
}
function network(ip: string, mask?: string, wild = true) {
  if (ip.includes('/')) return cidr(ip);
  if (!mask) return prefixOf(ip, 32);
  const b = parseIpv4(mask);
  if (!b.ok) throw new Error('Invalid mask.');
  const len = maskToPrefix(wild ? 0xffffffffn ^ b.data : b.data);
  if (!len.ok) throw new Error('Use a contiguous mask.');
  return prefixOf(ip, len.data);
}
const services: Record<string, number> = {
  www: 80,
  http: 80,
  https: 443,
  domain: 53,
  ssh: 22,
  telnet: 23,
  smtp: 25,
  pop3: 110,
  ftp: 21,
  ntp: 123,
};
function filterRule(name: string, raw: string): Filter {
  const tokens = raw.toLowerCase().split(' ');
  const action = tokens.shift() as Filter['action'];
  const extended = ['tcp', 'udp', 'ip', 'icmp', 'ipv6'].includes(tokens[0]);
  const protocol = extended ? (tokens.shift() as Filter['protocol']) : 'ip';
  const endpoint = () => {
    const ip = tokens.shift();
    if (!ip || ip === 'any') return;
    if (ip === 'host') return network(tokens.shift() ?? '');
    return network(ip, ip.includes('/') ? undefined : tokens.shift());
  };
  const src = endpoint(),
    dst = endpoint();
  let port: number | undefined;
  if (tokens[0] === 'eq') {
    tokens.shift();
    const service = tokens.shift()!;
    port = services[service] ?? Number(service);
  }
  if (tokens.length) throw new Error('Use an optional destination eq port.');
  return { name, action, protocol, src, dst, port };
}
function processAt(c: Control, family: Family): Process {
  const all = (c.processes ??= []);
  let proc = all.find((a) => a.family === family);
  if (!proc) {
    proc = { family };
    all.push(proc);
  }
  return proc;
}
function iface(proc: Process, index: number): InterfaceOptions {
  const ports = (proc.interfaces ??= []);
  let a = ports.find((i) => i.index === index);
  if (!a) {
    a = { index };
    ports.push(a);
  }
  return a;
}
export function configureProtocol(p: Project, d: Node, s: Session, line: string): Session | undefined {
  const cmd = line.toLowerCase(),
    c: Control = structuredClone(d.running.control ?? {});
  const { n, v } = lab(p),
    i = idOf(d);
  let m: RegExpExecArray | null;
  const changes = new Map<string, string>();
  function bind(k: string, value: string) {
    if (p.exercise && workshops.get(p.exercise.lesson)?.fields[k]?.options.includes(value)) changes.set(k, value);
  }
  const finish = (next = s) => {
    const result = controlField.safeParse(c);
    if (!result.success) throw new Error('Check the protocol settings, address, range or table limit.');
    for (const [key, value] of changes) setParameter(p, key, value);
    if (p.runtime && JSON.stringify(d.running.control?.ike) !== JSON.stringify(result.data?.ike)) {
      p.runtime.connections = p.runtime.connections.filter(
        (t) => !['IKE', 'IPsec'].includes(t.kind) || (t.from !== d.id && t.to !== d.id),
      );
      p.runtime.timers = p.runtime.timers.filter((t) => t.kind !== 'ike' || (t.device !== d.id && t.peer !== d.id));
    }
    if (p.runtime && (result.data?.keySize === 0 || result.data?.ssh === false)) {
      p.runtime.connections = p.runtime.connections.filter(
        (t) => t.to !== d.id || !['SSH', 'SSH-AUTH'].includes(t.kind),
      );
    }
    d.running.control = result.data;
    clearTables(p);
    return next;
  };
  if (s.mode === 'config' && d.type === 'switch') {
    if ((m = /^(no )?ip dhcp snooping$/.exec(cmd))) {
      c.snooping = !m[1];
      if (n === 38 && !m[1]) bind('edge', 'Off');
      return finish();
    }
    if ((m = /^(no )?ip dhcp snooping information option$/.exec(cmd))) {
      c.option82 = !m[1];
      bind('opt', m[1] ? 'Omit' : 'Insert');
      return finish();
    }
    if ((m = /^(no )?ip (dhcp snooping|arp inspection) vlan ([\d,-]+)$/.exec(cmd))) {
      const arp = m[2] === 'arp inspection',
        key = arp ? 'inspectionVlans' : 'snoopingVlans';
      const list = new Set(c[key] ?? (arp ? (v.dai === 'On' ? [10] : []) : n === 38 || n === 39 ? [10] : []));
      for (const range of m[3].split(',')) {
        if (!/^\d+(?:-\d+)?$/.test(range)) throw new Error('Invalid VLAN list.');
        const [start, end = start] = range.split('-').map(Number);
        if (start < 1 || end > 4094 || end < start) throw new Error('Invalid VLAN range.');
        for (let id = start; id <= end; id++)
          if (m[1]) list.delete(id);
          else list.add(id);
      }
      c[key] = [...list].sort((a, b) => a - b);
      if (arp) bind('dai', list.has(10) ? 'On' : 'Off');
      return finish();
    }
    if ((m = /^(no )?ip arp inspection validate((?: (?:src-mac|dst-mac|ip)){1,3})$/.exec(cmd))) {
      const options = m[2].trim().split(' ') as NonNullable<Control['validation']>;
      c.validation = m[1] ? (c.validation ?? []).filter((t) => !options.includes(t)) : [...new Set(options)];
      return finish();
    }
    if ((m = /^vtp domain ([\w.-]{1,32})$/i.exec(line))) {
      (c.vtp ??= {}).domain = m[1];
      if (n === 80 && i === 3) {
        bind('domain', m[1]);
        bind('rev', '0');
      }
      return finish();
    }
    if ((m = /^vtp mode (client|server|transparent|off)$/.exec(cmd))) {
      (c.vtp ??= {}).mode = m[1] as NonNullable<Control['vtp']>['mode'];
      if (n === 80 && i === 3) bind('mode', m[1] === 'client' ? 'Client' : 'Transparent');
      if (n === 80 && i === 2) bind('middle', m[1] === 'off' ? 'Filter' : 'Forward');
      return finish();
    }
  }
  const extra = configureExtra(d, s, cmd, c, bind);
  if (extra) return finish(extra);
  if ((m = /^(no )?ip dhcp pool ([\w-]+)$/.exec(cmd))) {
    if (m[1]) {
      c.pools = c.pools?.filter((t) => t.name !== m![2]);
      return finish({ mode: 'config' });
    }
    if (!c.pools?.some((t) => t.name === m![2])) (c.pools ??= []).push({ name: m[2] });
    return finish({ mode: 'pool', name: m[2] });
  }
  if (s.mode === 'pool') {
    const pool = c.pools?.find((t) => t.name === s.name);
    if (!pool) throw new Error('Choose a DHCP pool.');
    if ((m = /^network (\S+)(?: (\S+))?$/.exec(cmd))) pool.prefix = network(m[1], m[2], false);
    else if ((m = /^(?:option 43 ip ([\d.]+)|no option 43)$/.exec(cmd))) {
      pool.controller = m[1] || undefined;
      if (n === 66 && i === 1 && s.name === 'capwap_mgmt') bind('option', m[1] === '192.168.100.5' ? m[1] : 'None');
    } else if ((m = /^(default-router|dns-server) ([\d.]+)$/.exec(cmd)))
      pool[m[1] === 'default-router' ? 'gateway' : 'dns'] = m[2];
    else if ((m = /^lease (\d+)(?: (\d+)(?: (\d+))?)?$/.exec(cmd)))
      pool.seconds = +m[1] * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60;
    else throw new Error('Use network, default-router, dns-server, option 43 ip, lease or exit.');
    return finish();
  }
  if ((!p.exercise || c.pools?.length) && (m = /^(no )?ip dhcp excluded-address ([\d.]+)(?: ([\d.]+))?$/.exec(cmd))) {
    c.exclusions = (c.exclusions ?? []).filter((x) => x.start !== m![2]);
    if (!m[1]) c.exclusions.push({ start: m[2], end: m[3] ?? m[2] });
    return finish();
  }
  if ((m = /^(no )?(ipv6 )?router (ospf|eigrp|bgp) (\d+)$/.exec(cmd))) {
    const family = (m[3] + (m[2] ? '6' : '')) as Family,
      proc = processAt(c, family);
    proc.asn = +m[4];
    proc.shutdown = !!m[1];
    if (family === 'eigrp' && i === 3) bind('as', m[4]);
    return finish(m[1] ? { mode: 'config' } : { mode: 'process', family });
  }
  if ((m = /^(no )?ipv6 unicast-routing$/.exec(cmd))) {
    c.ipv6 = !m[1];
    bind(n === 93 ? 'forward' : [26, 33, 91].includes(n) ? 'ra' : n === 100 ? 'routing' : 'v6', m[1] ? 'Off' : 'On');
    return finish();
  }
  if ((m = /^(no )?ipv6 route (\S+) (\S+)(?: (\d+))?$/.exec(cmd))) {
    const prefix = cidr(m[2]),
      via = m[3];
    if (!prefix.includes(':') || !via.includes(':')) throw new Error('Use IPv6 addresses.');
    c.routes6 = (c.routes6 ?? []).filter((r) => r.prefix !== prefix || r.via !== via);
    if (!m[1]) c.routes6.push({ prefix, via, distance: +(m[4] ?? 1) });
    if (n === 1 || n === 54) bind(prefix.includes(n === 1 ? 'cafe' : '20::') ? 'x' : 'y', m[1] ? 'None' : via);
    if (n === 27 && i !== 2) bind(i === 1 ? 'a' : 'b', m[1] ? 'None' : via);
    return finish();
  }
  if (s.mode === 'process') {
    const proc = processAt(c, s.family);
    if ((m = /^(?:(?:eigrp|bgp) )?router-id (\S+)$/.exec(cmd))) {
      if (!parseIpv4(m[1]).ok) throw new Error('Use a dotted router ID.');
      proc.rid = m[1];
      if (n === 71) bind('rid', m[1]);
      if (n === 34) bind('rid', m[1] === '2.2.2.2' ? 'Duplicate' : 'Unique');
    } else if ((m = /^(no )?network (\S+)(?: (?:mask )?([\d.]+))?(?: area (\d+))?$/.exec(cmd))) {
      const prefix = network(m[2], m[3], s.family !== 'bgp');
      proc.networks = (proc.networks ?? []).filter((r) => r.prefix !== prefix);
      if (!m[1]) proc.networks.push({ prefix, area: +(m[4] ?? 0) });
      if (s.family === 'bgp') bind('network', m[1] ? 'None' : prefix);
      else if (d.type === 'router') {
        for (const [index, port] of d.running.ports.entries()) {
          const ip = s.family.endsWith('6') ? port.v6 : port.ip;
          if (!ip) continue;
          const b = +prefix.split('/')[1];
          if (ip.includes(':') !== prefix.includes(':') || prefixOf(ip, b) !== prefix) continue;
          const a = iface(proc, index);
          a.enabled = !m[1];
          a.area = +(m[4] ?? 0);
          if (['1', '0', '2'].includes(v.area) && m[4] && [11, 30, 31, 34, 61, 69, 98].includes(n) && +b >= 30)
            bind('area', m[4]);
          if (+b <= 28 && v.lan) bind('lan', m[1] ? 'None' : a.passive ? 'Passive' : 'Active');
        }
      }
    } else if ((m = /^(no )?passive-interface (.+)$/.exec(cmd))) {
      if (m[2] === 'default') proc.passive = !m[1];
      else {
        const port = m[2].replace('gigabitethernet', 'gi').replace(' ', '');
        const index = portsOfDevice(d).findIndex(
          (x) => x.toLowerCase() === port || x.toLowerCase().replace('0/0/', '0/') === port,
        );
        if (index < 0) throw new Error('Unknown interface.');
        iface(proc, index).passive = !m[1];
        const value = m[1] ? 'Active' : 'Passive';
        if (n === 101) bind('peer', value);
        else if (n === 70 || n === 72) bind('passive', value);
        else if (d.type === 'router' && d.running.ports[index].mask === '255.255.255.0') bind('lan', value);
        else bind('transit', value);
      }
    } else if ((m = /^(no )?neighbor (\S+) remote-as (\d+)$/.exec(cmd))) {
      proc.peers = (proc.peers ?? []).filter((a) => a.ip !== m![2]);
      if (!m[1]) proc.peers.push({ ip: m[2], asn: +m[3] });
      if (n === 77 && i === 1) bind('remote', m[3]);
    } else if ((m = /^(no )?(shutdown|auto-summary|default-information originate)$/.exec(cmd))) {
      const on = !m[1];
      if (m[2] === 'shutdown') {
        proc.shutdown = on;
        bind('process', cmd);
      } else if (m[2] === 'auto-summary') {
        proc.auto = on;
        bind('auto', on ? 'On' : 'Off');
      } else {
        proc.originate = on;
        bind('orig', on ? 'On' : 'Off');
      }
    } else if ((m = /^(no )?metric weights(?: [\d ]+)?$/.exec(cmd))) {
      proc.weights = m[1] || cmd.endsWith('0 1 0 1 0 0') ? 'Default' : 'Custom';
      bind('weights', proc.weights);
    } else if ((m = /^(no )?redistribute (ospf|eigrp|static|connected)(?: \d+)?(.*)$/.exec(cmd))) {
      const kind = m[2] as 'ospf' | 'eigrp' | 'static' | 'connected';
      proc.redistribute = (proc.redistribute ?? []).filter((x) => x !== kind);
      const valid = !m[1] && (s.family !== 'eigrp' || kind === 'connected' || m[3].includes('metric'));
      if (valid) proc.redistribute.push(kind);
      if (n === 73)
        bind(
          kind === 'static' ? 'stat' : s.family,
          kind === 'static'
            ? valid
              ? 'On'
              : 'Off'
            : valid
              ? s.family === 'ospf'
                ? 'Subnets'
                : 'With metric'
              : 'None',
        );
    } else return;
    return finish();
  }
  if ((m = /^no access-list (\S+)$/.exec(cmd))) {
    c.filters = c.filters?.filter((r) => r.name !== m![1]);
    return finish();
  }
  if ((m = /^(no )?ip access-list (?:standard|extended) ([\w-]+)$/.exec(cmd))) {
    if (m[1]) {
      c.filters = c.filters?.filter((r) => r.name !== m![2]);
      return finish({ mode: 'config' });
    }
    return finish({ mode: 'acl', name: m[2] });
  }
  if ((m = /^access-list (\S+) ((?:permit|deny) .+)$/.exec(cmd))) {
    (c.filters ??= []).push(filterRule(m[1], m[2]));
    return finish();
  }
  if (s.mode === 'acl' && /^(permit|deny) /.test(cmd)) {
    (c.filters ??= []).push(filterRule(s.name, cmd));
    return finish();
  }
  if (
    (m = /^(no )?ip nat inside source list (\S+) interface (?:gi|gigabitethernet)\s*0\/(?:0\/)?(\d+) overload$/.exec(
      cmd,
    ))
  ) {
    c.overload = m[1] ? null : { list: m[2], index: +m[3] };
    return finish();
  }
  if ((m = /^(no )?ip nat inside source static (?:(tcp|udp) )?([\d.]+)(?: (\d+))? ([\d.]+)(?: (\d+))?$/.exec(cmd))) {
    c.translations = (c.translations ?? []).filter(
      (a) => a.public !== m![5] || a.globalPort !== (m![6] ? +m![6] : undefined),
    );
    if (!m[1])
      c.translations.push({
        inside: m[3],
        public: m[5],
        protocol: m[2] as 'tcp' | 'udp' | undefined,
        localPort: m[4] ? +m[4] : undefined,
        globalPort: m[6] ? +m[6] : undefined,
      });
    return finish();
  }
  if (d.type === 'switch' && (m = /^no spanning-tree vlan (\d+) priority(?: \d+)?$/.exec(cmd))) {
    c.priorities = (c.priorities ?? []).filter((t) => t.vlan !== +m![1]);
    bind(n === 79 ? (m[1] === '10' ? 'a' : 'b') : n === 95 ? 'priority' : ['a', 'b', 'c'][i - 1], '32768');
    return finish();
  }
  if (d.type === 'switch' && (m = /^spanning-tree vlan (\d+) priority (\d+)$/.exec(cmd))) {
    if (+m[2] % 4096 !== 0) throw new Error('Bridge priority must be a multiple of 4096.');
    c.priorities = (c.priorities ?? []).filter((t) => t.vlan !== +m![1]);
    c.priorities.push({ vlan: +m[1], priority: +m[2] });
    bind(n === 79 ? (m[1] === '10' ? 'a' : 'b') : n === 95 ? 'priority' : ['a', 'b', 'c'][i - 1], m[2]);
    return finish();
  }
  if (s.mode === 'port' && d.type === 'switch') {
    for (const index of s.ports) {
      const ports = (c.bridge ??= []);
      let b = ports.find((a) => a.index === index);
      if (!b) {
        b = { index };
        ports.push(b);
      }
      if ((m = /^(no )?spanning-tree portfast$/.exec(cmd))) b.portfast = !m[1];
      else if ((m = /^lacp rate (fast|normal)$/.exec(cmd))) b.fast = m[1] === 'fast';
      else if ((m = /^ip dhcp snooping limit rate (\d+)$/.exec(cmd))) {
        b.rate = +m[1];
        bind('rate', m[1]);
      } else if (/^no channel-group(?: \d+)?$/.test(cmd)) {
        b.mode = 'off';
        delete b.group;
      } else if ((m = /^channel-group (\d+) mode (active|passive|on)$/.exec(cmd))) {
        b.group = +m[1];
        b.mode = m[2] as 'on' | 'active' | 'passive';
        bind(i === 1 ? 'local' : 'peer', m[2]);
      } else if ((m = /^spanning-tree (?:vlan \d+ )?cost (\d+)$/.exec(cmd))) {
        b.cost = +m[1];
        if (i === 3) bind('cost', m[1]);
      } else if ((m = /^spanning-tree (?:guard (root|loop)|bpduguard enable)$/.exec(cmd)))
        b.guard = (m[1] ?? 'bpdu') as 'root' | 'loop' | 'bpdu';
      else if ((m = /^(no )?ip (dhcp snooping|arp inspection) trust$/.exec(cmd))) {
        if (m[2] === 'dhcp snooping') b.trust = !m[1];
        else b.inspectTrust = !m[1];
        if (index === 24) bind('up', m[2] === 'dhcp snooping' ? (m[1] ? 'Off' : 'On') : m[1] ? 'Untrusted' : 'Trusted');
      } else if (
        (m =
          /^(no )?switchport port-security(?: (?:violation (shutdown|restrict|protect)|maximum (\d+)|mac-address (sticky)))?$/.exec(
            cmd,
          ))
      ) {
        if (!m[2] && !m[3] && !m[4]) b.secure = !m[1];
        else if (b.secure === undefined) b.secure = bridgePort(p, d, index).secure ?? false;
        if (m[2]) {
          b.violation = m[1] ? 'shutdown' : (m[2] as 'shutdown' | 'restrict' | 'protect');
          if (n !== 40 || index === 2) bind('mode', b.violation);
        }
        if (m[3]) {
          b.limit = m[1] ? 1 : +m[3];
          bind('limit', String(b.limit));
        }
        if (m[4]) {
          b.sticky = !m[1];
          if (n !== 40 || index === 0 || index === 9) bind('sticky', b.sticky ? 'Learn authorized MAC' : 'Disabled');
        }
      } else return;
    }
    return finish();
  }
  if (s.mode !== 'routed' && s.mode !== 'svi') return;
  const index = s.mode === 'routed' ? s.index : 0;
  if ((m = /^(?:ip|ipv6) (hello-interval|hold-time) eigrp (\d+) (\d+)$/.exec(cmd))) {
    const proc = processAt(c, cmd.startsWith('ipv6') ? 'eigrp6' : 'eigrp');
    proc.asn = +m[2];
    iface(proc, index)[m[1] === 'hello-interval' ? 'hello' : 'dead'] = +m[3];
    return finish();
  }
  if ((m = /^standby version ([12])$/.exec(cmd))) {
    c.standbyVersions = (c.standbyVersions ?? []).filter((t) => t.index !== index);
    c.standbyVersions.push({ index, version: m[1] === '2' ? 2 : 1 });
    return finish();
  }
  if ((m = /^standby (\d+) timers (\d+) (\d+)$/.exec(cmd))) {
    if (+m[2] >= +m[3]) throw new Error('Hold must exceed hello.');
    const groups = (c.groups ??= []);
    let g = groups.find((x) => x.index === index && x.group === +m![1]);
    if (!g) {
      g = { index, group: +m[1] };
      groups.push(g);
    }
    g.timers = { hello: +m[2], hold: +m[3] };
    return finish();
  }
  if ((m = /^no (ip|ipv6) ospf (cost|priority|hello-interval|dead-interval)$/.exec(cmd))) {
    const prop = m[2].split('-')[0] as 'cost' | 'priority' | 'hello' | 'dead';
    delete iface(processAt(c, m[1] === 'ipv6' ? 'ospf6' : 'ospf'), index)[prop];
    return finish();
  }
  if ((m = /^(bandwidth|delay) (\d+)$/.exec(cmd))) {
    for (const f of ['ospf', 'ospf6', 'eigrp', 'eigrp6'] as const) {
      if (!processFor(p, d, f)) continue;
      iface(processAt(c, f), index)[m[1] as 'bandwidth' | 'delay'] = +m[2];
    }
    return finish();
  }
  if ((m = /^(no )?(ip|ipv6) (ospf|eigrp) (\d+)(?: area (\d+))?$/.exec(cmd))) {
    const f = (m[3] + (m[2] === 'ipv6' ? '6' : '')) as Family,
      proc = processAt(c, f),
      a = iface(proc, index);
    proc.asn = +m[4];
    a.enabled = !m[1];
    a.area = +(m[5] ?? 0);
    if (m[5]) bind(n === 92 || n === 100 ? (f === 'ospf' ? 'v4' : 'v6') : 'area', m[5]);
    return finish();
  }
  if ((m = /^(ip|ipv6) ospf (cost|priority|hello-interval|dead-interval) (\d+)$/.exec(cmd))) {
    const prop = m[2].split('-')[0] as 'cost' | 'priority' | 'hello' | 'dead';
    const a = iface(processAt(c, m[1] === 'ipv6' ? 'ospf6' : 'ospf'), index);
    a[prop] = +m[3];
    bind(n === 68 && index === 2 ? (i === 1 ? 'a' : 'b') : n === 29 ? ['a', 'b', 'c'][i - 1] : prop, m[3]);
    return finish();
  }
  if ((m = /^ip summary-address eigrp (\d+) (\S+) (\S+)$/.exec(cmd))) {
    const a = iface(processAt(c, 'eigrp'), index);
    a.summary = network(m[2], m[3], false);
    bind('range', a.summary);
    return finish();
  }
  if ((m = /^no (?:ip access-group|ipv6 traffic-filter) (\S+) (in|out)$/.exec(cmd))) {
    c.bindings = c.bindings?.filter((b) => b.index !== index || b.name !== m![1] || b.direction !== m![2]);
    return finish();
  }
  if ((m = /^(?:ip access-group|ipv6 traffic-filter) (\S+) (in|out)$/.exec(cmd))) {
    c.bindings = (c.bindings ?? []).filter((b) => b.index !== index || b.direction !== m![2]);
    c.bindings.push({ index, name: m[1], direction: m[2] as 'in' | 'out' });
    return finish();
  }
  if ((m = /^(no )?ip nat (inside|outside)$/.exec(cmd))) {
    c.nat = (c.nat ?? []).filter((a) => a.index !== index);
    c.nat.push({ index, role: m[1] ? 'off' : (m[2] as 'inside' | 'outside') });
    if (n === 101 && i === 2) bind('outside', m[1] ? 'Off' : 'On');
    return finish();
  }
  if ((m = /^no ip helper-address (\S+)$/.exec(cmd))) {
    const vlan = s.vlan ?? 0;
    c.helper = (c.helper ?? []).filter((a) => a.index !== index || a.vlan !== vlan);
    bind(n === 55 ? 'relay' : vlan === 20 ? 'b' : 'a', n === 55 ? 'Off' : 'None');
    return finish();
  }
  if ((m = /^ip helper-address (\S+)$/.exec(cmd))) {
    const vlan = s.vlan ?? 0;
    c.helper = (c.helper ?? []).filter((a) => a.index !== index || a.vlan !== vlan);
    c.helper.push({ index, vlan, ip: m[1] });
    bind(n === 55 ? 'relay' : vlan === 20 ? 'b' : 'a', n === 55 ? 'On' : m[1]);
    return finish();
  }
  if (
    (m =
      /^standby (\d+) (?:priority (\d+)|(preempt)|track (?:gi|gigabitethernet)\s*0\/(?:0\/)?(\d+)(?: (\d+))?|ip (\S+))$/.exec(
        cmd,
      ))
  ) {
    const groups = (c.groups ??= []);
    let g = groups.find((a) => a.index === index && a.group === +m![1]);
    if (!g) {
      g = { index, group: +m[1] };
      groups.push(g);
    }
    if (m[2]) {
      g.priority = +m[2];
      if (i === 1) bind('priority', m[2]);
    }
    if (m[3]) {
      g.preempt = true;
      bind('preempt', 'On');
    }
    if (m[4]) {
      g.track = +m[4];
      g.decrement = +(m[5] ?? 10);
      bind(n === 82 ? 'dec' : 'track', String(g.decrement));
    }
    if (m[6]) {
      const port = d.type === 'router' ? d.running.ports[index] : undefined;
      const target = s.mode === 'routed' && s.vlan ? port?.tags?.find((t) => t.vlan === s.vlan) : port;
      if (target && !validAddress(target.ip, target.mask, m[6]))
        throw new Error('Choose a virtual address in the interface subnet.');
      g.vip = m[6];
    }
    return finish();
  }
}
