import { z } from 'astro/zod';
import { controlField, protocolState, radioSchema, servicesSchema } from './protocols/schema';
import { maskToPrefix, parseIpv4 } from '../tools/ipv4';
import { parseIpv6 } from '../tools/ipv6';
import { buildNetwork, scenarioFor } from './networks/build';
import { readExercise } from './workshops/file';

export const MAX_DEVICES = 32;
export const FILE_LIMIT = 5 * 1024 * 1024;
export const PORTS = [...Array.from({ length: 24 }, (_, i) => 'Fa0/' + (i + 1)), 'Gi0/1', 'Gi0/2'];
export const DEFAULT_MASK = '255.255.255.0';
export const label = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,30}$/);
const id = z.number().int().min(1).max(65535);
const vlan = z.number().int().min(1).max(4094);
const ip = z
  .string()
  .max(15)
  .refine((s) => parseIpv4(s).ok && s.trim() === s);
const percent = z.number().min(0).max(100);
const placement = { x: percent, y: percent };
const v6 = z
  .string()
  .max(45)
  .refine((s) => parseIpv6(s).ok && s === s.trim())
  .optional();
const dualStack = { v6, prefix6: z.number().int().min(1).max(128).optional() };
const address = z
  .strictObject({
    ...dualStack,
    gateway6: v6,
    ip: z.union([ip, z.literal('')]),
    mask: ip,
    gateway: z.union([ip, z.literal('')]),
  })
  .refine((a) => validAddress(a.ip, a.mask, a.gateway));

export function numberOf(raw: string) {
  const parsed = parseIpv4(raw);
  if (!parsed.ok) throw new Error(parsed.message);
  return Number(parsed.data);
}

export function validAddress(host: string, mask: string, gateway = '') {
  const parsed = parseIpv4(mask);
  if (!parsed.ok) return false;
  const prefix = maskToPrefix(parsed.data);
  if (!prefix.ok || prefix.data < 1 || prefix.data > 30) return false;
  const suffix = 0xffffffffn ^ parsed.data;
  for (const value of [host, gateway]) {
    if (!value) continue;
    const addr = parseIpv4(value);
    if (
      !addr.ok ||
      addr.data >> 24n === 0n ||
      addr.data >> 24n >= 224n ||
      (addr.data & suffix) === 0n ||
      (addr.data & suffix) === suffix
    )
      return false;
  }
  return !gateway || (!!host && host !== gateway && sameSubnet(host, gateway, mask));
}

export function sameSubnet(a: string, b: string, mask: string) {
  return ((numberOf(a) ^ numberOf(b)) & numberOf(mask)) === 0;
}

const portNumber = z.number().int().min(1).max(24);
const host = z.strictObject({ name: label, port: portNumber, ip, ...placement });
const group = z.strictObject({
  vlan,
  name: label,
  first: portNumber,
  last: portNumber,
  hosts: z.array(host).min(2).max(24),
});
const unique = (items: unknown[]) => new Set(items).size === items.length;
const lesson = {
  id: z.string().regex(/^PTL-\d{4}$/),
  revision: z.literal(1),
  title: z.string().min(1).max(55),
  mask: ip,
};
const vlanActivity = z
  .strictObject({
    ...lesson,
    kind: z.literal('access-vlans'),
    switchName: label,
    groups: z.array(group).min(2).max(12),
    management: z.strictObject({ vlan, name: label, ip }),
  })
  .refine((a) => {
    const hosts = a.groups.flatMap((g) => g.hosts);
    const vs = [...a.groups, a.management];
    const ranges = a.groups.flatMap((g) => PORTS.slice(g.first - 1, g.last));
    return (
      unique([1, ...vs.map((v) => v.vlan)]) &&
      unique(vs.map((v) => v.name)) &&
      unique(hosts.map((h) => h.port)) &&
      unique(ranges) &&
      unique([a.switchName, ...hosts.map((h) => h.name)]) &&
      unique([a.management.ip, ...hosts.map((h) => h.ip)]) &&
      validAddress(a.management.ip, a.mask) &&
      a.groups.every((g) =>
        g.hosts.every(
          (h) =>
            h.port >= g.first &&
            h.port <= g.last &&
            validAddress(h.ip, a.mask) &&
            sameSubnet(h.ip, g.hosts[0].ip, a.mask),
        ),
      )
    );
  }, 'Check VLAN names, ranges, addresses and physical port assignments.');
