import { formatIpv4, parseIpv4Cidr, prefixToMask } from '../tools/ipv4';
import { type Design, type Office, edges, rates, rent, switches, money, siteName } from './design';

function network(cidr: string) {
  if (!/^[0-9.]+\/\d{1,2}$/.test(cidr.trim())) return;
  const r = parseIpv4Cidr(cidr);
  if (!r.ok || r.data.ip !== r.data.network || r.data.prefix > 30) return;
  const { network: start, prefix } = r.data;
  const size = 2 ** (32 - prefix);
  const end = start + BigInt(size - 1);
  if (
    ![
      [0x0a000000n, 0x0affffffn],
      [0xac100000n, 0xac1fffffn],
      [0xc0a80000n, 0xc0a8ffffn],
    ].some(([lo, hi]) => start >= lo && end <= hi)
  )
    return;
  return {
    start,
    end,
    capacity: size - 3,
    gateway: formatIpv4(start + 1n),
    sample: formatIpv4(start + 2n),
    mask: formatIpv4(prefixToMask(prefix)),
    network: formatIpv4(start),
    prefix: formatIpv4(start) + '/' + prefix,
  };
}
export function segments(d: Design) {
  const all = d.sites.flatMap((s, i) => {
    const people = d.brief.people[i];
    const entries = [
      { key: 'staff', ...s.staff, demand: people },
      { key: 'guest', ...s.guest, demand: Math.ceil(people / 5) },
      ...(i ? [] : [{ key: 'server', ...d.server, demand: 8 }]),
    ];
    return entries.map((e) => ({
      ...e,
      i,
      name: siteName(i) + ' ' + e.key,
      block: network(e.cidr),
      future: Math.ceil((e.demand * (100 + d.brief.growth)) / 100),
    }));
  });
  return all.map((a) => {
    const errors: string[] = [];
    const b = a.block;
    if (!b) errors.push('Use an aligned private IPv4 network through /30.');
    else {
      if (b.capacity < a.demand)
        errors.push('Needs ' + a.demand + ' endpoints plus the gateway. Expand the subnet.');
      const conflict = all.find((c) => c !== a && c.block && c.block.start <= b.end && c.block.end >= b.start);
      if (conflict) errors.push('Overlaps ' + conflict.name + '. Choose another network.');
    }
    if (a.vlan >= 1002 && a.vlan <= 1005) errors.push('VLANs 1002–1005 are reserved.');
    if (all.some((c) => c !== a && c.i === a.i && c.vlan === a.vlan))
      errors.push('Assign distinct VLANs at this site.');
    return { ...a, errors };
  });
}
export function inventory(d: Design) {
  return d.sites.flatMap((s, i) => {
    const edge = edges[s.edge],
      sw = switches[s.model];
    const item = (name: string, qty: number, unit: number, monthly = 0) => ({
      site: siteName(i),
      name,
      qty,
      unit,
      monthly,
      total: qty * (unit + 12 * monthly),
    });
    return [
      item(edge.name + ' edge', s.pair ? 2 : 1, edge.cost),
      item(sw.ports + '-port access', s.count, sw.cost),
      item('Standby core', +(s.core === 'Stack'), 800),
      item('Second rack', +(s.placement === 'Separate racks'), 600),
      item('Second power feed', +s.power, 500),
      item('ISP A · ' + rates[s.primary] + ' Mbps', +!!s.primary, 0, rent[s.primary]),
      item('ISP B · ' + rates[s.backup] + ' Mbps', +!!s.backup, 0, rent[s.backup]),
    ].filter((r) => r.qty);
  });
}
// Only paths that can carry the required load count. Providers, edge units and
// feeds are independent groups in series. Either member can serve each group.
function availability(s: Office, demand: number) {
  const carriers = [s.primary, s.backup].filter((r) => rates[r] >= demand).length;
  if (!carriers || edges[s.edge].speed < demand) return 0;
  // In separate racks each edge depends on its own rack. In one rack
  // the common enclosure can take down both units simultaneously.
  const chassis =
    s.placement === 'Separate racks' && s.pair
      ? 1 - (1 - 0.99985 * 0.9997) ** 2
      : 0.99985 * (1 - 0.0003 ** (s.pair ? 2 : 1));
  return 100 * chassis * (1 - 0.002 ** carriers) * (1 - 0.0003 ** (s.power ? 2 : 1));
}
export const assumptions = [
  'One wired port per employee and eight server ports at HQ. Guest Wi-Fi uses existing access points. Reserve one guest address per five staff, rounded up, and one gateway per subnet. Each zone grows separately.',
  'Each site uses an encrypted overlay to HQ. Central egress sends all branch traffic via HQ. Local breakout sends half to HQ for private apps and half directly to the internet. Rates include guests. Use one uplink at a time with automatic failover.',
  'Each edge includes filtering and an integrated core. A standby core protects distribution. Dual edges can reach both carriers. Dual feeds serve both racks. A second rack hosts the standby edge and core if installed. Access uplinks and internal fabric are assumed sufficient.',
  'Edge availability estimates peak-load access to a provider at the weakest site. Each carrier is 99.8% available, each edge and feed 99.97%, each rack 99.985%. Multiply independent group availabilities, with parallel units failing together only when all fail. Assume instant failover. LAN, apps and upstream outages are excluded.',
  'All costs are fictional USD. Year one includes purchase and 12 months of service. Existing servers, wireless, facilities and labor are outside the budget.',
];
export function evaluate(d: Design) {
  const { people, growth, budget, target, mbps } = d.brief;
  const zones = segments(d);
  const items = inventory(d);
  const total = items.reduce((n, r) => n + r.total, 0);
  const monthly = items.reduce((n, r) => n + r.qty * r.monthly, 0);
  const loads = (percent: number) => {
    const load = people.map((n) => Math.ceil((n * (100 + percent)) / 100) * mbps);
    load[0] += Math.ceil(
      load.slice(1).reduce((a, b) => a + b, 0) / (d.architecture === 'Local breakout' ? 2 : 1),
    );
    return load;
  };
  const now = loads(0),
    future = loads(growth);
  const sites = d.sites.map((s, i) => {
    const local = zones.filter((z) => z.i === i);
    const ports = s.count * switches[s.model].ports;
    const need = (key: 'demand' | 'future') => local.reduce((n, z) => n + (z.key === 'guest' ? 0 : z[key]), 0);
    const speed = edges[s.edge].speed;
    const a = Math.min(speed, rates[s.primary]),
      b = Math.min(speed, rates[s.backup]);
    const capacity = Math.max(a, b);
    const addresses = local.every((z) => !z.errors.length);
    const sized = local.every((z) => z.block && z.block.capacity >= z.future);
    return {
      name: siteName(i),
      a,
      b,
      ports,
      needed: need('demand'),
      futurePorts: need('future'),
      capacity,
      demand: now[i],
      future: future[i],
      availability: availability(s, now[i]),
      addresses,
      routed: !i || d.routing !== 'Connected only',
      growth: sized && addresses && capacity >= future[i] && ports >= need('future'),
    };
  });
  const required = Number(target);
  const feedback = sites
    .map((stats, i) => {
      const s = d.sites[i],
        sw = switches[s.model],
        edge = edges[s.edge];
      const advice: string[] = [];
      if (stats.ports < stats.futurePorts) {
        const extra = Math.ceil((stats.futurePorts - stats.ports) / sw.ports);
        advice.push(
          'Add ' + extra + ' × ' + sw.ports + ' ports for ' + money(extra * sw.cost) + ' to cover growth.',
        );
      }
      if (stats.capacity < stats.future)
        advice.push(
          'Plan for ' +
            stats.future +
            ' Mbps. ' +
            (edge.speed < stats.future
              ? edge.name + ' limits this site to ' + edge.speed + ' Mbps.'
              : 'Raise the faster circuit to cover the forecast.'),
        );
      if (required >= 99.9 && Math.min(stats.a, stats.b) < stats.demand) {
        const k = rates.findIndex((r) => r >= stats.demand);
        const delta = Math.max(0, rent[k] - rent[s.primary]) + Math.max(0, rent[k] - rent[s.backup]);
        if (delta)
          advice.push(
            'Either ISP must carry ' +
              stats.demand +
              ' Mbps. Upgrading circuits to at least ' +
              rates[k] +
              ' Mbps adds ' +
              money(12 * delta) +
              ' per year.',
          );
      }
      if (required >= 99.95 && !s.pair)
        advice.push('A second ' + edge.name + ' costs ' + money(edge.cost) + ' and protects the gateway.');
      if (required >= 99.99 && s.placement === 'Shared rack')
        advice.push('A rack outage takes down both edges. Place the standby separately for $600.');
      if (required >= 99.99 && !s.power)
        advice.push('One feed caps edge availability at 99.97%. A second feed costs $500.');
      if (!stats.routed) advice.push('Choose a routing strategy for the HQ overlay.');
      if (s.policy !== 'Internet only')
        advice.push(
          s.policy === 'Open'
            ? 'Guests have internal access. Filter the guest segment.'
            : 'Guest internet is blocked. Allow web access while denying internal traffic.',
        );
      return { site: stats.name, advice };
    })
    .filter((f) => f.advice.length);
  const worst = Math.min(...sites.map((s) => s.availability));

  const checks: {
    title: string;
    points: number;
    earned: number;
    critical: boolean;
    detail: string;
    tab: string;
  }[] = [];
  const check = (
    title: string,
    points: number,
    critical: boolean,
    tab: string,
    pass: boolean[],
    good: string,
    fix: string,
  ) => {
    const misses = sites.filter((_, i) => pass[i] === false).map((s) => s.name);
    checks.push({
      title,
      points,
      critical,
      tab,
      earned: Math.floor((points * pass.filter(Boolean).length) / pass.length),
      detail: misses.length ? (pass.length === 1 ? '' : misses.join(', ') + ' · ') + fix : good,
    });
  };
  check(
    'Business requirements',
    15,
    true,
    'Topology',
    sites.map((s) => s.ports >= s.needed && s.capacity > 0),
    'Every wired endpoint has a port and every site has a carrier.',
    'Add enough switch ports for staff and servers, and connect at least one provider.',
  );
  check(
    'Network architecture',
    15,
    required >= 99.95,
    'Topology',
    d.sites.map((s) => s.count > 0 && (required < 99.95 || (s.core === 'Stack' && s.pair))),
    required >= 99.95
      ? 'Paired edges and standby cores protect distribution.'
      : 'The integrated core covers this tier. A standby would reduce downtime.',
    required >= 99.95
      ? 'Fit paired edges, access switches and a standby core. A single chassis can disconnect the site.'
      : 'Install access switching at every location.',
  );
  check(
    'IP addressing & VLANs',
    10,
    true,
    'Addressing',
    sites.map((s) => s.addresses),
    'Each segment has a unique routed range and enough usable hosts.',
    'Correct the highlighted subnet or VLAN conflicts.',
  );
  check(
    'Routing & connectivity',
    10,
    true,
    'Topology',
    sites.map(
      (s) =>
        s.routed &&
        s.addresses &&
        sites[0].addresses &&
        s.capacity > 0 &&
        sites[0].capacity > 0 &&
        s.ports >= s.needed &&
        sites[0].ports >= sites[0].needed,
    ),
    d.routing === 'Static'
      ? 'Static routes work here. Update them when a prefix changes.'
      : 'Staff have a modeled path to HQ services.',
    'Check site and HQ access ports, subnets and circuits. Branches need static or dynamic routes to HQ.',
  );
  check(
    'Guest isolation',
    15,
    true,
    'Addressing',
    d.sites.map((s, i) => s.policy === 'Internet only' && sites[i].addresses),
    'Guest policy allows web access and denies internal destinations.',
    'Separate the subnets and restrict guests to the internet. Blocking all traffic also blocks their web access.',
  );
  check(
    'Resilience',
    15,
    true,
    'Topology',
    sites.map((s, i) => s.availability >= required && (required < 99.95 || d.sites[i].pair)),
    'All sites meet the modeled edge objective.',
    'Check the backup rate and shared dependencies. Check rack placement and power diversity. A fast circuit cannot compensate for a shared dependency.',
  );
  check(
    'Bandwidth',
    10,
    true,
    'Topology',
    sites.map((s) => s.capacity >= s.demand),
    'An edge and circuit can carry each peak.',
    'Raise the edge or circuit rate. Local breakout can reduce the HQ load.',
  );
  check(
    'First-year budget',
    5,
    true,
    'Costs',
    [total <= budget],
    money(budget - total) + ' available for contingencies.',
    'Reduce year-one spending by ' + money(total - budget) + '. Check monthly carrier charges.',
  );
  check(
    'Growth',
    5,
    true,
    'Addressing',
    sites.map((s) => s.growth),
    'Addresses, ports and peak rates accommodate ' + growth + '% growth.',
    'Compare forecast ports, addresses and bandwidth with installed capacity.',
  );
  const faults: { name: string; detail: string; pass: boolean; required: boolean }[] = [];
  function fault(name: string, pass: boolean, detail: string, required = false) {
    faults.push({ name, pass, detail, required });
  }
  const test = (name: string, capacities: number[], mandatory: boolean, factor = 1) => {
    const missed = sites.flatMap((s, i) =>
      capacities[i] < s.demand * factor
        ? [s.name + ' ' + capacities[i] + '/' + s.demand * factor + ' Mbps']
        : [],
    );
    fault(
      name,
      !missed.length,
      missed.length
        ? missed.join(' · ') +
            (capacities[0] < now[0] * factor && sites.length > 1
              ? ' · HQ service at risk for all branches.'
              : '')
        : 'All sites retain peak edge capacity.',
      mandatory,
    );
  };
  test(
    'ISP A offline',
    sites.map((s) => s.b),
    required >= 99.9,
  );
  test(
    'ISP B offline',
    sites.map((s) => s.a),
    required >= 99.9,
  );
  test(
    'Primary edge lost',
    sites.map((s, i) => (d.sites[i].pair ? s.capacity : 0)),
    required >= 99.95,
  );
  test(
    'Active core lost',
    sites.map((s, i) => (d.sites[i].core === 'Stack' ? s.capacity : 0)),
    required >= 99.95,
  );
  test(
    'Main feed lost',
    sites.map((s, i) => (d.sites[i].power ? s.capacity : 0)),
    required >= 99.99,
  );
  test(
    'Primary rack lost',
    sites.map((s, i) => {
      const o = d.sites[i];
      return o.placement === 'Separate racks' && o.core === 'Stack' && o.pair ? s.capacity : 0;
    }),
    required >= 99.99,
  );
  test(
    'Traffic doubles',
    sites.map((s) => s.capacity),
    false,
    2,
  );
  const unsafe = d.sites.flatMap((s, i) =>
    s.policy !== 'Internet only' || !sites[i].addresses ? [siteName(i)] : [],
  );
  fault(
    'Guest access policy',
    !unsafe.length,
    unsafe.length
      ? 'Check web access and internal isolation at ' + unsafe.join(', ') + '.'
      : 'Guest networks permit internet access only.',
    true,
  );
  const misses = sites.filter((s) => !s.growth).map((s) => s.name);
  fault(
    'Headcount +' + growth + '%',
    !misses.length,
    misses.length
      ? 'Expand ports, subnets or bandwidth at ' + misses.join(', ') + '.'
      : 'All forecast endpoints fit.',
    true,
  );
  const cut = Math.floor(budget * 0.85);
  fault(
    'Budget cut by 15%',
    total <= cut,
    'Revised cap ' + money(cut) + ' against ' + money(total) + ' committed.',
  );
  const score = checks.reduce((n, r) => n + r.earned, 0);
  const ready =
    checks.every((c) => !c.critical || c.points === c.earned) && faults.every((f) => !f.required || f.pass);
  return { score, ready, feedback, checks, sites, items, zones, total, monthly, worst, faults };
}
export type Review = ReturnType<typeof evaluate>;
