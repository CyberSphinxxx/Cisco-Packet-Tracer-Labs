import {
  field as f,
  event as e,
  probe as p,
  scenario as s,
  enabled as on,
  matches,
  type Library,
  type Values,
} from './core';
const dns = f('DNS · service record', 'Missing|Published');
const uplink = f('LACP members', 'Neither|One|Both');
const lease = f('Client VLANs · DHCP relay');
const access = f('Access protection', 'Off|Sticky, maximum 1|Sticky, maximum 2');
const isolation = f('Guest policy', 'Permit all|Deny private|Deny all');
const nat = f('WAN · PAT');
const record = (v: Values) => e(v.dns === 'Published', 'DNS · service address returned', 'NXDOMAIN');
const protect = (v: Values) =>
  e(v.access === 'Sticky, maximum 1', 'Replacement MAC rejected · original PC restored', 'Replacement MAC allowed');
const bundle = (v: Values, fail = false) =>
  e(
    v.uplink === 'Both' || (!fail && v.uplink === 'One'),
    fail ? 'Second member forwarding' : 'Port-channel up',
    'No active members',
  );
const guest = (v: Values) => [
  e(v.isolation !== 'Deny all', 'External traffic allowed', 'Guest traffic blocked'),
  on('PAT', v.nat),
];
const privateDenied = (v: Values) =>
  e(v.isolation !== 'Permit all', 'Dropped at guest gateway', 'Private data reachable');
