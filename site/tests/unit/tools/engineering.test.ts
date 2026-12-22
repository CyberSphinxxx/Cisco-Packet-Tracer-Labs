import { describe, expect, it } from 'vitest';
import { IMPLEMENTED_TOOLS } from '../../../src/lib/tools/registry';
import { ENGINEERING_SEO } from '../../../src/lib/tools/seo-content-engineering';
import { topicHubBySlug } from '../../../src/lib/seo/topics-data';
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

describe('engineering tool publication contract', () => {
  const tools = IMPLEMENTED_TOOLS.filter((t) => t.difficulty);
  it('publishes exactly T52–T75 with engines, lessons and topic links', () => {
    expect(tools.map((t) => t.id)).toEqual(Array.from({ length: 24 }, (_, i) => 'T' + (52 + i)));
    expect(Object.keys(models).sort()).toEqual(tools.map((t) => t.id));
    expect(Object.keys(ENGINEERING_SEO).sort()).toEqual(tools.map((t) => t.slug).sort());
    for (const t of tools) {
      const seo = ENGINEERING_SEO[t.slug];
      expect(topicHubBySlug(seo.topicClusterSlug)?.toolSlugs).toContain(t.slug);
      expect(t.sources.every((s) => new URL(s.href).protocol === 'https:')).toBe(true);
    }
  });
  for (const t of tools)
    it(t.id + ' reproduces the published result, supports an alternative and rejects blank inputs', () => {
      const model = models[t.id];
      const rep = run(t.id);
      for (const out of ENGINEERING_SEO[t.slug].workedExample.expectedOutputs) {
        expect(String(rep.stats[out.label])).toBe(out.value);
      }
      expect(rep.rows.length).toBeGreaterThan(0);
      expect(rep.rows.every((r) => r.length === rep.columns.length)).toBe(true);
      if (rep.steps) expect(rep.steps.length).toBe(rep.rows.length);
      expect(run(t.id, model.alternate.values)).not.toEqual(rep);
      for (const f of model.fields) {
        if (f.active && !f.active(defaults(model))) expect(run(t.id, { [f.key]: '' })).toEqual(rep);
        else expect(() => run(t.id, { [f.key]: '' })).toThrow();
      }
    });
});

