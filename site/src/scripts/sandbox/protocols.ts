import { setTimed, nextEvent } from '../../lib/sandbox/protocols/clock';
import { timingTable } from '../../lib/sandbox/protocols/timers';
import { connections } from '../../lib/sandbox/protocols/sessions';
import { wifiTable } from '../../lib/sandbox/protocols/wireless';
import { radioDialog, serviceDialog } from './radio-services';
import { deviceName, getDevice, type Project } from '../../lib/sandbox/model';
import { advance } from '../../lib/sandbox/ethernet';
import { converge } from '../../lib/sandbox/protocols/routing';
import { routesAndPeers, showProtocol } from '../../lib/sandbox/protocols/commands';
import { clientCommand, exchange, resolveTarget, management } from '../../lib/sandbox/protocols/services';
import { button, dialog, make, input, options, submit } from './dom';
import type { Change } from './controls';

export function protocolDialog(current: () => Project, selected: number, change: Change) {
  const root = dialog('Live protocols');
  const layout = make('div', undefined, 'sb-actions');
  const device = options(
    layout,
    'Device',
    current().devices.map((d) => [d.id, deviceName(d)]),
    selected || current().devices[0]?.id,
  );
  if (!device.value) {
    root.append(make('p', 'Add a device to inspect its tables.'));
    return;
  }
  const view = options(layout, 'Table', [
    ['routes', 'Routes and peers'],
    ['ipv6', 'IPv6 routes and peers'],
    ['ipv6 neighbors', 'IPv6 neighbors'],
    ['spanning-tree', 'Spanning tree'],
    ['etherchannel summary', 'EtherChannel'],
    ['standby brief', 'Gateway election'],
    ['ip nat translations', 'NAT translations'],
    ['access-lists', 'Access lists'],
    ['port-security', 'Port security'],
    ['leases', 'Address leases'],
    ['interfaces tunnel0', 'Tunnels'],
    ['crypto ipsec sa', 'IPsec counters'],
    ['conn', 'Firewall sessions'],
    ['timers', 'Protocol timers'],
    ['wireless', 'Wireless associations'],
    ['sessions', 'Sessions'],
    ['dns', 'DNS cache'],
    ['events', 'Network events'],
  ]);
  const actions = make('div', undefined, 'sb-actions');
  const back = () => protocolDialog(current, +device.value, change);
  const wifi = button('Wireless', () => radioDialog(current(), getDevice(current(), +device.value), change, back));
  const services = button('Services', () => serviceDialog(current, +device.value, change, back));
  const timed = button('Start timers', () => {
    change((p) => setTimed(p, !p.runtime?.timed));
    view.value = 'timers';
    output.textContent = '';
    draw();
  });
  actions.append(wifi, services, timed);
  const table = make('pre');
  table.id = 'protocol-table';
  function draw() {
    const p = structuredClone(current()),
      d = getDevice(p, +device.value);
    const rows = p.runtime;
    next.hidden = !rows?.timed;
    wifi.hidden = d.type === 'router';
    services.hidden = d.type !== 'pc';
    timed.textContent = rows?.timed ? 'Stop timers' : 'Start timers';
    if (view.value === 'timers') table.textContent = 'Clock ' + p.clock / 1000 + ' s\n' + timingTable(p);
    else if (view.value === 'wireless') table.textContent = wifiTable(p);
    else if (view.value === 'sessions') table.textContent = connections(p, d.id);
    else if (view.value === 'dns')
      table.textContent =
        rows?.dns
          .filter((r) => r.client === d.id && r.expires > p.clock)
          .map((r) => r.name + ' · ' + r.ip + ' · ' + Math.ceil((r.expires - p.clock) / 1000) + ' s')
          .join('\n') || 'No cached records.';
    else if (view.value === 'events')
      table.textContent =
        rows?.events
          .slice(-24)
          .map((t) => t.at + ' ms · #' + t.device + ' ' + t.message)
          .join('\n') || 'No recorded events.';
    else if (view.value === 'leases')
      table.textContent =
        rows?.leases
          .map(
            (t) =>
              '#' +
              t.client +
              ' · ' +
              t.ip +
              ' · gateway ' +
              t.gateway +
              ' · ' +
              Math.ceil((t.expires - p.clock) / 1000) +
              ' s left',
          )
          .join('\n') || 'No active leases.';
    else if (d.type === 'pc')
      table.textContent =
        [
          deviceName(d),
          d.address.ip || 'IPv4 unassigned',
          d.address.gateway && 'via ' + d.address.gateway,
          d.address.v6,
          d.address.gateway6 && 'via ' + d.address.gateway6,
        ]
          .filter(Boolean)
          .join(' ') + '\nChoose a router or switch to see its tables.';
    else if (view.value === 'routes' || view.value === 'ipv6') {
      const c = converge(p, view.value === 'ipv6');
      table.textContent = c.table.has(d.id)
        ? routesAndPeers(c, d)
        : (showProtocol(p, d, 'spanning-tree') ?? 'Routing disabled.');
    } else table.textContent = showProtocol(p, d, view.value) ?? 'Select a device that supports this table.';
  }
  device.onchange = view.onchange = draw;
  const form = make('form'),
    output = make('pre');
  output.id = 'transaction-result';
  output.setAttribute('role', 'status');
  const kind = options(form, 'Test', [
    ['icmp', 'ICMP echo'],
    ['tcp', 'TCP path'],
    ['udp', 'UDP path'],
    ['nslookup', 'DNS lookup'],
    ['http', 'HTTP request'],
    ['https', 'HTTPS request'],
    ['renew', 'DHCP renew'],
    ['renew6', 'IPv6 autoconfiguration'],
    ['ntp', 'NTP'],
    ['syslog', 'Syslog'],
    ['snmp', 'SNMP read'],
    ['radius', 'RADIUS'],
    ['tftp', 'TFTP'],
    ['ftp', 'FTP backup'],
    ['capwap', 'Controller join'],
    ['ssh', 'SSH service'],
  ]);
  const target = input(form, 'Address or name', '');
  const port = input(form, 'Port', '80', 'number');
  kind.onchange = () => {
    port.parentElement!.hidden = !['tcp', 'udp'].includes(kind.value);
    target.parentElement!.hidden = kind.value.startsWith('renew');
  };
  kind.dispatchEvent(new Event('change'));
  submit(form, 'Send', () => {
    const action = kind.value;
    let message = '';
    change((p) => {
      const d = getDevice(p, +device.value);
      try {
        if (action === 'icmp' || action === 'tcp' || action === 'udp')
          message = exchange(
            p,
            d,
            resolveTarget(p, d, target.value.trim()),
            action,
            action === 'icmp' ? 0 : +port.value,
          );
        else if (['http', 'https', 'nslookup', 'renew', 'renew6'].includes(action)) {
          if (d.type !== 'pc') throw new Error('Choose an end device.');
          message =
            clientCommand(
              p,
              d,
              action.startsWith('renew') ? 'ipconfig /' + action : action + ' ' + target.value.trim(),
            ) ?? 'Enter a target.';
        } else
          message = management(
            p,
            d,
            resolveTarget(p, d, target.value.trim()),
            action as Parameters<typeof management>[3],
          );
      } catch (e) {
        message = e instanceof Error ? e.message : 'Check the destination.';
      }
    });
    output.textContent = message;
    draw();
  });
  const clock = make('div', undefined, 'sb-actions');
  const next = button('Next event', () => {
    change((p) => advance(p, nextEvent(p)));
    output.textContent = 'Simulation time · ' + current().clock / 1000 + ' s';
    draw();
  });
  clock.append(next);
  for (const [ms, label] of [
    [1000, 'Advance 1 s'],
    [10000, 'Advance 10 s'],
    [300000, 'Advance 5 min'],
    [3600000, 'Advance 1 hour'],
  ] as const)
    clock.append(
      button(label, () => {
        change((p) => advance(p, ms));
        output.textContent = 'Simulation time · ' + Math.floor(current().clock / 1000) + ' s';
        draw();
      }),
    );
  root.append(
    layout,
    actions,
    table,
    make('h3', 'Test traffic'),
    form,
    output,
    clock,
    make(
      'p',
      'TCP and UDP test the network path. Use an application test to check the service. All traffic stays in this project.',
      'sb-muted',
    ),
  );
  draw();
}
