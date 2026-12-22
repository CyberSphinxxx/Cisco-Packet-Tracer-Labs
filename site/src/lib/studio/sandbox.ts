import {
  addDevice,
  connect,
  emptyProject,
  readProject,
  type PC,
  type Router,
  type Switch,
} from '../sandbox/model';
import { type Design } from './design';
import { segments } from './evaluate';

// A routed lab slice. One router represents an edge group, one switch an
// access fabric, and each overlay tunnel becomes a point-to-point link.
export function projectFor(d: Design) {
  const zones = segments(d);
  if (zones.some((z) => z.errors.length))
    throw new Error('Resolve addressing and VLAN errors before opening Sandbox.');
  const p = emptyProject();
  const routers: Router[] = [];
  const online = (i: number) => d.sites[i].primary || d.sites[i].backup;
  d.sites.forEach((s, i) => {
    const x = ((i + 0.5) * 100) / d.sites.length;
    const id = i ? 'B' + i : 'HQ';
    const r = addDevice(p, 'router', x, 13, id + '-Edge') as Router;
    routers.push(r);
    const sw = addDevice(p, 'switch', x, 42, id + '-LAN') as Switch;
    const local = zones.filter((z) => z.i === i);
    r.running.ports = [];
    r.running.control = {};
    if (d.routing === 'OSPF' || d.routing === 'EIGRP') {
      r.running.control.processes = [
        {
          family: d.routing === 'OSPF' ? 'ospf' : 'eigrp',
          asn: 1,
          networks: [{ prefix: '0.0.0.0/0', area: 0 }],
        },
      ];
    }
    local.forEach((z, j) => {
      const { gateway, sample, mask } = z.block!;
      const host = addDevice(
        p,
        'pc',
        x + (j === 0 ? -5 : j === 1 ? 5 : 0),
        j === 2 ? 89 : 66,
        id + '-' + z.key,
      ) as PC;
      host.address = { ip: sample, mask, gateway };
      if (z.key === 'server') host.role = 'Server';
      r.running.ports.push({ ip: gateway, mask, down: false, description: z.key });
      sw.vlans.push({ id: z.vlan, name: z.key });
      for (const ix of [j, j + 3]) Object.assign(sw.running.ports[ix], { vlan: z.vlan, explicit: true });
      if (s.count) {
        connect(p, { device: r.id, port: j }, { device: sw.id, port: j });
        connect(p, { device: host.id, port: 0 }, { device: sw.id, port: j + 3 });
      }
      if (z.key === 'guest' && s.policy !== 'Open') {
        r.running.control!.bindings = [{ index: j, name: 'GUEST', direction: 'in' }];
        r.running.control!.filters =
          s.policy === 'Block all'
            ? [{ name: 'GUEST', action: 'deny', protocol: 'ip' }]
            : [
                ...zones.map((t) => ({
                  name: 'GUEST',
                  action: 'deny' as const,
                  protocol: 'ip' as const,
                  dst: t.block!.prefix,
                })),
                { name: 'GUEST', action: 'permit', protocol: 'ip' },
              ];
      }
    });
    if (!i || !online(i) || !online(0)) return;
    const hq = routers[0],
      net = '192.0.2.'; // reserved documentation space, outside allowed student LANs
    const port = (router: Router, n: number) => ({
      device: router.id,
      port:
        router.running.ports.push({
          ip: net + (4 * i + n),
          mask: '255.255.255.252',
          down: false,
          description: 'WAN',
        }) - 1,
    });
    connect(p, port(hq, 1), port(r, 2));
    if (d.routing === 'Static') {
      r.running.routes = [{ network: '0.0.0.0', mask: '0.0.0.0', via: net + (4 * i + 1), distance: 1 }];
      hq.running.routes ??= [];
      for (const z of local)
        hq.running.routes.push({
          network: z.block!.network,
          mask: z.block!.mask,
          via: net + (4 * i + 2),
          distance: 1,
        });
    }
  });
  for (const dev of p.devices) if (dev.type !== 'pc') dev.startup = structuredClone(dev.running);
  return readProject(p, { kind: 'network', id: 'studio', title: 'Studio', revision: 1 });
}
