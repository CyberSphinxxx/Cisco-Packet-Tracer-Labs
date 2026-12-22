import { z } from 'astro/zod';
import { parseIpv4 } from '../../tools/ipv4';
import { parseIpv6 } from '../../tools/ipv6';
const natural = z.number().int().min(0).max(4294967295);
const id = natural.min(1).max(65535);
const port = natural.max(25);
const vlan = id.max(4094);
const ipv4 = z.string().refine((s) => parseIpv4(s).ok);
const addr = z
  .string()
  .max(45)
  .refine((s) => parseIpv4(s).ok || parseIpv6(s).ok);
const prefix = z
  .string()
  .max(50)
  .refine((s) => {
    const [ip, b, ...extra] = s.split('/');
    return !extra.length && /^\d+$/.test(b) && (parseIpv4(ip).ok ? +b <= 32 : parseIpv6(ip).ok && +b <= 128);
  });
const word = z
  .string()
  .max(96)
  .regex(/^[\w.:-]+$/);
const family = z.enum(['ospf', 'ospf6', 'eigrp', 'eigrp6', 'bgp']);
export type Family = z.infer<typeof family>;
const iface = z.strictObject({
  index: port,
  area: natural.optional(),
  hello: id.optional(),
  dead: id.optional(),
  cost: id.optional(),
  priority: natural.max(255).optional(),
  passive: z.boolean().optional(),
  enabled: z.boolean().optional(),
  bandwidth: natural.min(1).optional(),
  delay: natural.min(1).optional(),
  auth: word.optional(),
  summary: prefix.nullable().optional(),
});
const process = z.strictObject({
  keepalive: id.optional(),
  hold: id.optional(),
  family,
  asn: natural.min(1).optional(),
  rid: addr.optional(),
  shutdown: z.boolean().optional(),
  passive: z.boolean().optional(),
  weights: word.optional(),
  originate: z.boolean().optional(),
  auto: z.boolean().optional(),
  networks: z
    .array(z.strictObject({ prefix, area: natural }))
    .max(64)
    .optional(),
  peers: z
    .array(z.strictObject({ ip: addr, asn: natural }))
    .max(32)
    .optional(),
  interfaces: z.array(iface).max(26).optional(),
  redistribute: z
    .array(z.enum(['ospf', 'eigrp', 'static', 'connected']))
    .max(4)
    .optional(),
});
export type Process = z.infer<typeof process>;
export type InterfaceOptions = z.infer<typeof iface>;
const bridge = z.strictObject({
  index: port,
  cost: natural.min(1).optional(),
  group: id.optional(),
  mode: z.enum(['on', 'passive', 'active', 'off']).optional(),
  fast: z.boolean().optional(),
  portfast: z.boolean().optional(),
  guard: z.enum(['root', 'loop', 'bpdu', 'none']).optional(),
  secure: z.boolean().optional(),
  sticky: z.boolean().optional(),
  limit: id.optional(),
  violation: z.enum(['shutdown', 'restrict', 'protect']).optional(),
  trust: z.boolean().optional(),
  inspectTrust: z.boolean().optional(),
  rate: id.optional(),
});
export type BridgePort = z.infer<typeof bridge>;
const filter = z.strictObject({
  name: word,
  action: z.enum(['permit', 'deny']),
  protocol: z.enum(['ip', 'tcp', 'udp', 'icmp', 'ipv6']),
  src: prefix.optional(),
  dst: prefix.optional(),
  port: id.optional(),
});
export type Filter = z.infer<typeof filter>;
const pair = z.strictObject({ hello: id, hold: id });
export const service = z.enum([
  'dns',
  'http',
  'https',
  'smtp',
  'pop3',
  'ftp',
  'tftp',
  'snmp',
  'radius',
  'ntp',
  'syslog',
  'dhcp',
  'ssh',
  'capwap',
]);
const identity = z.string().regex(/^[\w.-]{1,64}$/);
const domain = z.string().regex(/^[a-z\d][a-z\d.-]{0,127}$/i);
export const radioSchema = z.strictObject({
  enabled: z.boolean(),
  ssid: z.string().min(1).max(32),
  mode: z.enum(['Open', 'WPA-Personal', 'WPA2-Personal', '802.1X']),
  cipher: z.enum(['AES', 'TKIP']).optional(),
  dhcp: z.boolean().optional(),
  manual: z.strictObject({ ip: ipv4.or(z.literal('')), mask: ipv4, gateway: ipv4.or(z.literal('')) }).optional(),
  profile: identity,
  channel: natural.max(11),
  power: natural.max(30),
  vlan,
  ap: id.optional(),
  controller: ipv4.optional(),
  radius: ipv4.optional(),
  identity: identity.optional(),
});
export const servicesSchema = z.strictObject({
  resolver: addr.optional(),
  servers: z
    .array(z.strictObject({ name: service, on: z.boolean() }))
    .max(24)
    .optional(),
  zone: z
    .array(
      z.strictObject({
        name: domain,
        type: z.enum(['A', 'AAAA', 'CNAME', 'MX']),
        value: z.union([addr, domain]),
        ttl: natural.max(604800),
      }),
    )
    .max(64)
    .optional(),
  pages: z
    .array(z.strictObject({ path: z.string().max(128), text: z.string().max(2048) }))
    .max(12)
    .optional(),
  users: z.array(identity).max(24).optional(),
  domain: domain.optional(),
  mailbox: identity.optional(),
  mailServer: addr.optional(),
  certificate: domain.optional(),
  extension: identity.optional(),
  staticPool: z
    .strictObject({ start: ipv4, end: ipv4, gateway: ipv4, mask: ipv4, dns: ipv4.optional(), seconds: id })
    .optional(),
});
export type Service = z.infer<typeof service>;
export type Radio = z.infer<typeof radioSchema>;
const control = z.strictObject({
  resolver: addr.optional(),
  lookup: z.boolean().optional(),
  hosts: z
    .array(z.strictObject({ name: domain, ip: addr }))
    .max(64)
    .optional(),
  keySize: natural.max(4096).optional(),
  enableProfile: z.enum(['console', 'management']).optional(),
  accounts: z
    .array(
      z.strictObject({
        user: identity,
        privilege: natural.max(15),
        challenge: z.enum(['console', 'enable', 'practice', 'management']).optional(),
      }),
    )
    .max(32)
    .optional(),
  sshTimeout: z.number().int().min(1).max(120).optional(),
  sshRetries: z.number().int().min(0).max(5).optional(),
  snooping: z.boolean().optional(),
  option82: z.boolean().optional(),
  snoopingVlans: z.array(vlan).max(64).optional(),
  inspectionVlans: z.array(vlan).max(64).optional(),
  validation: z
    .array(z.enum(['src-mac', 'dst-mac', 'ip']))
    .max(3)
    .optional(),
  accessClass: word.optional(),
  idle: natural.max(86400).optional(),
  ssh: z.boolean().optional(),
  users: z.array(identity).max(32).optional(),
  vty: z.enum(['ssh', 'telnet', 'all', 'none']).optional(),
  localLogin: z.boolean().optional(),
  vtp: z
    .strictObject({ domain: word.optional(), mode: z.enum(['server', 'client', 'transparent', 'off']).optional() })
    .optional(),
  snmp: z.strictObject({ on: z.boolean(), list: word.optional(), location: z.string().max(80).optional() }).optional(),
  domain: domain.optional(),
  ntp: addr.optional(),
  collector: addr.optional(),
  level: natural.max(7).optional(),
  radius: addr.optional(),
  authMethod: z.enum(['local', 'radius', 'radius-local']).optional(),
  ike: z
    .strictObject({
      policy: id.optional(),
      hash: word.optional(),
      group: id.optional(),
      encryption: word.optional(),
      name: word.optional(),
      map: word.optional(),
      list: word.optional(),
      selected: word.optional(),
      attached: word.optional(),
      binding: port.optional(),
      profile: identity.optional(),
      transform: identity.optional(),
      lifetime: natural.min(30).max(86400).optional(),
      espLifetime: natural.min(30).max(86400).optional(),
      pfs: z.enum(['group2', 'group5', 'group14', 'group19', 'group20']).optional(),
      peer: addr.optional(),
      enabled: z.boolean().optional(),
    })
    .optional(),
  stp: z
    .strictObject({ hello: id.optional(), max: id.optional(), delay: id.optional(), rapid: z.boolean().optional() })
    .optional(),
  pools: z
    .array(
      z.strictObject({
        name: word,
        prefix: prefix.optional(),
        gateway: addr.optional(),
        dns: addr.optional(),
        controller: ipv4.optional(),
        seconds: natural.min(1).optional(),
      }),
    )
    .max(32)
    .optional(),
  exclusions: z
    .array(z.strictObject({ start: addr, end: addr }))
    .max(64)
    .optional(),
  processes: z.array(process).max(5).optional(),
  ipv6: z.boolean().optional(),
  routes6: z
    .array(z.strictObject({ prefix, via: addr, distance: id.max(254) }))
    .max(64)
    .optional(),
  priorities: z
    .array(z.strictObject({ vlan, priority: natural.max(61440) }))
    .max(128)
    .optional(),
  bridge: z.array(bridge).max(26).optional(),
  standbyVersions: z
    .array(z.strictObject({ index: port, version: z.union([z.literal(1), z.literal(2)]) }))
    .max(26)
    .optional(),
  groups: z
    .array(
      z.strictObject({
        index: port,
        group: id,
        timers: pair.optional(),
        vip: addr.optional(),
        priority: natural.max(255).optional(),
        preempt: z.boolean().optional(),
        track: port.optional(),
        decrement: natural.max(255).optional(),
      }),
    )
    .max(32)
    .optional(),
  filters: z.array(filter).max(128).optional(),
  bindings: z
    .array(z.strictObject({ index: port, name: word, direction: z.enum(['in', 'out']) }))
    .max(52)
    .optional(),
  helper: z
    .array(z.strictObject({ index: port, vlan: natural.max(4094), ip: addr }))
    .max(128)
    .optional(),
  nat: z
    .array(z.strictObject({ index: port, role: z.enum(['inside', 'outside', 'off']) }))
    .max(26)
    .optional(),
  overload: z.strictObject({ list: word, index: port }).nullable().optional(),
  translations: z
    .array(
      z.strictObject({
        inside: addr,
        public: addr,
        localPort: id.optional(),
        globalPort: id.optional(),
        protocol: z.enum(['tcp', 'udp']).optional(),
      }),
    )
    .max(64)
    .optional(),
});
export type Control = z.infer<typeof control>;
export const controlField = control.optional();
const time = z.number().nonnegative().max(1e12);
const timer = z.strictObject({
  key: z.string().max(400),
  device: id,
  peer: id,
  kind: word,
  start: time,
  last: time,
  hello: time.positive(),
  hold: time.positive(),
  ready: time,
  next: time.optional(),
  phase: z.string().max(64),
  missed: z.boolean(),
});
const connection = z.strictObject({
  kind: word,
  from: id,
  to: id,
  local: z.string().max(160),
  remote: z.string().max(160),
  state: z.string().max(128),
  profile: z.string().max(420),
  since: time,
  expires: time,
  packets: natural,
});
export type Connection = z.infer<typeof connection>;
export const protocolState = z.strictObject({
  timed: z.boolean().default(false),
  // Unset until the clock is started. Explicit timer controls take priority.
  autoPing: z.boolean().optional(),
  timers: z.array(timer).max(1024).default([]),
  paused: z
    .array(z.strictObject({ device: id, kind: word }))
    .max(96)
    .default([]),
  connections: z.array(connection).max(256).default([]),
  dns: z
    .array(
      z.strictObject({
        client: id,
        server: id,
        name: domain,
        ip: addr,
        query: z.enum(['A', 'AAAA', 'MX', 'AUTO']).optional(),
        expires: time,
      }),
    )
    .max(256)
    .default([]),
  phones: z
    .array(
      z.strictObject({
        device: id,
        extension: identity,
        server: id,
        expires: time,
        peer: id.optional(),
        incoming: z.boolean().optional(),
        answered: z.boolean().optional(),
      }),
    )
    .max(32)
    .default([]),
  iot: z
    .array(z.strictObject({ device: id, controller: id, on: z.boolean() }))
    .max(32)
    .default([]),
  nd: z
    .array(z.strictObject({ device: id, ip: addr, peer: id, port, expires: time }))
    .max(2048)
    .default([]),
  sessions: z
    .array(
      z.strictObject({
        router: id,
        inside: addr,
        remote: addr,
        protocol: word,
        port: natural,
        service: natural,
        expires: time,
      }),
    )
    .max(512)
    .default([]),
  bursts: z
    .array(z.strictObject({ device: id, port, at: time, packets: natural }))
    .max(64)
    .default([]),
  nat: z
    .array(
      z.strictObject({
        router: id,
        inside: addr,
        remote: addr,
        public: addr,
        port: natural,
        external: natural,
        protocol: word,
        service: natural,
        expires: time,
      }),
    )
    .max(512)
    .default([]),
  leases: z
    .array(
      z.strictObject({
        server: id,
        client: id,
        ip: addr,
        gateway: addr,
        expires: time,
        dns: addr.optional(),
        renew: time.optional(),
        rebind: time.optional(),
      }),
    )
    .max(128)
    .default([]),
  counters: z
    .array(z.strictObject({ device: id, key: z.string().max(128), hits: natural }))
    .max(512)
    .default([]),
  secure: z
    .array(z.strictObject({ device: id, port, client: id, down: z.boolean() }))
    .max(256)
    .default([]),
  active: z
    .array(
      z.strictObject({
        ip: addr,
        device: id,
        at: time,
        group: id.optional(),
        version: z.union([z.literal(1), z.literal(2)]).optional(),
      }),
    )
    .max(64)
    .default([]),
  vtp: z
    .array(z.strictObject({ device: id, domain: z.string().max(96), revision: natural }))
    .max(64)
    .default([]),
  sync: z
    .array(z.strictObject({ device: id, ip: addr, at: time, success: z.boolean() }))
    .max(64)
    .default([]),
  records: z
    .array(z.strictObject({ server: id, kind: word, from: id, value: z.string().max(50000), at: time }))
    .max(48)
    .default([]),
  events: z
    .array(z.strictObject({ at: time, device: id, message: z.string().max(400) }))
    .max(96)
    .default([]),
});
export type State = z.infer<typeof protocolState>;
