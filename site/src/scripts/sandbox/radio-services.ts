import { type Project, type Device, type PC, deviceName, getDevice } from '../../lib/sandbox/model';
import { radioSchema, servicesSchema, service } from '../../lib/sandbox/protocols/schema';
import { setRadio } from '../../lib/sandbox/protocols/dhcp';
import { radioSettings, isAP, scan, cipherOf, savedRadio } from '../../lib/sandbox/protocols/wireless';
import { parseIpv4, maskToPrefix } from '../../lib/tools/ipv4';
import { parseIpv6 } from '../../lib/tools/ipv6';
import { button, dialog, input, make, options, submit } from './dom';
import type { Change } from './controls';

type Back = () => void;
const text = (field: HTMLInputElement) => field.value.trim() || undefined;
function page(title: string, back: Back) {
  const root = dialog(title);
  root.append(button('Back to protocols', back));
  return root;
}
export function radioDialog(p: Project, d: Device, change: Change, back: Back) {
  const client = d.type === 'pc';
  const root = page((client ? 'Wireless client' : 'Access point') + ' · ' + deviceName(d), back);
  const cfg = radioSettings(p, d);
  root.append(
    make(
      'p',
      client
        ? 'Choose Auto to roam when you move the client. A wireless profile replaces its wired connection until you reset it.'
        : 'Provide a free access port in the selected VLAN for each client. Keep a wired uplink for network access.',
    ),
  );
  if (client) {
    const list = make('ul', undefined, 'sb-beacons');
    list.setAttribute('aria-label', 'Nearby access points');
    for (const x of scan(p, d)) {
      const item = make('li');
      item.append(
        make('b', deviceName(x.ap) + ' · ' + x.settings.ssid),
        make('span', x.quality + '%'),
        make(
          'small',
          'Channel ' +
            x.settings.channel +
            ' · ' +
            x.settings.mode +
            ' · ' +
            cipherOf(x.settings) +
            ' · ' +
            x.signal +
            ' dBm',
        ),
      );
      list.append(item);
    }
    root.append(list.childElementCount ? list : make('p', 'No beacons detected.'));
  }
  if (savedRadio(p, d, 'starter')) {
    root.append(
      make('p', 'Try the radio settings observed when the Packet Tracer file opens. This changes only this device.'),
    );
    for (const kind of ['starter', 'completed'] as const)
      root.append(
        button('Use ' + kind + ' radio settings', () => {
          change((project) => {
            const device = getDevice(project, d.id);
            setRadio(project, device, savedRadio(project, device, kind));
          });
          back();
        }),
      );
  }
  const f = make('form');
  const enabled = options(
    f,
    'Radio',
    [
      ['on', 'On'],
      ['off', 'Off'],
    ],
    cfg?.enabled === false ? 'off' : 'on',
  );
  const ap = client
    ? options(
        f,
        'Access point',
        [
          [0, 'Auto · strongest signal'],
          ...p.devices.filter(isAP).map((a) => [a.id, deviceName(a)] as [number, string]),
        ],
        cfg?.ap ?? 0,
      )
    : undefined;
  const ssid = input(f, 'SSID', cfg?.ssid ?? 'Lab');
  const mode = options(
    f,
    'Security',
    [
      ['Open', 'Open'],
      ['WPA-Personal', 'WPA-PSK'],
      ['WPA2-Personal', 'WPA2-Personal'],
      ['802.1X', '802.1X'],
    ],
    cfg?.mode ?? 'WPA2-Personal',
  );
  const cipher = options(
    f,
    'Encryption',
    [
      ['AES', 'AES'],
      ['TKIP', 'TKIP'],
    ],
    cfg?.cipher ?? (cfg?.mode === 'WPA-Personal' ? 'TKIP' : 'AES'),
  );
  const address = client
    ? options(
        f,
        'IPv4 addressing',
        [
          ['manual', 'Keep manual address'],
          ['auto', 'DHCP with link-local fallback'],
        ],
        cfg?.dhcp ? 'auto' : 'manual',
      )
    : undefined;
  const profile = input(f, 'Key profile', cfg?.profile ?? 'lab');
  const identity = client ? input(f, 'Identity', cfg?.identity ?? 'student') : undefined;
  const channel = options(
    f,
    'Channel',
    Array.from({ length: 12 }, (_, n) => [n, n ? String(n) : 'Auto'] as [number, string]).slice(client ? 0 : 1),
    cfg?.channel ?? (client ? 0 : 6),
  );
  const power = client ? undefined : input(f, 'Power (0–30 dBm)', String(cfg?.power ?? 20), 'number');
  const vlan = client ? undefined : input(f, 'VLAN', String(cfg?.vlan ?? 1), 'number');
  const controller = client ? undefined : input(f, 'Controller IPv4', cfg?.controller ?? '');
  const radius = client ? undefined : input(f, 'RADIUS IPv4', cfg?.radius ?? '');
  mode.onchange = () => {
    if (radius) radius.parentElement!.hidden = mode.value !== '802.1X';
    cipher.parentElement!.hidden = mode.value === 'Open';
    profile.parentElement!.hidden = mode.value === 'Open';
    if (identity) identity.parentElement!.hidden = mode.value !== '802.1X';
  };
  mode.dispatchEvent(new Event('change'));
  mode.addEventListener('change', () => {
    cipher.value = mode.value === 'WPA-Personal' ? 'TKIP' : 'AES';
  });
  submit(f, 'Apply wireless', () => {
    const radio = radioSchema.safeParse({
      enabled: enabled.value === 'on',
      ssid: text(ssid),
      mode: mode.value,
      cipher: mode.value === 'Open' ? undefined : cipher.value,
      dhcp: client ? address?.value === 'auto' : undefined,
      profile: text(profile) ?? 'lab',
      identity: identity && text(identity),
      channel: +channel.value,
      power: power ? +power.value : 20,
      vlan: vlan ? +vlan.value : (cfg?.vlan ?? 1),
      ap: ap && (+ap.value || undefined),
      controller: controller && text(controller),
      radius: radius && mode.value === '802.1X' ? text(radius) : undefined,
    });
    if (!radio.success)
      throw new Error(
        'Check the SSID (1–32 characters), VLAN, power and profile. Use letters, digits, dots, dashes and underscores for profiles and identities.',
      );
    change((project) => {
      setRadio(project, getDevice(project, d.id), radio.data);
    });
    back();
  });
  root.append(
    f,
    make(
      'p',
      'Use fictional labels only. The key profile must match on both radios. Never enter real credentials.',
      'sb-muted',
    ),
  );
  if (d.radio)
    root.append(
      button('Reset wireless', () => {
        change((project) => {
          setRadio(project, getDevice(project, d.id));
        });
        back();
      }),
    );
}