const routing = f('Inter-VLAN routing');
const tunnel = (name: string) => f(name + ' · tunnel destination', 'Unset|HQ|Store');
const wireless = f('Wireless profile', 'Mismatched|Matching');
export const projects: Library = {
  'networking-1-small-network': s(
    'Support a static admin PC and a leased student PC. Protect the access port, allow the named server and isolate administration.',
    {
      routing: f('Inter-VLAN routing', 'On|Off'),
      lease,
      dns,
      access,
      policy: f('Student policy', 'Permit all|Deny admin|Deny all'),
    },
    (v) => {
      const lan = on('Routing', v.routing),
        client = on('DHCP', v.lease);
      return [
        p('Static admin → server', lan, record(v)),
        p('Student → server', client, lan, e(v.policy !== 'Deny all', 'Service allowed', 'Service blocked'), record(v)),
        p('Student → admin', client, lan, e(v.policy !== 'Permit all', 'Denied', 'Allowed')),
        p('Replacement PC', protect(v)),
      ];
    },
  ),
  'school-computer-lab-network': s(
    'Renew both classroom clients and open the exam page by address and name. Repeat the name test after losing the first channel member.',
    {
      uplink,
      lease,
      dns,
      rooms: f('Trunk coverage', 'Lab A|Lab B|Both'),
    },
    (v) => {
      const clients = ['Lab A', 'Lab B'].map((room) => [
        bundle(v),
        e(v.rooms === 'Both' || v.rooms === room, room + ' allowed', room + ' pruned'),
        on('Address lease', v.lease),
      ]);
      return [
        p('PC-A · renew', ...clients[0]),
        p('PC-B · renew', ...clients[1]),
        p('Exam by address', ...clients[0], e(true, 'HTTP 200')),
        p('Exam by name', ...clients[1], record(v)),
        p('Member loss', bundle(v, true), ...clients[0], record(v)),
      ];
    },
  ),
  'small-office-network': s(
    'Recover user leases, inter-VLAN access and management SSH. Restrict administration to the management network and protect the client port.',
    {
      lease,
      routing,
      access,
      ssh: f('VTY access', 'Disabled|Management only|All VLANs'),
    },
    (v) => [
      p('Office PC → server', on('Lease', v.lease), on('Routing', v.routing)),
      p('Admin SSH', e(v.ssh !== 'Disabled', 'Session opened', 'VTY unavailable')),
      p('User SSH', e(v.ssh !== 'All VLANs', 'Rejected', 'Unauthorized access')),
      p('Endpoint swap', protect(v)),
    ],
  ),
  'business-hq-branch-network': s(
    'Send branch traffic to HQ through GRE, use PAT for the internet and keep public connectivity when only the overlay fails.',
    {
      tunnel: tunnel('Branch'),
      wan: f('Provider default'),
      nat,
      policy: f('Translation sources', 'Everything|Internet-bound only'),
    },
    (v) => {
      const internet = [on('Provider route', v.wan), on('PAT', v.nat)];
      return [
        p(
          'Branch → HQ',
          on('Underlay', v.wan),
          matches('Tunnel peer', v.tunnel, 'HQ'),
          e(v.policy !== 'Everything', 'Private source preserved', 'Inner packet translated'),
        ),
        p('Public HTTP', ...internet),
        p('Tunnel down', e(true, 'Private route withdrawn'), ...internet),
      ];
    },
  ),
  'enterprise-campus-wan-capstone': s(
    'Protect the edge, use the preferred gateway and fail over both the gateway and the translated WAN path during a tracked outage.',
    {
      priority: f('Primary priority', '90|110'),
      track: f('Priority decrement', '5|20'),
      backup: f('Secondary default route'),
      nat,
      access,
    },
    (v) => [
      p('Campus edge', protect(v)),
      p('Normal internet', e(+v.priority > 100, 'Primary active', 'Standby elected'), on('Translation', v.nat)),
      p(
        'Primary WAN lost',
        e(+v.priority - Number(v.track) < 100, 'Secondary active', 'Primary still owns gateway'),
        on('Backup route', v.backup),
        on('Translation', v.nat),
      ),
    ],
  ),
  'ipv6-dual-stack-enterprise-migration': s(
    'Restore both routing families at the distribution layer. Repeat each ping with the primary uplink unavailable.',
    {
      a: f('Primary · OSPF', 'IPv4|IPv6|Both'),
      b: f('Standby · OSPF', 'IPv6|IPv4|Both'),
      v6: f('IPv6 unicast routing'),
      fail: f('Gateway failover'),
    },
    (v) =>
      ['IPv4', 'IPv6'].flatMap((family, i) =>
        [false, true].map((loss) => {
          const peer = loss ? v.b : v.a;
          return p(
            family + (loss ? ' · uplink down' : ' · steady'),
            ...(loss ? [on('Standby gateway', v.fail)] : []),
            ...(i ? [on('IPv6 forwarding', v.v6)] : []),
            e(
              peer === 'Both' || peer === family,
              'Remote route via OSPFv' + (i ? 3 : 2),
              'Missing ' + family + ' prefix',
            ),
          );
        }),
      ),
  ),
  'multi-branch-retail-gre-eigrp': s(
    'Restore both stores through their own tunnels to HQ. Verify leases, routing and synchronized logs. Simulate a Store A outage.',
    {
      a: tunnel('Store A'),
      b: tunnel('Store B'),
      as: f('EIGRP domain', 'Different|Matching'),
      lease,
      time: f('NTP'),
      log: f('HQ syslog'),
    },
    (v) => {
      const store = (n: string) => [
        matches('GRE peer', n, 'HQ'),
        matches('EIGRP AS', v.as, 'Matching'),
        on('Client lease', v.lease),
      ];
      return [
        p('Store A', ...store(v.a)),
        p('Store B', ...store(v.b)),
        p('A down · B remains', e(true, 'A prefix withdrawn'), ...store(v.b)),
        p('HQ receives store event', ...store(v.b), on('Clock', v.time), on('Syslog', v.log)),
      ];
    },
  ),
  'secure-home-small-office-network': s(
    'Connect wired clients and both wireless coverage areas. Resolve a service and share one upstream address.',
    {
      wireless,
      extra: f('Second AP · uplink', 'Disconnected|LAN|WAN'),
      lease,
      dns,
      nat,
    },
    (v) => {
      const web = [on('DHCP', v.lease), record(v), on('PAT', v.nat)],
        wifi = matches('WLAN', v.wireless, 'Matching');
      return [
        p('Wired HTTP', ...web),
        p('Primary AP', wifi, ...web),
        p('Extension AP', matches('Bridge port', v.extra, 'LAN'), wifi, ...web),
      ];
    },
  ),
  'healthcare-clinic-secure-network': s(
    'Keep clinical records reachable by staff. Allow guests to browse the internet while blocking access to patient records.',
    {
      wireless,
      isolation,
      nat,
      routing: f('Inter-VLAN routing', 'On|Off'),
      guest: f('Guest SSID assignment', 'Clinical|Guest'),
    },
    (v) => {
      const wifi = [matches('Profile', v.wireless, 'Matching'), matches('Guest VLAN', v.guest, 'Guest')];
      return [
        p('Clinical → records', on('Routing', v.routing)),
        p('Guest → records', ...wifi, privateDenied(v)),
        p('Guest internet', ...wifi, ...guest(v)),
      ];
    },
  ),
  'hospitality-hotel-wifi-vlan-network': s(
    'Connect both floors through the bundle, resolve external names and isolate guest devices from private systems. Test a member failure.',
    {
      uplink,
      wireless,
      isolation,
      nat,
      dns,
      floors: f('SVIs', 'Ground|Upper|Both'),
    },
    (v) => {
      const floor = (n: string) => [
        matches('WLAN', v.wireless, 'Matching'),
        e(v.floors === 'Both' || v.floors === n, n + ' SVI up', n + ' gateway down'),
      ];
      return [
        p('Ground floor', ...floor('Ground'), bundle(v), record(v), ...guest(v)),
        p('Upper floor', ...floor('Upper'), bundle(v), record(v), ...guest(v)),
        p('Guest → private', privateDenied(v)),
        p('Member failure', ...floor('Upper'), bundle(v, true), record(v), ...guest(v)),
      ];
    },
  ),
};
