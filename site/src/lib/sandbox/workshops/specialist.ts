import { field as f, event as e, probe as p, scenario as s, enabled as on, matches, path, type Library } from './core';
function managed(enterprise: boolean) {
  return s(
    'Bring the access point online and associate a client through WLC1. ' +
      (enterprise
        ? 'Require an approved identity through RADIUS.'
        : 'Supply controller discovery information through DHCP.'),
    {
      power: f(enterprise ? 'SW-PoE · Fa0/10' : 'SW-PoE · Fa0/1', 'shutdown|no shutdown'),
      ...(enterprise
        ? { radius: f('Controller · RADIUS', 'Unset|192.168.20.50'), profile: f('WLAN', 'Personal|802.1X') }
        : { option: f('DHCP option 43', 'None|192.168.100.5'), profile: f('WLAN bound') }),
    },
    (v) => {
      const join = [
        ...(!enterprise ? [e(v.power === 'no shutdown', 'Controller link up', 'Controller link down')] : []),
        ...(!enterprise ? [path('CAPWAP discovery', v.option, '192.168.100.5')] : []),
        e(true, 'AP joined WLC1'),
      ];
      const profile = enterprise
        ? [
            e(v.power === 'no shutdown', 'RADIUS link up', 'RADIUS link down'),
            matches('WLAN', v.profile, '802.1X'),
            path('RADIUS', v.radius, '192.168.20.50'),
          ]
        : [on('WLAN', v.profile)];
      return [
        p(enterprise ? 'RADIUS server access' : 'AP status', ...join, ...(enterprise ? [profile[0]] : [])),
        p('Client association', ...join, ...profile, e(true, 'Associated · DHCP lease granted')),
        ...(enterprise ? [p('Unknown identity', ...join, ...profile, e(true, 'Access-Reject · no lease'))] : []),
      ];
    },
  );
}
function firewall(dmz: boolean) {
  return s(
    'Open an outbound session and allow only its matching reply. Block unsolicited reverse traffic.' +
      (dmz ? ' Publish the DMZ web server and translate inside clients.' : ''),
    {
      action: f('Inside → outside', 'Drop|Pass|Inspect'),
      reverse: f('New inbound flows', dmz ? 'Permit|Deny' : 'Deny|Permit'),
      ...(dmz ? { nat: f('Inside dynamic NAT'), acl: f('OUT_TO_DMZ', 'Detached|Outside inbound') } : {}),
    },
    (v) => {
      const out = [
        ...(dmz ? [on('Dynamic translation', v.nat)] : []),
        e(v.action !== 'Drop', 'Session sent to 198.51.100.10', 'Zone policy dropped request'),
      ];
      const state = v.action === 'Inspect';
      return [
        p('Outbound request', ...out),
        p(
          'Matching response',
          ...out,
          e(
            state || v.reverse === 'Permit',
            state ? 'Session table hit · return allowed' : 'Unconditional permit',
            'No matching state',
          ),
        ),
        p('New reverse flow', e(v.reverse === 'Deny', 'No session · denied', 'Unsolicited connection accepted')),
        ...(dmz
          ? [
              p(
                'Outside → DMZ',
                e(
                  v.acl === 'Outside inbound',
                  '203.0.113.10 translated to web server',
                  'No published service permission',
                ),
              ),
            ]
          : []),
      ];
    },
  );
}
export const specialist: Library = {
  66: managed(false),
  89: managed(true),
  86: firewall(true),
  87: firewall(false),
  35: s(
    'Connect Laptop-1 to the protected WLAN, obtain a lease and reach the wired LAN. Reject Laptop-2 with its incorrect profile.',
    {
      ssid: f('Laptop-1 · network', 'Other|Office'),
      auth: f('Office AP', 'Open|WPA2-Personal'),
      profile: f('Laptop-1 profile', 'Mismatched|Matching'),
      dhcp: f('Wireless DHCP'),
    },
    (v) => {
      const secure = v.auth !== 'Open';
      const station = [
        matches('SSID', v.ssid, 'Office'),
        e(!secure || v.profile === 'Matching', 'Associated', 'Authentication failed'),
      ];
      return [
        p('Laptop-1', ...station),
        p('Wired gateway', ...station, on('DHCP lease', v.dhcp), e(true, 'Gateway replied')),
        p('Laptop-2', e(secure, 'Incorrect profile rejected', 'Open association accepted')),
      ];
    },
  ),
  36: s(
    'Separate staff and guest SSIDs. Let both reach the DMZ and keep corporate services available only to staff.',
    {
      staff: f('Staff VLAN', '20|10'),
      guest: f('Guest VLAN', '10|20'),
      acl: f('VLAN 20 inbound', 'Permit all|Deny corporate|Deny all'),
    },
    (v) =>
      ['Staff', 'Guest'].flatMap((name, i) => {
        const vlan = i ? v.guest : v.staff;
        return ['DMZ', 'Corporate'].map((dest, j) => {
          const permit = vlan === '10' || v.acl === 'Permit all' || (!j && v.acl !== 'Deny all');
          return p(
            name + ' → ' + dest,
            matches('VLAN', vlan, i ? '20' : '10'),
            e(permit === !(i && j), permit ? 'Forwarded' : 'Denied'),
          );
        });
      }),
  ),
  88: s(
    'Use CORP-WIFI at both locations, with channels 1 and 11 and matching profiles. Check reachability before and after moving east.',
    {
      west: f('AP-West channel', '6|1|11'),
      client: f('Laptop-West · WLAN profile', 'CORP-WIFI|Unassigned'),
      east: f('AP-East channel', '6|11|1'),
      ssid: f('AP-East SSID', 'EAST|CORP-WIFI'),
      profile: f('AP-East profile', 'Different|Matching'),
    },
    (v) => [
      p(
        'Radio plan',
        e(Math.abs(+v.west - Number(v.east)) >= 5, 'No channel overlap', 'Shared airtime'),
        matches('West / East', v.west + ' / ' + v.east, '1 / 11'),
      ),
      p(
        'West → 192.168.50.100',
        matches('Association', v.client, 'CORP-WIFI'),
        e(true, 'Channel ' + v.west + ' · echo reply'),
      ),
      p(
        'Move east',
        matches('Saved network', v.client, 'CORP-WIFI'),
        matches('SSID', v.ssid, 'CORP-WIFI'),
        matches('Profile', v.profile, 'Matching'),
        e(true, 'AP-East associated · same subnet · echo reply'),
      ),
    ],
  ),
  90: s(
    'Restore the home WAN default route. Forward only external TCP 8080 to port 80 on the NAS.',
    {
      gateway: f('WAN gateway', 'None|203.0.113.1'),
      port: f('TCP forwarding', 'None|80|8080|All'),
      host: f('Internal target', '192.168.0.1|192.168.0.50'),
    },
    (v) => {
      const route = path('WAN', v.gateway, '203.0.113.1');
      return [
        p('Outbound sharing', route, e(true, 'Translated at SOHO-GW')),
        p(
          'Inbound 8080',
          e(['8080', 'All'].includes(v.port), 'Port translated', 'No rule'),
          matches('HTTP target', v.host, '192.168.0.50'),
          route,
        ),
        p('Inbound 80', e(!['80', 'All'].includes(v.port), 'No rule · denied', 'Unexpected forwarding')),
      ];
    },
  ),
  65: s(
    'Keep the workstation on the data VLAN, provision the phone and complete a call to the registered peer.',
    {
      power: f('Phone power', 'On|Off'),
      voice: f('Fa0/1 voice VLAN', '10|20'),
      data: f('Fa0/1 data VLAN', '10|20'),
      tftp: f('DHCP option 150', 'None|192.168.20.1'),
    },
    (v) => {
      const phone = [on('Power', v.power), matches('Voice VLAN', v.voice, '20'), e(true, 'Lease 192.168.20.11')];
      return [
        p('Data-PC1', matches('Data VLAN', v.data, '10'), e(true, 'Lease 192.168.10.11')),
        p('Phone boot', ...phone),
        p(
          'Call setup',
          ...phone,
          path('Provisioning', v.tftp, '192.168.20.1'),
          e(true, '1001 registered · call connected'),
        ),
      ];
    },
  ),
  67: s(
    'Put the access point in the IoT VLAN and block routed access to the corporate database.',
    {
      vlan: f('SW-Office Fa0/13', '10|30'),
      acl: f('IOT_ISOLATION', 'None|Gi0/0.30 inbound|Gi0/0.30 outbound'),
    },
    (v) => [
      p('IoT-LED and mobile', matches('Access point VLAN', v.vlan, '30'), e(true, 'Local frames delivered')),
      p(
        'Corp-DB',
        e(v.vlan === '30', 'Routed request', 'Access point in corporate VLAN'),
        e(v.acl.endsWith('inbound'), 'Dropped before 192.168.10.50', 'Database reachable'),
      ),
    ],
  ),
  76: s(
    'Model site policy agreement for private traffic. Compare counters for a selected packet and ordinary internet traffic. No cryptography is executed.',
    {
      peer: f('Remote peer', 'Unset|203.0.113.10'),
      profile: f('Peer policy', 'Different|Matching'),
      binding: f('R2-Remote · CMAP-VPN', 'None|Gi0/0|Gi0/1'),
      traffic: f('Selected traffic', 'None|Private LANs|All'),
    },
    (v) => {
      const peer = [
        path('Remote', v.peer, '203.0.113.10'),
        matches('Interface', v.binding, 'Gi0/0'),
        matches('Profile', v.profile, 'Matching'),
      ];
      return [
        p('Site agreement', ...peer),
        p(
          'Private round trip',
          e(v.traffic !== 'None', 'Selected', 'Bypassed'),
          ...peer,
          e(true, 'Simulated encapsulations 1 · decapsulations 1'),
        ),
        p('Public flow', e(v.traffic !== 'All', 'Bypass · counters unchanged', 'Public packet selected')),
      ];
    },
  ),
};