describe('protocol boundaries', () => {
  it('skips MED between neighbors unless explicitly configured and preserves a tie', () => {
    const paths = 'A 0 100 64512 i 20 e 2\nB 0 100 64513 i 10 e 2';
    expect(run('T52', { paths }).stats['Best path']).toBe('Unresolved tie');
    expect(run('T52', { paths, med: 'Across all ASes' }).stats['Best path']).toBe('B');
    expect(run('T52', { paths: paths.replace('64513', '64512') }).stats['Best path']).toBe('B');
    expect(run('T52', { paths: paths.replace('A 0', 'A 1') }).stats['Best path']).toBe('A');
  });
  it('tracks equal cost parents, link withdrawal and unreachable targets', () => {
    expect(run('T53', { links: 'A B 1\nA C 1\nC D 2\nB D 2' }).rows.at(-1)).toEqual(['D', 3, 'B, C', '—']);
    expect(run('T53', routing.T53.alternate.values).stats['Total cost']).toBe(14);
    expect(run('T53', { links: 'A B 1\nC D 2' }).stats['Shortest path']).toBe('Unreachable');
    expect(() => run('T53', { links: 'A D 0' })).toThrow();
  });
  it('uses signed LSA sequence, unsigned checksum, MaxAge and strict MaxAgeDiff', () => {
    const prefix = '1 1.1.1.1 1.1.1.1 ';
    const status = (a: string, b: string) =>
      run('T54', { lsas: prefix + a + '\n' + prefix + b }).rows.map((r) => r.at(-1));
    expect(status('80000001 ffff 1', '00000001 0001 100')[1]).toBe('Current');
    expect(status('80000001 0fff 1', '80000001 ffff 100')[1]).toBe('Current');
    expect(status('80000001 ffff 1', '80000001 ffff 3600')[1]).toBe('Flush');
    expect(status('80000001 ffff 901', '80000001 ffff 1')[0]).toBe('Current');
    expect(status('80000001 ffff 902', '80000001 ffff 1')[1]).toBe('Current');
  });
  it('distinguishes equality from feasibility and models withdrawal after queries', () => {
    const neighbors = 'R1 10 10\nR2 20 10';
    expect(run('T55', { neighbors }).stats.Repair).toBe('Query / reply');
    expect(run('T55', { neighbors, reply: 'All unreachable' }).stats['New successor']).toBe('Unreachable');
    expect(run('T55', { neighbors: neighbors.replace('20', '19') }).stats.Repair).toBe('Local');
    expect(run('T56', { policy: 'Permit all' }).stats['Return to source']).toBe('Feedback risk');
  });
  it('uses the backup priority in VRRP and keeps an early HSRP recovery local', () => {
    const r = run('T57', routing.T57.alternate.values);
    expect(parseFloat(String(r.stats.Timer))).toBeCloseTo(3.609375, 4);
    expect(r.stats['Final active']).toBe('R2');
    expect(run('T57', { returnAt: '4' }).stats['Modeled gap']).toBe('4 s');
  });
  it('conserves packets regardless of scheduler and avoids empty-queue starvation', () => {
    for (const scheduler of ['Strict priority', 'Weighted round robin']) {
      for (const voice of ['0', '17']) {
        const s = run('T59', { scheduler, voice }).stats;
        expect(Object.values(s).reduce<number>((sum, x) => sum + Number(x), 0)).toBe((+voice + 8) * 8);
        if (voice === '0') expect(s['Data sent']).toBe(64);
      }
    }
  });
  it('handles zero windows, partial segments, congestion limits and timeouts', () => {
    expect(run('T60', { window: '0' }).stats.Acknowledged).toBe('0 B');
    const r = run('T60', { size: '2501', cwnd: '1' });
    expect(r.stats['Send limit']).toBe('1000 B');
    expect(r.rows.at(-1)?.[4]).toBe(2502);
    expect(run('T61', { loss: 'Timeout' }).rows[5].slice(3)).toEqual([1, 5]);
    expect(() => run('T61', { event: '1' })).toThrow();
  });
  it('distinguishes export boundaries and validates numeric field widths', () => {
    expect(run('T69', { peer: 'iBGP' }).stats['Export check']).toBe('No modeled block');
    expect(run('T69', { peer: 'iBGP', tags: '0xFFFFFF02' }).stats['Export check']).toBe('Blocked');
    expect(() => run('T69', { tags: '65536:0' })).toThrow();
    expect(() => run('T69', { tags: '1:1:4294967296' })).toThrow();
    expect(run('T70', { outer: 'IPv6', tag: '802.1Q' }).stats['Outer IP size']).toBe('1574 B');
    expect(() => run('T70', { vni: '16777216' })).toThrow();
  });
});

