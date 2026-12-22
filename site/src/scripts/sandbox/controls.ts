import { forgetDevice } from '../../lib/sandbox/protocols/shared';
import { radioSettings } from '../../lib/sandbox/protocols/wireless';
import { releaseLease } from '../../lib/sandbox/protocols/dhcp';
import {
  type Device,
  type Project,
  PORTS,
  attachConsole,
  portsOfDevice,
  addDevice,
  routerDefaults,
  connect,
  deviceName,
  getDevice,
  label,
  macOf,
  neighbor,
  portName,
  validAddress,
  clearTables,
} from '../../lib/sandbox/model';
import { execute, reload, vlanTable } from '../../lib/sandbox/cli';
import { editRouterPort, showRouter } from '../../lib/sandbox/router';
import { button, close, dialog, el, input, make, options, problem, submit } from './dom';
import { portInfo } from './board';
import { parseIpv6, parseIpv6Cidr } from '../../lib/tools/ipv6';
import type { Address, Tagged } from '../../lib/sandbox/networks/build';
import type { EchoSource } from '../../lib/sandbox/networks/echo';
import { defaultPingMode, pairedPingTiming, type PingMode } from '../../lib/sandbox/networks/ping-timing';

export type Change = (edit: (p: Project) => void, resetTerminal?: boolean) => void;

const devices = (p: Project): [number, string][] => p.devices.map((d) => [d.id, deviceName(d) + ' · #' + d.id]);

export function cables(p: Project, selected: number, change: Change) {
  const root = dialog('Cables');
  if (p.devices.length >= 2) {
    const form = make('form');
    const ends = [selected, p.devices.find((d) => d.id !== selected)!.id].map((id, index) => {
      const device = options(form, index ? 'To device' : 'From device', devices(p), id);
      const port = options(form, index ? 'To port' : 'From port', []);
      const update = () => {
        const d = getDevice(p, Number(device.value));
        port.replaceChildren();
        portsOfDevice(d).forEach((name, i) => {
          if (!neighbor(p, { device: d.id, port: i })) port.add(new Option(name, String(i)));
        });
        if (!port.options.length) port.add(new Option('In use', ''));
      };
      device.onchange = update;
      update();
      return () => {
        if (port.value === '') throw new Error('Disconnect the existing cable first.');
        return { device: Number(device.value), port: Number(port.value) };
      };
    });
    submit(form, 'Connect', () => {
      change((net) => {
        connect(net, ends[0](), ends[1]());
        clearTables(net);
      });
      close();
    });
    root.append(form);
  } else root.append(make('p', 'Add at least two devices to connect a cable.'));
  p.links.forEach(({ a, b }, i) => {
    const row = make('div', undefined, 'sb-actions');
    const names = [a, b].map((end) => {
      const d = getDevice(p, end.device);
      return deviceName(d) + ' ' + portName(d, end.port);
    });
    row.append(
      make('span', names.join(' ↔ ')),
      button('Disconnect', () => {
        change((net) => {
          net.links.splice(i, 1);
          clearTables(net);
        });
        close();
      }),
    );
    root.append(row);
  });
  const freePC = p.devices.filter((d) => d.type === 'pc' && !p.serial.some((c) => c.pc === d.id));
  const freeSwitch = p.devices.filter((d) => d.type === 'switch' && !p.serial.some((c) => c.sw === d.id));
  if (p.serial.length || (freePC.length && freeSwitch.length)) root.append(make('h3', 'Console cable · RS-232'));
  for (const c of p.serial) {
    const row = make('div', undefined, 'sb-actions');
    row.append(
      make('span', deviceName(getDevice(p, c.pc)) + ' ↔ ' + deviceName(getDevice(p, c.sw))),
      button('Disconnect console', () => {
        change((net) => {
          net.serial = net.serial.filter((x) => x.pc !== c.pc);
        }, true);
        close();
      }),
    );
    root.append(row);
  }
  if (freePC.length && freeSwitch.length) {
    const form = make('form');
    const pc = options(
      form,
      'PC serial port',
      freePC.map((d) => [d.id, deviceName(d)]),
    );
    const sw = options(
      form,
      'Switch console',
      freeSwitch.map((d) => [d.id, deviceName(d)]),
    );
    submit(form, 'Connect console', () => {
      change((net) => attachConsole(net, Number(pc.value), Number(sw.value)), true);
      close();
    });
    root.append(form);
  }
}

