import { type Device, type Project, type Router, up } from '../model';
import { lab, idOf, active, type Node } from './shared';
import type { Family, Process, InterfaceOptions } from './schema';

// Lab settings provide initial per-device configuration. Adjacencies and
// routes are derived separately and never consult the assessment probes.
export function processFor(p: Project, d: Node, family: Family): Process | undefined {
  const { n, v, lesson } = lab(p),
    i = idOf(d),
    six = family.endsWith('6');
  const user = d.running.control?.processes?.find((c) => c.family === family);
  const ospf =
    (family === 'ospf' && [11, 29, 30, 31, 32, 61, 68, 69, 82, 92, 94, 98, 100, 101].includes(n)) ||
    (family === 'ospf6' && [34, 92, 100].includes(n));
  const campus = lesson === 'enterprise-campus-wan-capstone';
  const migration = lesson === 'ipv6-dual-stack-enterprise-migration';
  const enabled =
    d.type === 'router' &&
    ((ospf && !(n === 101 && i > 2)) ||
      (family === 'ospf' && campus && i <= 3) ||
      (migration && (family === 'ospf' || family === 'ospf6')) ||
      (family === 'eigrp' && [70, 72].includes(n)) ||
      (family === 'eigrp6' && n === 71) ||
      (n === 73 && ((family === 'ospf' && i <= 2) || (family === 'eigrp' && i >= 2))) ||
      (family === 'bgp' && n === 77));
  if (!enabled && !user) return;
  const cfg: Process = { family, asn: 1, rid: [i, i, i, i].join('.'), interfaces: [] };
  if (enabled) {
    if (family.startsWith('eigrp')) cfg.asn = n === 72 ? 50 : 100;
    if (n === 71 && i === 2) {
      cfg.shutdown = v.process === 'shutdown' || v.rid === 'Unset';
      if (v.rid !== 'Unset') cfg.rid = v.rid;
    }
    if (n === 34 && i === 3 && v.rid === 'Duplicate') cfg.rid = '2.2.2.2';
    if (n === 70) cfg.auto = v.auto === 'On';
    if ([70, 72].includes(n) && i === 3) cfg.asn = +v.as;
    if (n === 72 && i === 2) cfg.weights = v.weights;
    if (n === 68 && i === 3) cfg.originate = v.orig === 'On' && v.route === 'On';
    if (n === 73 && i === 2)
      cfg.redistribute =
        family === 'ospf'
          ? v.ospf === 'Subnets'
            ? ['eigrp']
            : []
          : [...(v.eigrp === 'With metric' ? ['ospf' as const] : []), ...(v.stat === 'On' ? ['static' as const] : [])];
    if (n === 77) {
      cfg.asn = i === 1 ? 65001 : 65100;
      cfg.peers = [{ ip: i === 1 ? '203.0.113.13' : '203.0.113.14', asn: i === 1 ? +v.remote : 65001 }];
      cfg.networks = (
        i === 1 ? ['198.51.10.0/24'] : ['8.8.8.8/32', ...(v.network === 'None' || v.rib === 'None' ? [] : [v.network])]
      ).map((prefix) => ({ prefix, area: 0 }));
    }
    d.running.ports.forEach((_, index) => {
      const a: InterfaceOptions = { index, enabled: true, area: 0 };
      if ([11, 30, 34, 61, 69].includes(n)) {
        const end = n === 11 || n === 30 ? 2 : 3;
        const transit = i === 1 ? (n === 69 ? 0 : 1) : i === end ? (n === 30 ? 1 : 0) : -1;
        const changing = n === 69 ? 2 : end;
        if (n === 61) a.area = i === 1 || (i === 2 && index === 0) ? 1 : 2;
        if (n === 69) {
          a.area = i === 1 || (i === 2 && index === 0) ? 1 : 0;
          if (i === 2 && index === 0) a.auth = v.auth;
          if (i === 1 && index === 0) a.auth = 'Matching';
          if (i === 2 && index === 1 && v.range !== 'None') a.summary = v.range;
        }
        if (i === changing && index === (n === 69 ? 1 : transit)) {
          a.area = +v.area;
          a.passive = v.transit === 'Passive';
        }
        if (transit !== -1 && index !== transit) {
          a.enabled = v.lan !== 'None';
          a.passive = v.lan === 'Passive';
        }
      }
      if (n === 31 && i === 2 && index === 0) {
        a.hello = +v.hello;
        a.dead = +v.dead;
      }
      if (n === 31 && i === 3) {
        if (!index) a.area = +v.area;
        else a.enabled = v.lan === 'On';
      }
      if (n === 98) {
        if (i === 1 && index === 1) a.hello = +v.hello;
        if (i === 2 && index === 1) a.area = +v.area;
        if (i === 3 && index === 1) a.enabled = v.lan === 'On';
      }
      if (n === 29) a.priority = +v[['a', 'b', 'c'][i - 1]];
      if (n === 68) {
        a.cost =
          index === 2 ? Number(i === 1 ? v.a : v.b) : (i === 1 && index === 0) || (i === 3 && index === 1) ? 1 : 10;
        if (index === 3) a.enabled = false;
      }
      if (n === 70 && i === 1 && index === 0 && v.range !== 'None') a.summary = v.range;
      if ([70, 72].includes(n) && i === 1 && index === (n === 70 ? 0 : 1)) a.passive = v.passive === 'Passive';
      if (n === 71 && i === 2) a.enabled = v.interfaces === 'Both' || v.interfaces === (index ? 'Right' : 'Left');
      if (n === 73 && i === 2) a.enabled = index === (family === 'ospf' ? 0 : 1);
      if ([92, 100].includes(n) && i === 1 && index === 1) a.area = +(six ? v.v6 : v.v4);
      if (n === 101) {
        if (i === 1 && index === 1) a.passive = v.peer === 'Passive';
        if (i === 2 && index === 1) a.enabled = false;
      }
      if (
        (n === 32 && i <= 2 && index === 1) ||
        (n === 82 && i <= 2 && index === 0) ||
        (campus && index === 0 && i <= 2)
      )
        a.passive = true;
      if (campus && i === 2 && index === 1) a.enabled = v.backup === 'On';
      if (migration && i <= 2) {
        const f = i === 1 ? v.a : v.b;
        a.enabled = f === 'Both' || f === (six ? 'IPv6' : 'IPv4');
        a.passive = index === 0;
      }
      cfg.interfaces!.push(a);
    });
  }
  if (!user) return cfg;
  const manual = user.interfaces ?? [];
  return {
    ...cfg,
    ...user,
    interfaces: [
      ...cfg.interfaces!.map((a) => ({ ...a, ...manual.find((b) => b.index === a.index) })),
      ...manual.filter((a) => !cfg.interfaces!.some((b) => a.index === b.index)),
    ],
  };
}

