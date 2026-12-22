import { field as f, event as e, probe as p, scenario as s, enabled as on, path, type Library } from './core';

// Flow names describe isolated, synthetic packets. Match exceptions before the broad destination rule.
function filter(
  source: string,
  services: string[],
  blocked: string[],
  unrestricted: string,
  extra: 'vty' | 'nd' | 'ssh' | 'vlan' | 'none' = 'none',
) {
  return s(
    `Apply the filter to ${source}. Allow ${services.join(', ')}. Block ${blocked.join(', ')}. Keep ${unrestricted} reachable.`,
    {
      bind:
        source === 'Sales' && extra === 'none'
          ? f('Sales filter · inbound required', 'Outbound|Detached|Applied')
          : f(source + ' · inbound filter', 'Detached|Applied'),
      scope: f('Permit exceptions', 'None|' + services[0] + ' only|Listed services|Any traffic'),
      sequence: f('Rule order', 'Deny protected range first|Exceptions first'),
      final: f('Other destinations', 'Implicit deny|Permit'),
      ...(extra === 'vty' ? { vty: f('VTY · allowed source', 'Any|Accounting|None') } : {}),
      ...(extra === 'nd' ? { nd: f('IPv6 neighbor discovery', 'Deny|Permit') } : {}),
      ...(extra === 'ssh' || extra === 'vlan' ? { transport: f('VTY transport', 'Telnet|SSH|Both') } : {}),
      ...(extra === 'vlan' ? { access: f('Admin access VLAN', '20|10') } : {}),
    },
    (v) => {
      const pre = [
        ...(v.nd ? [e(v.nd === 'Permit', 'Neighbor discovered', 'Neighbor discovery blocked')] : []),
        ...(v.access ? [e(v.access === '10', 'Admin VLAN 10', 'Incorrect access segment')] : []),
      ];
      const hits = new Map<string, number>();
      const flows = [...services, ...blocked, unrestricted].map((name, i) => {
        const permit = i < services.length || name === unrestricted;
        const exception =
          v.scope === 'Any traffic' ||
          (v.scope === 'Listed services' && services.includes(name)) ||
          (v.scope.endsWith(' only') && i === 0);
        const rules: [boolean, boolean, string][] = [
          [exception, true, 'Permit exception'],
          [name !== unrestricted, false, 'Deny protected range'],
        ];
        if (v.sequence.startsWith('Deny')) rules.reverse();
        rules.push([true, v.final === 'Permit', v.final]);
        const [, action, rule] =
          v.bind === 'Detached'
            ? [true, true, 'No filter']
            : v.bind === 'Outbound'
              ? [true, v.final === 'Permit', 'Outbound return traffic · ' + v.final]
              : rules.find(([match]) => match)!;
        hits.set(rule, (hits.get(rule) ?? 0) + 1);
        return p(
          `${permit ? 'Allow' : 'Block'} · ${name}`,
          ...pre,
          e(action === permit, `${rule} · hit ${hits.get(rule)} · ${action ? 'forwarded' : 'dropped'}`),
        );
      });
      if (v.vty)
        flows.push(
          p('Accounting · VTY', e(v.vty !== 'None', 'Accepted', 'Denied')),
          p('Sales · VTY', e(v.vty !== 'Any', 'Denied', 'Accepted')),
        );
      if (v.transport)
        flows.push(
          p('Admin · SSH', ...pre, e(v.transport !== 'Telnet', 'SSH available', 'SSH refused')),
          p('Disable Telnet', e(v.transport === 'SSH', 'Telnet refused', 'Telnet available')),
        );
      return flows;
    },
  );
}
function overload(id: number) {
  const external = id === 83 ? '203.0.113.10' : id === 96 ? '203.0.113.2' : '203.0.113.1';
  const clients = id === 96 ? ['192.168.40.10'] : ['192.168.10.10', id === 43 ? '192.168.20.10' : '192.168.10.11'];
  return s(
    id === 96
      ? 'Restore the portal from the branch PC. A router-originated ping bypasses client translation.'
      : 'Send two simultaneous connections through one public address. Check how the return port selects the correct workstation.',
    {
      roles: f('Interface roles', 'Inside only|Reversed|LAN inside, WAN outside'),
      acl: f('NAT source list', '192.168.10.0/24|All client LANs|None'),
      ...(id !== 96
        ? { mode: f('Translation', 'One-address pool|Overload') }
        : { dns: f('Branch resolver', 'Unset|198.51.100.53') }),
      route: f('ISP default path', 'On|Off'),
    },
    (v) => {
      const table = new Map<number, string>();
      const output = clients.map((ip, i) => {
        const permit = v.acl === 'All client LANs' || (v.acl !== 'None' && ip.startsWith('192.168.10.'));
        const port = 49152 + (v.mode === 'Overload' ? i : 0);
        const ready = permit && v.roles.startsWith('LAN') && !table.has(port);
        if (ready) table.set(port, ip);
        return p(
          ip + ' · outbound',
          e(v.roles.startsWith('LAN'), 'Inside → outside', 'NAT boundary missing or reversed'),
          e(permit, 'Source permitted', 'Source not selected'),
          e(ready, `${ip}:49152 → ${external}:${port}`, 'Address pool exhausted'),
          on('Default route', v.route),
          e(table.get(port) === ip, `Reply :${port} → ${table.get(port)}`),
        );
      });
      return [
        p('Edge → ISP', on('Default route', v.route)),
        ...output,
        ...(v.dns
          ? [
              p(
                'portal.netwaypoint.com',
                path('DNS', v.dns, '198.51.100.53'),
                e(!!table.size, 'Translated query', 'No client translation'),
                on('Return path', v.route),
                e(true, 'A 198.51.100.53'),
              ),
            ]
          : []),
      ];
    },
  );
}
export const policies: Library = {
  13: filter('Sales', ['Web HTTP', 'Web DNS'], ['Web ping', 'Accounting'], 'Other networks', 'vty'),
  41: filter('Sales', ['Web HTTP', 'Gateway ping'], ['Finance', 'HR', 'Web SSH'], 'External'),
  42: filter('Guest', ['DNS', 'HTTP', 'HTTPS', 'Gateway ping'], ['Database', 'Staff', 'DMZ SSH'], 'Public network'),
  50: filter('Guest', ['Local gateway', 'Public DNS', 'Public HTTP'], ['Corporate LAN', 'Management'], 'Public HTTPS'),
  51: filter('Outside', ['DMZ HTTP', 'DMZ HTTPS', 'DMZ ping'], ['Inside LAN', 'DMZ SSH'], 'DMZ echo reply to inside'),
  53: filter('User VLAN', ['User gateway'], ['Management ping', 'Management SSH'], 'User services', 'ssh'),
  62: filter('IPv6 guest', ['Corp-PC'], ['Srv-IPv6'], 'Other IPv6 peers', 'nd'),
  99: filter('Admin VLAN', ['App-Srv ping', 'App-Srv data'], ['Restricted subnet'], 'Admin gateway', 'vlan'),
  20: overload(20),
  43: overload(43),
  83: overload(83),
  96: overload(96),
  21: s(
    'Publish the web server using a permanent one-to-one mapping. Keep direct private addressing unreachable from outside.',
    {
      local: f('Inside local', '192.168.10.1|192.168.10.80'),
      global: f('Inside global', 'None|203.0.113.5|203.0.113.1'),
      route: f('Advertise private LAN externally', 'On|Off'),
    },
    (v) => {
      const hit = e(v.global === '203.0.113.5', '203.0.113.5 → ' + v.local, 'No translation for 203.0.113.5');
      return [
        p('HTTP from outside', hit, e(v.local.endsWith('.80'), 'Web server answered', 'Wrong destination')),
        p(
          'Reply source',
          e(v.local.endsWith('.80'), 'Server mapping selected', 'Server not mapped'),
          hit,
          e(true, 'Source rewritten to ' + v.global),
        ),
        p('Direct private ping', e(v.route === 'Off', 'No route to private LAN', 'Private route exposed')),
      ];
    },
  ),
  84: s(
    'Map public ports 80 and 8080 to the web and portal servers respectively. Leave port 443 closed.',
    {
      web: f('203.0.113.2:80', 'None|172.16.10.10|172.16.10.20'),
      portal: f('203.0.113.2:8080', 'None|172.16.10.20|172.16.10.10'),
      fallback: f('Unmatched ports', 'Drop|Forward to web'),
    },
    (v) =>
      [80, 8080, 443].map((port, i) => {
        const target = [v.web, v.portal, v.fallback === 'Drop' ? 'None' : '172.16.10.10'][i];
        return p(
          'Outside TCP ' + port,
          e(
            target === ['172.16.10.10', '172.16.10.20', 'None'][i],
            target === 'None' ? 'No forwarding entry' : `203.0.113.2:${port} → ${target}:80`,
          ),
        );
      }),
  ),
  55: s(
    'Recover staff leases, inter-VLAN forwarding and replies from HQ without removing the branch policy.',
    {
      trunk: f('Trunk VLANs', '20|10|10,20'),
      relay: f('Staff helper'),
      route: f('HQ · branch return route'),
      policy: f('HQ ICMP', 'Deny|Permit staff|Permit all'),
    },
    (v) => {
      const staff = [
        e(v.trunk.includes('10'), 'Staff VLAN allowed', 'Staff VLAN pruned'),
        on('DHCP relay', v.relay),
        on('Return route', v.route),
      ];
      return [
        p('Staff lease', ...staff, e(true, 'ACK received')),
        p('Staff → VLAN 20', ...staff, e(v.trunk.includes('20'), 'Echo reply', 'VLAN 20 pruned')),
        p('Staff → HQ', ...staff, e(v.policy !== 'Deny', 'Echo reply', 'ICMP denied')),
        p('Other sources → HQ', e(v.policy !== 'Permit all', 'Denied', 'Unexpected permission')),
      ];
    },
  ),
};