const station = z.strictObject({ name: label, ...placement });
const lan = z.strictObject({
  gateway: ip,
  switch: station.extend({ ip: ip.optional() }),
  hosts: z.array(host).min(1).max(24),
});
const consoleActivity = z
  .strictObject({
    ...lesson,
    kind: z.literal('ios-console'),
    switch: station.extend({ ip }),
    admin: host,
    gateway: ip,
  })
  .refine(
    (a) =>
      unique([a.admin.ip, a.switch.ip, a.gateway]) &&
      a.switch.name !== a.admin.name &&
      validAddress(a.switch.ip, a.mask, a.gateway) &&
      validAddress(a.admin.ip, a.mask, a.gateway),
    'Check management addresses.',
  );
const routed = { ...lesson, router: station };
const endpoint = z.strictObject({ device: id, port: z.number().int().min(0).max(25) });
const linkSchema = z.strictObject({ a: endpoint, b: endpoint });
const protocol = z.enum(['cdp', 'lldp']);
const discoveryActivity = z
  .strictObject({
    ...lesson,
    kind: z.literal('discovery'),
    protocol,
    nodes: z
      .array(station.extend({ type: z.enum(['router', 'switch', 'pc']), ip, other: ip.optional() }))
      .min(2)
      .max(MAX_DEVICES),
    cables: z.array(linkSchema).min(1).max(MAX_DEVICES),
  })
  .refine(
    (a) =>
      unique(a.nodes.map((n) => n.name)) &&
      a.nodes[0].type === 'router' &&
      a.nodes.every(
        (n) =>
          validAddress(n.ip, a.mask) &&
          (!n.other || (validAddress(n.other, a.mask) && !sameSubnet(n.ip, n.other, a.mask))),
      ) &&
      a.cables.every((c) => [c.a, c.b].every((ep) => ep.device <= a.nodes.length)),
  );
const staticRoute = z
  .strictObject({
    network: ip,
    mask: ip,
    via: ip,
    distance: z.number().int().min(1).max(254),
  })
  .refine((r) => {
    const bits = numberOf(r.mask);
    return (
      /^1*0*$/.test(bits.toString(2).padStart(32, '0')) &&
      (numberOf(r.network) & bits) >>> 0 === numberOf(r.network) &&
      r.via !== '0.0.0.0'
    );
  }, 'Use an aligned network and a contiguous mask.');
export type StaticRoute = z.infer<typeof staticRoute>;
export function parseRoute(network: string, mask: string, via: string, distance = 1) {
  const result = staticRoute.safeParse({ network, mask, via, distance });
  if (!result.success) throw new Error('Enter a valid network, mask, next hop and optional distance (1–254).');
  return result.data;
}
const routedLab = z
  .strictObject({
    ...lesson,
    kind: z.literal('static-routing'),
    exercise: z.enum(['trace', 'branches']),
    routers: z
      .array(
        station.extend({
          ports: z
            .array(
              z
                .strictObject({ ip, mask: ip })
                .refine((port) => validAddress(port.ip, port.mask))
                .nullable(),
            )
            .min(2)
            .max(3),
          routes: z.array(staticRoute).max(64),
        }),
      )
      .length(3),
    hosts: z
      .array(station.extend({ ip, gateway: ip, initialGateway: ip.optional() }))
      .min(2)
      .max(3),
    cables: z.array(linkSchema).min(4).max(5),
  })
  .refine(
    (a) =>
      a.hosts.length === (a.exercise === 'trace' ? 2 : 3) &&
      a.hosts.every((h) => validAddress(h.ip, a.mask, h.gateway) && validAddress(h.ip, a.mask, h.initialGateway)),
  );
