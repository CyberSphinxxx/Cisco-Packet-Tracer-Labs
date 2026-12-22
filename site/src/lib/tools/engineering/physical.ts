import { area, check, num, numberIn, records, round, unique, type Row, type Suite } from './model';
import { formatRatio, scale, scaled } from './decimal';

export const physical: Suite = {
  T64: {
    fields: [
      num('units', 'Rack height (U)', 12, 1, 52),
      num('budget', 'Power budget (W)', 1200, 1, 100000),
      area(
        'gear',
        'Equipment positions',
        'UPS 1 3 60\nRouter 5 1 90\nSwitch 7 2 320\nPanel 11 1 0',
        'Name, bottom U, height in U, watts. U1 is at the bottom. Use a unique name per device.',
      ),
    ],
    alternate: {
      label: 'Add a server',
      values: { gear: 'UPS 1 3 60\nRouter 5 1 90\nSwitch 7 2 320\nServer 9 2 850\nPanel 11 1 0' },
    },
    run(v) {
      const rack = Array<string>(+v.units).fill('');
      const gear = records(v.gear, 4, 52);
      unique(gear.map((r) => r[0]));
      let load = 0;
      const rows = gear.map(([name, base, height, power]) => {
        const start = numberIn(base, 'Bottom U', 1, rack.length),
          size = numberIn(height, 'Height', 1, rack.length);
        check(start + size - 1 <= rack.length, `${name} extends beyond the rack.`);
        for (let i = start - 1; i < start - 1 + size; i++) {
          check(!rack[i], `${name} overlaps ${rack[i]} at U${i + 1}.`);
          rack[i] = name;
        }
        load += numberIn(power, 'Watts', 0, 100000);
        return [name, start, start + size - 1, size, power];
      });
      return {
        stats: {
          'Free units': rack.filter((x) => !x).length,
          'Device load': load + ' W',
          'Power remaining': +v.budget - load + ' W',
        },
        explanation: `${load > +v.budget ? 'Over the power budget.' : 'Within the entered power budget.'} Check actual rail depth, cooling, weight, mounting and electrical limits separately.`,
        columns: ['Device', 'Bottom', 'Top', 'Height', 'Watts'],
        rows,
        rack,
      };
    },
  },
  T65: {
    fields: [
      num('tx', 'Minimum transmit (dBm)', -3, -80, 40, true),
      num('rx', 'Receiver sensitivity (dBm)', -18, -100, 30, true),
      num('km', 'Length (km)', 10, 0, 500, true),
      num('loss', 'Fiber loss (dB/km)', 0.35, 0, 20, true),
      num('pairs', 'Mated pairs', 4, 0, 100),
      num('connector', 'Loss per pair (dB)', 0.5, 0, 10, true),
      num('splices', 'Splices', 5, 0, 500),
      num('splice', 'Loss per splice (dB)', 0.1, 0, 10, true),
      num('reserve', 'Reserve (dB)', 3, 0, 50, true),
    ],
    alternate: { label: 'Extend to 30 km', values: { km: '30' } },
    run(v) {
      const fiber = scaled(v.km) * scaled(v.loss);
      const pairs = scaled(v.pairs) * scaled(v.connector);
      const splices = scaled(v.splices) * scaled(v.splice);
      const tx = scaled(v.tx) * scale;
      const loss = fiber + pairs + splices,
        budget = tx - scaled(v.rx) * scale;
      const margin = budget - loss - scaled(v.reserve) * scale;
      const db = (n: bigint) => formatRatio(n, scale * scale, 18);
      return {
        stats: {
          'Path loss': db(loss) + ' dB',
          'Receive estimate': db(tx - loss) + ' dBm',
          'Usable margin': db(margin) + ' dB',
        },
        explanation: `${margin < 0n ? 'Insufficient budget.' : 'The reserve fits.'} Available power budget is ${db(budget)} dB. Also check maximum receive power and dispersion at the selected wavelength.`,
        columns: ['Component', 'Quantity', 'Unit loss (dB)', 'Total (dB)'],
        rows: [
          ['Fiber', v.km + ' km', v.loss, db(fiber)],
          ['Pairs', v.pairs, v.connector, db(pairs)],
          ['Splices', v.splices, v.splice, db(splices)],
          ['Reserve', 1, v.reserve, v.reserve],
        ],
        layers: [
          ['Tx', v.tx + ' dBm'],
          ['Fiber', '−' + db(fiber) + ' dB'],
          ['Joints', '−' + db(pairs + splices) + ' dB'],
          ['Rx', db(tx - loss) + ' dBm'],
        ],
      };
    },
  },
  T67: {
    fields: [
      num('width', 'Floor width (m)', 30, 1, 300, true),
      num('height', 'Floor depth (m)', 20, 1, 300, true),
      area(
        'aps',
        'Access points',
        'Lobby 6 10 -37\nOffice 24 10 -40',
        'Name, x and y in metres from top left, measured RSSI at 1 m (dBm). Up to eight APs.',
      ),
      num('exponent', 'Path loss exponent', 3, 1, 6, true),
      num('threshold', 'Target RSSI (dBm)', -67, -100, -20),
      num('wall', 'Loss through center partition (dB)', 6, 0, 60, true),
    ],
    alternate: { label: 'Test one access point', values: { aps: 'Lobby 6 10 -37' } },
    run(v) {
      const w = +v.width,
        h = +v.height;
      const aps = records(v.aps, 4, 8).map(([name, x, y, p]) => ({
        name,
        x: numberIn(x, 'X', 0, w, true),
        y: numberIn(y, 'Y', 0, h, true),
        p: numberIn(p, 'RSSI', -100, -1, true),
        wins: 0,
      }));
      unique(aps.map((a) => a.name));
      let covered = 0;
      const heat = Array.from({ length: 10 }, (_, r) =>
        Array.from({ length: 16 }, (_, c) => {
          const x = (w * (c + 0.5)) / 16,
            y = (h * (r + 0.5)) / 10;
          let best = -Infinity,
            winner = aps[0];
          for (const ap of aps) {
            const distance = Math.max(1, Math.hypot(ap.x - x, ap.y - y));
            const through = (ap.x - w / 2) * (x - w / 2) < 0;
            const signal = ap.p - 10 * +v.exponent * Math.log10(distance) - (through ? +v.wall : 0);
            if (signal > best) {
              best = signal;
              winner = ap;
            }
          }
          winner.wins++;
          if (best >= +v.threshold) covered++;
          return best;
        }),
      );
      return {
        stats: {
          'At target': round((covered / 160) * 100, 1) + '%',
          'Below target': 160 - covered,
          'Weakest cell': Math.floor(Math.min(...heat.flat())) + ' dBm',
        },
        explanation: `16 × 10 cell centers, top left origin. The vertical partition is at x = ${w / 2} m. Values show strongest RSSI in dBm, rounded after testing the target. Equal signals favor the first AP.`,
        columns: ['AP', 'X (m)', 'Y (m)', '1 m (dBm)', 'Strongest in cells'],
        rows: aps.map((a) => [a.name, a.x, a.y, a.p, a.wins]),
        heat,
        heatTarget: +v.threshold,
      };
    },
  },
  T71: {
    fields: [
      num('demand', 'Current peak (Mbps)', 420, 0.01, 10000000, true),
      num('growth', 'Annual growth (%)', 25, 0, 200, true),
      num('years', 'Years', 3, 1, 15),
      num('util', 'Target utilization (%)', 70, 1, 100, true),
      num('link', 'Per-link speed (Mbps)', 1000, 1, 10000000),
      num('spares', 'Links reserved for failure', 1, 0, 10),
    ],
    alternate: { label: 'Stress test 50% growth', values: { growth: '50' } },
    run(v) {
      const rows: Row[] = [],
        values: number[] = [];
      const unit = 100n * scale,
        growth = unit + scaled(v.growth),
        utilization = scaled(v.util);
      let demand = scaled(v.demand),
        divisor = scale;
      let initial = 0n,
        total = 0n;
      const count = (n: bigint) => (n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : String(n));
      for (let i = 0; i <= +v.years; i++) {
        const needed = demand * unit,
          capacity = divisor * utilization * BigInt(v.link);
        const active = (needed + capacity - 1n) / capacity;
        total = active + BigInt(v.spares);
        if (!i) initial = total;
        const peak = formatRatio(demand, divisor, 2);
        rows.push([i, peak, formatRatio(needed, divisor * utilization, 2), count(active), count(total)]);
        values.push(Number(peak));
        demand *= growth;
        divisor *= unit;
      }
      return {
        stats: {
          'Final peak': values.at(-1)! + ' Mbps',
          'Total links': count(total),
          'Links to add': count(total - initial),
        },
        explanation:
          'Demand compounds annually. Link counts use exact demand before rounding up and adding spares. Displayed rates round to two decimals. The model assumes evenly distributed traffic.',
        columns: ['Year', 'Peak Mbps', 'Needed Mbps', 'Active', 'With reserve'],
        rows,
        chart: { label: 'Peak demand by year (Mbps)', values },
      };
    },
  },
};
