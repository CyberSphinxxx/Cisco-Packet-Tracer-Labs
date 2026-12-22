import {
  type Project,
  type Router,
  type StaticRoute,
  numberOf,
  sameSubnet,
  validAddress,
  up,
  parseRoute,
  clearTables,
} from './model';

export const prefixLength = (mask: string) => numberOf(mask).toString(2).replace(/0/g, '').length;
export const routeCommand = (route: StaticRoute) =>
  `ip route ${route.network} ${route.mask} ${route.via}${route.distance === 1 ? '' : ' ' + route.distance}`;
const key = (route: StaticRoute) => route.network + '/' + route.mask;
function connected(p: Project, r: Router, destination: string) {
  return r.running.ports.findIndex(
    (s, i) => s.ip && sameSubnet(s.ip, destination, s.mask) && up(p, { device: r.id, port: i }),
  );
}
// Only on-link next hops are supported. A down interface withdraws its routes.
export function installed(p: Project, r: Router) {
  const selected = new Map<string, { route: StaticRoute; index: number }>();
  for (const route of r.running.routes ?? []) {
    const index = connected(p, r, route.via);
    if (index < 0) continue;
    const port = r.running.ports[index];
    if (port.ip === route.via || !validAddress(route.via, port.mask)) continue;
    if (
      r.running.ports.some(
        (s, i) =>
          s.ip && s.mask === route.mask && sameSubnet(s.ip, route.network, s.mask) && up(p, { device: r.id, port: i }),
      )
    )
      continue;
    const current = selected.get(key(route));
    if (!current || current.route.distance > route.distance) selected.set(key(route), { route, index });
  }
  return [...selected.values()].sort((a, b) => prefixLength(b.route.mask) - prefixLength(a.route.mask));
}
export function lookup(p: Project, r: Router, target: string) {
  const direct = connected(p, r, target);
  const found = installed(p, r).find(({ route }) => sameSubnet(route.network, target, route.mask));
  if (direct >= 0 && (!found || prefixLength(r.running.ports[direct].mask) >= prefixLength(found.route.mask)))
    return { index: direct, nextIP: target };
  return found ? { index: found.index, nextIP: found.route.via } : undefined;
}
export function configureRoute(p: Project, r: Router, cmd: string) {
  const m = /^(no )?ip route (\S+) (\S+) (\S+)(?: (\d+))?$/i.exec(cmd);
  if (!m) return false;
  const route = parseRoute(m[2], m[3], m[4], m[5] ? Number(m[5]) : 1);
  const routes = r.running.routes ?? [];
  const next = routes.filter(
    (x) => key(x) !== key(route) || x.via !== route.via || (m[1] && m[5] && route.distance !== x.distance),
  );
  if (!m[1]) {
    if (next.length >= 64) throw new Error('Route table full.');
    next.push(route);
  }
  r.running.routes = next;
  clearTables(p);
  return true;
}
