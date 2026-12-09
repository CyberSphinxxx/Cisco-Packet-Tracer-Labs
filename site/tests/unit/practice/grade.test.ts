import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { gradeItem, gradeSet } from '../../../src/lib/practice/grade';
import type { QuizItem, QuizResponse, QuizSet } from '../../../src/lib/practice/types';
import { compressIpv6, expandIpv6, parseIpv6 } from '../../../src/lib/tools/ipv6';
import { calculateFlsm, calculateVlsm } from '../../../src/lib/tools/subnet-allocation';

const FIXTURES_DIR = fileURLToPath(new URL('../../fixtures/practice/', import.meta.url));
const exampleMixed = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'example-mixed.json'), 'utf8')) as QuizSet;
const exampleSkills = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'example-skills.json'), 'utf8')) as QuizSet;
const vectorsDoc = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'grading-vectors.json'), 'utf8')) as {
  vectors: { set: string; item: string; response: QuizResponse; earned: number; invalid?: boolean }[];
};

const sets: Record<string, QuizSet> = {
  'fixture-mixed': exampleMixed,
  'fixture-skills': exampleSkills,
};

describe('practice deterministic grader', () => {
  it.each([
    ['ccna-v1-1-domain-1', 'v11d1-07', '2001:db8::42:0:0:1', 'compressed'],
    ['ccna-v1-1-mock-1', 'm11a-10', '2001:db8::40:0:0:a', 'compressed'],
    ['ccna-v1-1-mock-2', 'm11b-09', 'fd00:10::a2:1', 'compressed'],
    ['ccna-v2-0-mock-2', 'm20b-09', '2001:db8:5::1a', 'expanded'],
    ['itn-practice-2', 'itn2-06', '2001:db8:1::a5', 'expanded'],
  ])('grades the requested IPv6 spelling in %s/%s', (slug, id, address, representation) => {
    const source = new URL(`../../../src/content/practice/sets/${slug}.json`, import.meta.url);
    const set = JSON.parse(fs.readFileSync(source, 'utf8')) as QuizSet;
    const item = set.items.find((candidate) => candidate.id === id)!;
    const parsed = parseIpv6(address);
    if (!parsed.ok) throw new Error(`Invalid IPv6 test vector: ${address}`);
    const compressed = compressIpv6(parsed.data);
    const expanded = expandIpv6(parsed.data);
    expect(set.setVersion).toBeGreaterThan(1);
    expect(gradeItem(item, representation === 'compressed' ? compressed : expanded).correct).toBe(true);
    expect(gradeItem(item, representation === 'compressed' ? expanded : compressed).correct).toBe(false);
  });

  it('matches the maximum equal subnet count and the first aligned VLSM allocations', () => {
    const source = new URL('../../../src/content/practice/sets/topic-flsm-vlsm.json', import.meta.url);
    const set = JSON.parse(fs.readFileSync(source, 'utf8')) as QuizSet;
    const flsm = calculateFlsm({ parentCidr: '10.80.0.0/24', mode: 'hosts', minHosts: '20' });
    const vlsm = calculateVlsm('192.168.10.0/24', [
      { id: 'a', name: 'A', hosts: 62, kind: 'lan' },
      { id: 'b', name: 'B', hosts: 25, kind: 'lan' },
      { id: 'c', name: 'C', hosts: 10, kind: 'lan' },
    ]);
    if (!flsm.ok || !vlsm.ok) throw new Error('Subnet audit vectors must be valid');
    expect(flsm.data.childPrefix).toBe(27);
    const item = set.items.find((candidate) => candidate.id === 't-fv-04')!;
    const expectedOption = item.options?.find((choice) => choice.text === `${2 ** (flsm.data.childPrefix - 24)} subnets (/${flsm.data.childPrefix})`);
    expect(item.prompt).toMatch(/maximum number/);
    expect(gradeItem(item, { optionId: expectedOption!.id }).correct).toBe(true);
    for (const [id, index] of [['t-fv-05', 1], ['t-fv-06', 2]] as const) {
      const candidate = set.items.find((question) => question.id === id)!;
      expect(gradeItem(candidate, vlsm.data.allocations[index].cidr).correct).toBe(true);
    }
  });

  it('matches every fixture grading vector in grading-vectors.json', () => {
    for (const v of vectorsDoc.vectors) {
      const set = sets[v.set];
      const item = set.items.find((i) => i.id === v.item)!;
      const result = gradeItem(item, v.response);
      expect(result.earnedPoints, `${v.set}/${v.item}`).toBe(v.earned);
      if (v.invalid) {
        expect(result.invalid).toBe(true);
      } else {
        expect(result.invalid).toBe(false);
      }
    }
  });

  it('rejects unknown IDs, duplicate matching/ordering IDs, and prototype pollution keys', () => {
    const single = exampleMixed.items[0];
    expect(gradeItem(single, { optionId: 'nonexistent' })).toMatchObject({ invalid: true, earnedPoints: 0 });

    const matching = exampleMixed.items[3];
    expect(
      gradeItem(matching, {
        pairs: [
          { leftId: 'tcp', rightId: 'stream' },
          { leftId: 'udp', rightId: 'stream' },
        ],
      }),
    ).toMatchObject({ invalid: true, earnedPoints: 0 });

    const ordering = exampleMixed.items[4];
    expect(gradeItem(ordering, { optionIds: ['c', 'c', 'a', 'b'] })).toMatchObject({ invalid: true, earnedPoints: 0 });

    const structured = exampleSkills.items[0];
    const malicious = JSON.parse('{"__proto__":{"polluted":true},"network":"192.0.2.32"}');
    expect(gradeItem(structured, malicious)).toMatchObject({ invalid: true, earnedPoints: 0 });
  });

  it('enforces canonical CIDR network when prompt asks for network CIDR and supports cli-exact without naive substrings', () => {
    const cidrItem: QuizItem = {
      id: 'c1',
      type: 'input',
      prompt: 'Enter canonical network CIDR',
      points: 1,
      difficulty: 'beginner',
      sourceIds: ['cidr'],
      explanation: 'Test',
      answer: { format: 'ipv4-cidr', value: '192.168.1.0/24' },
    };
    expect(gradeItem(cidrItem, '192.168.1.0/24').correct).toBe(true);
    expect(gradeItem(cidrItem, '192.168.1.5/24').correct).toBe(false);

    const v6CidrItem: QuizItem = {
      id: 'c2',
      type: 'input',
      prompt: 'Enter IPv6 network CIDR',
      points: 1,
      difficulty: 'beginner',
      sourceIds: ['ipv6'],
      explanation: 'Test',
      answer: { format: 'ipv6-cidr', value: '2001:db8::/32' },
    };
    expect(gradeItem(v6CidrItem, '2001:0DB8:0000:0000::/32').correct).toBe(true);
    expect(gradeItem(v6CidrItem, '2001:db8::1/32').correct).toBe(false);

    const cliItem: QuizItem = {
      id: 'c3',
      type: 'structured',
      prompt: 'Enable interface',
      points: 2,
      difficulty: 'beginner',
      sourceIds: ['cidr'],
      explanation: 'Test',
      fields: [
        { id: 'cmd', label: 'Command', format: 'cli-exact', points: 2 },
      ],
      answer: { values: { cmd: 'no shutdown' }, alternatives: { cmd: ['no shut'] } },
    };
    expect(gradeItem(cliItem, { cmd: 'no   shutdown' }).earnedPoints).toBe(2);
    expect(gradeItem(cliItem, { cmd: 'no shut' }).earnedPoints).toBe(2);
    expect(gradeItem(cliItem, { cmd: 'shutdown' }).earnedPoints).toBe(0);
    expect(gradeItem(cliItem, { cmd: 'do not use shutdown' }).earnedPoints).toBe(0);
  });

  it('computes accurate set totals and partial structured summaries', () => {
    const res = gradeSet(
      exampleSkills,
      { s01: { network: '192.0.2.32', broadcast: '192.0.2.62', usable: '30' } },
      45_000,
    );
    expect(res.summary.earnedPoints).toBe(3);
    expect(res.summary.possiblePoints).toBe(4);
    expect(res.summary.percent).toBe(75);
    expect(res.summary.partialCount).toBe(1);
    expect(res.summary.correctCount).toBe(0);
    expect(res.summary.unansweredCount).toBe(0);
  });
});