type Settings = NonNullable<PC['services']>;
export function serviceDialog(current: () => Project, id: number, change: Change, back: Back, section = 'client') {
  const d = getDevice(current(), id);
  const root = page('Services · ' + deviceName(d), back);
  const cfg = d.services ?? {};
  const group = options(
    root,
    'Settings',
    [
      ['client', 'Client settings'],
      ['servers', 'Listeners'],
      ['zone', 'DNS records'],
      ['pages', 'Web pages'],
      ['accounts', 'Mail and accounts'],
      ['pool', 'DHCP pool'],
    ],
    section,
  );
  const refresh = () => serviceDialog(current, id, change, back, group.value);
  group.onchange = refresh;
  function apply(update: Settings, again = false) {
    const next = servicesSchema.safeParse({ ...cfg, ...update });
    if (!next.success)
      throw new Error('Check ' + next.error.issues[0].path.join(' ') + ' · use valid addresses, names and ranges.');
    change((p) => {
      getDevice(p, id).services = next.data;
    });
    if (again) refresh();
    else back();
  }
  const f = make('form');
  root.append(f);
  if (section === 'client') {
    const resolver = input(f, 'DNS server', cfg.resolver ?? '');
    const mailServer = input(f, 'Mail server', cfg.mailServer ?? '');
    const mailbox = input(f, 'Mailbox name', cfg.mailbox ?? '');
    const ext = input(f, 'Phone extension', cfg.extension ?? '');
    submit(f, 'Save client', () =>
      apply({
        resolver: text(resolver),
        mailServer: text(mailServer),
        mailbox: text(mailbox)?.toLowerCase(),
        extension: text(ext),
      }),
    );
    root.append(make('p', 'Leave fields blank to use the lab or DHCP defaults.', 'sb-muted'));
  } else if (section === 'servers') {
    const controls = service.options
      .filter((n) => n !== 'ssh')
      .map((name) => {
        const flag = cfg.servers?.find((x) => x.name === name)?.on;
        const select = options(
          f,
          name.toUpperCase(),
          [
            ['', 'Lab default'],
            ['on', 'On'],
            ['off', 'Off'],
          ],
          flag === undefined ? '' : flag ? 'on' : 'off',
        );
        return { name, select };
      });
    submit(f, 'Save listeners', () =>
      apply({
        servers: controls.filter((c) => c.select.value).map((c) => ({ name: c.name, on: c.select.value === 'on' })),
      }),
    );
    root.append(
      make(
        'p',
        'Create records, pages, accounts and pools from Settings. Listener overrides take precedence over lab defaults.',
        'sb-muted',
      ),
    );
  } else if (section === 'accounts') {
    const domain = input(f, 'Mail domain', cfg.domain ?? '');
    const users = input(f, 'Usernames', cfg.users?.join(', ') ?? '');
    submit(f, 'Save accounts', () =>
      apply({
        domain: text(domain)?.toLowerCase(),
        users: text(users)
          ?.toLowerCase()
          .split(/[,\s]+/)
          .filter(Boolean),
      }),
    );
    root.append(
      make('p', 'Use comma-separated fictional names for SMTP, POP3 and RADIUS. Never enter credentials.', 'sb-muted'),
    );
  } else if (section === 'zone') {
    const name = input(f, 'Record name', '');
    const type = options(
      f,
      'Record type',
      ['A', 'AAAA', 'CNAME', 'MX'].map((x) => [x, x]),
    );
    const value = input(f, 'Record value', '');
    const ttl = input(f, 'TTL (seconds)', '300', 'number');
    submit(f, 'Save record', () => {
      const host = name.value.trim().toLowerCase(),
        data = value.value.trim();
      if (
        type.value === 'A'
          ? !parseIpv4(data).ok
          : type.value === 'AAAA'
            ? !parseIpv6(data).ok
            : !/^[a-z\d][a-z\d.-]*$/i.test(data)
      )
        throw new Error('Value must match the record type.');
      const zone = (cfg.zone ?? []).filter((t) => t.name !== host || t.type !== type.value);
      zone.push({ name: host, type: type.value as (typeof zone)[number]['type'], value: data, ttl: +ttl.value });
      apply({ zone }, true);
    });
    for (const r of cfg.zone ?? [])
      root.append(
        button('Remove · ' + r.name + ' ' + r.type + ' ' + r.value + ' · ' + r.ttl + ' s', () =>
          apply({ zone: cfg.zone!.filter((t) => r !== t) }, true),
        ),
      );
    if (cfg.zone) root.append(button('Restore lab records', () => apply({ zone: undefined }, true)));
  } else if (section === 'pages') {
    const certificate = input(f, 'Certificate name', cfg.certificate ?? '');
    const path = input(f, 'Page path', '/');
    const body = input(f, 'Page text', cfg.pages?.find((t) => t.path === '/')?.text ?? '');
    path.onchange = () => {
      body.value = cfg.pages?.find((t) => t.path === path.value)?.text ?? '';
    };
    submit(f, 'Save page', () => {
      if (!/^\/\S*$/.test(path.value)) throw new Error('Start the path with / and omit spaces.');
      const pages = (cfg.pages ?? []).filter((t) => t.path !== path.value);
      pages.push({ path: path.value, text: body.value });
      apply({ pages, certificate: text(certificate)?.toLowerCase() }, true);
    });
    for (const r of cfg.pages ?? [])
      root.append(button('Remove · ' + r.path, () => apply({ pages: cfg.pages!.filter((t) => t !== r) }, true)));
    root.append(
      make(
        'p',
        'Pages contain plain text. Turn on HTTP or HTTPS in Listeners. HTTPS checks the certificate name.',
        'sb-muted',
      ),
    );
  } else {
    const pool = cfg.staticPool;
    const first = input(f, 'First IPv4', pool?.start ?? ''),
      last = input(f, 'Last IPv4', pool?.end ?? ''),
      mask = input(f, 'Subnet mask', pool?.mask ?? '255.255.255.0');
    const gateway = input(f, 'Gateway', pool?.gateway ?? ''),
      dns = input(f, 'DNS server', pool?.dns ?? ''),
      seconds = input(f, 'Lease (seconds)', String(pool?.seconds ?? 3600), 'number');
    submit(f, 'Save pool', () => {
      const start = parseIpv4(first.value),
        end = parseIpv4(last.value),
        gw = parseIpv4(gateway.value),
        bits = parseIpv4(mask.value);
      if (!start.ok || !end.ok || !gw.ok || !bits.ok || !maskToPrefix(bits.data).ok)
        throw new Error('Enter valid IPv4 addresses and a contiguous mask.');
      const base = gw.data & bits.data,
        top = base + (0xffffffffn ^ bits.data);
      if (start.data > end.data || [start.data, end.data, gw.data].some((x) => x <= base || x >= top))
        throw new Error('Use a host range in the gateway subnet.');
      apply({
        staticPool: {
          start: first.value,
          end: last.value,
          mask: mask.value,
          gateway: gateway.value,
          dns: text(dns),
          seconds: +seconds.value,
        },
      });
    });
    if (pool) root.append(button('Remove pool', () => apply({ staticPool: undefined })));
  }
}
