import { ipsec } from '../protocols/sessions';
import { type Project, type Device, type Switch, getDevice } from '../model';
import { age, contains, count, event, idOf, lab, runtime } from '../protocols/shared';
import { forwarding } from '../protocols/profiles';
import { bridgePort } from '../protocols/fabric';
import type { Filter, Control } from '../protocols/schema';
import { planFor } from './catalog';
import type { Segment } from '../protocols/links';
export const POLICY_DENIAL = 'The configured policy drops this echo request.';
export type Traffic = 'icmp' | 'tcp' | 'udp';
export interface Packet {
  src: string;
  dst: string;
  protocol: Traffic;
  port: number;
  service: number;
  reply?: boolean;
  translated?: boolean;
}
export function matchFilter(rules: Filter[], key: string, ip: Packet) {
  return rules.findIndex(
    (r) =>
      r.name === key &&
      (r.protocol === 'ip' || r.protocol === 'ipv6' || r.protocol === ip.protocol) &&
      (!r.src || contains(r.src, ip.src)) &&
      (!r.dst || contains(r.dst, ip.dst)) &&
      (!r.port || r.port === ip.service),
  );
}
function filter(p: Project, d: Device, port: number, direction: 'in' | 'out', pkt: Packet) {
  if (d.type === 'pc') return;
  const cfg = d.running.control;
  const list = cfg?.bindings?.find((a) => a.index === port && a.direction === direction);
  if (!list) return;
  const ix = matchFilter(cfg?.filters ?? [], list.name, pkt);
  count(p, d.id, 'ACL ' + list.name + ' ' + (ix < 0 ? 'implicit' : ix + 1));
  if (ix < 0 || cfg!.filters![ix].action === 'deny') return POLICY_DENIAL;
}
const inNet = (ip: string, ...nets: string[]) => nets.some((net) => contains(net, ip));
function labRules(p: Project, pkt: Packet) {
  const { n, v, lesson } = lab(p),
    { src, dst, service, protocol } = pkt;
  const web = protocol === 'tcp' && service === 80,
    https = protocol === 'tcp' && service === 443,
    dns = service === 53 && protocol !== 'icmp',
    echo = protocol === 'icmp';
  if (n === 94 && v.acl === 'Outbound' && inNet(dst, '172.16.50.0/24')) return false;
  if (n === 100 && v.filter === 'Applied' && inNet(dst, '2001:db8:2::/64')) return false;
  if (n === 36 && inNet(src, '192.168.20.0/24'))
    return v.acl !== 'Deny all' && (v.acl !== 'Deny corporate' || !inNet(dst, '192.168.10.0/24'));
  if (n === 67 && v.acl.endsWith('inbound') && inNet(src, '192.168.30.0/24') && inNet(dst, '192.168.10.0/24'))
    return false;
  if (n === 55 && inNet(dst, '10.0.1.0/24'))
    return v.policy === 'Permit all' || (v.policy === 'Permit staff' && inNet(src, '192.168.10.0/24'));
  if (lesson === 'networking-1-small-network' && inNet(src, '192.168.30.0/24'))
    return v.policy === 'Permit all' || (v.policy === 'Deny admin' && !inNet(dst, '192.168.10.0/24'));
  if (v.isolation && inNet(src, '10.10.30.0/24', '172.16.30.0/24'))
    return (
      v.isolation !== 'Deny all' &&
      (v.isolation !== 'Deny private' || !inNet(dst, '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'))
    );
  // Before the repair SALES-FILTER is on the wrong side of the
  // interface. Only the final rule can match traffic going back to Sales.
  if (n === 41 && v.bind === 'Outbound') return !inNet(dst, '192.168.10.0/24') || v.final === 'Permit';
  if (v.bind !== 'Applied') return true;
  let protectedNet = false,
    exception = false,
    first = false;
  switch (n) {
    case 13:
      if (!inNet(src, '192.168.20.0/24')) return true;
      protectedNet = inNet(dst, '192.168.10.0/24', '192.168.30.0/24');
      first = web && dst === '192.168.30.100';
      exception = first || (dns && dst === '192.168.30.100');
      break;
    case 41:
      if (!inNet(src, '192.168.10.0/24')) return true;
      protectedNet = inNet(dst, '192.168.20.0/24', '192.168.30.0/24');
      exception = first = web && dst === '192.168.30.10';
      break;
    case 42:
      if (!inNet(src, '192.168.20.0/24')) return true;
      protectedNet = inNet(dst, '192.168.10.0/24', '192.168.100.0/24');
      first = dns && dst === '192.168.100.10';
      exception = first || ((web || https) && dst === '192.168.100.10');
      break;
    case 50:
      if (!inNet(src, '172.16.50.0/24')) return true;
      protectedNet = inNet(dst, '192.168.10.0/24');
      break;
    case 51:
      if (!inNet(src, '203.0.113.0/24')) return true;
      protectedNet = inNet(dst, '192.168.1.0/24', '172.16.2.0/24');
      first = web && dst === '172.16.2.10';
      exception = first || ((https || echo) && dst === '172.16.2.10');
      break;
    case 53:
      if (!inNet(src, '192.168.10.0/24')) return true;
      protectedNet = inNet(dst, '192.168.99.0/24');
      break;
    case 62:
      if (!inNet(src, '2001:db8:20::/64')) return true;
      if (v.nd === 'Deny') return false;
      protectedNet = inNet(dst, '2001:db8:10::/64', '2001:db8:30::/64');
      exception = first = dst === '2001:db8:10::10';
      break;
    case 99:
      if (!inNet(src, '10.60.10.0/24')) return true;
      protectedNet = inNet(dst, '10.60.20.0/24');
      first = echo && dst === '10.60.20.10';
      exception = dst === '10.60.20.10';
      break;
  }
  if (!protectedNet) return v.final === 'Permit';
  if (v.sequence.startsWith('Deny')) return false;
  return (
    v.scope === 'Any traffic' || (v.scope === 'Listed services' && exception) || (v.scope.endsWith(' only') && first)
  );
}

