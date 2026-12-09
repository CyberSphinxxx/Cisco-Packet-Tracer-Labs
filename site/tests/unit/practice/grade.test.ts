import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { gradeItem, gradeSet } from '../../../src/lib/practice/grade';
import type { QuizItem, QuizResponse, QuizSet } from '../../../src/lib/practice/types';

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
