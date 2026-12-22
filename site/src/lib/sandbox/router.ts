import { controlLines } from './protocols/commands';
import { installed, prefixLength, routeCommand } from './routes';
import { discoveryConfig, portConfig } from './discovery';
import {
  type Router,
  type Switch,
  portName,
  sviUp,
  type Project,
  ROUTER_PORTS,
  up,
  numberOf,
  overlap,
  validAddress,
  clearTables,
  macOf,
  mark,
} from './model';

export function routerConfig(cfg: Router['running']) {
  const lines = ['hostname ' + cfg.name, ...discoveryConfig(cfg)];
  cfg.ports.forEach((s, i) => {
    lines.push('interface ' + routerInterface(cfg, i), ...portConfig(s));
    if (s.description) lines.push(' description ' + s.description);
    if (s.ip) lines.push(' ip address ' + s.ip + ' ' + s.mask);
    if (s.v6) lines.push(' ipv6 address ' + s.v6 + '/' + (s.prefix6 ?? 64));
    if (s.virtual) lines.push(' standby 1 ip ' + s.virtual);
    lines.push(s.down ? ' shutdown' : ' no shutdown', ' exit');
    for (const t of s.tags ?? []) {
      lines.push(
        'interface ' + routerInterface(cfg, i) + '.' + t.vlan,
        ' encapsulation dot1Q ' + (t.encapsulation ?? t.vlan),
      );
      if (t.ip) lines.push(' ip address ' + t.ip + ' ' + t.mask);
      if (t.v6) lines.push(' ipv6 address ' + t.v6 + '/' + (t.prefix6 ?? 64));
      if (t.virtual) lines.push(' standby ' + t.vlan + ' ip ' + t.virtual);
      lines.push(' exit');
    }
  });
  return [...lines, ...(cfg.routes ?? []).map(routeCommand), ...controlLines(cfg.control), 'end'].join('\n');
}

const routerInterface = (cfg: Router['running'], i: number) =>
  (cfg.shortNames ? 'GigabitEthernet0/' : 'GigabitEthernet0/0/') + i;
export function interfaceBrief(p: Project, d: Router | Switch) {
  const lines = ['Interface              IP-Address      OK? Method Status                Protocol'];
  function row(name: string, ip: string, down: boolean, link: boolean, protocol = link) {
    lines.push(
      name.padEnd(23) +
        (ip || 'unassigned').padEnd(16) +
        'YES ' +
        (ip ? 'manual ' : 'unset  ') +
        (down ? 'administratively down' : link ? 'up' : 'down').padEnd(22) +
        (!down && protocol ? 'up' : 'down'),
    );
  }
  d.running.ports.forEach((port, i) => {
    const active = up(p, { device: d.id, port: i });
    const name = portName(d, i).replace(/^Gi/, 'GigabitEthernet').replace(/^Fa/, 'FastEthernet');
    row(name, 'ip' in port ? port.ip : '', port.down, active);
    if ('tags' in port) for (const tag of port.tags ?? []) row(name + '.' + tag.vlan, tag.ip, port.down, active);
  });
  if (d.type === 'switch')
    for (const svi of d.running.svis) row('Vlan' + svi.vlan, svi.ip, svi.down, !svi.down, sviUp(p, d, svi.vlan));
  else mark(p, 'inspect-interfaces');
  return lines.join('\n');
}
export function showRouter(p: Project, r: Router, arg: string) {
  const cfg = r.running;
  if (p.exercise && /^ipv6 int(?:erfaces?)? br(?:ief)?$/i.test(arg)) {
    return [
      'Interface · IPv6 · Status',
      ...cfg.ports.flatMap((s, i) =>
        [s, ...(s.tags ?? [])].map(
          (a) =>
            routerInterface(cfg, i) +
            ('vlan' in a ? '.' + a.vlan : '') +
            ' · ' +
            (a.v6 || 'unassigned') +
            ' · ' +
            (s.down ? 'administratively down' : up(p, { device: r.id, port: i }) ? 'up' : 'down'),
        ),
      ),
    ].join('\n');
  }
  if (/^ip int(?:erfaces?)? br(?:ief)?$/i.test(arg)) {
    return interfaceBrief(p, r);
  }
  if (/^ip route(?: static)?$/i.test(arg)) {
    mark(p, 'inspect-route');
    const routes = installed(p, r);
    const gateway = routes.find(({ route }) => route.mask === '0.0.0.0');
    const lines = [gateway ? 'Gateway of last resort is ' + gateway.route.via : 'Gateway of last resort is not set'];
    cfg.ports.forEach((s, i) => {
      if (/static$/i.test(arg)) return;
      if (!s.ip || !up(p, { device: r.id, port: i })) return;
      const network = s.ip
        .split('.')
        .map((octet, j) => Number(octet) & Number(s.mask.split('.')[j]))
        .join('.');
      const prefix = numberOf(s.mask).toString(2).replace(/0/g, '').length;
      const suffix = ' is directly connected, ' + routerInterface(cfg, i);
      lines.push('C    ' + network + '/' + prefix + suffix, 'L    ' + s.ip + '/32' + suffix);
    });
    for (const { route, index } of routes)
      lines.push(
        `S${route.mask === '0.0.0.0' ? '*' : ' '}   ${route.network}/${prefixLength(route.mask)} [${route.distance}/0] via ${route.via}, ${routerInterface(cfg, index)}`,
      );
    return lines.join('\n');
  }
  if (/^(ip )?arp$/i.test(arg))
    return (
      p.arp
        .filter((e) => e.device === r.id)
        .map((e) => e.ip + '  ' + macOf(e.source, e.sourcePort))
        .join('\n') || 'No ARP entries.'
    );
  if (/^run(?:ning-config)?$/i.test(arg)) return routerConfig(cfg);
  if (/^start(?:up-config)?$/i.test(arg))
    return r.startup ? routerConfig(r.startup) : 'Startup configuration is empty.';
  throw new Error('Try show ip interface brief, show ip route or show arp.');
}

export function editRouterPort(p: Project, r: Router, index: number, cmd: string) {
  const port = r.running.ports[index];
  if (!port) throw new Error('Choose ' + ROUTER_PORTS.join(' or ') + '.');
  const ip = /^ip add(?:ress)? (\S+) (\S+)$/i.exec(cmd);
  const desc = /^desc(?:ription)? (.{1,96})$/i.exec(cmd);
  if (ip) {
    if (!validAddress(ip[1], ip[2], port.virtual))
      throw new Error('Invalid host address, subnet mask or virtual gateway.');
    if (r.running.ports.some((other, i) => index !== i && overlap({ ip: ip[1], mask: ip[2] }, other)))
      throw new Error('Overlapping interface subnets.');
    port.ip = ip[1];
    port.mask = ip[2];
  } else if (/^no ip address$/i.test(cmd)) {
    port.ip = '';
    delete port.virtual;
  } else if (/^(no )?shut(?:down)?$/i.test(cmd)) port.down = !/^no /i.test(cmd);
  else if (desc) {
    port.description = desc[1];
    return;
  } else if (/^no description$/i.test(cmd)) {
    port.description = '';
    return;
  } else if (/^(duplex|speed) auto$/i.test(cmd)) return;
  else throw new Error('Try ip address <address> <mask>, description, shutdown or no shutdown.');
  clearTables(p);
}
