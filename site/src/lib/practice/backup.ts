import { gradeSet } from './grade';
import type { PracticeStore } from './storage';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from './storage';
import type {
  AttemptRecord,
  BackupPayload,
  BookmarkRecord,
  ManualLabCompletion,
  PracticePrefs,
  ReviewQueueItem,
  SetSnapshot,
} from './types';
import { hasErrors, validateSet } from './validate';

export const MAX_BACKUP_BYTES = 20 * 1024 * 1024; // 20 MB

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

function hasForbiddenKeys(node: unknown, depth = 0): boolean {
  if (depth > 40) return true;
  if (Array.isArray(node)) {
    return node.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  if (typeof node === 'object' && node !== null) {
    for (const key of Object.keys(node)) {
      if (FORBIDDEN_KEYS.has(key)) return true;
      if (hasForbiddenKeys((node as Record<string, unknown>)[key], depth + 1)) return true;
    }
  }
  return false;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export async function exportBackup(store: PracticeStore, origin = ''): Promise<BackupPayload> {
  const [attempts, snapshots, review, bookmarks, manualLabs] = await Promise.all([
    store.listAttempts(),
    store.listSnapshots(),
    store.listReview(),
    store.listBookmarks(),
    store.listManualLabs(),
  ]);
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    origin,
    prefs: loadPrefs(),
    attempts,
    snapshots,
    review,
    bookmarks,
    manualLabs,
  };
}

export interface ParsedBackupValidation {
  ok: true;
  payload: BackupPayload;
  warnings: string[];
}

export interface ParsedBackupError {
  ok: false;
  error: string;
}

export function parseAndValidateBackup(rawJson: string): ParsedBackupValidation | ParsedBackupError {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return { ok: false, error: 'Backup file is empty.' };
  }
  if (new TextEncoder().encode(rawJson).byteLength > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Backup file exceeds the 20 MB size limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }

  if (hasForbiddenKeys(parsed)) {
    return { ok: false, error: 'Backup file contains forbidden object keys.' };
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== 1) {
    return { ok: false, error: 'Unsupported or missing backup schemaVersion (expected 1).' };
  }

  const warnings: string[] = [];
  if (!Array.isArray(parsed.attempts) || !Array.isArray(parsed.snapshots) || !Array.isArray(parsed.review) || !Array.isArray(parsed.bookmarks)) {
    return { ok: false, error: 'Backup payload is missing required data arrays.' };
  }

  // Validate snapshots
  const snapshotMap = new Map<string, SetSnapshot>();
  for (const snap of parsed.snapshots) {
    if (!isPlainObject(snap) || typeof snap.snapshotKey !== 'string' || !isPlainObject(snap.set)) {
      return { ok: false, error: 'Backup contains an invalid set snapshot.' };
    }
    if (snapshotMap.has(snap.snapshotKey)) {
      return { ok: false, error: `Duplicate snapshot key "${snap.snapshotKey}".` };
    }
    const issues = validateSet(snap.set);
    if (hasErrors(issues)) {
      return { ok: false, error: `Snapshot "${snap.snapshotKey}" failed schema validation.` };
    }
    snapshotMap.set(snap.snapshotKey, snap as unknown as SetSnapshot);
  }

  // Validate attempts & recompute derivable scores from pinned snapshots
  const attemptIds = new Set<string>();
  const validAttempts: AttemptRecord[] = [];
  const validModes = new Set(['study', 'timed', 'untimed', 'review']);
  const validStatuses = new Set(['active', 'submitted', 'expired', 'abandoned']);

  for (const rawAtt of parsed.attempts) {
    if (!isPlainObject(rawAtt)) return { ok: false, error: 'Invalid attempt entry.' };
    const att = rawAtt as unknown as AttemptRecord;
    if (typeof att.id !== 'string' || !att.id || attemptIds.has(att.id)) {
      return { ok: false, error: `Invalid or duplicate attempt ID "${String(att.id)}".` };
    }
    attemptIds.add(att.id);
    if (typeof att.setSlug !== 'string' || !SLUG_RE.test(att.setSlug)) {
      return { ok: false, error: `Attempt "${att.id}" has invalid setSlug.` };
    }
    if (!validModes.has(att.mode) || !validStatuses.has(att.status)) {
      return { ok: false, error: `Attempt "${att.id}" has invalid mode or status.` };
    }
    if (!Array.isArray(att.questionOrder) || typeof att.startedAt !== 'number' || !Number.isFinite(att.startedAt)) {
      return { ok: false, error: `Attempt "${att.id}" has invalid timing or order data.` };
    }
    if (typeof att.revision !== 'number' || att.revision < 1) {
      return { ok: false, error: `Attempt "${att.id}" has invalid revision.` };
    }

    const snap = snapshotMap.get(att.snapshotKey);
    if (att.status === 'submitted' || att.status === 'expired') {
      if (snap) {
        const dur = att.summary?.durationMs ?? Math.max(0, (att.completedAt ?? att.lastSavedAt) - att.startedAt);
        const recomputed = gradeSet(snap.set, att.responses ?? {}, dur, att.questionOrder);
        if (att.summary && att.summary.earnedPoints !== recomputed.summary.earnedPoints) {
          warnings.push(`Recomputed score for attempt ${att.id} from pinned snapshot.`);
        }
        validAttempts.push({
          ...att,
          itemGrades: recomputed.itemGrades,
          summary: recomputed.summary,
        });
      } else {
        if (!att.summary || att.summary.earnedPoints < 0 || att.summary.earnedPoints > att.summary.possiblePoints) {
          return { ok: false, error: `Attempt "${att.id}" has invalid summary scores without a matching snapshot.` };
        }
        validAttempts.push(att);
      }
    } else {
      validAttempts.push(att);
    }
  }

  // Validate review queue
  const reviewKeys = new Set<string>();
  const validReview: ReviewQueueItem[] = [];
  for (const r of parsed.review) {
    if (!isPlainObject(r) || typeof r.key !== 'string' || reviewKeys.has(r.key)) {
      return { ok: false, error: 'Backup contains invalid or duplicate review item.' };
    }
    reviewKeys.add(r.key);
    validReview.push(r as unknown as ReviewQueueItem);
  }

  // Validate bookmarks
  const bmKeys = new Set<string>();
  const validBookmarks: BookmarkRecord[] = [];
  for (const b of parsed.bookmarks) {
    if (!isPlainObject(b) || typeof b.key !== 'string' || bmKeys.has(b.key)) {
      return { ok: false, error: 'Backup contains invalid or duplicate bookmark.' };
    }
    bmKeys.add(b.key);
    validBookmarks.push(b as unknown as BookmarkRecord);
  }

  // Validate manualLabs (optional in v1)
  const validManualLabs: ManualLabCompletion[] = [];
  if (Array.isArray(parsed.manualLabs)) {
    const mlKeys = new Set<string>();
    for (const m of parsed.manualLabs) {
      if (!isPlainObject(m) || typeof m.key !== 'string' || mlKeys.has(m.key)) {
        return { ok: false, error: 'Backup contains invalid manual lab completion record.' };
      }
      mlKeys.add(m.key);
      validManualLabs.push(m as unknown as ManualLabCompletion);
    }
  }

  const rawPrefs = isPlainObject(parsed.prefs) ? (parsed.prefs as Partial<PracticePrefs>) : {};
  const prefs: PracticePrefs = {
    schemaVersion: 1,
    preferredBlueprint:
      rawPrefs.preferredBlueprint === 'ccna-v1.1' || rawPrefs.preferredBlueprint === 'ccna-v2.0'
        ? rawPrefs.preferredBlueprint
        : DEFAULT_PREFS.preferredBlueprint,
    preferredMode:
      rawPrefs.preferredMode === 'study' || rawPrefs.preferredMode === 'timed' || rawPrefs.preferredMode === 'untimed'
        ? rawPrefs.preferredMode
        : DEFAULT_PREFS.preferredMode,
    targetPercent:
      typeof rawPrefs.targetPercent === 'number' && rawPrefs.targetPercent >= 50 && rawPrefs.targetPercent <= 100
        ? Math.round(rawPrefs.targetPercent)
        : DEFAULT_PREFS.targetPercent,
    accommodatedMultiplier:
      rawPrefs.accommodatedMultiplier === 1.5 || rawPrefs.accommodatedMultiplier === 2
        ? rawPrefs.accommodatedMultiplier
        : 1,
    keyboardShortcuts: Boolean(rawPrefs.keyboardShortcuts),
    dailyGoalItems:
      typeof rawPrefs.dailyGoalItems === 'number' && rawPrefs.dailyGoalItems >= 1 && rawPrefs.dailyGoalItems <= 100
        ? Math.round(rawPrefs.dailyGoalItems)
        : DEFAULT_PREFS.dailyGoalItems,
  };

  return {
    ok: true,
    payload: {
      schemaVersion: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      origin: typeof parsed.origin === 'string' ? parsed.origin : '',
      prefs,
      attempts: validAttempts,
      snapshots: [...snapshotMap.values()],
      review: validReview,
      bookmarks: validBookmarks,
      manualLabs: validManualLabs,
    },
    warnings,
  };
}

export async function importBackup(
  store: PracticeStore,
  rawJson: string,
  mode: 'merge' | 'replace',
): Promise<
  | { ok: true; importedAttempts: number; warnings: string[] }
  | { ok: false; error: string }
> {
  const validated = parseAndValidateBackup(rawJson);
  if (!validated.ok) return validated;
  const { payload, warnings } = validated;

  if (mode === 'replace') {
    await store.clearScopes(['attempts', 'review', 'bookmarks', 'manualLabs']);
  }

  for (const snap of payload.snapshots) {
    await store.saveSnapshot(snap);
  }

  let importedAttempts = 0;
  for (const att of payload.attempts) {
    const existing = await store.getAttempt(att.id);
    if (!existing || mode === 'replace' || att.revision > existing.revision) {
      await store.saveAttempt(att, true);
      importedAttempts++;
    }
  }

  await store.saveReviewItems(payload.review);
  for (const bm of payload.bookmarks) {
    await store.saveBookmark(bm);
  }
  for (const ml of payload.manualLabs) {
    await store.saveManualLab(ml);
  }
  savePrefs(payload.prefs);

  return { ok: true, importedAttempts, warnings };
}
