import {
  area,
  check,
  choice,
  field,
  lines,
  num,
  numberIn,
  records,
  unique,
  type Row,
  type Suite,
} from './model';
import { parseIpv4, parseIpv4Cidr } from '../ipv4';
import { formatRatio, scale, scaled } from './decimal';

const u32 = 4294967295;
const uint = (s: string, label: string, max = u32) => numberIn(s, label, 0, max);
const byCost = (a: { cost: number }, b: { cost: number }) => a.cost - b.cost;

export const routing: Suite = {
  T52: {
    fields: [
      area(
        'paths',
        'Candidate paths',
        'West 0 150 64512,64513 i 80 e 20\nEast 0 100 64514 i 10 e 10',
        'Name, weight, local preference, comma-separated AS path, origin (i/e/?), MED (– or - if missing), session (e/i), IGP cost. One route per line.',
      ),
      choice('med', 'Compare MED', 'Same neighboring AS', 'Across all ASes'),
    ],
    alternate: {
      label: 'Equalize local preference',
      values: { paths: 'West 0 100 64512,64513 i 80 e 20\nEast 0 100 64514 i 10 e 10' },
    },
    run({ paths, med }) {
      let reserved = false;
      let pool = records(paths, 8, 12).map(([name, w, lp, path, origin, m, session, igp]) => {
        const asns = path.split(',').map((x) => numberIn(x, 'ASN', 1, u32));
        if (asns.some((asn) => asn === 65535 || asn === u32)) reserved = true;
        check(
          ['i', 'e', '?'].includes(origin) && ['e', 'i'].includes(session),
          'Use i, e or ? for origin and e or i for the session.',
        );
        return {
          name,
          as: asns[0],
          ranks: [
            uint(w, 'Weight', 65535),
            uint(lp, 'Local preference'),
            asns.length,
            'ie?'.indexOf(origin),
            m === '-' || m === '–' ? 0 : uint(m, 'MED'),
            session === 'e' ? 0 : 1,
            uint(igp, 'IGP cost'),
          ],
        };
      });
      unique(pool.map((p) => p.name));
      check(pool.length >= 2, 'Compare at least two eligible paths for the same prefix.');
      const rules = [
        'Weight ↑',
        'Local preference ↑',
        'AS path length ↓',
        'Origin i → e → ?',
        'MED ↓',
        'eBGP before iBGP',
        'IGP cost ↓',
      ];
      const rows: Row[] = [];
      const steps: string[] = [];
      for (const [i, rule] of rules.entries()) {
        const grouped = i === 4 && med === 'Same neighboring AS';
        const next = pool.filter(
          (p) =>
            !pool.some(
              (q) =>
                (!grouped || p.as === q.as) && (i < 2 ? q.ranks[i] > p.ranks[i] : q.ranks[i] < p.ranks[i]),
            ),
        );
        const lost = pool.filter((p) => !next.includes(p)).map((p) => p.name);
        rows.push([
          rule,
          pool
            .map(
              (p) =>
                `${p.name} ${i === 3 ? 'ie?'[p.ranks[i]] : i === 5 ? ['e', 'i'][p.ranks[i]] : p.ranks[i]}`,
            )
            .join(' · '),
          next.map((p) => p.name).join(', '),
        ]);
        steps.push(
          `${rule}. ${grouped ? 'Compare only within each neighboring AS. ' : ''}${lost.length ? 'Eliminate ' + lost.join(', ') + '.' : 'All remaining paths advance.'}`,
        );
        pool = next;
        if (pool.length === 1) break;
      }
      return {
        stats: {
          'Best path': pool.length === 1 ? pool[0].name : 'Unresolved tie',
          'Deciding rule': pool.length === 1 ? rows.at(-1)![0] : 'Later tie-breaks needed',
        },
        explanation:
          (reserved
            ? 'Reserved ASN detected. Keep AS 65535 and 4294967295 out of global advertisements. '
            : '') +
          'All next hops are reachable and all routes are learned. Missing MED counts as zero. MED uses deterministic groups. Age, router IDs and multipath are outside this comparison.',
        columns: ['Rule', 'Candidates', 'Remaining'],
        rows,
        steps,
      };
    },
  },
  T53: {
    fields: [
      area(
        'links',
        'Point-to-point links',
        'A B 10\nA C 3\nC B 2\nB D 4\nC D 12',
        'From, to, cost. Use short router IDs (1–4 characters) and one line per symmetric link, up to 12 routers.',
      ),
      field('source', 'Start router', 'A'),
      field('target', 'Destination', 'D'),
    ],
    alternate: { label: 'Remove the C–B link', values: { links: 'A B 10\nA C 3\nB D 4\nC D 12' } },
    run({ links, source, target }) {
      const edges: [string, string, number][] = records(links, 3).map(([a, b, c]) => {
        check(a !== b, 'A link must connect two different routers.');
        return [a, b, numberIn(c, 'Cost', 1, 65535)];
      });
      const names = [...new Set(edges.flatMap(([a, b]) => [a, b]))].sort();
      unique(names);
      check(
        names.every((n) => n.length <= 4),
        'Use router IDs of 1–4 characters for the diagram.',
      );
      check(
        new Set(edges.map(([a, b]) => [a, b].sort().join('/'))).size === edges.length,
        'Enter each symmetric link only once.',
      );
      check(
        names.length <= 12 && names.includes(source) && names.includes(target),
        'Use up to 12 routers and include both endpoints in the links.',
      );
      const distances = new Map(names.map((n) => [n, n === source ? 0 : Infinity]));
      const parents = new Map(names.map((n) => [n, [] as string[]]));
      const order: string[] = [],
        steps: string[] = [],
        rows: Row[] = [];
      const cost = (n: string) => distances.get(n)!;
      while (order.length < names.length) {
        const cur = names.filter((n) => !order.includes(n)).sort((a, b) => cost(a) - cost(b))[0];
        if (!Number.isFinite(cost(cur))) break;
        order.push(cur);
        const changes: string[] = [];
        for (const [a, b, w] of edges) {
          const peer = cur === a ? b : cur === b ? a : '';
          if (!peer || order.includes(peer)) continue;
          const candidate = cost(cur) + w;
          if (candidate > cost(peer)) continue;
          if (candidate < cost(peer)) parents.set(peer, []);
          if (!parents.get(peer)!.includes(cur)) parents.get(peer)!.push(cur);
          distances.set(peer, candidate);
          changes.push(`${peer} via ${cur} = ${candidate}`);
        }
        rows.push([cur, cost(cur), parents.get(cur)!.join(', ') || 'Root', changes.join(' · ') || '—']);
        steps.push(
          `Settle ${cur} at cost ${cost(cur)}. ${changes.join('. ') || 'No tentative distances improve.'}`,
        );
      }
      const path: string[] = [];
      if (order.includes(target)) {
        for (let n = target; n; n = parents.get(n)![0]) path.unshift(n);
      }
      return {
        stats: {
          'Shortest path': path.join(' → ') || 'Unreachable',
          'Total cost': path.length ? cost(target) : '∞',
        },
        explanation:
          'Each step settles the cheapest tentative router. The diagram highlights one shortest path. The parents column retains equal-cost alternatives.',
        columns: ['Settled', 'Cost', 'Parents', 'Updated candidates'],
        rows,
        steps,
        graph: { edges, order, path },
      };
    },
  },
  T54: {
    fields: [
      area(
        'lsas',
        'OSPFv2 advertisements',
        '1 1.1.1.1 1.1.1.1 80000005 1abc 70\n1 1.1.1.1 1.1.1.1 80000006 1234 120\n2 10.0.0.1 1.1.1.1 80000003 abcd 35\n3 10.2.0.0 2.2.2.2 80000001 0101 100\n5 0.0.0.0 3.3.3.3 80000001 0202 3600',
        'Type, link-state ID, advertising router, sequence (8 hex digits), checksum (4 hex digits), age in seconds. One normal area.',
      ),
      choice('filter', 'Show LSA type', 'All', '1 Router', '2 Network', '3 Summary', '4 ASBR', '5 External'),
    ],
    alternate: { label: 'Inspect external LSAs', values: { filter: '5 External' } },
    run({ lsas, filter }) {
      const types = ['', 'Router', 'Network', 'Summary', 'ASBR', 'External'];
      const entries = records(lsas, 6, 128).map(([t, id, adv, seq, sum, age]) => {
        const type = numberIn(t, 'LSA type', 1, 5);
        check(parseIpv4(id).ok && parseIpv4(adv).ok, 'Use dotted IPv4 IDs for the LSA and router.');
        check(
          type !== 1 || id === adv,
          'A router LSA must use its advertising router ID as the link-state ID.',
        );
        check(
          /^[\da-f]{8}$/i.test(seq) && seq !== '80000000' && /^[\da-f]{4}$/i.test(sum) && sum !== '0000',
          'Check sequence and checksum widths. Sequence 80000000 and checksum 0000 are invalid.',
        );
        return { type, id, adv, seq, sum, age: uint(age, 'Age', 3600), key: [type, id, adv].join('/') };
      });
      type Advertisement = (typeof entries)[number];
      // RFC 2328 section 13.1. Sequence numbers are signed, checksums unsigned.
      function newer(a: Advertisement, b: Advertisement) {
        const seq = (parseInt(a.seq, 16) | 0) - (parseInt(b.seq, 16) | 0);
        if (seq) return seq > 0;
        const sum = parseInt(a.sum, 16) - parseInt(b.sum, 16);
        if (sum) return sum > 0;
        if (b.age === 3600) return false;
        return a.age === 3600 || b.age - a.age > 900;
      }
      const db = new Map<string, Advertisement>();
      for (const a of entries) {
        const b = db.get(a.key);
        if (!b || newer(a, b)) db.set(a.key, a);
      }
      const rows = entries
        .filter((a) => filter === 'All' || a.type === +filter[0])
        .map((a) => [
          types[a.type],
          a.id,
          a.adv,
          a.seq + ' / ' + a.sum,
          a.age,
          db.get(a.key) !== a ? 'Older / duplicate' : a.age === 3600 ? 'Flush' : 'Current',
        ]);
      return {
        stats: {
          'Current keys': [...db.values()].filter((a) => a.age < 3600).length,
          'Visible copies': rows.length,
        },
        explanation:
          'The count covers the full database. A winning MaxAge copy flushes its key. Checksums are compared as supplied, without LSA bodies.',
        columns: ['Type', 'LS ID', 'Advertiser', 'Sequence / checksum', 'Age', 'Result'],
        rows,
      };
    },
  },
  T55: {
    fields: [
      area(
        'neighbors',
        'Neighbor metrics',
        'A 10 10\nB 15 10\nC 20 7',
        'Name, reported distance, additive link cost. The initial best neighbor fails.',
      ),
      choice('reply', 'Replies after a query', 'All remaining routes valid', 'All unreachable'),
    ],
    alternate: { label: 'Force a query', values: { neighbors: 'A 10 10\nB 20 10\nC 21 7' } },
    run({ neighbors, reply }) {
      const peers = records(neighbors, 3, 16)
        .map(([name, rd, link]) => {
          const distance = uint(rd, 'Reported distance', 1000000);
          return { name, rd: distance, cost: distance + numberIn(link, 'Link cost', 1, 1000000) };
        })
        .sort(byCost);
      unique(peers.map((p) => p.name));
      const [failed, ...rest] = peers;
      check(rest.length, 'Add a second neighbor.');
      const fd = failed.cost;
      // RFC 7868 section 3. A more costly feasible successor cannot keep a route
      // passive if every least-cost candidate fails the feasibility test.
      const feasible = rest.filter((p) => p.cost === rest[0].cost && p.rd < fd);
      const next = feasible[0] ?? (reply.startsWith('All remaining') ? rest[0] : undefined);
      const rows: Row[] = [
        ['Passive', failed.name, fd, 'Initial successor'],
        ...rest.map((p) => [
          'Check',
          p.name,
          p.cost,
          `RD ${p.rd} ${p.rd < fd ? '<' : '≥'} FD ${fd} · ${p.cost === rest[0].cost ? 'least cost' : 'higher cost'}`,
        ]),
      ];
      if (!feasible.length)
        rows.push(['Active', 'Query', '—', 'Wait for every reply'], ['Active', 'Replies', '—', reply]);
      rows.push([
        'Passive',
        next?.name ?? 'Withdraw',
        next?.cost ?? '∞',
        feasible.length ? 'Local repair' : 'Diffusion complete',
      ]);
      return {
        stats: {
          'Initial FD': fd,
          'Final FD': feasible.length ? fd : (next?.cost ?? '∞'),
          'New successor': next?.name ?? 'Unreachable',
          Repair: feasible.length ? 'Local' : 'Query / reply',
        },
        explanation:
          'The first minimum-cost peer fails. A least-cost remaining peer must report less than the initial FD for local repair. Going Active resets FD when replies complete. Ties follow input order. Costs are additive teaching metrics.',
        columns: ['State', 'Peer / action', 'Distance', 'Reason'],
        rows,
        steps: rows.map((r) => r.join(' · ')),
      };
    },
  },
  T56: {
    fields: [
      field('prefix', 'Source network', '10.4.0.0/16'),
      choice('origin', 'Source domain', 'OSPF', 'EIGRP'),
      { ...num('metric', 'OSPF E2 metric', 20, 1, 16777214), active: (v) => v.origin === 'EIGRP' },
      {
        ...num('bandwidth', 'EIGRP bandwidth (kbps)', 100000, 1, 10000000),
        active: (v) => v.origin === 'OSPF',
      },
      { ...num('delay', 'EIGRP delay (10 µs units)', 20, 1, 16777214), active: (v) => v.origin === 'OSPF' },
      num('tag', 'Origin tag', 100, 1, u32),
      choice('policy', 'Return policy', 'Deny origin tag', 'Permit all', 'One way only'),
    ],
    alternate: { label: 'Allow feedback', values: { policy: 'Permit all' } },
    run({ prefix, origin, metric, bandwidth, delay, tag, policy }) {
      const net = parseIpv4Cidr(prefix);
      check(net.ok && net.data.ip === net.data.network, 'Use a network-aligned IPv4 CIDR prefix.');
      const dest = origin === 'OSPF' ? 'EIGRP' : 'OSPF';
      const seed = dest === 'EIGRP' ? (Math.floor(10000000 / +bandwidth) + +delay) * 256 : +metric;
      check(seed < 0xffffffff, 'These values exceed the classic EIGRP metric range.');
      const risk = policy === 'Permit all';
      const rows = [
        [origin, 'Native', prefix, 'Original route'],
        ['Border A', 'Export', `Tag ${tag}`, `Seed ${seed}`],
        [dest, 'External', prefix, dest === 'OSPF' ? 'E2' : 'EIGRP external'],
        [
          'Border B',
          policy,
          `Tag ${tag}`,
          risk ? 'Readvertisement possible' : policy === 'One way only' ? 'No return export' : 'Filtered',
        ],
      ];
      return {
        stats: {
          'Return to source': risk ? 'Feedback risk' : 'Blocked',
          'Imported route': dest + ' external',
          'Imported metric': seed,
        },
        explanation:
          (dest === 'EIGRP'
            ? `Classic EIGRP seed ${bandwidth} ${delay} 255 1 1500 uses default K values. Metric = 256 × (floor(10⁷ / kbps) + delay). `
            : 'OSPF imports the assigned external type 2 cost. ') +
          'A second border sees the imported route. Return export creates a feedback opportunity. Actual route selection depends on distance and policy.',
        columns: ['Location', 'Decision', 'Prefix or tag', 'Effect'],
        rows,
        steps: rows.map((r) => r.join(' · ')),
        layers: [
          [origin, prefix],
          ['Border A', `Tag ${tag}`],
          [dest, `Metric ${seed}`],
          ['Border B', risk ? '↩ Return' : 'Stop'],
        ],
      };
    },
  },
  T57: {
    fields: [
      choice('protocol', 'Protocol', 'HSRP', 'VRRPv3'),
      num('a', 'R1 priority', 110, 1, 254),
      num('b', 'R2 priority', 100, 1, 254),
      { ...num('hold', 'HSRP hold (s)', 10, 1, 255), active: (v) => v.protocol === 'HSRP' },
      { ...num('advert', 'VRRP interval (cs)', 100, 1, 4095), active: (v) => v.protocol === 'VRRPv3' },
      num('returnAt', 'Recovery after (s)', 20, 0.001, 3600, true),
      choice('preempt', 'Preemption on recovery', 'Enabled', 'Disabled'),
    ],
    alternate: {
      label: 'Compare VRRP without preemption',
      values: { protocol: 'VRRPv3', preempt: 'Disabled' },
    },
    run(v) {
      const first = +v.a > +v.b ? 'R1' : 'R2',
        backup = first === 'R1' ? 'R2' : 'R1';
      const vrrp = v.protocol === 'VRRPv3';
      // One centisecond divided by 256 has ten decimal places in seconds.
      const unit = scale * 10n;
      const interval = (priority: number) => (BigInt(1024 - priority) * BigInt(v.advert) * unit) / 25600n;
      const down = vrrp ? interval(Math.min(+v.a, +v.b)) : BigInt(v.hold) * unit;
      // A non-owner restarting VRRP enters Backup and starts its own timer.
      // A lower-priority advertisement only resets it if preemption is off.
      const recovery = scaled(v.returnAt) * 10n;
      const ready = recovery + (vrrp ? interval(Math.max(+v.a, +v.b)) : 0n);
      const simultaneous = vrrp && down === ready;
      const takeover = !simultaneous && down <= ready;
      const reclaim = v.preempt === 'Enabled' && +v.a !== +v.b;
      const owner = takeover && !reclaim ? backup : first;
      const at = (s: bigint) => formatRatio(s, unit, 10) + ' s';
      const rows: Row[] = [
        ['Before', first, 'Initial election'],
        ['0 s', 'None', 'Active router fails after last hello'],
      ];
      if (vrrp && recovery < down) rows.push([at(recovery), 'None', first + ' restarts in Backup']);
      if (takeover) rows.push([at(down), backup, 'Backup timer expires']);
      if (vrrp && recovery >= down) rows.push([at(recovery), backup, first + ' restarts in Backup']);
      if (!takeover || reclaim) {
        rows.push([
          at(ready),
          first,
          simultaneous
            ? 'Both timers expire. Higher priority wins election'
            : !takeover
              ? 'First to resume forwarding'
              : 'Higher priority preempts',
        ]);
      } else if (!vrrp) rows.push([at(recovery), backup, 'Keep current owner']);
      return {
        stats: {
          Timer: at(down),
          'Modeled gap': at(down < ready ? down : ready),
          'Final active': owner,
        },
        explanation:
          (vrrp
            ? 'Both routers are non-owners. On restart, the original active waits its own down interval. A lower priority advertisement resets that timer only with preemption off. '
            : 'The HSRP model assumes no startup or preempt delay. ') +
          'R2 wins initial priority ties by IP. Only a strictly higher priority preempts.',
        columns: ['Time', 'Forwarder', 'Event'],
        rows,
        steps: rows.map((r) => r.join(' · ')),
      };
    },
  },
  T69: {
    fields: [
      area(
        'tags',
        'Community values',
        '64512:70\n65535:65281\n64512:10:200',
        'Use high:low, a decimal integer, 0x plus eight hex digits, a large community triple, or NO_EXPORT, NO_ADVERTISE, NO_EXPORT_SUBCONFED or NOPEER.',
      ),
      choice('peer', 'Destination peer', 'External AS', 'Confederation member', 'iBGP'),
    ],
    alternate: { label: 'Try NO_ADVERTISE', values: { tags: '0xffffff02\n64512:500' } },
    run({ tags, peer }) {
      const known = new Map([
        [0xffffff01, 'NO_EXPORT'],
        [0xffffff02, 'NO_ADVERTISE'],
        [0xffffff03, 'NO_EXPORT_SUBCONFED'],
        [0xffffff04, 'NOPEER'],
      ]);
      let blocked = false;
      const rows = lines(tags, 64).map((s) => {
        const parts = s.split(':');
        if (parts.length === 3) {
          check(
            parts.every((x) => /^(0|[1-9]\d*)$/.test(x)),
            'Large communities require three decimal integers without leading zeros.',
          );
          const triple = parts.map((x) => uint(x, 'Large community field')).join(':');
          return ['Large', triple, '96 bits', 'Operator policy'];
        }
        check(parts.length <= 2, 'Use one, two or three fields per line.');
        const named = [...known].find(([, label]) => label === s.toUpperCase())?.[0];
        const value =
          named ??
          (parts.length === 2
            ? uint(parts[0], 'High', 65535) * 65536 + uint(parts[1], 'Low', 65535)
            : /^0x[\da-f]{8}$/i.test(s)
              ? parseInt(s.slice(2), 16)
              : uint(s, 'Community'));
        const action = known.get(value);
        if (
          action === 'NO_ADVERTISE' ||
          (action === 'NO_EXPORT' && peer === 'External AS') ||
          (action === 'NO_EXPORT_SUBCONFED' && peer !== 'iBGP')
        )
          blocked = true;
        return [
          'Standard',
          `${Math.floor(value / 65536)}:${value % 65536}`,
          `${value} / 0x${value.toString(16).padStart(8, '0')}`,
          action ??
            (value <= 65535 || value >= 0xffff0000 ? 'Reserved range · check IANA' : 'Consult policy'),
        ];
      });
      return {
        stats: { Values: rows.length, 'Export check': blocked ? 'Blocked' : 'No modeled block' },
        explanation:
          'Only NO_EXPORT, NO_ADVERTISE and NO_EXPORT_SUBCONFED affect this check. Check provider policy and the IANA registry for other meanings.',
        columns: ['Family', 'Canonical', 'Encoding', 'Meaning'],
        rows,
      };
    },
  },
};