export const activitySchema = z
  .discriminatedUnion('kind', [
    routedLab,
    discoveryActivity,
    vlanActivity,
    consoleActivity,
    z.strictObject({ ...routed, kind: z.literal('mac-learning'), lans: z.tuple([lan]), unused: ip }),
    z.strictObject({ ...routed, kind: z.literal('gateway'), lans: z.tuple([lan, lan]), wrong: ip }),
    z.strictObject({ ...routed, kind: z.literal('link-diagnostics'), lans: z.tuple([lan, lan]) }),
  ])
  .refine((a) => {
    if (!('lans' in a)) return true;
    const names = [a.router.name];
    const testAddress = a.kind === 'gateway' ? a.wrong : a.kind === 'mac-learning' ? a.unused : undefined;
    for (const [i, network] of a.lans.entries()) {
      const { gateway, hosts } = network;
      const ips = [
        ...hosts.map((h) => h.ip),
        ...(network.switch.ip ? [network.switch.ip] : []),
        ...(i === 0 && testAddress ? [testAddress] : []),
      ];
      names.push(network.switch.name, ...hosts.map((h) => h.name));
      if (
        !unique(ips) ||
        !unique(hosts.map((h) => h.port)) ||
        !ips.every((addr) => validAddress(addr, a.mask, gateway))
      )
        return false;
    }
    return (
      names.length <= MAX_DEVICES &&
      unique(names) &&
      (a.kind === 'gateway'
        ? a.lans[0].hosts.length === 2 &&
          a.lans[1].hosts.length === 1 &&
          a.lans.every((l) => !!l.switch.ip) &&
          !sameSubnet(a.lans[0].gateway, a.lans[1].gateway, a.mask)
        : a.kind === 'link-diagnostics'
          ? a.lans.every((l) => l.hosts.length === 1) && !sameSubnet(a.lans[0].gateway, a.lans[1].gateway, a.mask)
          : a.lans[0].hosts.length === 3)
    );
  }, 'Check LAN count, unique devices, ports and local addresses.');
export type Activity = z.infer<typeof activitySchema> | { kind: 'network'; id: string; title: string; revision: 1 };
export type RoutedActivity = Extract<Activity, { lans: unknown }>;

const lineSettings = z.strictObject({ password: z.boolean(), login: z.boolean(), synchronous: z.boolean() });
const management = z.strictObject({
  secret: z.boolean(),
  encryption: z.boolean(),
  banner: z
    .string()
    .max(180)
    .regex(/^[^\r\n]*$/),
  console: lineSettings,
  vty: lineSettings,
});
export function initialManagement(): z.infer<typeof management> {
  const line = { password: false, login: false, synchronous: false };
  return { secret: false, encryption: false, banner: '', console: { ...line }, vty: { ...line } };
}

const discoveryOptions = { cdp: z.boolean().optional(), lldp: z.boolean().optional() };
const advertisements = {
  cdp: z.boolean().optional(),
  transmit: z.boolean().optional(),
  receive: z.boolean().optional(),
};
const access = z.strictObject({
  ...advertisements,
  trunk: z.boolean().optional(),
  native: vlan.optional(),
  allowed: z.array(vlan).max(128).optional(),
  vlan,
  explicit: z.boolean(),
  speed: z.union([z.literal(10), z.literal(100)]).optional(),
  duplex: z.enum(['full', 'half']).optional(),
  down: z.boolean(),
  description: z
    .string()
    .max(96)
    .regex(/^[^\r\n]*$/),
});
const svi = z
  .strictObject({ ...dualStack, vlan, ip: z.union([ip, z.literal('')]), mask: ip, down: z.boolean() })
  .refine((s) => validAddress(s.ip, s.mask));
export const settings = z.strictObject({
  control: controlField,
  ...discoveryOptions,
  routing: z.boolean().optional(),
  name: label,
  gateway: ip.optional(),
  admin: management.optional(),
  ports: z.array(access).length(PORTS.length),
  svis: z
    .array(svi)
    .max(128)
    .refine((items) => unique(items.map((s) => s.vlan))),
});
const base = {
  radio: radioSchema.optional(),
  services: servicesSchema.optional(),
  id,
  slot: id.optional(),
  ...placement,
  role: z
    .enum(['Server', 'Access point', 'Phone', 'Wireless client', 'Controller', 'Firewall', 'IoT', 'Multilayer switch'])
    .optional(),
};
const pcSchema = z.strictObject({ ...base, type: z.literal('pc'), name: label, address });
export const ROUTER_PORTS = ['Gi0/0/0', 'Gi0/0/1'];
const layer3 = { ...dualStack, ip: z.union([ip, z.literal('')]), mask: ip, virtual: ip.optional() };
const tagged = z
  .strictObject({ ...layer3, vlan, encapsulation: vlan.optional() })
  .refine((a) => validAddress(a.ip, a.mask, a.virtual));
