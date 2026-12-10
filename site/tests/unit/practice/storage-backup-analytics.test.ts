import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { computeBlueprintDomainMastery, computeRecentTrend, computeStudyStreak } from '../../../src/lib/practice/analytics';
import { applyResponse, createAttempt, finalizeAttempt } from '../../../src/lib/practice/attempt';
import { exportBackup, importBackup, MAX_BACKUP_BYTES, parseAndValidateBackup } from '../../../src/lib/practice/backup';
import { reconcileReviewVersions, selectDueReviewItems, updateReviewFromAttempt } from '../../../src/lib/practice/review';
import { createMemoryPracticeStore } from '../../../src/lib/practice/storage';
import type { CatalogEntry, QuizSet, SetSnapshot } from '../../../src/lib/practice/types';

const FIXTURES_DIR = fileURLToPath(new URL('../../fixtures/practice/', import.meta.url));
const exampleMixed = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'example-mixed.json'), 'utf8')) as QuizSet;

function makeCcnaSet(blueprint: 'ccna-v1.1' | 'ccna-v2.0', slug: string, domainId: string, itemCount: number): QuizSet {
  const set = structuredClone(exampleMixed);
  set.id = slug;
  set.slug = slug;
  set.status = 'published';
  set.track = 'ccna';
  set.kind = 'domain';
  set.blueprint = blueprint;
  set.items = Array.from({ length: itemCount }, (_, i) => ({
    ...structuredClone(exampleMixed.items[0]),
    id: `q${String(i + 1).padStart(2, '0')}`,
    primaryDomain: domainId,
    prompt: `${blueprint} domain ${domainId} unique item ${i + 1}`,
  }));
  return set;
}