export function add(p: Project, change: Change, choose: (id: number) => void) {
  const root = dialog('Add a device');
  const choices: [string, Device['type'], Device['role']?][] = [
    ['Access switch · 24 Fa + 2 Gi', 'switch'],
    ['PC · 1 Ethernet port', 'pc'],
    ['Router · 2 Gigabit ports', 'router'],
  ];
  if (p.exercise)
    choices.push(
      ['Server', 'pc', 'Server'],
      ['Wireless client', 'pc', 'Wireless client'],
      ['Access point', 'switch', 'Access point'],
      ['Phone', 'pc', 'Phone'],
      ['Controller', 'pc', 'Controller'],
      ['Firewall', 'router', 'Firewall'],
      ['IoT', 'pc', 'IoT'],
      ['Multilayer switch', 'switch', 'Multilayer switch'],
    );
  for (const [name, type, role] of choices)
    root.append(
      button(name, () => {
        let id = 0;
        let best = -1,
          x = 50,
          y = 50;
        if (p.devices.length)
          for (const row of [18, 49, 74, 33, 62])
            for (const col of [15, 38, 62, 85, 50, 26, 74]) {
              const gap = Math.min(...p.devices.map((d) => Math.hypot(d.x - col, d.y - row)));
              if (gap > best) {
                best = gap;
                x = col;
                y = row;
              }
            }
        try {
          change((net) => {
            const device = addDevice(net, type, x, y);
            id = device.id;
            if (role) {
              device.role = role;
              const title = role.replace(' ', '-') + id;
              if (device.type === 'pc') device.name = title;
              else device.running.name = title;
              if (device.type === 'switch') device.running.routing = role === 'Multilayer switch';
            }
            if (device.type === 'router' && net.exercise)
              device.running.shortNames = net.devices.some((d) => d.type === 'router' && d.running.shortNames);
          }, true);
          close();
          choose(id);
        } catch (err) {
          problem(err);
        }
      }),
    );
}
export function moveDialog(d: Device, move: (id: number, x: number, y: number) => void) {
  const root = dialog('Move ' + deviceName(d));
  const form = make('form');
  const x = input(form, 'Horizontal %', Math.round(d.x).toString(), 'number');
  const y = input(form, 'Vertical %', Math.round(d.y).toString(), 'number');
  x.min = '10';
  x.max = '90';
  y.min = '12';
  y.max = '75';
  x.required = y.required = true;
  submit(form, 'Move', () => {
    move(d.id, Number(x.value), Number(y.value));
    close();
  });
  root.append(form);
}