export function forwarding(p: Project, d: Device, six: boolean) {
  if (d.type === 'pc') return false;
  if (d.type === 'switch' && !d.running.routing) return false;
  const { n, v, lesson } = lab(p);
  if (six) {
    if (d.running.control?.ipv6 !== undefined) return d.running.control.ipv6;
    if ([1, 2, 5, 54].includes(n) || lesson === 'ipv6-dual-stack-enterprise-migration') return v.v6 === 'On';
    if (n === 93) return v.forward === 'On';
    if (n === 100) return v.routing === 'On';
  }
  if (
    ['networking-1-small-network', 'healthcare-clinic-secure-network', 'small-office-network'].includes(lesson ?? '') &&
    idOf(d) === 1
  )
    return v.routing === 'On';
  return true;
}

export interface Fixed {
  prefix: string;
  via: string;
  distance: number;
}
export function fixed(p: Project, d: Node, six: boolean) {
  const { n, v, lesson } = lab(p),
    i = idOf(d),
    out: Fixed[] = [];
  function add(prefix: string, via: string, distance = 1) {
    if (via && via !== 'None' && via.includes(':') === six) out.push({ prefix, via, distance });
  }
  const def = (via: string) => add(six ? '::/0' : '0.0.0.0/0', via);
  if (six) {
    if (n === 1) add(i === 1 ? '2001:db8:cafe:1::/64' : '2001:db8:acad:10::/64', i === 1 ? v.x : v.y);
    if (n === 27) {
      if (i !== 2) def(i === 1 ? v.a : v.b);
      else {
        if (['Both', 'R1 only'].includes(v.r)) add('2001:db8:acad:1::/64', '2001:db8:acad:12::1');
        if (['Both', 'R3 only'].includes(v.r)) add('2001:db8:acad:3::/64', '2001:db8:acad:23::3');
      }
    }
    if (n === 54) {
      if (i === 2) {
        add('2001:db8:acad:20::/64', v.x);
        add('2001:db8:acad:10::/64', v.y);
      } else if (v.defaults.includes('IPv6') || v.defaults.includes('Both'))
        def(i === 1 ? '2001:db8:acad:12::2' : '2001:db8:acad:23::2');
    }
    if (n === 33 && v.route === 'On') def(i === 1 ? '2001:db8:acad:a::2' : '2001:db8:acad:a::1');
    if (n === 91 || (n === 93 && (i === 2 || (v.iface === 'Gi0/1' && v.hop === 'fe80::2'))))
      def('2001:db8:' + (n === 91 ? '12' : 'ab') + '::' + (i === 1 ? 2 : 1));
    out.push(...(d.running.control?.routes6 ?? []));
    return out;
  }
  if (n === 15) def(i === 1 ? '192.168.1.98' : '192.168.1.97');
  if (n === 47) def(i === 1 ? '192.168.100.114' : '192.168.100.113');
  if (n === 28) {
    if (i === 1) {
      add('0.0.0.0/0', '10.1.1.2', +v.primary);
      if (v.backup !== 'None') add('0.0.0.0/0', '10.2.2.2', +v.backup);
    } else
      for (const [net, name] of [
        ['192.168.10.0/24', 'LAN only'],
        ['192.168.100.0/24', 'Loopback only'],
      ]) {
        if (v.back === 'Both' || v.back === name) {
          add(net, '10.1.1.1');
          add(net, '10.2.2.1', 5);
        }
      }
  }
  if (n === 54 && i !== 2 && /Both|IPv4/.test(v.defaults)) def(i === 1 ? '10.1.12.2' : '10.1.23.1');
  if ([12, 52].includes(n) && v.route === 'On') def(i === 1 ? '10.0.0.2' : '10.0.0.1');
  if (n === 55 && v.route === 'On') def(i === 1 ? '10.1.12.2' : '10.1.12.1');
  if (n === 19) def(i === 1 ? '10.0.0.1' : '10.0.0.2');
  if (n === 97 && v.route === 'On') def(i === 1 ? '10.99.0.1' : '10.99.0.2');
  if (n === 78 && v.po === 'On') def(i === 1 ? '10.0.12.2' : '10.0.12.1');
  if ([20, 21, 43].includes(n) && (v.route === 'On' || n === 21)) def(i === 1 ? '203.0.113.2' : '203.0.113.1');
  if ([83, 84, 86, 87, 90, 96].includes(n) && v.route !== 'Off')
    def(i === 1 ? (n === 90 ? v.gateway : '203.0.113.1') : '203.0.113.2');
  if (n === 101 && i === 3) def('203.0.113.2');
  if (n === 101 && i === 2) def('203.0.113.1');
  if (n === 101 && i === 1) def('10.80.12.2');
  if (n === 68 && i === 3 && v.route === 'On') def('209.165.200.2');
  if (n === 73 && i === 2 && v.stat === 'On') add('172.16.0.0/16', '10.0.23.2');
  if (lesson === 'school-computer-lab-network') def(i === 1 ? '10.99.30.1' : '10.99.30.2');
  if (lesson === 'small-office-network') def(i === 1 ? '209.165.200.226' : '209.165.200.225');
  if (lesson === 'enterprise-campus-wan-capstone' && i === 4) def('203.0.113.2');
  if (lesson === 'enterprise-campus-wan-capstone' && i === 3) def('203.0.113.1');
  if (lesson === 'enterprise-campus-wan-capstone' && i === 1) def('10.0.13.2');
  if (lesson === 'enterprise-campus-wan-capstone' && i === 2 && v.backup === 'On') def('10.0.23.2');
  if (lesson === 'hospitality-hotel-wifi-vlan-network') {
    if (i === 1) add('172.16.0.0/16', '172.16.255.1');
    if (i === 3) def('172.16.255.2');
  }
  if (
    [
      'secure-home-small-office-network',
      'hospitality-hotel-wifi-vlan-network',
      'healthcare-clinic-secure-network',
    ].includes(lesson ?? '') &&
    i <= 2
  )
    def(i === 1 ? '203.0.113.1' : '203.0.113.2');
  if (lesson === 'business-hq-branch-network' && v.wan === 'On') {
    if (i === 1) def('203.0.113.1');
    if (i === 3) def('192.0.2.1');
  }
  return out;
}

