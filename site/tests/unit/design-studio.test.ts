import { describe, expect, it } from 'vitest';
import { challenges, starter, briefSchema, readSubmission, type Brief } from '../../src/lib/studio/design';
import { evaluate } from '../../src/lib/studio/evaluate';
import { projectFor } from '../../src/lib/studio/sandbox';
import { ping } from '../../src/lib/sandbox/ethernet';
import { type PC } from '../../src/lib/sandbox/model';

function solve(b: Brief = challenges.enterprise) {
  const d = starter(b);
  d.routing = 'OSPF';
  d.architecture = 'Local breakout';
  for (const [i, s] of d.sites.entries()) {
    s.policy = 'Internet only';
    s.staff.cidr = '10.' + (i + 1) + '.0.0/22';
    s.guest.cidr = '10.' + (i + 1) + '.8.0/24';
    s.model = 1;
    s.count = Math.ceil((Math.ceil((b.people[i] * (100 + b.growth)) / 100) + (i ? 0 : 16)) / 48);
    s.pair = +b.target >= 99.95;
    s.power = +b.target >= 99.99;
    s.placement = s.power ? 'Separate racks' : 'Shared rack';
    s.core = s.pair ? 'Stack' : 'Single';
    s.edge = b.people.length === 1 ? 0 : b.budget <= 50000 ? 1 : b.budget < 500000 ? 2 : 3;
    s.primary = [2, 4, 6, 7][s.edge];
    s.backup = b.people.length > 1 ? s.primary : 0;
  }
  return d;
}
describe('Design Studio', () => {
  for (const [id, b] of Object.entries(challenges))
    it('has a feasible plan for ' + id, () => {
      expect(briefSchema.parse(b)).toEqual(b);
      const d = solve(b);
      const v = evaluate(readSubmission(JSON.parse(JSON.stringify(d)), b));
      expect(v.checks.filter((c) => c.earned !== c.points)).toEqual([]);
      expect(v.score).toBe(100);
      expect(v.ready).toBe(true);
      expect(evaluate(starter(b)).ready).toBe(false);
    });
  it('detects overlaps, reserved VLANs, out-of-range networks and one missing address', () => {
    const d = solve();
    for (const cidr of [
      '10.1.0.0/24',
      '10.1.0.2/16',
      '0.0.0.0/0',
      '172.15.0.0/16',
      '10.1.0.0/16',
      '10.0.0.0/27',
      '10.10.2.0/31',
      '10.0.0.0//8',
      '',
    ]) {
      d.sites[0].staff.cidr = cidr;
      expect(evaluate(d).ready, cidr).toBe(false);
      expect(() => projectFor(d)).toThrow();
    }
    d.sites[0].staff.cidr = '172.16.0.0/12';
    expect(evaluate(d).ready).toBe(true);
    for (const vlan of [20, 1002, 1005, 30]) {
      d.sites[0].staff.vlan = vlan;
      expect(evaluate(d).ready).toBe(false);
    }
  });
  it('does not let partial credit mask mandatory failures', () => {
    const d = solve();
    d.sites[3].policy = 'Open';
    expect(evaluate(d)).toMatchObject({ ready: false, score: 96 });
    d.sites[3].policy = 'Internet only';
    d.sites[2].placement = 'Shared rack';
    expect(evaluate(d).ready).toBe(false);
    d.sites[2].placement = 'Separate racks';
    d.sites[2].power = false;
    expect(evaluate(d).worst).toBeLessThan(99.99);
    d.sites[2].power = true;
    d.sites[1].backup = 1;
    expect(evaluate(d).faults[0].pass).toBe(false);
    d.sites[1].backup = 6;
    d.sites[0].pair = false;
    expect(evaluate(d).ready).toBe(false);
  });
  it('recalculates recurring spend and HQ concentration', () => {
    const d = solve();
    const a = evaluate(d);
    d.architecture = 'Central egress';
    d.sites[2].backup = 0;
    const b = evaluate(d);
    expect(b.sites[0].demand).toBe(2000);
    expect(a.sites[0].demand).toBe(1520);
    expect(a.total - b.total).toBe(12 * 810);
    expect(b.ready).toBe(false);
  });
  it('rejects malformed or mismatched submissions', () => {
    const d = solve();
    for (const item of [
      null,
      { ...d, score: 100 },
      { ...d, version: 2 },
      { ...d, sites: [] },
      { ...d, brief: challenges.branch },
      { ...d, notes: 'X'.repeat(3001) },
    ])
      expect(() => readSubmission(item, d.brief)).toThrow();
  });
  for (const mode of ['Connected only', 'Static', 'OSPF', 'EIGRP'] as const)
    it('routes real sandbox probes with ' + mode, () => {
      const d = solve();
      d.routing = mode;
      const p = projectFor(d);
      const pc = (name: string) => p.devices.find((c) => c.type === 'pc' && c.name === name) as PC;
      const server = pc('HQ-server').address.ip;
      expect(ping(p, pc('HQ-staff').id, server).replies).toBe(4);
      expect(ping(p, pc('B3-staff').id, server).replies).toBe(mode === 'Connected only' ? 0 : 4);
      expect(ping(p, pc('HQ-guest').id, server).replies).toBe(0);
      expect(ping(p, pc('B1-guest').id, server).replies).toBe(0);
      d.sites[0].policy = 'Open';
      expect(ping(projectFor(d), pc('HQ-guest').id, server).replies).toBe(4);
    });
});

