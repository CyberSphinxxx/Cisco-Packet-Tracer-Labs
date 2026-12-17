/**
 * Privacy-first local lab & verification checklist tracker.
 * Persists strictly in browser LocalStorage (`ptl-labs:progress:v1`) with zero external network calls.
 */

export const LAB_PROGRESS_STORAGE_KEY = 'ptl-labs:progress:v1';

export type LabStatus = 'not_started' | 'in_progress' | 'completed';

export interface LabProgressEntry {
  status: LabStatus;
  checks: Record<string, boolean>;
  updatedAt: string;
}

export interface LabProgressStore {
  version: 1;
  labs: Record<string, LabProgressEntry>;
}

const VALID_STATUSES = new Set<LabStatus>(['not_started', 'in_progress', 'completed']);

function emptyStore(): LabProgressStore {
  return { version: 1, labs: {} };
}

function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return null;
}

function sanitizeEntry(raw: unknown): LabProgressEntry | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const status: LabStatus = VALID_STATUSES.has(obj.status as LabStatus)
    ? (obj.status as LabStatus)
    : 'not_started';
  const checks: Record<string, boolean> = {};
  if (typeof obj.checks === 'object' && obj.checks !== null && !Array.isArray(obj.checks)) {
    for (const [k, v] of Object.entries(obj.checks as Record<string, unknown>)) {
      if (typeof v === 'boolean') checks[k] = v;
    }
  }
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date(0).toISOString();
  return { status, checks, updatedAt };
}

export function loadLabProgress(storage?: Storage | null): LabProgressStore {
  const store = resolveStorage(storage);
  if (!store) return emptyStore();
  try {
    const raw = store.getItem(LAB_PROGRESS_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return emptyStore();
    const obj = parsed as Record<string, unknown>;
    if (obj.version !== 1 || typeof obj.labs !== 'object' || obj.labs === null || Array.isArray(obj.labs)) {
      return emptyStore();
    }
    const labs: Record<string, LabProgressEntry> = {};
    for (const [labId, entry] of Object.entries(obj.labs as Record<string, unknown>)) {
      if (!/^PTL-\d{4}$/.test(labId)) continue;
      const clean = sanitizeEntry(entry);
      if (clean) labs[labId] = clean;
    }
    return { version: 1, labs };
  } catch {
    return emptyStore();
  }
}

export function saveLabProgress(data: LabProgressStore, storage?: Storage | null): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.setItem(LAB_PROGRESS_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function getLabEntry(store: LabProgressStore, labId: string): LabProgressEntry {
  return (
    store.labs[labId] ?? {
      status: 'not_started',
      checks: {},
      updatedAt: '',
    }
  );
}

export function setLabStatus(
  labId: string,
  status: LabStatus,
  storage?: Storage | null,
  nowIso: string = new Date().toISOString(),
): LabProgressStore {
  const data = loadLabProgress(storage);
  const prev = getLabEntry(data, labId);
  data.labs[labId] = {
    status,
    checks: { ...prev.checks },
    updatedAt: nowIso,
  };
  saveLabProgress(data, storage);
  return data;
}

export function toggleLabCheck(
  labId: string,
  checkKey: string,
  checked: boolean,
  storage?: Storage | null,
  nowIso: string = new Date().toISOString(),
): LabProgressStore {
  const data = loadLabProgress(storage);
  const prev = getLabEntry(data, labId);
  const nextChecks = { ...prev.checks, [checkKey]: checked };
  const nextStatus: LabStatus =
    prev.status === 'not_started' && checked ? 'in_progress' : prev.status;
  data.labs[labId] = {
    status: nextStatus,
    checks: nextChecks,
    updatedAt: nowIso,
  };
  saveLabProgress(data, storage);
  return data;
}

export function countCompletedLabs(
  store: LabProgressStore,
  labIds: readonly string[],
): { completed: number; inProgress: number; total: number; percent: number } {
  let completed = 0;
  let inProgress = 0;
  for (const id of labIds) {
    const st = store.labs[id]?.status;
    if (st === 'completed') completed++;
    else if (st === 'in_progress') inProgress++;
  }
  const total = labIds.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, inProgress, total, percent };
}

export function exportLabProgressJson(storage?: Storage | null): string {
  return JSON.stringify(loadLabProgress(storage), null, 2);
}

export function importLabProgressJson(
  rawJson: string,
  storage?: Storage | null,
): { ok: true; store: LabProgressStore } | { ok: false; message: string } {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, message: 'Progress JSON must be an object.' };
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.version !== 1 || typeof obj.labs !== 'object' || obj.labs === null || Array.isArray(obj.labs)) {
      return { ok: false, message: 'Unsupported progress backup format (expected version 1).' };
    }
    const next: LabProgressStore = emptyStore();
    for (const [labId, entry] of Object.entries(obj.labs as Record<string, unknown>)) {
      if (!/^PTL-\d{4}$/.test(labId)) continue;
      const clean = sanitizeEntry(entry);
      if (clean) next.labs[labId] = clean;
    }
    saveLabProgress(next, storage);
    return { ok: true, store: next };
  } catch {
    return { ok: false, message: 'Could not parse JSON backup.' };
  }
}
