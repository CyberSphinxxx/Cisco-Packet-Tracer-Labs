import { describe, expect, it } from 'vitest';
import { defaults, evaluate, type Inputs } from '../../../src/lib/tools/engineering/model';
import { routing } from '../../../src/lib/tools/engineering/routing';
import { traffic } from '../../../src/lib/tools/engineering/traffic';
import { planning } from '../../../src/lib/tools/engineering/planning';
import { operations } from '../../../src/lib/tools/engineering/operations';

const models = { ...routing, ...traffic, ...operations, ...planning };
function run(id: string, data: Inputs = {}, capture?: ArrayBuffer) {
  const model = models[id];
  return evaluate(model, { ...defaults(model), ...data }, capture);
}

describe('engineering regression vectors', () => {
  it('T52 groups MED deterministically before session and IGP cost', () => {
    const paths = ['A 0 100 64512 i 2 e 1', 'B 0 100 64512 i - i 2', 'C 0 100 64513 i 8 e 3'];
    for (const order of [paths, paths.slice().reverse()]) {
      expect(run('T52', { paths: order.join('\n') }).stats['Best path']).toBe('C');
      expect(run('T52', { paths: order.join('\n'), med: 'Across all ASes' }).stats['Best path']).toBe('B');
    }
    expect(() => run('T52', { paths: paths.join('\n').replace('100', '4294967296') })).toThrow();
  });
  it('T52 distinguishes reserved last ASNs from invalid ASNs', () => {
    const paths = 'West 0 100 65535 i 2 e 1\nEast 0 100 4294967295 i 3 e 1';
    expect(run('T52', { paths }).explanation).toContain('Reserved ASN');
    expect(() => run('T52', { paths: paths.replace('4294967295', '4294967296') })).toThrow();
  });
  it('T53 agrees with Floyd–Warshall on every four-router edge subset containing the endpoints', () => {
    const edges = [
      [0, 1, 7],
      [0, 2, 1],
      [0, 3, 15],
      [1, 2, 2],
      [1, 3, 3],
      [2, 3, 5],
    ];
    for (let mask = 1; mask < 64; mask++) {
      const d = Array.from({ length: 4 }, (_, i) =>
        Array.from({ length: 4 }, (_, j): number => (i === j ? 0 : Infinity)),
      );
      const links: string[] = [];
      edges.forEach(([i, j, w], bit) => {
        if (!(mask & (1 << bit))) return;
        d[i][j] = d[j][i] = w;
        links.push(['ABCD'[i], 'ABCD'[j], w].join(' '));
      });
      if (!links.join('').includes('A') || !links.join('').includes('D')) continue;
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
      expect(run('T53', { links: links.join('\n') }).stats['Total cost'], String(mask)).toBe(
        isFinite(d[0][3]) ? d[0][3] : '∞',
      );
    }
  });
  it('T54 rejects inconsistent router IDs and keeps a same-sequence flush', () => {
    const lsa = '1 1.1.1.1 1.1.1.1 80000001 abcd ';
    expect(() => run('T54', { lsas: lsa.replace('1.1.1.1', '2.2.2.2') + '1' })).toThrow();
    expect(run('T54', { lsas: lsa + '3600\n' + lsa + '1' }).stats['Current keys']).toBe(0);
  });
  it('T55 only stays passive for a feasible least-cost path and remembers FD', () => {
    const neighbors = 'A 10 10\nB 20 1\nC 15 15';
    expect(run('T55', { neighbors }).stats).toMatchObject({
      Repair: 'Query / reply',
      'New successor': 'B',
      'Final FD': 21,
    });
    expect(run('T55', { neighbors: neighbors.replace('15 15', '15 6') }).stats).toMatchObject({
      Repair: 'Local',
      'New successor': 'C',
      'Final FD': 20,
    });
    expect(run('T55', { neighbors, reply: 'All unreachable' }).stats['Final FD']).toBe('∞');
  });
  it('T56 uses the receiving protocol seed with integer bandwidth and delay units', () => {
    const metric = (data: Inputs) => run('T56', data).stats['Imported metric'];
    expect(metric({ bandwidth: '10000', delay: '100' })).toBe(281600);
    expect(metric({ bandwidth: '30000', delay: '1' })).toBe(334 * 256);
    expect(metric({ origin: 'EIGRP', metric: '123', delay: '' })).toBe(123);
    expect(() => metric({ bandwidth: '1', delay: '16777214' })).toThrow();
  });
  it('T57 separates the backup down timer from a non-owner restart', () => {
    const simulate = (returnAt: string, preempt = 'Enabled') =>
      run('T57', { protocol: 'VRRPv3', returnAt, preempt });
    expect(simulate('20').rows.at(-1)?.slice(0, 2)).toEqual(['23.5703125 s', 'R1']);
    expect(simulate('1').stats['Modeled gap']).toBe('3.609375 s');
    expect(simulate('0.001').stats['Modeled gap']).toBe('3.5713125 s');
    expect(simulate('1', 'Disabled').stats['Final active']).toBe('R2');
    expect(simulate('0.0390625', 'Disabled').stats['Final active']).toBe('R1');
    expect(run('T57', { protocol: 'VRRPv3', advert: '1', b: '99' }).stats.Timer).toBe('0.0361328125 s');
    expect(run('T57', { a: '100', b: '100' }).stats['Final active']).toBe('R1');
  });
  it('T58 removes a shared failure domain across inconsistent capitalization', () => {
    const report = run('T58', { paths: 'A 900 Grid\nB 800 GRID\nC 500 Generator' });
    expect(report.stats).toMatchObject({
      'Worst capacity': '500 Mbps',
      'N−1 margin': '-200 Mbps',
      'Failing cases': 1,
    });
  });
  it('T59 carries weighted scheduling across ticks and conserves admitted and dropped packets', () => {
    for (let ticks = 1; ticks <= 60; ticks++) {
      const result = run('T59', {
        scheduler: 'Weighted round robin',
        ticks: String(ticks),
        voice: '10',
        data: '10',
        weight: '3',
        rate: '5',
      }).stats;
      const data = Math.floor((5 * ticks) / 4);
      expect(result['Data sent']).toBe(data);
      expect(result['Voice sent']).toBe(5 * ticks - data);
      expect(Number(result.Dropped) + Number(result['Still queued'])).toBe(15 * ticks);
    }
  });
  it('T60 handles ACK-only rounds, a partial window and the trace limit', () => {
    const r = run('T60', { size: '2500', window: '2500', ack: '1' });
    expect(r.rows.map((row) => row[4])).toEqual([1001, 2001, 2501]);
    expect(r.rows[2].slice(3)).toEqual([2501, 2501, 0]);
    expect(run('T60', { mss: '1', window: '1' }).stats.Acknowledged).toBe('64 B');
  });
  it('T61 rounds a loss window down and enforces the timeout floor', () => {
    expect(run('T61', { initial: '11', event: '1' }).rows[0].slice(2)).toEqual([11, 5, 5]);
    expect(run('T61', { initial: '1', event: '1', loss: 'Timeout' }).rows[0].slice(2)).toEqual([1, 1, 2]);
    expect(
      run('T61', { initial: '3', threshold: '5', loss: 'No loss', event: '', rounds: '2' }).stats[
        'Final cwnd'
      ],
    ).toBe('6 MSS');
  });

  it('T62 preserves nanosecond differences at Unix epoch scale and rejects zero SnapLen', () => {
    const file = new ArrayBuffer(24 + 2 * 30);
    const view = new DataView(file);
    view.setUint32(0, 0xa1b23c4d);
    view.setUint16(4, 2);
    view.setUint16(6, 4);
    view.setUint32(16, 65535);
    view.setUint32(20, 1);
    for (const start of [24, 54]) {
      view.setUint32(start, 1700000000);
      view.setUint32(start + 4, start === 24 ? 987654320 : 987654321);
      view.setUint32(start + 8, 14);
      view.setUint32(start + 12, 14);
    }
    expect(run('T62', {}, file).rows[1][1]).toBe(0.000001);
    view.setUint32(16, 0);
    expect(() => run('T62', {}, file)).toThrow(/snapshot/);
  });
  it('T62 decodes double-tagged Ethernet and suppresses misleading ports', () => {
    const [udp, tcp] = defaults(operations.T62).hex.split('\n');
    const packet = (hex: string) => run('T62', { hex }).rows[0];
    expect(packet(udp.replace('0800 ', '88a80001810000020800 '))[3]).toBe('192.0.2.1:49153');
    const bad = packet(udp.replace('00350008', '00350007'));
    expect(bad[3]).toBe('192.0.2.1');
    expect(bad[6]).toBe('Invalid UDP length');
    expect(packet(tcp.replace('50022000', '40022000'))[6]).toBe('Invalid TCP header');
    expect(packet(udp.replace('00010000', '00012000').replace('00350008', '00350018'))[6]).toBe(
      'First fragment',
    );
  });
  it('T63 reserves a gateway after rounding endpoint growth', () => {
    expect(run('T63', { vlans: '10 Staff 55' }).rows[0].slice(2)).toEqual(['10.20.0.0/26', '10.20.0.1', '0']);
    expect(run('T63', { vlans: '10 Staff 56' }).rows[0][2]).toBe('10.20.0.0/25');
  });
  it('T64 counts both ends of occupied ranges with gaps', () => {
    const r = run('T64', { units: '52', gear: 'UPS 1 3 100\nTop 51 2 80', budget: '180' });
    expect(r.rack?.at(-1)).toBe('Top');
    expect(r.stats).toMatchObject({ 'Free units': 47, 'Power remaining': '0 W' });
    expect(() => run('T64', { units: '52', gear: 'Top 52 2 80' })).toThrow();
  });
  it('T65 resolves an exact optical margin and a deficit smaller than 1 billionth of a dB', () => {
    const values = { tx: '-3', rx: '-3.03', km: '0.1', loss: '0.3', pairs: '0', splices: '0', reserve: '0' };
    expect(run('T65', values).stats['Usable margin']).toBe('0 dB');
    const small = run('T65', { ...values, loss: '0.300000001' });
    expect(small.stats['Usable margin']).toBe('-0.0000000001 dB');
    expect(small.explanation).toContain('Insufficient');
    expect(() => run('T65', { loss: '0.0000000001' })).toThrow();
  });
  it('T66 keeps tiny outages and compares the exact objective', () => {
    expect(run('T66', { a: '99.99999', b: '99.99999', target: '100' }).stats).toMatchObject({
      Availability: '99.999999999999%',
      Downtime: '0.00000031536 s',
      Objective: 'Missed',
    });
    expect(run('T66', { a: '100', b: '0', common: '99.99' }).stats['Budget left']).toBe('0 s');
  });
  it('T67 compares signed unrounded RSSI at each sample before display', () => {
    const data = { width: '1', height: '1', aps: 'AP 0.5 0.5 -67.01' };
    expect(run('T67', data).stats['Below target']).toBe(160);
    expect(run('T67', { ...data, threshold: '-68' }).stats['At target']).toBe('100%');
    expect(run('T67', { ...data, aps: 'AP 0.2 0.5 -67' }).stats['Below target']).toBe(80);
  });
  it('T68 aligns non-power-of-two site blocks and checks the last /64', () => {
    expect(run('T68', { lans: '33' }).stats['Site prefix']).toBe('/58');
    expect(run('T68', { lans: '65536', sites: '1' }).rows[0].at(-1)).toBe('2001:db8:1200:ffff::/64');
    for (const prefix of ['fe80::/48', 'ff00::/48', '::/48']) expect(() => run('T68', { prefix })).toThrow();
  });
  it('T69 distinguishes confederation scopes, names and full-width community values', () => {
    const options = { peer: 'Confederation member' };
    expect(run('T69', { ...options, tags: 'no_export' }).stats['Export check']).toBe('No modeled block');
    expect(run('T69', { ...options, tags: 'NO_EXPORT_SUBCONFED' }).stats['Export check']).toBe('Blocked');
    expect(run('T69', { tags: '4294967295:0:4294967295' }).rows[0][0]).toBe('Large');
    expect(() => run('T69', { tags: '64512:00:2' })).toThrow();
  });
  it('T70 enforces the IPv6 minimum MTU, exact byte margin and 24-bit VNI', () => {
    expect(() => run('T70', { outer: 'IPv6', mtu: '1279' })).toThrow();
    expect(run('T70', { mtu: '1550', vni: '16777215' }).stats).toMatchObject({
      'MTU margin': '0 B',
      'VNI bytes': 'FF FF FF',
    });
  });
  it('T71 rounds at the unrounded demand boundary before adding spares', () => {
    expect(run('T71', { demand: '700.000000001', growth: '0' }).stats['Total links']).toBe(3);
    expect(
      run('T71', { demand: '100', growth: '10', years: '2', link: '121', util: '100' }).stats['Total links'],
    ).toBe(2);
  });
  it('T72 orders microseconds across offsets and uses physical line numbers', () => {
    const a = '<131>1 2026-06-01T11:20:00.000002+01:00 A app - - -';
    const b = '<132>1 2026-06-01T10:20:00.000001Z B app - - -';
    const r = run('T72', { logs: a + '\n\n' + b, gap: '0' });
    expect(r.rows[0][3]).toBe('B');
    expect(r.rows[1].slice(2)).toEqual([0.000001, 'A', 'app', 16, 3]);
    expect(r.stats.Groups).toBe(2);
    expect(() => run('T72', { logs: a + '\n\n' + b.slice(0, -2) })).toThrow(/line 3/);
  });
  it('T73 evaluates later overrides, indented VTYs and individual monitoring hosts', () => {
    const config = [
      'hostname R1',
      'ip ssh version 2',
      'no ip ssh version',
      'line vty 0 4',
      '',
      ' transport input ssh',
      ' transport input all',
      'logging host 192.0.2.1',
      'no logging on',
      'ntp server A',
      'ntp server B',
      'no ntp server A',
    ].join('\n');
    expect(run('T73', { config }).rows.map((r) => r[1])).toEqual([
      'Present',
      'Review',
      'Review',
      'Review',
      'Review',
      'Present',
    ]);
    expect(() => run('T73', { config: 'line vty 10 4' })).toThrow();
  });
  it('T74 excludes AWS-reserved VPCs and respects the first four and last addresses', () => {
    for (const pool of ['0.1.0.0/16', '127.1.0.0/16', '169.254.0.0/16', '239.0.0.0/16'])
      expect(() => run('T74', { pool })).toThrow();
    const r = run('T74', { pool: '10.0.0.0/26', prefix: '28', hosts: '11', egress: 'Shared NAT in zone 1' });
    expect(r.rows[3].slice(2)).toEqual(['10.0.0.48/28', '10.0.0.52 – 10.0.0.62', 'NAT 1']);
    expect(r.stats['Private spare per zone']).toBe(0);
  });
  it('T75 accepts harmless whitespace and keeps unknown syntax private by original line number', () => {
    const r = run('T75', { commands: '\n SHOW   IP ROUTE\n\n show unknown' });
    expect(r.rows[0][1]).toBe('show route table inet.0');
    expect(r.rows[1][0]).toBe('Line 4');
    expect(r.stats).toEqual({ Matched: 1, Unsupported: 1 });
  });
});