describe('practice persistence, backup, review & analytics', () => {
  it('enforces multi-tab CAS revision conflict in store', async () => {
    const store = createMemoryPracticeStore();
    const att = createAttempt(exampleMixed, 'h1', { id: 'a1', mode: 'study', seed: 1 }, 1000);
    expect(await store.saveAttempt(att)).toMatchObject({ ok: true });

    const tabA = applyResponse(att, 'q01', { optionId: 'b' }, 2000); // rev 2
    const tabB = applyResponse(att, 'q01', { optionId: 'a' }, 2100); // rev 2
    expect(await store.saveAttempt(tabA)).toMatchObject({ ok: true });

    const stale = await store.saveAttempt(tabB);
    expect(stale).toMatchObject({ ok: false, conflict: true });

    // Force takeover works when explicitly requested
    const forced = await store.saveAttempt({ ...tabB, revision: 3 }, true);
    expect(forced).toMatchObject({ ok: true });
  });

  it('schedules review intervals (1/3/7/14/30 days) and archives version mismatches', () => {
    const day = 86_400_000;
    const t0 = 1_700_000_000_000;
    let att = createAttempt(exampleMixed, 'h1', { id: 'r1', mode: 'study', seed: 1 }, t0);
    att = applyResponse(att, 'q01', { optionId: 'b' }, t0 + 1000); // correct
    att = applyResponse(att, 'q07', { optionId: 'b' }, t0 + 2000); // wrong
    const fin = finalizeAttempt(att, exampleMixed, 'submitted', t0 + 3000);

    let queue = updateReviewFromAttempt(fin, exampleMixed, [], t0 + 3000);
    const q01 = queue.find((r) => r.itemId === 'q01')!;
    const q07 = queue.find((r) => r.itemId === 'q07')!;
    expect(q01.intervalDays).toBe(1);
    expect(q01.streak).toBe(1);
    expect(q07.intervalDays).toBe(1);
    expect(q07.streak).toBe(0);

    // Second correct practice on q01 increases interval to 3 days
    queue = updateReviewFromAttempt(fin, exampleMixed, queue, t0 + day + 5000);
    const q01Second = queue.find((r) => r.itemId === 'q01')!;
    expect(q01Second.streak).toBe(2);
    expect(q01Second.intervalDays).toBe(3);

    expect(selectDueReviewItems(queue, t0 + day + 4000).some((r) => r.itemId === 'q07')).toBe(false);
    expect(selectDueReviewItems(queue, t0 + 2 * day + 6000).some((r) => r.itemId === 'q07')).toBe(true);

    const catalogBump: CatalogEntry[] = [
      {
        id: exampleMixed.id,
        slug: exampleMixed.slug,
        title: exampleMixed.title,
        description: exampleMixed.description,
        track: exampleMixed.track,
        kind: exampleMixed.kind,
        blueprint: exampleMixed.blueprint,
        difficulty: exampleMixed.difficulty,
        estimatedMinutes: exampleMixed.estimatedMinutes,
        setVersion: 2,
        contentHash: 'h2',
        itemCount: exampleMixed.items.length,
        totalPoints: 8,
        supportedModes: ['study'],
        domainDistribution: {},
        itemTypes: { single: 2, multi: 1, matching: 1, ordering: 1, input: 3, structured: 0 },
        objectives: [],
        relatedLabIds: [],
        relatedToolSlugs: [],
        hasExhibits: true,
        dataUrl: '/practice/data/fixture-mixed.json',
      },
    ];
    const reconciled = reconcileReviewVersions(queue, catalogBump);
    expect(reconciled.every((r) => r.archived)).toBe(true);
  });

  it('segregates CCNA v1.1 vs v2.0 analytics, enforces n>=5 for weak labels, and counts streaks', () => {
    const sV1 = makeCcnaSet('ccna-v1.1', 'ccna-v1-1-d1', '1', 6);
    const sV2 = makeCcnaSet('ccna-v2.0', 'ccna-v2-0-d1', '1', 4);
    const snapMap = new Map<string, SetSnapshot>();

    const day = 86_400_000;
    const base = new Date(2026, 11, 7, 10, 0, 0).getTime();

    let a1 = createAttempt(sV1, 'h1', { id: 'v1-a1', mode: 'study', seed: 1 }, base);
    // 1 correct, 5 wrong -> 17% (n=6 >= 5 -> needsFocus true)
    a1 = applyResponse(a1, 'q01', { optionId: 'b' }, base + 1000);
    a1 = applyResponse(a1, 'q02', { optionId: 'a' }, base + 2000);
    const fin1 = finalizeAttempt(a1, sV1, 'submitted', base + 3000);
    snapMap.set(fin1.snapshotKey, { snapshotKey: fin1.snapshotKey, setId: sV1.id, setVersion: 1, contentHash: 'h1', savedAt: base, set: sV1 });

    let a2 = createAttempt(sV2, 'h2', { id: 'v2-a1', mode: 'study', seed: 1 }, base + day);
    // 0 correct, 4 items (n=4 < 5 -> needsFocus false, accuracy 0% not null)
    const fin2 = finalizeAttempt(a2, sV2, 'submitted', base + day + 3000);
    snapMap.set(fin2.snapshotKey, { snapshotKey: fin2.snapshotKey, setId: sV2.id, setVersion: 1, contentHash: 'h2', savedAt: base + day, set: sV2 });

    const masteryV1 = computeBlueprintDomainMastery([fin1, fin2], snapMap, 'ccna-v1.1', 80);
    expect(masteryV1[0]).toMatchObject({ attemptedItems: 6, accuracyPercent: 17, needsFocus: true });
    expect(masteryV1[1]).toMatchObject({ attemptedItems: 0, accuracyPercent: null, needsFocus: false });

    const masteryV2 = computeBlueprintDomainMastery([fin1, fin2], snapMap, 'ccna-v2.0', 80);
    expect(masteryV2[0]).toMatchObject({ attemptedItems: 4, accuracyPercent: 0, needsFocus: false });

    const streak = computeStudyStreak([fin1, fin2], base + day + 5000);
    expect(streak.currentStreakDays).toBe(2);
    expect(streak.activeDaysTotal).toBe(2);
    expect(computeRecentTrend([fin1, fin2], 'ccna-v1.1')).toEqual([]);
  });

  it('exports, validates, recomputes corrupted scores, and rejects malicious or oversized backups', async () => {
    const store = createMemoryPracticeStore();
    let att = createAttempt(exampleMixed, 'h1', { id: 'b-a1', mode: 'study', seed: 1 }, 5000);
    att = applyResponse(att, 'q01', { optionId: 'b' }, 6000);
    const fin = finalizeAttempt(att, exampleMixed, 'submitted', 7000);
    await store.saveSnapshot({ snapshotKey: fin.snapshotKey, setId: exampleMixed.id, setVersion: 1, contentHash: 'h1', savedAt: 5000, set: exampleMixed });
    await store.saveAttempt(fin);

    const exported = await exportBackup(store, 'https://netwaypoint.com');
    const json = JSON.stringify(exported);

    // Reject prototype pollution
    const poisoned = '{"schemaVersion":1,"attempts":[],"snapshots":[],"review":[],"bookmarks":[],"__proto__":{"polluted":true}}';
    expect(parseAndValidateBackup(poisoned).ok).toBe(false);

    // Reject oversize
    const oversized = ' '.repeat(MAX_BACKUP_BYTES + 10);
    expect(parseAndValidateBackup(oversized).ok).toBe(false);

    // Recompute tampered score using pinned snapshot
    const tampered = structuredClone(exported);
    tampered.attempts[0].summary!.earnedPoints = 999;
    const targetStore = createMemoryPracticeStore();
    const res = await importBackup(targetStore, JSON.stringify(tampered), 'merge');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.warnings.length).toBeGreaterThan(0);
    }
    const restored = await targetStore.getAttempt('b-a1');
    expect(restored?.summary?.earnedPoints).toBe(1);

    // Valid round-trip
    const target2 = createMemoryPracticeStore();
    const okRes = await importBackup(target2, json, 'replace');
    expect(okRes).toMatchObject({ ok: true, importedAttempts: 1 });

    // Legacy itnetworking.pages.dev backup compatibility
    const legacyBackup = structuredClone(exported);
    legacyBackup.origin = 'https://itnetworking.pages.dev';
    const target3 = createMemoryPracticeStore();
    const legacyRes = await importBackup(target3, JSON.stringify(legacyBackup), 'replace');
    expect(legacyRes).toMatchObject({ ok: true, importedAttempts: 1 });
  });

  it('targeted indexed store reads match full-scan semantics across empty and populated histories', async () => {
    const store = createMemoryPracticeStore();
    expect(await store.getActiveAttempt()).toBeNull();
    expect(await store.listAttemptsBySet(exampleMixed.id)).toEqual([]);
    expect(await store.listDueReview(Date.now())).toEqual([]);
    expect((await store.getSnapshotsByKeys(['missing'])).size).toBe(0);
    expect(await store.hasBookmark('set:none')).toBe(false);
    expect(await store.getManualLab('manual:none')).toBeNull();

    const s1 = makeCcnaSet('ccna-v1.1', 'ccna-v1-1-d1', '1', 3);
    const s2 = makeCcnaSet('ccna-v2.0', 'ccna-v2-0-d1', '1', 3);
    const aActive1 = createAttempt(s1, 'h1', { id: 'act-1', mode: 'study', seed: 1 }, 1000);
    const aActive2 = createAttempt(s2, 'h2', { id: 'act-2', mode: 'study', seed: 2 }, 2000);
    const aSub1 = finalizeAttempt(createAttempt(s1, 'h1', { id: 'sub-1', mode: 'study', seed: 3 }, 3000), s1, 'submitted', 3500);

    await store.saveAttempt(aActive1);
    await store.saveAttempt(aActive2);
    await store.saveAttempt(aSub1);
    await store.saveSnapshot({ snapshotKey: aSub1.snapshotKey, setId: s1.id, setVersion: 1, contentHash: 'h1', savedAt: 3000, set: s1 });

    expect((await store.getActiveAttempt())?.id).toBe('act-2');
    expect((await store.getActiveAttempt(s1.id))?.id).toBe('act-1');
    expect((await store.listAttemptsBySet(s1.id)).map((a) => a.id)).toEqual(['sub-1', 'act-1']);
    expect((await store.getSnapshotsByKeys([aSub1.snapshotKey, 'nonexistent'])).size).toBe(1);

    await store.saveReviewItems([
      {
        key: `${s1.id}@v1:q01`,
        setId: s1.id,
        setSlug: s1.slug,
        setVersion: 1,
        itemId: 'q01',
        blueprint: 'ccna-v1.1',
        lastOutcome: 'incorrect',
        streak: 0,
        intervalDays: 1,
        lastAttemptAt: 1000,
        dueAt: 1500,
        archived: false,
      },
      {
        key: `${s1.id}@v1:q02`,
        setId: s1.id,
        setSlug: s1.slug,
        setVersion: 1,
        itemId: 'q02',
        blueprint: 'ccna-v1.1',
        lastOutcome: 'incorrect',
        streak: 0,
        intervalDays: 1,
        lastAttemptAt: 1000,
        dueAt: 1200,
        archived: true,
      },
      {
        key: `${s1.id}@v1:q03`,
        setId: s1.id,
        setSlug: s1.slug,
        setVersion: 1,
        itemId: 'q03',
        blueprint: 'ccna-v1.1',
        lastOutcome: 'correct',
        streak: 1,
        intervalDays: 7,
        lastAttemptAt: 1000,
        dueAt: 9000,
        archived: false,
      },
    ]);
    const fullDue = selectDueReviewItems(await store.listReview(), 5000);
    const idxDue = await store.listDueReview(5000);
    expect(idxDue).toEqual(fullDue);
    expect(idxDue.map((r) => r.itemId)).toEqual(['q01']);

    await store.saveBookmark({
      key: `set:${s1.id}`,
      kind: 'set',
      setId: s1.id,
      setSlug: s1.slug,
      setVersion: 1,
      title: s1.title,
      blueprint: 'ccna-v1.1',
      createdAt: 4000,
    });
    expect(await store.hasBookmark(`set:${s1.id}`)).toBe(true);
    await store.saveManualLab({ key: `manual:${s1.id}`, setId: s1.id, labId: 'PTL-0001', completedAt: 4500, checkedSteps: ['s1'] });
    expect((await store.getManualLab(`manual:${s1.id}`))?.checkedSteps).toEqual(['s1']);
  });
});
