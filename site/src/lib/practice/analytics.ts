import { BLUEPRINTS } from './blueprints';
import type { AttemptRecord, QuizBlueprintId, SetSnapshot } from './types';

export interface DomainMasteryRow {
  domainId: string;
  label: string;
  weight: number;
  attemptedItems: number;
  correctItems: number;
  earnedPoints: number;
  possiblePoints: number;
  accuracyPercent: number | null;
  needsFocus: boolean;
}

export interface TrendPoint {
  attemptId: string;
  setTitle: string;
  dateIso: string;
  percent: number;
  mode: AttemptRecord['mode'];
}

export function isFinalizedAttempt(a: AttemptRecord): boolean {
  return (a.status === 'submitted' || a.status === 'expired') && Boolean(a.summary);
}

export function localCalendarDay(timestampMs: number): string {
  const d = new Date(timestampMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeStudyStreak(attempts: AttemptRecord[], now: number = Date.now()): {
  activeDaysTotal: number;
  currentStreakDays: number;
  todayItems: number;
} {
  const finalized = attempts.filter(isFinalizedAttempt);
  const daySet = new Set<string>();
  const todayStr = localCalendarDay(now);
  let todayItems = 0;

  for (const a of finalized) {
    const ts = a.completedAt ?? a.lastSavedAt;
    const dayStr = localCalendarDay(ts);
    daySet.add(dayStr);
    if (dayStr === todayStr && a.summary) {
      todayItems += a.summary.totalItems - a.summary.unansweredCount;
    }
  }

  let currentStreakDays = 0;
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  // Count today if practiced, otherwise check if yesterday started an active streak
  if (!daySet.has(localCalendarDay(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daySet.has(localCalendarDay(cursor.getTime()))) {
    currentStreakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    activeDaysTotal: daySet.size,
    currentStreakDays,
    todayItems,
  };
}

/**
 * Computes domain accuracy strictly scoped to a single CCNA blueprint.
 * Uses the latest finalized attempt per set (excluding virtual/mixed custom reviews
 * and abandoned attempts). Only labels weak areas when sample size n >= 5.
 */
export function computeBlueprintDomainMastery(
  attempts: AttemptRecord[],
  snapshots: Map<string, SetSnapshot>,
  blueprint: QuizBlueprintId,
  targetPercent = 80,
): DomainMasteryRow[] {
  const bp = BLUEPRINTS[blueprint];
  const latestBySet = new Map<string, AttemptRecord>();

  const scoped = attempts
    .filter((a) => isFinalizedAttempt(a) && a.blueprint === blueprint && !a.virtualSourceRefs)
    .sort((a, b) => (b.completedAt ?? b.lastSavedAt) - (a.completedAt ?? a.lastSavedAt));

  for (const a of scoped) {
    if (!latestBySet.has(a.setId)) {
      latestBySet.set(a.setId, a);
    }
  }

  const acc = new Map<
    string,
    { attemptedItems: number; correctItems: number; earnedPoints: number; possiblePoints: number }
  >();
  for (const dom of bp.domains) {
    acc.set(dom.id, { attemptedItems: 0, correctItems: 0, earnedPoints: 0, possiblePoints: 0 });
  }

  for (const att of latestBySet.values()) {
    const snap = snapshots.get(att.snapshotKey);
    if (snap && att.itemGrades) {
      const itemMap = new Map(snap.set.items.map((i) => [i.id, i]));
      for (const itemId of att.questionOrder) {
        const item = itemMap.get(itemId);
        const grade = att.itemGrades[itemId];
        if (!item?.primaryDomain || !grade) continue;
        const bucket = acc.get(item.primaryDomain);
        if (!bucket) continue;
        bucket.attemptedItems += 1;
        if (grade.correct) bucket.correctItems += 1;
        bucket.earnedPoints += grade.earnedPoints;
        bucket.possiblePoints += grade.possiblePoints;
      }
    } else if (att.summary?.domainBreakdown) {
      for (const dom of att.summary.domainBreakdown) {
        const bucket = acc.get(dom.domainId);
        if (!bucket) continue;
        bucket.attemptedItems += dom.itemCount;
        bucket.correctItems += dom.correctCount;
        bucket.earnedPoints += dom.earnedPoints;
        bucket.possiblePoints += dom.possiblePoints;
      }
    }
  }

  return bp.domains.map((dom) => {
    const b = acc.get(dom.id)!;
    const accuracyPercent =
      b.attemptedItems > 0 && b.possiblePoints > 0
        ? Math.round((b.earnedPoints / b.possiblePoints) * 100)
        : null;
    return {
      domainId: dom.id,
      label: dom.label,
      weight: dom.weight,
      attemptedItems: b.attemptedItems,
      correctItems: b.correctItems,
      earnedPoints: b.earnedPoints,
      possiblePoints: b.possiblePoints,
      accuracyPercent,
      needsFocus: b.attemptedItems >= 5 && accuracyPercent !== null && accuracyPercent < targetPercent,
    };
  });
}

export function computeRecentTrend(
  attempts: AttemptRecord[],
  blueprint: QuizBlueprintId | 'all-non-ccna',
  limit = 12,
): TrendPoint[] {
  const filtered = attempts
    .filter((a) => isFinalizedAttempt(a) && !a.virtualSourceRefs)
    .filter((a) =>
      blueprint === 'all-non-ccna' ? a.blueprint === null : a.blueprint === blueprint,
    )
    .sort((a, b) => (a.completedAt ?? a.lastSavedAt) - (b.completedAt ?? b.lastSavedAt));

  if (filtered.length < 3) return [];

  return filtered.slice(-limit).map((a) => ({
    attemptId: a.id,
    setTitle: a.setTitle,
    dateIso: localCalendarDay(a.completedAt ?? a.lastSavedAt),
    percent: a.summary!.percent,
    mode: a.mode,
  }));
}

export function latestAttemptBySet(attempts: AttemptRecord[]): Map<string, AttemptRecord> {
  const out = new Map<string, AttemptRecord>();
  const sorted = [...attempts]
    .filter((a) => a.status !== 'abandoned')
    .sort((a, b) => (b.completedAt ?? b.lastSavedAt) - (a.completedAt ?? a.lastSavedAt));
  for (const a of sorted) {
    if (!out.has(a.setId)) out.set(a.setId, a);
  }
  return out;
}