export function groupFor(p: Project, d: Router, index: number, vlan: number, virtual?: string) {
  const { n, v, lesson } = lab(p),
    i = idOf(d);
  const group = vlan || 1;
  const manual = d.running.control?.groups?.find((g) => g.index === index && (g.group === group || !vlan));
  const unconfigured = n === 32 && v.priority === 'Unconfigured';
  const ip = manual?.vip ?? (unconfigured || (n === 82 && v.vip === 'Physical addresses') ? undefined : virtual);
  if (!ip) return;
  const priority =
    manual?.priority ?? (i === 1 && !unconfigured ? (group === 20 ? 90 : Number(v.priority ?? 110)) : 100);
  const track = manual?.track ?? (n === 32 ? 0 : 1);
  const decrement = manual?.decrement ?? Number(v.dec ?? v.track ?? (n === 32 ? 0 : 20));
  const preempt = manual?.preempt ?? v.preempt !== 'Off';
  const effective = priority - (active(p, d, track) ? 0 : decrement);
  return {
    ip,
    priority,
    effective,
    group: manual?.group ?? group,
    version: d.running.control?.standbyVersions?.find((t) => t.index === index)?.version ?? 1,
    preempt,
    tracked: track,
    up: up(p, { device: d.id, port: index }),
    hello: (manual?.timers?.hello ?? 3) * 1000,
    hold: manual?.timers ? manual.timers.hold * 1000 : lesson === 'PTL-0032' || p.runtime?.timed ? 10000 : 0,
  };
}
