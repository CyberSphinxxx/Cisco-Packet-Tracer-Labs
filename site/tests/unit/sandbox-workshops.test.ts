import { describe, expect, it } from 'vitest';
import { workshops } from '../../src/lib/sandbox/workshops/catalog';
import { defaults, type Scenario, type Values } from '../../src/lib/sandbox/workshops/core';
import { createExercise, readExercise } from '../../src/lib/sandbox/workshops/file';

function* states(s: Scenario, keys = Object.keys(s.fields), values: Values = {}): Generator<Values> {
  if (!keys.length) {
    yield values;
    return;
  }
  const [k, ...tail] = keys;
  for (const option of s.fields[k].options) yield* states(s, tail, { ...values, [k]: option });
}
it('covers every remaining lab exactly once and includes ten projects', () => {
  const ids = Array.from({ length: 101 }, (_, i) => 'PTL-' + String(i + 1).padStart(4, '0')).filter(
    (id) =>
      ![
        'PTL-0008',
        'PTL-0009',
        'PTL-0014',
        'PTL-0016',
        'PTL-0024',
        'PTL-0048',
        'PTL-0056',
        'PTL-0057',
        'PTL-0058',
      ].includes(id),
  );
  expect([...workshops.keys()].filter((id) => id.startsWith('PTL-')).sort()).toEqual(ids);
  expect(workshops.size).toBe(102);
});
describe.each([...workshops])('%s', (id, s) => {
  it('starts with a fault, has a working configuration and every setting changes a trace', () => {
    const first = s.run(defaults(s));
    expect(first.length).toBeGreaterThanOrEqual(2);
    expect(first.every((x) => x.pass)).toBe(false);
    const observed = new Set<string>();
    const failures = new Set<number>();
    let solution: Values | undefined;
    for (const v of states(s)) {
      const results = s.run(v);
      results.forEach((result, i) => {
        if (!result.pass) failures.add(i);
      });
      if (results.every((r) => r.pass)) solution = v;
      const rendered = JSON.stringify(results);
      if (rendered.includes('undefined') || rendered.includes('NaN')) throw new Error(rendered);
      for (const k of Object.keys(v)) {
        if (observed.has(k) || v[k] === s.fields[k].options[0]) continue;
        if (rendered !== JSON.stringify(s.run({ ...v, [k]: s.fields[k].options[0] }))) observed.add(k);
      }
    }
    expect(solution).toBeDefined();
    expect(first.filter((_, i) => !failures.has(i)).map((r) => r.title)).toEqual([]);
    expect(Object.keys(s.fields).filter((k) => !observed.has(k))).toEqual([]);
    const file = { ...createExercise(id, s), values: solution!, notes: 'test' };
    expect(readExercise(JSON.parse(JSON.stringify(file)), id, s)).toEqual(file);
  });
});
it('rejects swapped exercises, invalid options and injected settings', () => {
  const id = 'PTL-0059',
    s = workshops.get(id)!,
    file = createExercise(id, s);
  for (const update of [
    { version: 2 },
    { lesson: 'PTL-0097' },
    { values: [] },
    { values: { ...file.values, x: '1' } },
    { baseline: { ...file.baseline, excluded: '-1' } },
    { notes: 'x'.repeat(4001) },
  ]) {
    expect(() => readExercise({ ...file, ...update }, id, s)).toThrow();
  }
});

function run(id: number, overrides: Values) {
  const s = workshops.get('PTL-' + String(id).padStart(4, '0'))!;
  for (const [k, value] of Object.entries(overrides)) expect(s.fields[k].options).toContain(value);
  return s.run({ ...defaults(s), ...overrides });
}
function outcomes(id: number, settings: Values) {
  return run(id, settings).map((r) => r.pass);
}
describe('protocol controls', () => {
  it('separates an isolated VLAN from a missing trunk tag', () => {
    const v = { a: '10', b: '20', x: '10', y: '20', trunk: '10,20' };
    expect(outcomes(10, v)).toEqual([true, true]);
    expect(outcomes(10, { ...v, trunk: '10' })).toEqual([true, false]);
    expect(outcomes(10, { ...v, y: '10' })).toEqual([false, false]);
  });
  it('keeps a primary route through recovery even without a backup', () => {
    expect(outcomes(28, { backup: 'None' })).toEqual([true, false, true]);
    expect(outcomes(28, { backup: '5', back: 'Both' })).toEqual([true, true, true]);
    expect(outcomes(28, { backup: '1', back: 'Both' })).toEqual([false, false, false]);
  });

  it('keeps direct web access working during a DNS outage', () => {
    expect(outcomes(37, { dns: 'Off' })).toEqual([true, false, false]);
  });
  it('never accepts a permit-all or deny-all as guest isolation', () => {
    const v = { bind: 'Applied', scope: 'Listed services', sequence: 'Exceptions first', final: 'Permit' };
    expect(outcomes(50, v)).toEqual([true, true, true, true, true, true]);
    expect(outcomes(50, { ...v, scope: 'Any traffic' })).toEqual([true, true, true, false, false, true]);
    expect(outcomes(50, { ...v, sequence: 'Deny protected range first' })).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
  });
  it('uses separate return ports for two clients with one public IP', () => {
    const v = { roles: 'LAN inside, WAN outside', acl: 'All client LANs' };
    expect(outcomes(83, v)).toEqual([true, true, false]);
    const translated = run(83, { ...v, mode: 'Overload' });
    expect(translated.every((x) => x.pass)).toBe(true);
    expect(translated[1].events.at(-1)?.message).toContain('49152');
    expect(translated[2].events.at(-1)?.message).toContain('49153');
  });
  it('allows return traffic only when a session exists', () => {
    expect(outcomes(87, { action: 'Inspect', reverse: 'Deny' })).toEqual([true, true, true]);
    expect(outcomes(87, { action: 'Pass', reverse: 'Deny' })).toEqual([true, false, true]);
    expect(outcomes(87, { action: 'Inspect', reverse: 'Permit' })).toEqual([true, true, false]);
  });
  it('renews each department independently before the routed probe', () => {
    const working = { routing: 'On', svi: 'no shutdown' };
    expect(outcomes(97, working)).toEqual([true, false, false]);
    expect(outcomes(97, { ...working, b: '10.99.0.2' })).toEqual([true, true, true]);
    expect(outcomes(97, { b: '10.99.0.2', routing: 'On' })).toEqual([false, true, false]);
  });
  it('keeps IPv4 alive when the IPv6 policy fails', () => {
    expect(outcomes(100, { v6: '0', routing: 'On' })).toEqual([true, false]);
    expect(outcomes(100, { v6: '0', routing: 'On', filter: 'Removed' })).toEqual([true, true]);
  });
});