const routedPort = z
  .strictObject({
    ...advertisements,
    ...layer3,
    tags: z
      .array(tagged)
      .max(64)
      .refine((t) => unique(t.map((a) => a.vlan)))
      .optional(),
    down: z.boolean(),
    description: access.shape.description,
  })
  .refine((s) => validAddress(s.ip, s.mask, s.virtual));
export const routerSettings = z
  .strictObject({
    control: controlField,
    ...discoveryOptions,
    name: label,
    ports: z.array(routedPort).min(2).max(8),
    routes: z.array(staticRoute).max(64).optional(),
    shortNames: z.boolean().optional(),
  })
  .refine(
    (cfg) => cfg.ports.every((a, i) => cfg.ports.every((b, j) => j <= i || !overlap(a, b))),
    'Router interfaces must use separate networks.',
  );
const routerSchema = z.strictObject({
  ...base,
  type: z.literal('router'),
  running: routerSettings,
  startup: routerSettings.nullable(),
});
export function overlap(a: { ip: string; mask: string }, b: { ip: string; mask: string }) {
  return !!(a.ip && b.ip && (sameSubnet(a.ip, b.ip, a.mask) || sameSubnet(a.ip, b.ip, b.mask)));
}
const switchSchema = z.strictObject({
  ...base,
  type: z.literal('switch'),
  running: settings,
  startup: settings.nullable(),
  vlans: z
    .array(z.strictObject({ id: vlan, name: label }))
    .max(128)
    .refine(
      (vs) =>
        unique(vs.map((v) => v.id)) &&
        unique(vs.map((v) => v.name)) &&
        vs.some((v) => v.id === 1 && v.name === 'default'),
    ),
});
const time = z.number().int().nonnegative().max(1e12);
const sourcePort = z.number().int().min(0).max(7).optional();
const observations = z.enum([
  'serial',
  'help',
  'completion',
  'reboot',
  'login',
  'enable',
  'empty-arp',
  'empty-mac',
  'read-arp',
  'read-mac',
  'clear-mac',
  'clear-arp',
  'age',
  'local',
  'gateway',
  'third',
  'unknown',
  'known',
  'timeout',
  'missing',
  'wrong',
  'down',
  'routed',
  'inspect-ip',
  'inspect-route',
  'traced',
  'source-ping',
  'inspect-interfaces',
  'inspect-physical',
  'read-cdp',
  'read-lldp',
  'age-cdp',
  'read-detail',
  'disable-cdp',
  'four-learned',
  'relearned',
]);
const projectSchema = z.strictObject({
  runtime: protocolState.optional(),
  format: z.literal('netwaypoint'),
  version: z.literal(1),
  lesson: z.string().max(96).nullable(),
  exercise: z
    .strictObject({
      format: z.literal('netwaypoint'),
      kind: z.literal('workshop'),
      version: z.literal(1),
      lesson: z.string().max(96),
      values: z.record(z.string(), z.string()),
      baseline: z.record(z.string(), z.string()),
      notes: z.string().max(4000),
    })
    .optional(),
  revision: z.literal(1),
  devices: z.array(z.discriminatedUnion('type', [pcSchema, switchSchema, routerSchema])).max(MAX_DEVICES),
  serial: z
    .array(z.strictObject({ pc: id, sw: id }))
    .max(MAX_DEVICES / 2)
    .default([]),
  links: z.array(linkSchema).max(MAX_DEVICES * 2),
  neighbors: z
    .array(z.strictObject({ local: endpoint, remote: endpoint, protocol, at: time }))
    .max(MAX_DEVICES * 8)
    .optional(),
  clock: time,
  mac: z.array(z.strictObject({ ...endpoint.shape, vlan, source: id, sourcePort, at: time })).max(2048),
  arp: z.array(z.strictObject({ device: id, ip, source: id, sourcePort, at: time })).max(2048),
  evidence: z.strictObject({
    ranges: z.array(vlan).max(128),
    inspectedVlans: z.boolean(),
    inspectedPorts: z.boolean(),
    prediction: z.boolean(),
    observed: z.array(observations).max(observations.options.length).refine(unique).default([]),
  }),
});
export type Project = z.infer<typeof projectSchema>;
export type Device = Project['devices'][number];
export type Switch = Extract<Device, { type: 'switch' }>;
export type Router = Extract<Device, { type: 'router' }>;
export type Observation = z.infer<typeof observations>;
export function mark(p: Project, ...events: Observation[]) {
  if (p.lesson) for (const event of events) if (!p.evidence.observed.includes(event)) p.evidence.observed.push(event);
}
export type PC = Extract<Device, { type: 'pc' }>;
export type Endpoint = z.infer<typeof endpoint>;
export type Link = z.infer<typeof linkSchema>;
export type Settings = Switch['running'];