export function pingDialog(
  p: Project,
  selected: number,
  send: (id: number, target: string, mode: PingMode, other?: EchoSource) => void,
  kind?: string,
) {
  const root = dialog('Send a ping');
  const pcs = p.devices.filter((d) => d.type === 'pc');
  if (!pcs.length) return root.append(make('p', 'Add and address a PC first.'));
  const form = make('form');
  const source = options(
    form,
    'From PC',
    pcs.map((d) => [d.id, d.name]),
    pcs.find((d) => d.id === selected)?.id ?? pcs[0].id,
  );
  const target = input(form, p.exercise ? 'Destination IPv4 or IPv6' : 'Destination IPv4', '');
  const datalist = make('datalist');
  datalist.id = 'targets';
  target.setAttribute('list', datalist.id);
  target.required = true;
  const update = () => {
    datalist.replaceChildren();
    const other = pcs.filter((d) => d.id !== Number(source.value) && d.address.ip);
    for (const d of other) datalist.append(new Option(d.name, d.address.ip));
    for (const d of p.devices) {
      if (d.type === 'router')
        d.running.ports.forEach((s, i) => {
          if (s.ip) datalist.append(new Option(deviceName(d) + ' ' + portName(d, i), s.ip));
        });
      if (d.type === 'switch')
        for (const s of d.running.svis) if (s.ip) datalist.append(new Option(deviceName(d) + ' VLAN ' + s.vlan, s.ip));
    }
    target.value = other[0]?.address.ip ?? '';
    if (p.exercise) {
      for (const d of p.devices) {
        if (d.id === Number(source.value)) continue;
        const addresses: Address[] =
          d.type === 'pc'
            ? [d.address]
            : d.type === 'router'
              ? d.running.ports.flatMap((s) => [s, ...(s.tags ?? [])])
              : d.running.svis;
        for (const a of addresses)
          for (const ip of [a.ip, a.v6, a.virtual])
            if (ip && ![...datalist.options].some((o) => o.value === ip))
              datalist.append(new Option(deviceName(d), ip));
      }
      target.value ||= datalist.options[0]?.value ?? '';
    }
  };
  update();
  const initial = defaultPingMode(p, kind);
  const discovery = initial === 'arp' || initial === 'startup';
  const timing = p.runtime?.timed
    ? options(
        form,
        'Request timing',
        [
          ['burst', 'Send all four now'],
          ['spaced', 'Advance the clock 1 s between requests'],
        ],
        initial,
      )
    : discovery
      ? options(form, 'Request timing', [
          ['arp', 'Resolve ARP as packets arrive'],
          ['burst', 'Immediate forwarding'],
        ])
      : undefined;
  if (timing && initial === 'startup') {
    timing.add(new Option('Start protocol timers and send now', 'startup'), 0);
    timing.value = initial;
  }
  const extra = make('div');
  const second = options(extra, 'Also ping from', [['', 'No second PC']]);
  const destination = input(extra, 'Second IPv4 destination', '');
  destination.placeholder = 'Same as first PC';
  const delay = options(extra, 'Second PC starts', [
    ['auto', 'Automatic'],
    [0, 'Together in selection order'],
    [50, '50 ms later'],
  ]);
  const refresh = () => {
    const ipv6 = target.value.includes(':');
    if (timing && initial === 'arp') timing.parentElement!.hidden = ipv6;
    if (timing && initial === 'startup') {
      timing.options[1].disabled = ipv6;
      if (ipv6 && timing.value === 'arp') timing.value = initial;
    }
    extra.hidden = timing?.value === 'burst' || ipv6 || pcs.length < 2;
    destination.parentElement!.hidden = !second.value;
    delay.parentElement!.hidden = !second.value || timing?.value !== 'arp';
    const ip = target.value.trim();
    const pair =
      second.value && (!destination.value.trim() || destination.value.trim() === ip)
        ? pairedPingTiming(p, +source.value, +second.value, ip)
        : undefined;
    delay.options[0].text = pair
      ? `Automatic · ${deviceName(getDevice(p, pair.first))} ${pair.gapMs ? 'first by ' + pair.gapMs + ' ms' : 'first in queue'}`
      : 'Automatic · together';
  };
  const changeSource = () => {
    second.length = 1;
    for (const pc of pcs) if (pc.id !== +source.value) second.add(new Option(pc.name, String(pc.id)));
    destination.value = '';
    refresh();
  };
  source.onchange = () => {
    update();
    changeSource();
  };
  if (timing) timing.onchange = refresh;
  target.oninput = destination.oninput = second.onchange = refresh;
  if (discovery || p.runtime?.autoPing) form.append(extra);
  changeSource();
  submit(form, 'Send ping', () => {
    const ip = target.value.trim();
    const mode = (timing?.value ?? initial) as PingMode;
    const other =
      !extra.hidden && second.value
        ? {
            source: +second.value,
            target: destination.value.trim() || ip,
            startMs: mode === 'arp' && delay.value !== 'auto' ? +delay.value : undefined,
          }
        : undefined;
    send(Number(source.value), ip, mode, other);
    close();
  });
  root.append(
    form,
    datalist,
    make(
      'p',
      initial === 'startup'
        ? 'The first four requests run during startup. Send again to retry one second apart as the network converges.'
        : 'Four simulated requests. Use Trace to replay the path and inspect each hop.',
    ),
  );
}

