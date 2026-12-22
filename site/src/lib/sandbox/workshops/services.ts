import { field as f, event as e, probe as p, scenario as s, enabled as on, matches, path, type Library } from './core';

function relay(id: number) {
  const server = id === 12 ? '10.0.0.2' : id === 52 ? '10.0.0.1' : '10.99.0.2';
  const local = id === 12;
  return s(
    'Renew clients on both networks. Reserve .1 through .10 and follow each request from the local broadcast through the return route.',
    {
      a: f('LAN 10 · helper', id === 97 ? `${server}|None|10.99.0.1` : `None|${server}|10.0.0.9`),
      ...(!local
        ? { b: f('LAN 20 · helper', id === 97 ? `10.99.0.1|None|${server}` : `${server}|None|10.0.0.9`) }
        : {}),
      ...(id === 97 ? { svi: f('SW-Dist · VLAN 10', 'shutdown|no shutdown'), routing: f('SW-Dist · IP routing') } : {}),
      pool: f('Server · pools', '10 + 20|10 only|20 only'),
      exclude: f('Reserve .1 through', id === 12 ? '254|1|10' : '10|1|254'),
      route: f('Server · route to relay', 'On|Off'),
    },
    (v) => {
      const leases = ['10', '20'].map((n, i) => {
        const subnet = id === 97 ? `10.${n}.${n}.` : `192.168.${n}.`;
        const remote = !local || !i;
        const first = +v.exclude + 1;
        return p(
          'LAN ' + n + ' · DHCP',
          e(true, 'DISCOVER · 255.255.255.255'),
          ...(id === 97 && i === 0
            ? [e(v.svi === 'no shutdown', 'VLAN 10 up/up', 'VLAN 10 administratively down')]
            : []),
          ...(id === 97 ? [on('IP routing', v.routing)] : []),
          ...(remote ? [path('Relay giaddr ' + subnet + '1', i ? v.b : v.a, server)] : []),
          e(v.pool.includes(n), subnet + '0/24 selected', 'No matching pool'),
          e(first <= 254, `${255 - first} available`, 'Pool exhausted'),
          ...(remote ? [on('Route back to relay', v.route)] : []),
          e(first > 10, 'OFFER · ' + subnet + first, 'Offer overlaps reserved equipment'),
          e(true, 'REQUEST → ACK · gateway ' + subnet + '1'),
        );
      });
      return [
        ...leases,
        p(
          'Client to client',
          ...leases.map((r) => e(r.pass, r.title + ' lease active', r.title + ' lease missing')),
          e(true, 'Both subnets routed · echo reply'),
        ),
      ];
    },
  );
}
function dhcp6(stateful: boolean) {
  return s(
    stateful
      ? 'Use the managed flag and bind an address to each client DUID. The default route still comes from the router advertisement.'
      : 'Retain SLAAC while obtaining DNS through stateless DHCPv6. Compare an address with a complete client configuration.',
    {
      ra: f('Router advertisements', stateful ? 'On|Off' : 'Off|On'),
      flags: f('RA flags', 'Neither|Managed|Other'),
      pool: f('DHCPv6 pool', 'None|Address and DNS|DNS only'),
      ...(stateful
        ? { route: f('Remote LAN route') }
        : { relay: f('DNS options source', 'None|Local mirror|Central relay') }),
    },
    (v) => {
      const ra = on('Router advertisement', v.ra),
        managed = v.flags === 'Managed',
        address = e(managed === stateful, managed ? 'M=1 · request IA_NA' : 'Autonomous /64 · form SLAAC address'),
        server = e(v.pool !== 'None', 'DHCPv6 response', 'No DHCPv6 server');
      const addr = [
        ra,
        address,
        ...(managed ? [server, e(v.pool === 'Address and DNS', 'Advertise → Request → Reply', 'NoAddrsAvail')] : []),
      ];
      return [
        p('Default gateway', ra, e(true, 'Router link-local learned')),
        p(
          'Client address',
          ...addr,
          e(true, stateful ? 'Two DUIDs bound to separate addresses' : '2001:db8:1::/64 · no server lease'),
        ),
        p(
          'DNS options',
          ra,
          e(v.flags === (stateful ? 'Managed' : 'Other'), v.flags + ' flag selection'),
          ...(!stateful ? [e(v.relay !== 'None', 'Information-request · ' + v.relay, 'No options source')] : []),
          server,
          e(stateful || v.pool === 'DNS only', 'DNS learned', 'Select a stateless pool'),
        ),
        p(
          'Remote server',
          ...addr,
          stateful ? on('Remote route', v.route) : e(true, '2001:db8:20::53 replied by address'),
        ),
      ];
    },
  );
}
function dns(repair: boolean) {
  const base = repair ? '192.168.2.' : '192.168.20.',
    resolver = base + (repair ? '10' : '50'),
    web = base + (repair ? '20' : '80');
  const name = repair ? 'corpweb.local' : 'www.corp.local';
  return s(
    'Compare direct HTTP with a fresh lookup. Repair the resolver, address record and alias so both names reach the same web service.',
    {
      client: f('PC-1 · DNS', base + '99|' + resolver),
      dns: f('DNS service'),
      record: f(name + ' · A', 'Missing|' + web + '|' + resolver),
      alias: f('Alias target', 'Missing|' + name + '|Unknown host'),
      http: f('HTTP service', 'On|Off'),
    },
    (v) => {
      const record = [
        on('DNS', v.dns),
        e(v.record !== 'Missing', name + ' → ' + v.record, 'NXDOMAIN · ' + name),
        matches('A record', v.record, web),
      ];
      const http = on('TCP 80 · HTTP', v.http);
      return [
        p('Direct · ' + web, http),
        p('PC-1 · ' + name, path('DNS query', v.client, resolver), ...record, http),
        p(
          'PC-2 · alias lookup',
          on('DNS', v.dns),
          e(v.alias === name, 'CNAME → ' + name, 'Alias unresolved · ' + v.alias),
          ...record,
        ),
      ];
    },
  );
}
function logging(ftp: boolean) {
  return s(
    'Synchronize the device clock, then deliver link and configuration notices to the collector.' +
      (ftp ? ' Verify a file transfer using the authorized profile.' : ''),
    {
      ntp: f('Time source', 'Local|NTP'),
      ...(ftp ? { key: f('NTP key ID', '2|1'), user: f('FTP profile', 'Guest|Backup') } : {}),
      host: f('Log destination', 'Console|Remote'),
      level: f('Maximum severity number', '3|5|7'),
    },
    (v) => {
      const time = [
        e(v.ntp === 'NTP', 'NTP server selected', 'Free-running clock'),
        ...(ftp ? [matches('Trusted key', v.key, '1')] : []),
      ];
      return [
        p('Clock', ...time, e(true, 'Synchronized to reference')),
        ...[3, 5].map((n) =>
          p(
            'Syslog · severity ' + n,
            e(+v.level >= n, 'Accepted by severity filter', 'Filtered at ' + v.level),
            e(v.host === 'Remote', 'Sent to collector', 'Console only'),
            ...time,
            e(true, (ftp ? 'R1-Core' : 'R1') + (n === 3 ? ' · 12:00:00 LINK-3-UPDOWN' : ' · 12:00:01 SYS-5-CONFIG_I')),
          ),
        ),
        ...(ftp
          ? [
              p(
                'FTP backup',
                e(v.user === 'Backup', 'Transfer authorized', 'Write refused'),
                e(true, 'running-config copied to virtual file store'),
              ),
            ]
          : []),
      ];
    },
  );
}
export const services: Library = {
  12: relay(12),
  52: relay(52),
  97: relay(97),
  33: dhcp6(true),
  91: dhcp6(false),
  22: dns(false),
  37: dns(true),
  23: logging(false),
  85: logging(true),
  59: s(
    'Reserve .1 through .10, then renew two clients without reusing a lease. Try reserving all but the final address.',
    {
      excluded: f('R1-DHCP · exclude .1 through', '254|253|10|5'),
      max: f('Pool · final host', '254|11|12'),
    },
    (v) => {
      const free = Math.max(0, +v.max - Number(v.excluded));
      return [
        p('Reserved range', e(v.excluded === '10', `.1–.${v.excluded} reserved · ${free} remaining`)),
        ...[0, 1].map((i) =>
          p(
            'PC' + (i + 1) + ' · renew',
            e(free > i, 'DISCOVER → OFFER', 'No available addresses · request timed out'),
            e(true, 'ACK · 192.168.50.' + (+v.excluded + i + 1)),
            e(true, `${free - i - 1} leases remaining`),
          ),
        ),
      ];
    },
  ),
  60: s(
    'Deliver a message to Bob at corp.local, refuse an unknown mailbox and retrieve the original message with POP3.',
    {
      mx: f('mail.corp.local', 'Missing|MAIL'),
      domain: f('Server domain', 'lab.local|corp.local'),
      smtp: f('SMTP'),
      pop: f('POP3'),
      users: f('Accounts', 'Alice|Alice and Bob'),
    },
    (v) => {
      const submit = [
        e(v.mx === 'MAIL', 'mail.corp.local resolved', 'NXDOMAIN'),
        on('SMTP', v.smtp),
        matches('Recipient domain', v.domain, 'corp.local'),
      ];
      const send = [...submit, e(v.users.includes('Bob'), '250 · queued for Bob', '550 · unknown recipient')];
      return [
        p('Alice → Bob', ...send),
        p('Unknown recipient', ...submit, e(true, '550 · unknown recipient · queue unchanged')),
        p('Bob · receive', ...send, on('POP3', v.pop), e(true, '1 message from alice@corp.local')),
      ];
    },
  ),
  25: s(
    'Back up R1 before a simulated configuration loss, then recover both the live settings and the next boot.',
    {
      copy: f('Backup destination', 'None|TFTP'),
      restore: f('Restore target', 'None|running-config|startup-config'),
      save: f('Before reload', 'Skip save|Save running-config'),
      network: f('TFTP reachable', 'On|Off'),
    },
    (v) => {
      const backup = [on('TFTP path', v.network), e(v.copy === 'TFTP', 'r1.cfg stored', 'No backup written')];
      const restore = [
        ...backup,
        e(true, 'Fault applied · R1-DISASTER · Loopback0 down'),
        e(v.restore !== 'None', 'r1.cfg → ' + v.restore, 'No file selected'),
      ];
      const running = v.restore === 'running-config',
        boot = v.save === 'Skip save' ? !running : running;
      return [
        p('Backup', ...backup),
        p('Before reload', ...restore, e(running, 'Merge · R1 and Loopback0 restored', 'Live state still damaged')),
        p(
          'After reload',
          ...restore,
          e(boot, 'Startup file contains recovered state', 'Startup file contains damaged settings'),
        ),
      ];
    },
  ),
  3: s(
    'Allow SSH from PC-Admin, require a valid simulated local account and keep Telnet unavailable.',
    {
      svi: f('Management SVI', 'On|Off'),
      ssh: f('SSH version', 'Disabled|2'),
      vty: f('VTY transport', 'All|SSH|Telnet'),
      login: f('VTY authentication', 'None|Local'),
    },
    (v) => {
      const ssh = [
        on('Management SVI', v.svi),
        e(v.ssh === '2' && v.vty !== 'Telnet', 'SSHv2 session established', 'SSH unavailable'),
      ];
      return [
        p('Admin · SSH', ...ssh, e(true, 'Admin session opened')),
        p('Unknown identity', ...ssh, e(v.login === 'Local', 'Account rejected', 'Login bypassed')),
        p('Telnet', on('Management SVI', v.svi), e(v.vty === 'SSH', 'Transport refused', 'Telnet permitted')),
      ];
    },
  ),
  63: s(
    'Use RADIUS first. Only an unavailable server should trigger local fallback. Test a rejected identity separately.',
    {
      host: f('R1-Edge · RADIUS', 'Unset|192.168.10.50'),
      method: f('VTY method list', 'Local|RADIUS|RADIUS then local'),
      local: f('Local recovery profile'),
    },
    (v) => {
      const radius = [
        e(v.host !== 'Unset', 'Server ' + v.host, 'No server'),
        e(v.method !== 'Local', 'RADIUS request', 'Skipped RADIUS'),
      ];
      return [
        p('Admin · SSH', ...radius, e(true, 'Access-Accept')),
        p('Invalid identity', ...radius, e(true, 'Access-Reject · fallback suppressed')),
        p(
          'Server unavailable',
          ...radius,
          e(v.method.includes('then'), 'Timeout → next method', 'No fallback after timeout'),
          on('Local profile', v.local),
        ),
      ];
    },
  ),
  64: s(
    'Read system information on both devices while protecting it against writes. Send notifications to the NMS.',
    {
      r: f('R1-GW · access', 'None|Read only|Read and write'),
      sw: f('SW1-Access · access', 'None|Read only|Read and write'),
      nms: f('Trap destination', 'None|10.50.0.100|10.50.0.1'),
    },
    (v) => [
      ...['R1-GW', 'SW1-Access'].flatMap((name, i) => {
        const mode = i ? v.sw : v.r;
        return [
          p(name + ' · GET', e(mode !== 'None', 'sysName = ' + name + ' · sysUpTime = 300 s', 'No response')),
          p(name + ' · SET', e(mode !== 'Read and write', 'Write refused', 'Write accepted')),
        ];
      }),
      p('Notification', path('Trap', v.nms, '10.50.0.100')),
    ],
  ),
};
