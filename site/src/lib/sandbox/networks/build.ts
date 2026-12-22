import { formatIpv4, prefixToMask } from '../../tools/ipv4';
import { parseIpv6, prefixToIpv6Mask } from '../../tools/ipv6';
import {
  addDevice,
  connect,
  emptyProject,
  getDevice,
  neighbor,
  routerDefaults,
  sameSubnet,
  type PC,
  type Router,
  type Switch,
  type Device,
  type Project,
} from '../model';
import { workshops } from '../workshops/catalog';
import { createExercise, type Exercise } from '../workshops/file';
import { planFor } from './catalog';
import { initializeParameters } from './parameters';

export function scenarioFor(id: string) {
  const model = workshops.get(id);
  if (!model) throw new Error('Unknown network activity.');
  return model;
}

export function same6(a: string, b: string, prefix = 64) {
  const x = parseIpv6(a),
    y = parseIpv6(b);
  return x.ok && y.ok && ((x.data ^ y.data) & prefixToIpv6Mask(prefix)) === 0n;
}
export type Address = { ip: string; mask: string; v6?: string; prefix6?: number; virtual?: string };
export type Tagged = Address & { vlan: number; encapsulation?: number };
function parse(spec = '') {
  const groups = new Map<number, Tagged>();
  for (const token of spec.split(' ').filter(Boolean)) {
    const [cidr, tag] = token.split('@'),
      vlan = Number(tag || 0);
    const [ip, bits] = cidr.split('/');
    const entry: Tagged = groups.get(vlan) ?? { ip: '', mask: '255.255.255.0', vlan };
    if (ip.includes(':')) {
      entry.v6 = ip;
      entry.prefix6 = Number(bits ?? 64);
    } else {
      entry.ip = ip;
      entry.mask = formatIpv4(prefixToMask(Number(bits ?? 24)));
    }
    groups.set(vlan, entry);
  }
  return [...groups.values()];
}
function bare({ vlan, ...address }: Tagged) {
  return address;
}
const local = (a: Address, b: Address) => !!(a.ip && b.ip && sameSubnet(a.ip, b.ip, a.mask));
function role(d: Device, name: string) {
  if (d.type === 'switch')
    return /^L?AP|LAN-AP/.test(name) ? 'Access point' : d.running.routing ? 'Multilayer switch' : undefined;
  if (d.type === 'router') return /^FW/.test(name) ? 'Firewall' : undefined;
  if (/Phone/.test(name)) return 'Phone';
  if (/^IoT/.test(name)) return 'IoT';
  if (/Laptop/.test(name)) return 'Wireless client';
  if (/WLC/.test(name)) return 'Controller';
  return /Srv|Server|DNS|NAS|Web|Portal|App|Cloud|DB|Syslog|Svr/i.test(name) ? 'Server' : undefined;
}