export function emptyProject(): Project {
  return {
    format: 'netwaypoint',
    version: 1,
    lesson: null,
    revision: 1,
    devices: [],
    serial: [],
    links: [],
    clock: 0,
    mac: [],
    arp: [],
    evidence: { ranges: [], inspectedVlans: false, inspectedPorts: false, prediction: false, observed: [] },
  };
}

export const deviceName = (d: Device) => (d.type === 'pc' ? d.name : d.running.name);
export const portsOfDevice = (d: Device) =>
  d.type === 'pc'
    ? ['Fa0']
    : d.type === 'router'
      ? d.running.ports.map((_, i) => (d.running.shortNames ? 'Gi0/' : 'Gi0/0/') + i)
      : PORTS;
export const portName = (d: Device, port: number) => portsOfDevice(d)[port];
export const macOf = (id: number, port = 0) =>
  '0200.' + port.toString(16).padStart(4, '0') + '.' + id.toString(16).padStart(4, '0');
export const getDevice = (p: Project, id: number) => {
  const d = p.devices.find((d) => d.id === id);
  if (!d) throw new Error('Choose an existing device.');
  return d;
};
export const atPort = (a: Endpoint, b: Endpoint) => a.device === b.device && a.port === b.port;
export function neighbor(p: Project, port: Endpoint) {
  for (const l of p.links) {
    if (atPort(l.a, port)) return l.b;
    if (atPort(l.b, port)) return l.a;
  }
}
export function enabled(p: Project, end: Endpoint) {
  const d = getDevice(p, end.device);
  if (d.type === 'switch' && securityShutdown(p, d.id, end.port)) return false;
  return d.type === 'pc' || !d.running.ports[end.port].down;
}
export function securityShutdown(p: Project, device: number, port: number) {
  return !!p.runtime?.secure.some((row) => row.device === device && row.port === port && row.down);
}
export function up(p: Project, end: Endpoint) {
  const other = neighbor(p, end);
  if (!other || !enabled(p, end) || !enabled(p, other)) return false;
  const { speed, remoteSpeed } = physicalLink(p, end);
  return !speed || !remoteSpeed || speed === remoteSpeed;
}
// PCs negotiate at up to 100 Mb/s. Duplex differences degrade a live link.
export function physicalLink(p: Project, end: Endpoint) {
  const settings = (point: Endpoint | undefined): { max?: number; speed?: number; duplex?: 'full' | 'half' } => {
    if (!point) return {};
    const d = getDevice(p, point.device);
    if (d.type === 'pc') return { max: 100 };
    if (d.type === 'router') return { max: 1000 };
    return { max: point.port < 24 ? 100 : 1000, ...d.running.ports[point.port] };
  };
  const local = settings(end),
    peer = settings(neighbor(p, end));
  return {
    speed: local.speed,
    remoteSpeed: peer.speed,
    rate: local.speed ?? peer.speed ?? Math.min(local.max ?? 100, peer.max ?? 1000),
    duplex: local.duplex ?? peer.duplex ?? 'full',
    mismatch: !!local.duplex && !!peer.duplex && local.duplex !== peer.duplex,
  };
}
export function sviUp(p: Project, sw: Switch, vlan: number) {
  return (
    sw.vlans.some((v) => v.id === vlan) &&
    sw.running.svis.some((s) => !s.down && s.vlan === vlan) &&
    sw.running.ports.some(
      (port, i) =>
        (port.trunk ? !port.allowed || port.allowed.includes(vlan) : port.vlan === vlan) &&
        up(p, { device: sw.id, port: i }),
    )
  );
}

export function defaults(name = 'Switch'): Settings {
  return { name, ports: PORTS.map(() => ({ vlan: 1, explicit: false, down: false, description: '' })), svis: [] };
}
export function routerDefaults(name = 'Router'): Router['running'] {
  return { name, ports: ROUTER_PORTS.map(() => ({ ip: '', mask: DEFAULT_MASK, down: true, description: '' })) };
}