describe('planning limits', () => {
  it('checks common modes and shared uptime dependencies', () => {
    expect(run('T58', planning.T58.alternate.values).stats['Worst capacity']).toBe('0 Mbps');
    expect(run('T66', { a: '100', b: '100', common: '98' }).stats.Availability).toBe('98%');
    expect(run('T66', { a: '90', b: '90', design: 'Both required' }).stats.Availability).toBe('81%');
  });
  it('rejects invalid or exhausted pools and duplicate VLAN IDs', () => {
    for (const vlans of ['1 Test 10', '1003 Test 2', '10 X 4\n10 Y 5', '10 X 254'])
      expect(() => run('T63', { vlans })).toThrow();
    expect(() => run('T68', { prefix: '2001:db8::/58' })).toThrow();
    expect(run('T68', planning.T68.alternate.values).stats['Pilot gate']).toMatch(/literals/);
    expect(run('T74', { prefix: '28' }).stats['Usable per subnet']).toBe(11);
    expect(() => run('T74', { pool: '10.0.0.0/24' })).toThrow();
    expect(run('T74').rows[3][2]).toBe('10.0.3.0/24');
  });
  it('counts occupied units, spare power, optical margin and coverage samples', () => {
    expect(() => run('T64', { gear: 'A 1 2 50\nB 2 1 50' })).toThrow(/overlaps/);
    expect(run('T64', planning.T64.alternate.values).stats['Power remaining']).toBe('-120 W');
    expect(run('T65', { km: '30' }).stats['Usable margin']).toBe('-1 dB');
    expect(run('T67').heat?.flat()).toHaveLength(160);
    expect(() => run('T67', { aps: 'Far 99 1 -45' })).toThrow();
    expect(run('T71', { demand: '700', growth: '0' }).stats['Total links']).toBe(2);
  });
});

describe('local analysis', () => {
  function pcap(little: boolean, nano: boolean) {
    const hex = defaults(operations.T62).hex.split('\n')[0].replace(/\s/g, '');
    const frame = Uint8Array.from(hex.match(/../g)!, (b) => parseInt(b, 16));
    const bytes = new ArrayBuffer(24 + 2 * (16 + frame.length));
    const v = new DataView(bytes);
    v.setUint32(0, nano ? 0xa1b23c4d : 0xa1b2c3d4, little);
    v.setUint16(4, 2, little);
    v.setUint16(6, 4, little);
    v.setUint32(16, 65535, little);
    v.setUint32(20, 1, little);
    for (const p of [24, 40 + frame.length]) {
      v.setUint32(p + 4, p === 24 ? 0 : nano ? 5000000 : 5000, little);
      v.setUint32(p + 8, frame.length, little);
      v.setUint32(p + 12, frame.length, little);
      new Uint8Array(bytes, p + 16, frame.length).set(frame);
    }
    return bytes;
  }
  it('reads both PCAP byte orders and resolutions and rejects incomplete records', () => {
    for (const le of [true, false])
      for (const nano of [true, false]) {
        const file = pcap(le, nano);
        expect(run('T62', {}, file).rows[1]).toEqual([
          2,
          5,
          'UDP',
          '192.0.2.1:49153',
          '198.51.100.2:53',
          42,
          'TTL 64',
        ]);
        expect(() => run('T62', {}, file.slice(0, -1))).toThrow();
        new DataView(file).setUint32(0, 0x0a0d0d0a);
        expect(() => run('T62', {}, file)).toThrow(/PCAPNG/);
      }
  });
  it('omits payloads, suppresses ports on fragments and rejects invalid log timestamps', () => {
    const hex = defaults(operations.T62).hex.split('\n')[0].replace('00010000', '00010001');
    expect(run('T62', { hex }).rows[0][3]).toBe('192.0.2.1');
    expect(JSON.stringify(run('T72'))).not.toContain('Uplink down');
    expect(run('T72').rows[1][2]).toBe(4);
    expect(() => run('T72', { logs: '<1>1 2026-02-30T00:00:00Z host app - - -' })).toThrow();
    expect(() => run('T72', { logs: '<192>1 2026-01-01T00:00:00Z host app - - -' })).toThrow();
  });
  it('avoids printing unknown commands and secret configuration lines', () => {
    expect(JSON.stringify(run('T73', { config: 'username hidden secret SAMPLE_PRIVATE' }))).not.toContain(
      'SAMPLE_PRIVATE',
    );
    expect(JSON.stringify(run('T75', { commands: 'invalid SAMPLE_PRIVATE' }))).not.toContain(
      'SAMPLE_PRIVATE',
    );
    for (const [ios, junos] of run('T75', { commands: '?' }).rows) {
      expect(run('T75', { direction: 'Junos to IOS', commands: String(junos) }).rows[0][1]).toBe(ios);
    }
  });
});
