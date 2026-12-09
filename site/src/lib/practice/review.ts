import type { AttemptRecord, CatalogEntry, QuizSet, ReviewQueueItem } from './types';

const DAY_MS = 86_400_000;
const CORRECT_INTERVALS_DAYS = [1, 3, 7, 14, 30] as const;

export function reviewKey(setId: string, setVersion: number, itemId: string): string {
  return `${setId}@v${setVersion}:${itemId}`;
}

/**
 * Simple transparent spacing heuristic (not an adaptive mastery model):
 * - Incorrect, partial, or unanswered: due next day (+1d), streak reset to 0.
 * - Correct: advance interval along 1 -> 3 -> 7 -> 14 -> 30 days.
 */
export function updateReviewFromAttempt(
  attempt: AttemptRecord,
  set: QuizSet,
  existing: ReviewQueueItem[],
  now: number = Date.now(),
): ReviewQueueItem[] {
  if ((attempt.status !== 'submitted' && attempt.status !== 'expired') || !attempt.itemGrades) {
    return [];
  }
  // Virtual custom-review attempts map back via virtualSourceRefs
  const refMap = new Map<string, { setId: string; setVersion: number; itemId: string }>();
  if (attempt.virtualSourceRefs) {
    attempt.questionOrder.forEach((qid, idx) => {
      const ref = attempt.virtualSourceRefs?.[idx];
      if (ref) refMap.set(qid, ref);
    });
  }

  const existingByKey = new Map(existing.map((r) => [r.key, r]));
  const itemMeta = new Map(set.items.map((i) => [i.id, i]));
  const updates: ReviewQueueItem[] = [];

  for (const itemId of attempt.questionOrder) {
    const grade = attempt.itemGrades[itemId];
    if (!grade) continue;

    const mappedRef = refMap.get(itemId);
    const targetSetId = mappedRef ? mappedRef.setId : attempt.setId;
    const targetVersion = mappedRef ? mappedRef.setVersion : attempt.setVersion;
    const targetItemId = mappedRef ? mappedRef.itemId : itemId;
    const key = reviewKey(targetSetId, targetVersion, targetItemId);
    const prev = existingByKey.get(key);
    const item = itemMeta.get(itemId);

    const outcome: ReviewQueueItem['lastOutcome'] = !grade.answered
      ? 'unanswered'
      : grade.correct
        ? 'correct'
        : grade.partial
          ? 'partial'
          : 'incorrect';

    let streak = 0;
    let intervalDays = 1;
    if (outcome === 'correct') {
      streak = (prev?.streak ?? 0) + 1;
      const idx = Math.min(CORRECT_INTERVALS_DAYS.length - 1, streak - 1);
      intervalDays = CORRECT_INTERVALS_DAYS[idx];
    }

    updates.push({
      key,
      setId: targetSetId,
      setSlug: prev?.setSlug ?? attempt.setSlug,
      setVersion: targetVersion,
      itemId: targetItemId,
      blueprint: attempt.blueprint,
      primaryDomain: item?.primaryDomain ?? prev?.primaryDomain,
      lastOutcome: outcome,
      streak,
      intervalDays,
      lastAttemptAt: now,
      dueAt: now + intervalDays * DAY_MS,
      archived: false,
    });
  }
  return updates;
}

export function reconcileReviewVersions(
  queue: ReviewQueueItem[],
  catalogSets: CatalogEntry[],
): ReviewQueueItem[] {
  const byId = new Map(catalogSets.map((c) => [c.id, c]));
  return queue.map((item) => {
    const cat = byId.get(item.setId);
    if (!cat) {
      return item.archived ? item : { ...item, archived: true, archiveReason: 'Set no longer in catalog.' };
    }
    if (cat.setVersion !== item.setVersion) {
      return {
        ...item,
        archived: true,
        archiveReason: `Recorded under v${item.setVersion}; current published version is v${cat.setVersion}.`,
      };
    }
    return item;
  });
}

export function selectDueReviewItems(
  queue: ReviewQueueItem[],
  now: number = Date.now(),
  blueprintFilter?: string | null,
): ReviewQueueItem[] {
  return queue
    .filter((r) => !r.archived && r.dueAt <= now)
    .filter((r) => (blueprintFilter ? r.blueprint === blueprintFilter : true))
    .sort((a, b) => a.dueAt - b.dueAt);
}