export function addDevice(p: Project, type: Device['type'], x: number, y: number, title?: string) {
  if (p.devices.length >= MAX_DEVICES) throw new Error('This version supports up to 32 devices.');
  let id = 1;
  while (p.devices.some((d) => d.id === id)) id++;
  const name = title ?? (type === 'pc' ? 'PC' : type === 'router' ? 'R' : 'SW') + id;
  const d: Device =
    type === 'pc'
      ? { id, type, x, y, name, address: { ip: '', mask: DEFAULT_MASK, gateway: '' } }
      : type === 'router'
        ? { id, type, x, y, running: routerDefaults(name), startup: null }
        : { id, type, x, y, running: defaults(name), startup: null, vlans: [{ id: 1, name: 'default' }] };
  p.devices.push(d);
  return d;
}

// The original flooding engine requires an acyclic fabric. The network
// activities use a bounded VLAN-aware walk that permits redundant cables.
export function connect(p: Project, a: Endpoint, b: Endpoint) {
  for (const end of [a, b]) {
    const d = getDevice(p, end.device);
    if (!Number.isInteger(end.port) || end.port < 0 || end.port >= portsOfDevice(d).length)
      throw new Error('Choose a valid Ethernet port.');
    if (neighbor(p, end)) throw new Error('Port already in use. Disconnect the existing cable first.');
  }
  // A router terminates an Ethernet segment. Two routed links may share a switch fabric.
  const reached = new Set([a.device]);
  for (const id of reached) {
    if (getDevice(p, id).type === 'router') continue;
    for (const link of p.links) {
      if (link.a.device === id) reached.add(link.b.device);
      if (link.b.device === id) reached.add(link.a.device);
    }
  }
  if (
    a.device === b.device ||
    (!p.exercise &&
      !p.devices.some((d) => d.type === 'switch' && d.running.control) &&
      getDevice(p, b.device).type !== 'router' &&
      reached.has(b.device))
  )
    throw new Error('That cable would create a loop. Spanning tree is not supported yet.');
  if (p.links.length >= MAX_DEVICES * 2) throw new Error('Cable limit reached.');
  p.links.push({ a, b });
}

export function clearTables(p: Project) {
  p.mac = [];
  p.arp = [];
  if (p.runtime) p.runtime.nd = [];
}