describe('Studio boundaries', () => {
  it('accepts the exact budget and calls out a one-dollar shortfall', () => {
    const d = solve(challenges.startup);
    d.brief = { ...d.brief, budget: evaluate(d).total };
    expect(evaluate(d).ready).toBe(true);
    d.brief.budget--;
    expect(evaluate(d)).toMatchObject({ ready: false, score: 95 });
  });
  it('requires the full peak on either carrier and accepts alternate protocols', () => {
    const d = solve(challenges.branch);
    d.brief = { ...d.brief, people: [72, 36, 25], mbps: 4 };
    d.sites[2].backup = 1;
    for (const mode of ['Static', 'OSPF', 'EIGRP'] as const) {
      d.routing = mode;
      expect(evaluate(d).ready).toBe(true);
    }
    d.brief.people[2]++;
    expect(evaluate(d).ready).toBe(false);
    d.routing = 'Connected only';
    expect(evaluate(d).checks.find((c) => c.title.startsWith('Routing'))?.earned).toBeLessThan(10);
  });
  it('supports maximum classroom dimensions without expanding every host', () => {
    const d = solve({ ...challenges.global, people: [500, 500, 500, 500], growth: 100, mbps: 10 });
    for (const s of d.sites) {
      s.edge = 4;
      s.primary = 8;
      s.backup = 8;
    }
    d.architecture = 'Central egress';
    const v = evaluate(d);
    expect(v.ready).toBe(true);
    expect(v.sites[0].future).toBe(40000);
    expect(projectFor(d).devices).toHaveLength(17);
    expect(v.score).toBe(100);
  });
  it('does not connect an unprovisioned access site or invent missing WAN links', () => {
    const d = solve();
    d.sites[1].count = 0;
    d.sites[2].primary = d.sites[2].backup = 0;
    const p = projectFor(d);
    const client = (name: string) => p.devices.find((c) => c.type === 'pc' && c.name === name) as PC;
    const server = client('HQ-server').address.ip;
    for (const id of ['B1-staff', 'B2-staff']) expect(ping(p, client(id).id, server).replies).toBe(0);
    expect(ping(p, client('B3-staff').id, server).replies).toBe(4);
  });
  it('requires an actual usable endpoint after reserving gateway, broadcast and network', () => {
    const d = solve({ ...challenges.startup, people: [13] });
    d.sites[0].staff.cidr = '192.168.255.240/28';
    expect(evaluate(d).zones[0].errors).toEqual([]);
    expect(evaluate(d).ready).toBe(false);
    d.brief.people[0] = 14;
    expect(evaluate(d).zones[0].errors.length).toBeGreaterThan(0);
    d.sites[0].staff.cidr = '192.168.255.0//24';
    expect(evaluate(d).zones[0].block).toBeUndefined();
  });
});
