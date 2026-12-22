import { formatIpv4, parseIpv4Cidr } from '../ipv4';
import { compressIpv6, parseIpv6Cidr } from '../ipv6';
import { calculateVlsm } from '../subnet-allocation';
import { area, check, choice, field, num, numberIn, records, unique, type Row, type Suite } from './model';
import { physical } from './physical';
import { formatRatio, scale, scaled } from './decimal';

function block(raw: string) {
  const cidr = parseIpv4Cidr(raw);
  check(cidr.ok && cidr.data.network === cidr.data.ip, 'Enter an aligned IPv4 network prefix.');
  return cidr.data;
}

export const planning: Suite = {
  ...physical,
  T58: {
    fields: [
      area(
        'paths',
        'Parallel paths',
        'West 1000 ISP-A,Power1\nEast 800 ISP-B,Power2',
        'Path name, Mbps, comma-separated failure domains. Repeat a domain on every path it can take down.',
      ),
      num('demand', 'Required traffic (Mbps)', 700, 1, 100000000),
    ],
    alternate: {
      label: 'Share a power feed',
      values: { paths: 'West 1000 ISP-A,Power1\nEast 800 ISP-B,Power1' },
    },
    run(v) {
      const paths = records(v.paths, 3, 16).map(([name, rate, domains]) => {
        const risks = domains.split(',').map((name) => name.toLowerCase());
        check(risks.length <= 8, 'Use up to eight dependencies per path.');
        unique(risks);
        return { name, speed: numberIn(rate, 'Path speed', 1, 100000000), risks };
      });
      unique(paths.map((p) => p.name));
      const risks = [...new Set(paths.flatMap((p) => p.risks))];
      const cases = [
        ...paths.map((p) => ({ label: 'Path ' + p.name, alive: paths.filter((a) => a !== p) })),
        ...risks.map((r) => ({ label: 'Domain ' + r, alive: paths.filter((p) => !p.risks.includes(r)) })),
      ];
      const capacities = cases.map((c) => c.alive.reduce((s, p) => s + p.speed, 0));
      const worst = Math.min(...capacities);
      return {
        stats: {
          'Worst capacity': worst + ' Mbps',
          'N−1 margin': worst - +v.demand + ' Mbps',
          'Failing cases': capacities.filter((c) => c < +v.demand).length,
        },
        explanation:
          'Each row removes a path or all paths in one domain. Domain names ignore case. Capacity is additive after reconvergence. Model shared upstream bottlenecks separately.',
        columns: ['Failure', 'Paths left', 'Mbps', 'Demand'],
        rows: cases.map((c, i) => [
          c.label,
          c.alive.map((a) => a.name).join(', ') || 'None',
          capacities[i],
          capacities[i] >= +v.demand ? 'Met' : 'Short',
        ]),
      };
    },
  },
  T63: {
    fields: [
      field('parent', 'Address pool', '10.20.0.0/24'),
      area(
        'vlans',
        'VLAN requirements',
        '10 Staff 90\n20 Voice 45\n30 Guest 24',
        'VLAN ID, unique name, endpoints. Each LAN also reserves its first host as the gateway.',
      ),
      num('growth', 'Extra endpoint capacity (%)', 10, 0, 200),
    ],
    alternate: { label: 'Double the pool', values: { parent: '10.20.0.0/23', growth: '50' } },
    run(v) {
      block(v.parent);
      const requests = records(v.vlans, 3).map(([id, name, n]) => {
        const vlan = numberIn(id, 'VLAN ID', 2, 4094);
        check(vlan < 1002 || vlan > 1005, 'This design reserves VLANs 1002–1005.');
        return {
          id: String(vlan),
          name,
          hosts: Math.ceil((numberIn(n, 'Endpoints', 1, 1000000) * (100 + +v.growth)) / 100) + 1,
          kind: 'lan' as const,
        };
      });
      unique(requests.map((r) => r.name));
      check(new Set(requests.map((r) => r.id)).size === requests.length, 'Use unique VLAN IDs.');
      const plan = calculateVlsm(v.parent, requests);
      check(plan.ok, plan.ok ? '' : plan.message);
      return {
        stats: {
          VLANs: requests.length,
          'Allocated IPs': plan.data.allocatedTotal,
          'Free IPs': plan.data.remainingTotal,
        },
        explanation:
          'Largest networks allocate first. Each LAN includes network and broadcast addresses. Spare hosts exclude the gateway and requested growth.' +
          (requests.some((r) => +r.id > 1005)
            ? ' Extended VLAN IDs require platform and VTP mode support.'
            : ''),
        columns: ['VLAN', 'Name', 'Subnet', 'Gateway', 'Spare hosts'],
        rows: plan.data.allocations.map((a) => [a.id, a.name, a.cidr, a.firstUsable, a.unusedCapacity]),
      };
    },
  },
  T66: {
    fields: [
      num('a', 'Path A availability (%)', 99.9, 0, 100, true),
      num('b', 'Path B availability (%)', 99.9, 0, 100, true),
      num('common', 'Shared dependency (%)', 100, 0, 100, true),
      choice('design', 'Path relationship', 'Either path works', 'Both required'),
      num('days', 'Period (days)', 365, 1, 366),
      num('target', 'Objective (%)', 99.99, 0, 100, true),
    ],
    alternate: { label: 'Include shared power risk', values: { common: '99.95' } },
    run(v) {
      const a = scaled(v.a),
        b = scaled(v.b),
        common = scaled(v.common);
      const unit = 100n * scale,
        total = unit ** 3n;
      const seconds = BigInt(v.days) * 86400n;
      const series = a * b * common;
      const parallel = (unit * unit - (unit - a) * (unit - b)) * common;
      const target = scaled(v.target) * unit * unit;
      const availability = v.design === 'Both required' ? series : parallel;
      const stats = (p: bigint) => [
        formatRatio(100n * p, total, 31) + '%',
        formatRatio(seconds * (total - p), total, 12),
        formatRatio(seconds * (p - target), total, 12),
      ];
      const [percent, downtime, headroom] = stats(availability);
      return {
        stats: {
          Availability: percent,
          Downtime: downtime + ' s',
          'Budget left': headroom + ' s',
          Objective: availability >= target ? 'Met' : 'Missed',
        },
        explanation:
          'A negative budget misses the objective. Both paths depend on the shared component. Other failures are independent and failover is instantaneous.',
        columns: ['Arrangement', 'Availability', 'Down (s)', 'Budget left (s)'],
        rows: [
          ['Either path', ...stats(parallel)],
          ['Both paths', ...stats(series)],
          ['A only', ...stats(a * common * unit)],
          ['B only', ...stats(b * common * unit)],
        ],
      };
    },
  },
  T68: {
    fields: [
      field('prefix', 'IPv6 allocation', '2001:db8:1200::/48'),
      num('sites', 'Sites', 4, 1, 64),
      num('lans', 'LANs per site', 32, 1, 65536),
      choice('strategy', 'Pilot', 'Dual stack', 'IPv6 only with NAT64'),
      choice('legacy', 'IPv4 dependencies', 'DNS names only', 'IPv4 literals or legacy apps'),
    ],
    alternate: {
      label: 'Test IPv4 literals',
      values: { strategy: 'IPv6 only with NAT64', legacy: 'IPv4 literals or legacy apps' },
    },
    run(v) {
      const parsed = parseIpv6Cidr(v.prefix);
      check(
        parsed.ok && parsed.data.ip === parsed.data.network && parsed.data.prefix <= 64,
        'Use an aligned IPv6 allocation up to /64.',
      );
      const base = parsed.data.network;
      check(
        base >> 120n !== 0xffn && base >> 118n !== 0x3fan && base !== 0n,
        'Use a routable unicast or unique-local site allocation. Multicast, link-local and unspecified prefixes cannot identify these site LANs.',
      );
      const sitePrefix = 64 - Math.ceil(Math.log2(+v.lans));
      const freeBits = sitePrefix - parsed.data.prefix;
      check(
        freeBits >= 0 && 1n << BigInt(freeBits) >= BigInt(v.sites),
        'The allocation cannot hold the requested aligned site blocks.',
      );
      const translate = v.strategy.startsWith('IPv6 only'),
        risk = translate && v.legacy.startsWith('IPv4');
      const rows = Array.from({ length: +v.sites }, (_, i) => {
        const base = parsed.data.network + (BigInt(i) << BigInt(128 - sitePrefix));
        return [
          i + 1,
          compressIpv6(base) + '/' + sitePrefix,
          compressIpv6(base) + '/64',
          compressIpv6(base + (BigInt(+v.lans - 1) << 64n)) + '/64',
        ];
      });
      return {
        stats: {
          'Site prefix': '/' + sitePrefix,
          'Assigned LANs': +v.sites * +v.lans,
          'Pilot gate': risk ? 'Resolve IPv4 literals' : 'Validate pilot',
        },
        explanation: `${translate ? 'Test DNS64 synthesis and NAT64 reachability. IPv4 literals may require application changes or a client translator.' : 'Retain IPv4. Test A and AAAA records and routing in both families.'} Verify RA, firewall parity and telemetry at site 1. Roll back the pilot if any critical service fails.`,
        columns: ['Site', 'Allocation', 'First LAN', 'Last requested LAN'],
        rows,
      };
    },
  },
  T74: {
    fields: [
      field('pool', 'VPC IPv4 CIDR', '10.0.0.0/16'),
      num('zones', 'Availability Zones', 2, 1, 6),
      num('prefix', 'Subnet prefix length', 24, 16, 28),
      num('hosts', 'Private IPs needed per zone', 200, 1, 65536),
      choice('egress', 'Private default route', 'NAT per zone', 'Shared NAT in zone 1', 'No internet route'),
    ],
    alternate: { label: 'Try smaller subnets', values: { prefix: '25' } },
    run(v) {
      const pool = block(v.pool);
      check(
        pool.prefix >= 16 && pool.prefix <= 28 && 2 ** (+v.prefix - pool.prefix) >= 2 * +v.zones,
        'Use a /16 to /28 VPC with room for two subnets per zone.',
      );
      // AWS VPC CIDR restrictions apply even to correctly aligned subnets.
      const first = Number(pool.network >> 24n);
      check(
        first !== 0 && first !== 127 && pool.network >> 16n !== 0xa9fen && (first < 224 || first > 239),
        'AWS excludes 0/8, 127/8, 169.254/16 and 224/4 from VPC address space. Choose another range.',
      );
      const size = 2 ** (32 - +v.prefix),
        usable = size - 5;
      const rows: Row[] = [];
      for (let zone = 1; zone <= +v.zones; zone++) {
        for (const kind of ['Public', 'Private']) {
          const start = pool.network + BigInt(rows.length * size);
          const route =
            kind === 'Public'
              ? 'Internet gateway'
              : v.egress === 'NAT per zone'
                ? 'NAT ' + zone
                : v.egress === 'Shared NAT in zone 1'
                  ? 'NAT 1'
                  : 'None';
          rows.push([
            zone,
            kind,
            formatIpv4(start) + '/' + v.prefix,
            formatIpv4(start + 4n) + ' – ' + formatIpv4(start + BigInt(size - 2)),
            route,
          ]);
        }
      }
      return {
        stats: {
          Subnets: rows.length,
          'Usable per subnet': usable,
          'Private spare per zone': usable - +v.hosts,
        },
        explanation: `${usable < +v.hosts ? 'Private IP shortage. Choose larger subnets.' : 'Private demand fits.'} ${v.egress.startsWith('Shared') ? 'A shared NAT adds a cross-zone dependency.' : 'Public routing alone does not assign a public IP.'} Standard AWS IPv4 reservations apply.`,
        columns: ['Zone', 'Tier', 'CIDR', 'Assignable range', 'Default route'],
        rows,
      };
    },
  },
};