export function buildNetwork(id: string, wired = true, restore?: Exercise, saved?: Project): Project {
  const p = emptyProject();
  p.lesson = id;
  p.exercise = restore ?? createExercise(id, scenarioFor(id));
  const n = Number(id.slice(4));
  const plan = structuredClone(planFor(id));
  // The earlier static NAT plan used a /30, excluding the published
  // address from the ISP link. Preserve both masks on existing saves.
  if (
    n === 21 &&
    saved &&
    [1, 2].every((slot) => {
      const d = saved.devices.find((device) => device.slot === slot);
      return d?.type === 'router' && d.running.ports[2 - slot]?.mask === '255.255.255.252';
    })
  ) {
    plan.routers[0][2] = '203.0.113.1/30';
    plan.routers[1][1] = '203.0.113.2/30';
  }
  // Keep the original station labels and six-device guest topology when
  // grading projects created before the Packet Tracer comparison.
  const oldBundle = n === 46 && saved?.devices.some((d) => d.type === 'pc' && d.name === 'PC-Eng1');
  if (oldBundle) {
    const names = ['PC-Eng1', 'PC-Eng2', 'PC-Mkt1', 'PC-Mkt2'];
    plan.stations.forEach((h, i) => (h[0] = names[i]));
  }
  const oldGuest = n === 50 && saved?.devices.some((d) => d.slot === 3 && d.type === 'pc');
  if (oldGuest) {
    plan.switches.splice(1);
    plan.links = [[1, 2, 0]];
    plan.stations.splice(3, 4, ['Guest-Laptop', '172.16.50.10', 1, 2]);
  }
  if (id === 'hospitality-hotel-wifi-vlan-network' && saved?.devices.some((d) => d.slot === 6 && d.type === 'pc')) {
    plan.switches.splice(3);
    plan.links.splice(6);
    plan.stations.splice(
      0,
      5,
      ['PMS-Server', '172.16.20.50', 3, 10, 20],
      ['Staff-1', '172.16.10.11', 4, 10, 10],
      ['Guest-1', '172.16.30.11', 4, 20, 30],
      ['Staff-2', '172.16.10.12', 5, 10, 10],
      ['Guest-2', '172.16.30.12', 5, 20, 30],
    );
  }
  const oldController = n === 89 && saved?.devices.some((d) => d.slot === 4 && d.type === 'switch');
  if (oldController) {
    plan.routers = [['R1-Core', '192.168.100.1', '192.168.20.1']];
    plan.switches = [['SW-PoE'], ['LAP1', '192.168.100.11'], ['SW-Auth']];
    plan.links = [
      [1, 2, 0],
      [2, 3, 10],
      [1, 4, 1],
    ];
    plan.stations = plan.stations.map(([name, ip], i) => [name, ip, [2, 4, 4, 3][i]]);
  }
  if (
    n === 66 &&
    saved?.devices.some(
      (d) =>
        d.type === 'switch' && d.running.name === 'LAP-Floor1' && d.running.svis.some((s) => s.ip === '192.168.100.11'),
    )
  ) {
    plan.switches[1][1] = '192.168.100.11';
    plan.links[1][2] = 1;
    plan.stations[0][3] = 2;
  }
  // Previous project files put the IoT phone on a wired port and used
  // the snooping lab's client names and port numbers for port security.
  if (n === 67 && saved?.devices.some((d) => d.slot === 3 && d.type === 'pc')) {
    plan.switches.pop();
    plan.links.pop();
    plan.stations[2][3] = 13;
    plan.stations[4] = ['IoT-Mobile', '192.168.30.22', 2, 12, 30];
  }
  if (n === 40 && saved?.devices.some((d) => d.type === 'pc' && d.name === 'Client-1')) {
    plan.stations[0] = ['Client-1', '192.168.10.11', 2, 10, 10];
    plan.stations[1] = ['Client-2', '192.168.10.12', 2, 11, 10];
    plan.stations[2][3] = 24;
  }
  const { routers, switches, stations } = plan;
  const gateways: Address[] = [];
  const vlans = new Set(stations.map((h) => h[4] ?? 1));
  if (n === 46 && !oldBundle) vlans.add(99);
  const x = (count: number, i: number) => (100 * (i + 0.5)) / count;
  for (const [i, [name, ...ports]] of routers.entries()) {
    const r = addDevice(p, 'router', x(routers.length, i), switches.length ? 15 : 25, name) as Router;
    r.running.shortNames = n >= 55 || (!id.startsWith('PTL') && id !== 'small-office-network');
    while (r.running.ports.length < ports.length) r.running.ports.push(routerDefaults().ports[0]);
    ports.forEach((spec, index) => {
      const port = r.running.ports[index];
      port.down = false;
      for (const a of parse(spec)) {
        const virtual = stations.find((h) => h[5] && a.ip && sameSubnet(h[5], a.ip, a.mask))?.[5];
        if (virtual) a.virtual = virtual;
        gateways.push(a);
        if (a.vlan) {
          vlans.add(a.vlan);
          (port.tags ??= []).push(a);
        } else Object.assign(port, bare(a));
      }
    });
    r.role = role(r, name);
  }
  const switchesInPlan = switches.map(([name, ...addresses], i) => {
    const sw = addDevice(p, 'switch', x(switches.length, i), routers.length ? 45 : 24, name) as Switch;
    sw.running.routing = addresses.length > 1;
    for (const spec of addresses)
      for (const a of parse(spec)) {
        a.vlan ||= 1;
        vlans.add(a.vlan);
        sw.running.svis.push({ ...a, down: false });
        if (sw.running.routing) gateways.push(a);
        else {
          const gw = gateways.find((b) => local(a, b));
          if (gw?.ip) sw.running.gateway = gw.virtual ?? gw.ip;
        }
      }
    sw.role = role(sw, name);
    return sw;
  });
  for (const sw of switchesInPlan) {
    if (n === 50 && sw.id <= 3) continue;
    for (const v of vlans) if (v !== 1) sw.vlans.push({ id: v, name: 'VLAN' + String(v).padStart(4, '0') });
  }
  function end(device: number, number?: number, edge = false) {
    const d = getDevice(p, device);
    if (d.type === 'pc') return { device, port: 0 };
    const sw = d.type === 'switch';
    const choices = d.running.ports.map((_, i) => i);
    if (sw && !edge) choices.splice(0, 26, 24, 25, ...choices.slice(0, 24).reverse());
    const port = number === undefined ? choices.find((i) => !neighbor(p, { device, port: i })) : number - Number(sw);
    if (port === undefined) throw new Error('No free port in ' + id);
    return { device, port };
  }
  for (const [l, r, lp, rp] of plan.links) {
    const a = end(l, lp),
      b = end(r, rp);
    connect(p, a, b);
    for (const [here, there] of [
      [a, b],
      [b, a],
    ]) {
      const sw = getDevice(p, here.device),
        peer = getDevice(p, there.device);
      if (sw.type !== 'switch') continue;
      const port = sw.running.ports[here.port];
      if (
        (n === 67 ||
          (n === 89 && !oldController) ||
          (id === 'hospitality-hotel-wifi-vlan-network' && (l === 6 || r === 6 || l === 7 || r === 7))) &&
        peer.type === 'switch'
      ) {
        Object.assign(port, { vlan: n === 89 ? 10 : 30, explicit: true });
        continue;
      }
      if (peer.type === 'switch' && [7, 18, 44, 49].includes(n)) port.native = n === 7 || n === 18 ? 999 : 99;
      if (n === 46 && !oldBundle) {
        port.native = 99;
        port.allowed = [10, 20, 99];
      }
      const uplink = peer.type === 'router' ? peer.running.ports[there.port] : undefined;
      if (!uplink || uplink.tags?.length) port.trunk = true;
      else {
        port.vlan = stations.find((h) => h[2] === sw.id && local(parse(h[1])[0], uplink))?.[4] ?? 1;
        port.explicit = true;
      }
    }
  }
  for (const [i, [name, spec, parent, number, vlan = 1, gw]] of stations.entries()) {
    const pc = addDevice(p, 'pc', x(stations.length, i), 75, name) as PC;
    pc.role = role(pc, name);
    if (n === 38 && name === 'Rogue-Server') {
      pc.services = {
        servers: [{ name: 'dhcp', on: true }],
        staticPool: {
          start: '10.66.66.100',
          end: '10.66.66.150',
          mask: '255.255.255.0',
          gateway: '10.66.66.1',
          seconds: 3600,
        },
      };
    }
    const address = bare(parse(spec)[0]);
    const gateway = gw ?? gateways.find((b) => local(address, b))?.ip ?? '';
    const gateway6 = gateways.find((b) => address.v6 && b.v6 && same6(address.v6, b.v6, address.prefix6))?.v6;
    if (wired) pc.address = { ...address, gateway, ...(gateway6 ? { gateway6 } : {}) };
    if (parent === 0) continue;
    const uplink = end(parent, number, true),
      d = getDevice(p, parent);
    if (d.type === 'switch') Object.assign(d.running.ports[uplink.port], { vlan, explicit: true });
    connect(p, end(pc.id), uplink);
  }
  if (n === 50 && !oldGuest) {
    // Two disconnected networks deliberately reuse 192.168.10.0/24.
    const positions = [
      [24, 15],
      [13, 44],
      [38, 44],
      [76, 15],
      [65, 44],
      [89, 44],
      [7, 75],
      [21, 75],
      [43, 15],
      [38, 75],
      [57, 75],
      [72, 75],
      [89, 75],
    ];
    p.devices.forEach((d, i) => ([d.x, d.y] = positions[i]));
  }
  for (const d of p.devices) d.slot = d.id;
  initializeParameters(p, wired);
  for (const d of p.devices) if (d.type !== 'pc') d.startup = structuredClone(d.running);
  if (!wired) p.links = [];
  return p;
}
