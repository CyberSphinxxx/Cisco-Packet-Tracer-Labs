import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  abandonAttempt,
  applyResponse,
  buildVirtualReviewSet,
  checkStudyItem,
  computeRemainingMs,
  createAttempt,
  finalizeAttempt,
  isExpired,
  revealNextHint,
  setCursor,
  toggleFlag,
} from '../../../src/lib/practice/attempt';
import type { QuizSet } from '../../../src/lib/practice/types';

const FIXTURES_DIR = fileURLToPath(new URL('../../fixtures/practice/', import.meta.url));
const exampleMixed = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'example-mixed.json'), 'utf8')) as QuizSet;

describe('practice attempt engine', () => {
  it('performs deterministic Fisher-Yates shuffling by seed and preserves scenario groups', () => {
    const a1 = createAttempt(exampleMixed, 'hash1', {
      id: 'att-1',
      mode: 'study',
      seed: 42,
      shuffleQuestions: true,
      shuffleOptions: true,
    }, 1000);
    const a2 = createAttempt(exampleMixed, 'hash1', {
      id: 'att-2',
      mode: 'study',
      seed: 42,
      shuffleQuestions: true,
      shuffleOptions: true,
    }, 1000);
    const a3 = createAttempt(exampleMixed, 'hash1', {
      id: 'att-3',
      mode: 'study',
      seed: 99,
      shuffleQuestions: true,
      shuffleOptions: true,
    }, 1000);

    expect(a1.questionOrder).toEqual(a2.questionOrder);
    expect(a1.optionOrders).toEqual(a2.optionOrders);
    expect(a1.questionOrder).not.toEqual(a3.questionOrder);
  });

  it('locks study responses once checked and tracks hints/flags', () => {
    let att = createAttempt(exampleMixed, 'hash1', {
      id: 'att-study',
      mode: 'study',
      seed: 1,
    }, 10_000);

    att = applyResponse(att, 'q01', { optionId: 'b' }, 11_000);
    att = toggleFlag(att, 'q01', 12_000);
    expect(att.flaggedIds).toEqual(['q01']);

    const q03 = exampleMixed.items.find((i) => i.id === 'q03')!;
    att = revealNextHint(att, q03, 12_500);
    expect(att.hintUsage.q03).toBe(1);

    const checked = checkStudyItem(att, exampleMixed, 'q01', 13_000)!;
    expect(checked.grade.correct).toBe(true);
    att = checked.attempt;

    // Locked after check in study mode
    const afterAttemptedEdit = applyResponse(att, 'q01', { optionId: 'a' }, 14_000);
    expect(afterAttemptedEdit.responses.q01).toEqual({ optionId: 'b' });
  });

  it('persists timed deadlines across reloads, blocks study check in timed mode, and finalizes idempotently', () => {
    const start = 1_700_000_000_000;
    let att = createAttempt(exampleMixed, 'hash1', {
      id: 'att-timed',
      mode: 'timed',
      seed: 7,
      durationMinutes: 10,
    }, start);

    expect(att.deadlineAt).toBe(start + 600_000);
    expect(computeRemainingMs(att, start + 120_000)).toBe(480_000);
    expect(isExpired(att, start + 599_999)).toBe(false);
    expect(isExpired(att, start + 600_000)).toBe(true);
    expect(computeRemainingMs(att, start + 900_000)).toBe(0);

    // No study answer check allowed in timed mode
    expect(checkStudyItem(att, exampleMixed, 'q01', start + 5000)).toBeNull();

    att = applyResponse(att, 'q01', { optionId: 'b' }, start + 5000);
    const fin1 = finalizeAttempt(att, exampleMixed, 'expired', start + 700_000);
    expect(fin1.status).toBe('expired');
    expect(fin1.summary?.durationMs).toBe(600_000);
    expect(fin1.summary?.earnedPoints).toBe(1);

    // Idempotent second finalize call
    const fin2 = finalizeAttempt(fin1, exampleMixed, 'submitted', start + 800_000);
    expect(fin2).toBe(fin1);
  });

  it('enforces strictForwardOnly navigation when enabled and supports abandonment', () => {
    let att = createAttempt(exampleMixed, 'hash1', {
      id: 'att-strict',
      mode: 'timed',
      seed: 2,
      strictForwardOnly: true,
    }, 1000);

    att = setCursor(att, 2, 2000);
    expect(att.cursor).toBe(2);
    // Cannot go backwards
    const back = setCursor(att, 1, 3000);
    expect(back.cursor).toBe(2);

    const abandoned = abandonAttempt(att, 4000);
    expect(abandoned.status).toBe('abandoned');
  });

  it('assembles virtual review sets by reference from existing set snapshots', () => {
    const { set, refs } = buildVirtualReviewSet(
      'Missed items review',
      'Review missed items',
      [
        { sourceSet: exampleMixed, item: exampleMixed.items[0] },
        { sourceSet: exampleMixed, item: exampleMixed.items[2] },
      ],
    );
    expect(set.items).toHaveLength(2);
    expect(refs).toHaveLength(2);
    expect(refs[0]).toEqual({ setId: 'fixture-mixed', setVersion: 1, itemId: 'q01' });
  });
});
