import { gradeItem, gradeSet } from './grade';
import type {
  AttemptMode,
  AttemptRecord,
  ItemGradeResult,
  QuizItem,
  QuizResponse,
  QuizSet,
  QuizSource,
} from './types';

export const GRADE_POLICY_VERSION = 1;

/** Mulberry32 deterministic PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface CreateAttemptOptions {
  id: string;
  mode: AttemptMode;
  seed: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  strictForwardOnly?: boolean;
  durationMinutes?: number;
  accommodatedMultiplier?: 1 | 1.5 | 2;
  virtualSourceRefs?: { setId: string; setVersion: number; itemId: string }[];
}

function buildQuestionOrder(items: readonly QuizItem[], shuffle: boolean, rng: () => number): string[] {
  if (!shuffle) return items.map((i) => i.id);
  // Group items sharing a scenarioId so multi-part scenario order stays intact.
  const blocks: string[][] = [];
  const scenarioIndex = new Map<string, number>();
  for (const item of items) {
    if (item.scenarioId) {
      const existingIdx = scenarioIndex.get(item.scenarioId);
      if (existingIdx !== undefined) {
        blocks[existingIdx].push(item.id);
      } else {
        scenarioIndex.set(item.scenarioId, blocks.length);
        blocks.push([item.id]);
      }
    } else {
      blocks.push([item.id]);
    }
  }
  return shuffleWithRng(blocks, rng).flat();
}

export function createAttempt(
  set: QuizSet,
  contentHash: string,
  opts: CreateAttemptOptions,
  now: number = Date.now(),
): AttemptRecord {
  const rng = mulberry32(opts.seed);
  const shuffleQuestions = Boolean(opts.shuffleQuestions);
  const shuffleOptions = Boolean(opts.shuffleOptions);
  const questionOrder = buildQuestionOrder(set.items, shuffleQuestions, rng);

  const optionOrders: Record<string, string[]> = {};
  const matchingRightOrders: Record<string, string[]> = {};

  for (const item of set.items) {
    if (item.options) {
      const ids = item.options.map((o) => o.id);
      if (item.type === 'ordering' || shuffleOptions) {
        optionOrders[item.id] = shuffleWithRng(ids, rng);
      } else {
        optionOrders[item.id] = ids;
      }
    }
    if (item.type === 'matching' && item.right) {
      const rIds = item.right.map((r) => r.id);
      matchingRightOrders[item.id] = shuffleOptions || item.right.length > 1 ? shuffleWithRng(rIds, rng) : rIds;
    }
  }

  const multiplier = opts.accommodatedMultiplier ?? 1;
  const mins = opts.durationMinutes ?? set.estimatedMinutes;
  const deadlineAt =
    opts.mode === 'timed' ? now + Math.round(mins * multiplier * 60_000) : null;

  return {
    id: opts.id,
    setId: set.id,
    setSlug: set.slug,
    setTitle: set.title,
    setVersion: set.setVersion,
    contentHash,
    snapshotKey: `${set.id}@${set.setVersion}:${contentHash}`,
    track: set.track,
    kind: set.kind,
    blueprint: set.blueprint,
    mode: opts.mode,
    status: 'active',
    seed: opts.seed,
    shuffleQuestions,
    shuffleOptions,
    strictForwardOnly: Boolean(opts.strictForwardOnly),
    accommodatedTiming: multiplier !== 1,
    questionOrder,
    optionOrders,
    matchingRightOrders,
    responses: {},
    checkedIds: [],
    flaggedIds: [],
    hintUsage: {},
    cursor: 0,
    startedAt: now,
    lastSavedAt: now,
    deadlineAt,
    pausedAt: null,
    accumulatedPauseMs: 0,
    completedAt: null,
    gradePolicyVersion: GRADE_POLICY_VERSION,
    revision: 1,
    ...(opts.virtualSourceRefs ? { virtualSourceRefs: opts.virtualSourceRefs } : {}),
  };
}

export function isItemLocked(attempt: AttemptRecord, itemId: string): boolean {
  if (attempt.status !== 'active') return true;
  if (attempt.mode === 'study' && attempt.checkedIds.includes(itemId)) return true;
  if (attempt.strictForwardOnly) {
    const idx = attempt.questionOrder.indexOf(itemId);
    if (idx !== -1 && idx < attempt.cursor) return true;
  }
  return false;
}

export function applyResponse(
  attempt: AttemptRecord,
  itemId: string,
  response: QuizResponse | undefined,
  now: number = Date.now(),
): AttemptRecord {
  if (isItemLocked(attempt, itemId)) return attempt;
  if (!attempt.questionOrder.includes(itemId)) return attempt;

  const nextResponses = { ...attempt.responses };
  if (response === undefined) {
    delete nextResponses[itemId];
  } else {
    nextResponses[itemId] = response;
  }

  return {
    ...attempt,
    responses: nextResponses,
    lastSavedAt: now,
    revision: attempt.revision + 1,
  };
}

export function checkStudyItem(
  attempt: AttemptRecord,
  set: QuizSet,
  itemId: string,
  now: number = Date.now(),
): { attempt: AttemptRecord; grade: ItemGradeResult } | null {
  if (attempt.status !== 'active') return null;
  if (attempt.mode !== 'study' && attempt.mode !== 'review') return null;
  const item = set.items.find((i) => i.id === itemId);
  if (!item) return null;

  const grade = gradeItem(item, attempt.responses[itemId]);
  const checkedIds = attempt.checkedIds.includes(itemId)
    ? attempt.checkedIds
    : [...attempt.checkedIds, itemId];

  return {
    attempt: {
      ...attempt,
      checkedIds,
      lastSavedAt: now,
      revision: attempt.revision + 1,
    },
    grade,
  };
}

export function toggleFlag(
  attempt: AttemptRecord,
  itemId: string,
  now: number = Date.now(),
): AttemptRecord {
  if (attempt.status !== 'active') return attempt;
  if (!attempt.questionOrder.includes(itemId)) return attempt;
  const flagged = attempt.flaggedIds.includes(itemId);
  const flaggedIds = flagged
    ? attempt.flaggedIds.filter((id) => id !== itemId)
    : [...attempt.flaggedIds, itemId];
  return {
    ...attempt,
    flaggedIds,
    lastSavedAt: now,
    revision: attempt.revision + 1,
  };
}

export function revealNextHint(
  attempt: AttemptRecord,
  item: QuizItem,
  now: number = Date.now(),
): AttemptRecord {
  if (attempt.status !== 'active') return attempt;
  if (attempt.mode !== 'study' && attempt.mode !== 'review') return attempt;
  const totalHints = item.hints?.length ?? 0;
  const current = attempt.hintUsage[item.id] ?? 0;
  if (current >= totalHints) return attempt;
  return {
    ...attempt,
    hintUsage: { ...attempt.hintUsage, [item.id]: current + 1 },
    lastSavedAt: now,
    revision: attempt.revision + 1,
  };
}

export function setCursor(
  attempt: AttemptRecord,
  nextCursor: number,
  now: number = Date.now(),
): AttemptRecord {
  if (attempt.status !== 'active') return attempt;
  const clamped = Math.max(0, Math.min(attempt.questionOrder.length - 1, nextCursor));
  if (attempt.strictForwardOnly && clamped < attempt.cursor) return attempt;
  if (clamped === attempt.cursor) return attempt;
  return {
    ...attempt,
    cursor: clamped,
    lastSavedAt: now,
    revision: attempt.revision + 1,
  };
}

export function computeRemainingMs(attempt: AttemptRecord, now: number = Date.now()): number | null {
  if (attempt.deadlineAt === null) return null;
  if (attempt.pausedAt !== null) {
    return Math.max(0, attempt.deadlineAt - attempt.pausedAt);
  }
  return Math.max(0, attempt.deadlineAt - now);
}

export function isExpired(attempt: AttemptRecord, now: number = Date.now()): boolean {
  if (attempt.status !== 'active' || attempt.deadlineAt === null) return false;
  const rem = computeRemainingMs(attempt, now);
  return rem !== null && rem <= 0;
}

export function finalizeAttempt(
  attempt: AttemptRecord,
  set: QuizSet,
  targetStatus: 'submitted' | 'expired' = 'submitted',
  now: number = Date.now(),
): AttemptRecord {
  // Idempotent finalization
  if (attempt.status === 'submitted' || attempt.status === 'expired') {
    return attempt;
  }
  const effectiveEnd =
    targetStatus === 'expired' && attempt.deadlineAt !== null
      ? Math.min(now, attempt.deadlineAt)
      : now;
  const durationMs = Math.max(0, effectiveEnd - attempt.startedAt - attempt.accumulatedPauseMs);
  const { itemGrades, summary } = gradeSet(set, attempt.responses, durationMs, attempt.questionOrder);

  return {
    ...attempt,
    status: targetStatus,
    completedAt: now,
    lastSavedAt: now,
    revision: attempt.revision + 1,
    itemGrades,
    summary,
  };
}

export function abandonAttempt(attempt: AttemptRecord, now: number = Date.now()): AttemptRecord {
  if (attempt.status !== 'active') return attempt;
  return {
    ...attempt,
    status: 'abandoned',
    completedAt: now,
    lastSavedAt: now,
    revision: attempt.revision + 1,
  };
}

export interface VirtualSourceItem {
  sourceSet: QuizSet;
  item: QuizItem;
}

/**
 * Assemble an ephemeral review/retry set by reference from existing set snapshots
 * (never a centralized authored question pool).
 */