type Mapping = NonNullable<Control['translations']>[number];
export function mappings(p: Project, d: Device): Mapping[] {
  if (d.type === 'pc') return [];
  const { n, v } = lab(p);
  const result = [...(d.running.control?.translations ?? [])];
  if (idOf(d) !== 1) return result;
  if (n === 86) result.push({ public: '203.0.113.10', inside: '172.16.10.10' });
  if (n === 21 && v.global !== 'None') result.push({ inside: v.local, public: v.global });
  const add = (inside: string, globalPort: number) => {
    if (inside !== 'None') result.push({ public: '203.0.113.2', protocol: 'tcp', globalPort, inside, localPort: 80 });
  };
  if (n === 84) {
    add(v.web, 80);
    add(v.portal, 8080);
    if (v.fallback !== 'Drop') add('172.16.10.10', 443);
  }
  if (n === 90 && v.port !== 'None') {
    if (v.port === 'All' || v.port === '8080') add(v.host, 8080);
    if (v.port === 'All' || v.port === '80') add(v.host, 80);
  }
  return result;
}
export function inbound(p: Project, pkt: Packet) {
  for (const d of p.devices) {
    const match = mappings(p, d).find(
      (r) =>
        r.public === pkt.dst &&
        (!r.protocol || r.protocol === pkt.protocol) &&
        (!r.globalPort || r.globalPort === pkt.service),
    );
    if (match) return { router: d.id, inside: match.inside, service: match.localPort ?? pkt.service };
  }
}
function edge(p: Project, legs: Segment[], index: number, pkt: Packet) {
  const input = legs[index - 1].dst,
    output = legs[index].src,
    d = input.d;
  // The previous tunnel leg has already decapsulated this packet. Its
  // physical WAN endpoint is not an outside-to-inside NAT ingress.
  if (d.type === 'pc' || pkt.src.includes(':') || legs[index].tunnel || legs[index - 1].tunnel) return;
  const cfg = d.running.control,
    { n, v, lesson } = lab(p),
    i = idOf(d);
  const roles = cfg?.nat,
    custom = !!cfg?.overload;
  const preset =
    i === (n === 101 ? 2 : lesson === 'enterprise-campus-wan-capstone' ? 3 : 1) &&
    ([20, 21, 43, 83, 84, 86, 87, 90, 96, 101].includes(n) || (v.nat !== undefined && n !== 87));
  if (!preset && !custom) return;
  const outside = cfg?.overload?.index ?? (n === 43 || lesson === 'enterprise-campus-wan-capstone' ? 2 : 1);
  const role = (port: number) =>
    roles?.find((a) => a.index === port)?.role ?? (custom ? 'off' : port === outside ? 'outside' : 'inside');
  if (pkt.reply) {
    if ((n === 86 || n === 87) && input.port === outside && v.reverse === 'Deny') {
      const hit = p.runtime?.sessions.some(
        (t) =>
          t.router === d.id &&
          t.inside === pkt.dst &&
          t.remote === pkt.src &&
          t.protocol === pkt.protocol &&
          t.port === pkt.service &&
          t.service === pkt.port &&
          t.expires > p.clock,
      );
      if (!hit) {
        count(p, d.id, 'Unmatched reply');
        return POLICY_DENIAL;
      }
      count(p, d.id, 'Inspected reply');
    }
    return;
  }
  if (input.port === outside) {
    if (n === 86 && output.port === 2) {
      if (
        v.acl === 'Outside inbound' &&
        pkt.dst === '172.16.10.10' &&
        (pkt.protocol === 'icmp' || (pkt.protocol === 'tcp' && pkt.service === 80))
      )
        return;
      return POLICY_DENIAL;
    }
    if (pkt.translated || (n === 21 && v.route === 'On') || ((n === 86 || n === 87) && v.reverse === 'Permit')) return;
    return POLICY_DENIAL;
  }
  if (output.port !== outside) return;
  if (n === 87 && v.action === 'Pass') return;
  if (
    role(input.port) !== 'inside' ||
    role(output.port) !== 'outside' ||
    (v.roles && !v.roles.startsWith('LAN')) ||
    v.nat === 'Off' ||
    v.outside === 'Off'
  )
    return 'NAT boundary unavailable.';
  if (n === 86 || n === 87) {
    if (v.action === 'Drop') return POLICY_DENIAL;
    if (v.action === 'Inspect') {
      const state = runtime(p);
      const tuple = {
        router: d.id,
        inside: pkt.src,
        remote: pkt.dst,
        protocol: pkt.protocol,
        port: pkt.port,
        service: pkt.service,
      };
      const session = state.sessions.find(
        (t) =>
          t.router === d.id &&
          t.inside === pkt.src &&
          t.remote === pkt.dst &&
          t.protocol === pkt.protocol &&
          t.port === pkt.port &&
          t.service === pkt.service,
      );
      const expires = p.clock + (pkt.protocol === 'tcp' ? 300000 : 60000);
      if (session) session.expires = expires;
      else {
        if (state.sessions.length >= 512) return 'Inspection table full.';
        state.sessions.push({ ...tuple, expires });
        event(p, d.id, 'Inspect ' + pkt.src + ' → ' + pkt.dst);
      }
    }
    if (n === 87) return;
  }
  if (n === 21 && !custom) {
    // Only the published inside-local address has a public return path.
    const mapping = mappings(p, d).find((t) => t.inside === pkt.src && !t.protocol);
    if (!mapping) return 'No return route for the untranslated inside source.';
    pkt.src = mapping.public;
    return;
  }
  if (n === 84 && !custom) return;
  if (custom) {
    const rules = cfg?.filters ?? [],
      ix = matchFilter(rules, cfg!.overload!.list, pkt);
    if (ix < 0 || rules[ix].action !== 'permit') return 'Address not selected for translation.';
  } else if (v.roles && (v.acl === 'None' || (v.acl !== 'All client LANs' && !inNet(pkt.src, v.acl))))
    return 'Address not selected for translation.';
  const s = runtime(p),
    existing = s.nat.filter((x) => x.router === d.id && x.public === output.ip);
  let row = existing.find(
    (t) =>
      t.inside === pkt.src &&
      t.remote === pkt.dst &&
      t.protocol === pkt.protocol &&
      t.port === pkt.port &&
      t.service === pkt.service,
  );
  if (!row) {
    if (v.mode === 'One-address pool' && existing.some((x) => x.inside !== pkt.src))
      return 'Dynamic NAT pool exhausted.';
    if (s.nat.length >= 512) return 'Translation table full.';
    let external = pkt.port;
    while (existing.some((x) => x.protocol === pkt.protocol && x.external === external))
      external = external >= 65535 ? 1024 : external + 1;
    row = {
      router: d.id,
      inside: pkt.src,
      remote: pkt.dst,
      public: output.ip,
      port: pkt.port,
      external,
      service: pkt.service,
      protocol: pkt.protocol,
      expires: 0,
    };
    s.nat.push(row);
    event(p, d.id, 'NAT ' + row.inside + ':' + row.port + ' → ' + row.public + ':' + row.external);
  }
  row.expires = p.clock + (pkt.protocol === 'tcp' ? 300000 : 60000);
  pkt.src = row.public;
  pkt.port = row.external;
}
export function inspectArp(p: Project, sw: Switch, index: number, client: Device, ip: string) {
  const { n, v } = lab(p);
  const selected = sw.running.control?.inspectionVlans ?? (n === 39 && v.dai === 'On' ? [10] : []);
  if (!selected.includes(sw.running.ports[index].vlan) || bridgePort(p, sw, index).inspectTrust) return true;
  const lease = p.runtime?.leases.find((t) => t.client === client.id && t.expires > p.clock);
  // The starter can include a learned binding even before a fresh renewal.
  const slot = idOf(client);
  const plan = n === 39 ? planFor(p.lesson!) : undefined;
  const clientPlan = plan?.stations[slot - plan.routers.length - plan.switches.length - 1];
  const initial = clientPlan && clientPlan[2] === idOf(sw) && clientPlan[3] === index + 1 ? clientPlan[1] : undefined;
  if ((n !== 39 || v.binding === 'On') && (lease?.ip ?? initial) === ip) return true;
  count(p, sw.id, 'ARP inspection drop');
  event(p, sw.id, 'DAI rejected ' + ip + ' on port ' + (index + 1));
  return false;
}
function secure(p: Project, d: Switch, index: number, client: Device) {
  if (client.type !== 'pc') return;
  const cfg = bridgePort(p, d, index),
    { n, v } = lab(p);
  if (!cfg.secure) return;
  const s = runtime(p),
    entries = s.secure.filter((x) => x.device === d.id && x.port === index);
  if (entries.some((x) => x.down)) return 'Port security · err-disabled';
  const stale = v.sticky === 'Stale MAC' && ((n === 4 && index === 0) || (n === 40 && (index === 0 || index === 9)));
  if (!stale && entries.some((x) => x.client === client.id)) return;
  const bad = stale || entries.length >= (cfg.limit ?? 1);
  if (bad) {
    if (cfg.violation !== 'protect') count(p, d.id, 'Port security ' + (index + 1));
    if (cfg.violation === 'shutdown' || !cfg.violation) {
      const first = entries[0];
      if (first) first.down = true;
      else s.secure.push({ device: d.id, port: index, client: client.id, down: true });
    }
    return POLICY_DENIAL;
  }
  if (s.secure.length < 256) s.secure.push({ device: d.id, port: index, client: client.id, down: false });
}
// Process each packet against its actual ingress, egress, MAC and VLAN.
// The returned per-leg headers are also used by packet playback.
export function transit(
  p: Project,
  legs: Segment[],
  packet: Packet,
  transmit?: (leg: Segment, index: number, header: Packet) => string | undefined,
) {
  age(p);
  const headers: Packet[] = [],
    pkt = { ...packet };
  for (const [j, leg] of legs.entries()) {
    const d = leg.src.d;
    if (j > 0) {
      if (!forwarding(p, d, pkt.src.includes(':'))) return { headers, fault: 'IP forwarding is disabled.' };
      // OUTSIDE_TO_DMZ is stateless and also sees returning echoes.
      const outsideReply =
        p.lesson === 'PTL-0051' && pkt.reply && inNet(pkt.src, '203.0.113.0/24') && inNet(pkt.dst, '192.168.1.0/24');
      const userReply =
        p.lesson === 'PTL-0053' && pkt.reply && inNet(pkt.src, '192.168.10.0/24') && inNet(pkt.dst, '192.168.99.0/24');
      const salesReturn = p.lesson === 'PTL-0041' && p.exercise?.values.bind === 'Outbound';
      if ((!pkt.reply || outsideReply || userReply || salesReturn) && !labRules(p, pkt)) {
        count(p, d.id, 'Policy deny');
        return { headers, fault: POLICY_DENIAL };
      }
      const fault = edge(p, legs, j, pkt);
      if (fault) return { headers, fault };
    }
    const denied = filter(p, d, leg.src.port, 'out', pkt) ?? filter(p, leg.dst.d, leg.dst.port, 'in', pkt);
    if (denied) return { headers, fault: denied };
    if (leg.tunnel) {
      if (leg.tunnel === 'IPsec' && d.type === 'router') {
        const cfg = d.running.control,
          ike = cfg?.ike;
        if (ike?.binding !== undefined && ike.binding !== leg.src.port)
          return { headers, fault: 'Crypto map attached to the wrong interface.' };
        if (ike?.list) {
          const rules = cfg?.filters ?? [],
            hit = matchFilter(rules, ike.list, pkt);
          const match = rules[hit]?.action === 'permit';
          count(p, d.id, 'IPsec selector ' + (match ? 'match' : 'miss'));
          if (!match) return { headers, fault: 'Traffic is outside the IPsec selectors.' };
        }
      }
      const fault = leg.tunnel === 'IPsec' && ipsec(p, leg.src.d, leg.dst.d, leg.src.ip, leg.dst.ip);
      if (fault) return { headers, fault };
      count(p, leg.src.d.id, leg.tunnel + ' encapsulated');
      count(p, leg.dst.d.id, leg.tunnel + ' decapsulated');
    }
    for (const w of leg.wires) {
      const peer = getDevice(p, w.to.device);
      if (peer.type === 'switch') {
        const client = getDevice(p, w.from.device);
        if (client === d && !inspectArp(p, peer, w.to.port, client, leg.src.ip))
          return { headers, fault: POLICY_DENIAL };
        const fault = secure(p, peer, w.to.port, client);
        if (fault) return { headers, fault };
      }
    }
    const waiting = transmit?.(leg, j, pkt);
    if (waiting) return { headers, fault: waiting };
    headers.push({ ...pkt });
  }
  return { headers };
}