// Out-of-band console connections never carry Ethernet frames or create a switching loop.
export function attachConsole(p: Project, pc: number, sw: number) {
  if (getDevice(p, pc).type !== 'pc' || getDevice(p, sw).type !== 'switch')
    throw new Error('Connect a PC to a switch console.');
  if (p.serial.some((c) => c.pc === pc || c.sw === sw)) throw new Error('That console connection is already in use.');
  p.serial.push({ pc, sw });
}
export function start(activity: Activity, wired = true) {
  if (activity.kind === 'network') return buildNetwork(activity.id, wired);
  const p = emptyProject();
  p.lesson = activity.id;
  if (activity.kind === 'static-routing') {
    for (const node of activity.routers) {
      const router = addDevice(p, 'router', node.x, node.y, node.name) as Router;
      router.running.shortNames = activity.exercise === 'trace';
      router.running.routes = structuredClone(node.routes);
      router.running.ports = node.ports.map((port) => ({
        ip: port?.ip ?? '',
        mask: port?.mask ?? activity.mask,
        down: !port,
        description: '',
      }));
      router.startup = structuredClone(router.running);
    }
    for (const host of activity.hosts) {
      const pc = addDevice(p, 'pc', host.x, host.y, host.name) as PC;
      if (wired) pc.address = { ip: host.ip, mask: activity.mask, gateway: host.initialGateway ?? host.gateway };
    }
    if (wired) for (const cable of activity.cables) connect(p, cable.a, cable.b);
    return p;
  }
  if (activity.kind === 'discovery') {
    const r = activity.nodes[0];
    for (const node of activity.nodes) {
      const d = addDevice(p, node.type, node.x, node.y, node.name);
      const gateway = r.other && sameSubnet(r.other, node.ip, activity.mask) ? r.other : r.ip;
      if (d.type === 'pc') d.address = { ip: node.ip, mask: activity.mask, gateway };
      else {
        if (d.type === 'switch') {
          d.running.gateway = gateway;
          d.running.svis.push({ vlan: 1, ip: node.ip, mask: activity.mask, down: false });
        } else {
          d.running.shortNames = !!node.other;
          [node.ip, node.other].forEach((ip, i) => {
            if (ip) d.running.ports[i] = { ip, mask: activity.mask, down: false, description: '' };
          });
        }
        d.startup = structuredClone(d.running);
      }
    }
    if (wired) for (const link of activity.cables) connect(p, link.a, link.b);
    return p;
  }
  const addPC = (h: z.infer<typeof host>, sw: Switch, gateway: string) => {
    const pc = addDevice(p, 'pc', h.x, h.y, h.name) as PC;
    if (wired) {
      pc.address = { ip: h.ip, mask: activity.mask, gateway };
      connect(p, { device: pc.id, port: 0 }, { device: sw.id, port: h.port - 1 });
    }
    return pc;
  };
  if (activity.kind === 'ios-console') {
    const sw = addDevice(p, 'switch', activity.switch.x, activity.switch.y, 'Switch') as Switch;
    const pc = addPC(activity.admin, sw, activity.gateway);
    if (wired) attachConsole(p, pc.id, sw.id);
    return p;
  }
  if (activity.kind !== 'access-vlans') {
    const { router, mask } = activity;
    const r = addDevice(p, 'router', router.x, router.y, router.name) as Router;
    if (activity.kind === 'link-diagnostics') r.running.shortNames = true;
    for (const [i, lan] of activity.lans.entries()) {
      const s = lan.switch;
      const sw = addDevice(p, 'switch', s.x, s.y, s.name) as Switch;
      if (s.ip) {
        sw.running.gateway = lan.gateway;
        sw.running.svis.push({ ip: s.ip, mask, down: false, vlan: 1 });
      }
      if (activity.kind === 'link-diagnostics' && i === 0) {
        const access = sw.running.ports[lan.hosts[0].port - 1];
        access.speed = 10;
        access.duplex = 'half';
      }
      sw.startup = structuredClone(sw.running);
      r.running.ports[i] = { ip: lan.gateway, mask, description: 'Gateway for LAN ' + (i + 1), down: false };
      if (activity.kind === 'link-diagnostics' && i === 1) r.running.ports[i].down = true;
      if (wired) connect(p, { device: r.id, port: i }, { device: sw.id, port: 24 });
      for (const [j, h] of lan.hosts.entries())
        addPC(h, sw, activity.kind === 'gateway' && i === 0 && j === 0 ? '' : lan.gateway);
    }
    r.startup = structuredClone(r.running);
    return p;
  }
  const sw = addDevice(p, 'switch', 50, 50, activity.switchName) as Switch;
  for (const g of activity.groups) for (const h of g.hosts) addPC(h, sw, '');
  return p;
}

export function readProject(raw: unknown, activity: Activity) {
  if (activity.kind === 'network' && (raw as { kind?: unknown } | null)?.kind === 'workshop') {
    return buildNetwork(activity.id, true, readExercise(raw, activity.id, scenarioFor(activity.id)));
  }
  const result = projectSchema.safeParse(raw);
  if (!result.success) throw new Error('Invalid or unsupported NetWaypoint project. Check the file and version.');
  const p = result.data;
  if (activity.kind === 'network' && p.lesson !== null) {
    p.exercise = readExercise(p.exercise, activity.id, scenarioFor(activity.id));
  } else if (p.exercise) throw new Error('Switch to the original lab before opening this network.');
  if (p.lesson && !p.exercise && p.devices.some((d) => d.type === 'switch' && d.running.ports.some((a) => a.trunk)))
    throw new Error('This activity does not support trunks.');
  if (p.lesson !== null && p.lesson !== activity.id) throw new Error('This project belongs to a different lab.');
  if (!unique(p.devices.map((d) => d.id))) throw new Error('Duplicate device IDs.');
  const links = p.links;
  const serial = p.serial;
  p.serial = [];
  for (const cable of serial) attachConsole(p, cable.pc, cable.sw);
  p.links = [];
  for (const l of links) connect(p, l.a, l.b);
  for (const entry of [...p.mac, ...p.arp]) {
    const d = getDevice(p, entry.device);
    const source = getDevice(p, entry.source);
    if (entry.sourcePort && (source.type !== 'router' || entry.sourcePort >= source.running.ports.length))
      throw new Error('Invalid source port.');
    if (entry.at > p.clock || ('port' in entry && d.type !== 'switch')) throw new Error('Invalid forwarding data.');
  }
  return p;
}