export function buildVirtualReviewSet(
  title: string,
  description: string,
  entries: VirtualSourceItem[],
  slug = 'custom-review',
): { set: QuizSet; refs: { setId: string; setVersion: number; itemId: string }[] } {
  const sources: Record<string, QuizSource> = {};
  const items: QuizItem[] = [];
  const refs: { setId: string; setVersion: number; itemId: string }[] = [];
  const seenIds = new Set<string>();

  for (const { sourceSet, item } of entries) {
    const remappedSourceIds: string[] = [];
    for (const sid of item.sourceIds) {
      const src = sourceSet.sources[sid];
      if (!src) continue;
      const scopedId = `${sourceSet.id}-${sid}`;
      sources[scopedId] = src;
      remappedSourceIds.push(scopedId);
    }
    let itemId = `${sourceSet.id}__${item.id}`;
    if (seenIds.has(itemId)) {
      itemId = `${itemId}-${items.length}`;
    }
    seenIds.add(itemId);
    items.push({
      ...item,
      id: itemId,
      sourceIds: remappedSourceIds.length > 0 ? remappedSourceIds : Object.keys(sources).slice(0, 1),
    });
    refs.push({ setId: sourceSet.id, setVersion: sourceSet.setVersion, itemId: item.id });
  }

  const blueprints = new Set(entries.map((e) => e.sourceSet.blueprint));
  const blueprint = blueprints.size === 1 ? [...blueprints][0] : null;

  return {
    set: {
      schemaVersion: 1,
      setVersion: 1,
      status: 'published',
      id: slug,
      slug,
      title,
      description,
      track: 'topic',
      kind: 'drill',
      blueprint,
      difficulty: 'intermediate',
      estimatedMinutes: Math.max(5, items.length * 2),
      sourceAccessDate: new Date().toISOString().slice(0, 10),
      provenance: 'Assembled locally by reference from original set snapshots.',
      sources,
      items,
    },
    refs,
  };
}