function ip6(a: Address) {
  return a.v6 ? a.v6 + '/' + (a.prefix6 ?? 64) : '';
}
function parse6(raw: string) {
  const value = raw.trim();
  if (!value) return {};
  const [v6] = value.split('/');
  const result = parseIpv6Cidr(value.includes('/') ? value : value + '/64');
  if (!result.ok || result.data.prefix === 0)
    throw new Error('Use an IPv6 address and optional prefix, such as 2001:db8::1/64.');
  return { v6, prefix6: result.data.prefix };
}
export function settings(p: Project, d: Device, change: Change) {
  const root = el('settings');
  root.replaceChildren();
  if (d.role)
    root.append(
      make('strong', d.role + ' · ' + (d.type === 'pc' ? 'Endpoint' : d.type === 'router' ? 'Router' : 'Switch')),
    );
  const form = make('form');
  const name = input(form, 'Device name', deviceName(d));
  name.maxLength = 31;
  function rename(device: Device) {
    if (!label.safeParse(name.value).success)
      throw new Error('Start with a letter and use only letters, digits, hyphens or underscores.');
    if (device.type === 'pc') device.name = name.value;
    else device.running.name = name.value;
  }
  root.append(form);
  if (d.type === 'pc') {
    const addr = input(form, 'IPv4 address', d.address.ip);
    const mask = input(form, 'Subnet mask', d.address.mask);
    const gateway = input(form, 'Gateway (optional)', d.address.gateway);
    const v6 = p.exercise ? input(form, 'IPv6 address / prefix', ip6(d.address)) : undefined;
    const gateway6 = p.exercise ? input(form, 'IPv6 gateway', d.address.gateway6 ?? '') : undefined;
    submit(form, 'Apply', () => {
      const [ip, m, rawGateway] = [addr, mask, gateway].map((t) => t.value.trim());
      const g = rawGateway === '0.0.0.0' ? '' : rawGateway;
      if (!validAddress(ip, m, g))
        throw new Error('Check the host address, subnet mask (/1 to /30) and optional local gateway.');
      change((net) => {
        const pc = getDevice(net, d.id);
        if (pc.type !== 'pc') return;
        rename(pc);
        const radio = radioSettings(net, pc);
        if (radio?.dhcp && (ip !== pc.address.ip || m !== pc.address.mask || g !== pc.address.gateway)) {
          releaseLease(net, pc);
          pc.radio = { ...radio, dhcp: false, manual: undefined };
        }
        pc.address = { ip, mask: m, gateway: g, ...parse6(v6?.value ?? '') };
        const next = gateway6?.value.trim();
        if (next) {
          if (!pc.address.v6 || !parseIpv6(next).ok) throw new Error('Check the IPv6 host and gateway.');
          pc.address.gateway6 = next;
        }
        clearTables(net);
      });
    });
    root.append(make('div', `Fa0 · ${portInfo(p, d, 0)} · MAC ${macOf(d.id)}`));
  } else if (d.type === 'router') {
    if (p.exercise && d.running.ports.length < 8)
      root.append(
        button('Add Gigabit interface', () =>
          change((net) => {
            const r = getDevice(net, d.id);
            if (r.type === 'router') {
              r.running.ports.push(routerDefaults().ports[0]);
              if (r.startup) r.startup.ports.push(routerDefaults().ports[0]);
            }
          }),
        ),
      );
    submit(form, 'Rename', () => change((net) => rename(getDevice(net, d.id))));
    const portForm = make('form');
    const selected = options(
      portForm,
      'Router interface',
      portsOfDevice(d).map((n, i) => [i, n]),
    );
    selected.id = 'router-port';
    const ip = input(portForm, 'Interface IPv4', '');
    const mask = input(portForm, 'Subnet mask', '');
    const v6 = p.exercise ? input(portForm, 'IPv6 address / prefix', '') : undefined;
    const virtual = p.exercise ? input(portForm, 'Virtual IPv4 gateway', '') : undefined;
    const tags = p.exercise
      ? input(portForm, 'Subinterfaces · ID@VLAN IPv4 mask IPv6/prefix VIP (separate with commas)', '')
      : undefined;
    if (tags) {
      tags.id = 'subinterfaces';
      tags.placeholder = '10 192.168.10.1 255.255.255.0, 20 - - 2001:db8:20::1/64';
    }
    const state = options(portForm, 'Admin state', [
      ['on', 'Enabled'],
      ['off', 'Shut down'],
    ]);
    const peer = make('div');
    const refresh = () => {
      const i = Number(selected.value);
      const port = d.running.ports[i];
      ip.value = port.ip;
      mask.value = port.mask;
      if (v6) v6.value = ip6(port);
      if (virtual) virtual.value = port.virtual ?? '';
      if (tags)
        tags.value = (port.tags ?? [])
          .map((t) =>
            [
              t.encapsulation && t.encapsulation !== t.vlan ? t.vlan + '@' + t.encapsulation : t.vlan,
              t.ip || '-',
              t.mask,
              ip6(t) || '-',
              t.virtual ?? '',
            ]
              .join(' ')
              .trim(),
          )
          .join(', ');
      state.value = port.down ? 'off' : 'on';
      peer.textContent = portInfo(p, d, i) + ' · ' + macOf(d.id, i);
    };
    refresh();
    selected.onchange = refresh;
    submit(portForm, 'Apply interface', () => {
      const i = Number(selected.value);
      change((net) => {
        const r = getDevice(net, d.id);
        if (r.type !== 'router') return;
        const port = r.running.ports[i];
        if (virtual) port.virtual = virtual.value.trim() || undefined;
        editRouterPort(
          net,
          r,
          i,
          ip.value.trim() ? 'ip address ' + ip.value.trim() + ' ' + mask.value.trim() : 'no ip address',
        );
        editRouterPort(net, r, i, state.value === 'off' ? 'shutdown' : 'no shutdown');
        if (v6) {
          delete port.v6;
          delete port.prefix6;
          Object.assign(port, parse6(v6.value));
        }
        if (tags) {
          const next: Tagged[] = [];
          for (const group of tags.value.split(',').filter((t) => t.trim())) {
            const [tag, ip = '-', mask = '-', addr6 = '-', vip, extra] = group.trim().split(/\s+/);
            const [vlan, encapsulation, ...rest] = tag.split('@').map(Number);
            if (
              rest.length ||
              (encapsulation !== undefined &&
                (!Number.isInteger(encapsulation) || encapsulation < 1 || encapsulation > 4094))
            )
              throw new Error('Use a VLAN or subinterface@tag from 1 to 4094.');
            const addr = {
              vlan,
              encapsulation,
              ip: ip === '-' ? '' : ip,
              mask: mask === '-' ? '255.255.255.0' : mask,
              ...parse6(addr6 === '-' ? '' : addr6),
              virtual: vip,
            };
            if (
              extra ||
              !Number.isInteger(vlan) ||
              vlan < 1 ||
              vlan > 4094 ||
              next.some((t) => t.vlan === vlan) ||
              next.length >= 64 ||
              !validAddress(addr.ip, addr.mask, vip)
            )
              throw new Error('Check subinterface VLANs and addresses. Use a dash to skip an address.');
            next.push(addr);
          }
          if (next.length) port.tags = next;
          else delete port.tags;
        }
      });
      const current = el<HTMLSelectElement>('router-port');
      current.value = String(i);
      current.dispatchEvent(new Event('change'));
    });
    root.append(
      portForm,
      peer,
      make('pre', showRouter(structuredClone(p), d, 'ip interface brief')),
      button('Save startup', () =>
        change((net) => {
          const r = getDevice(net, d.id);
          if (r.type === 'router') execute(net, r, { mode: 'exec' }, 'write memory');
        }),
      ),
      button('Reload router', () => {
        if (confirm('Reload router from startup settings?'))
          change((net) => {
            const r = getDevice(net, d.id);
            if (r.type === 'router') reload(net, r);
          }, true);
      }),
    );
  } else {
    submit(form, 'Rename', () => change((net) => rename(getDevice(net, d.id))));
    const portForm = make('form');
    const port = options(
      portForm,
      'Switch port',
      PORTS.map((name, i) => [i, name]),
    );
    port.id = 'switch-port';
    const mode = p.exercise
      ? options(portForm, 'Switchport mode', [
          ['access', 'Access'],
          ['trunk', 'Trunk'],
        ])
      : undefined;
    const native = p.exercise ? input(portForm, 'Native VLAN', '1', 'number') : undefined;
    const allowed = p.exercise ? input(portForm, 'Allowed VLANs', 'all') : undefined;
    const vlan = input(portForm, 'Access VLAN', '1', 'number');
    vlan.min = '1';
    vlan.max = '4094';
    vlan.required = true;
    const speed = options(portForm, 'Speed', [
      ['auto', 'Auto'],
      ['10', '10 Mb/s'],
      ['100', '100 Mb/s'],
    ]);
    const duplex = options(portForm, 'Duplex', [
      ['auto', 'Auto'],
      ['half', 'Half'],
      ['full', 'Full'],
    ]);
    const state = options(portForm, 'Admin state', [
      ['on', 'Enabled'],
      ['off', 'Shut down'],
    ]);
    const peer = make('div');
    const update = () => {
      const i = Number(port.value);
      const entry = d.running.ports[i];
      vlan.value = String(entry.vlan);
      if (mode && allowed && native) {
        mode.value = entry.trunk ? 'trunk' : 'access';
        allowed.value = entry.allowed?.join(',') ?? 'all';
        native.value = String(entry.native ?? 1);
      }
      speed.value = String(entry.speed ?? 'auto');
      duplex.value = entry.duplex ?? 'auto';
      state.value = entry.down ? 'off' : 'on';
      peer.textContent = `${PORTS[i]} · ${portInfo(p, d, i)} · ${entry.trunk ? 'Trunk' : entry.explicit ? 'Static access' : 'Default mode'}`;
    };
    port.onchange = update;
    update();
    submit(portForm, 'Apply port', () => {
      const index = Number(port.value);
      change((net) => {
        const sw = getDevice(net, d.id);
        if (sw.type !== 'switch') return;
        for (const cmd of [
          'switchport mode ' + (mode?.value ?? 'access'),
          ...(mode?.value === 'trunk'
            ? [
                'switchport trunk native vlan ' + native!.value,
                'switchport trunk allowed vlan ' + allowed!.value.replace(/\s/g, ''),
              ]
            : []),
          'switchport access vlan ' + vlan.value,
          'speed ' + speed.value,
          'duplex ' + duplex.value,
          state.value === 'on' ? 'no shutdown' : 'shutdown',
        ])
          execute(net, sw, { mode: 'port', ports: [index], range: false }, cmd);
      });
      const current = el<HTMLSelectElement>('switch-port');
      current.value = String(index);
      current.dispatchEvent(new Event('change'));
      current.focus({ preventScroll: true });
    });
    const header = make('div', undefined, 'sb-actions');
    header.append(
      button('Save startup', () =>
        change((net) => {
          const sw = getDevice(net, d.id);
          if (sw.type === 'switch') execute(net, sw, { mode: 'exec' }, 'write memory');
        }),
      ),
      button('Reload switch', () => {
        if (confirm('Reload from startup settings? Unsaved switch settings will be lost.'))
          change((net) => {
            const sw = getDevice(net, d.id);
            if (sw.type === 'switch') reload(net, sw);
          }, true);
      }),
    );
    root.append(portForm, peer, make('pre', vlanTable(d)), header);
    if (p.exercise) {
      const details = make('details'),
        sviForm = make('form');
      details.append(make('summary', 'VLAN interfaces and routing'), sviForm);
      const routing = options(
        sviForm,
        'IP routing',
        [
          ['on', 'On'],
          ['off', 'Off'],
        ],
        d.running.routing ? 'on' : 'off',
      );
      const gw = input(sviForm, 'Default gateway', d.running.gateway ?? '');
      const vid = input(sviForm, 'VLAN ID', String(d.running.svis[0]?.vlan ?? 1), 'number');
      vid.min = '1';
      vid.max = '4094';
      vid.required = true;
      const addr = input(sviForm, 'VLAN IPv4', ''),
        mask = input(sviForm, 'VLAN mask', '');
      const addr6 = input(sviForm, 'VLAN IPv6 / prefix', '');
      const admin = options(sviForm, 'VLAN interface', [
        ['on', 'Enabled'],
        ['off', 'Shut down'],
        ['remove', 'Remove'],
      ]);
      const show = () => {
        const entry = d.running.svis.find((a) => a.vlan === Number(vid.value));
        addr.value = entry?.ip ?? '';
        mask.value = entry?.mask ?? '255.255.255.0';
        addr6.value = entry ? ip6(entry) : '';
        admin.value = entry?.down ? 'off' : 'on';
      };
      vid.oninput = show;
      show();
      submit(sviForm, 'Apply VLAN interface', () => {
        change((net) => {
          const sw = getDevice(net, d.id);
          if (sw.type !== 'switch') return;
          const vlan = Number(vid.value);
          sw.running.routing = routing.value === 'on';
          const gateway = gw.value.trim();
          if (gateway) execute(net, sw, { mode: 'config' }, 'ip default-gateway ' + gateway);
          else delete sw.running.gateway;
          sw.running.svis = sw.running.svis.filter((a) => a.vlan !== vlan);
          if (admin.value !== 'remove') {
            const ip = addr.value.trim(),
              m = mask.value.trim();
            if (!validAddress(ip, m) || sw.running.svis.length >= 128)
              throw new Error('Check the VLAN interface address, mask and interface count.');
            execute(net, sw, { mode: 'config' }, 'vlan ' + vlan);
            sw.running.svis.push({ vlan, ip, mask: m, down: admin.value === 'off', ...parse6(addr6.value) });
          }
          clearTables(net);
        }, true);
        const current = root.querySelector('details');
        if (current) current.open = true;
      });
      details.append(
        make(
          'pre',
          d.running.svis
            .map(
              (a) => 'VLAN ' + a.vlan + ' · ' + [a.ip, ip6(a), a.down ? 'down' : 'enabled'].filter(Boolean).join(' '),
            )
            .join('\n'),
        ),
      );
      root.append(details);
    }
  }
  const actions = make('div', undefined, 'sb-actions');
  actions.append(
    button('Remove device', () => {
      if (confirm('Remove ' + deviceName(d) + ' and its cables?'))
        change((net) => {
          net.devices = net.devices.filter((n) => n.id !== d.id);
          forgetDevice(net, d.id);
          net.links = net.links.filter((l) => l.a.device !== d.id && l.b.device !== d.id);
          net.serial = net.serial.filter((c) => c.pc !== d.id && c.sw !== d.id);
          clearTables(net);
        }, true);
    }),
  );
  root.append(actions);
}
