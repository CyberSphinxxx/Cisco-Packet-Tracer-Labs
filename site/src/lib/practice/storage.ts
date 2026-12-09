import { defaultBlueprintForDate } from './blueprints';
import type {
  AttemptRecord,
  BookmarkRecord,
  DownloadRecord,
  ManualLabCompletion,
  PracticePrefs,
  ReviewQueueItem,
  SetSnapshot,
} from './types';

export const PREFS_KEY = 'ptl-practice:prefs:v1';
export const IDB_NAME = 'ptl-practice';
export const IDB_VERSION = 1;

export const DEFAULT_PREFS: PracticePrefs = {
  schemaVersion: 1,
  preferredBlueprint: defaultBlueprintForDate(),
  preferredMode: 'study',
  targetPercent: 80,
  accommodatedMultiplier: 1,
  keyboardShortcuts: false,
  dailyGoalItems: 10,
};

export function loadPrefs(): PracticePrefs {
  try {
    const raw = globalThis.localStorage?.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS, preferredBlueprint: defaultBlueprintForDate() };
    const parsed = JSON.parse(raw) as Partial<PracticePrefs>;
    return {
      schemaVersion: 1,
      preferredBlueprint:
        parsed.preferredBlueprint === 'ccna-v1.1' || parsed.preferredBlueprint === 'ccna-v2.0'
          ? parsed.preferredBlueprint
          : defaultBlueprintForDate(),
      preferredMode:
        parsed.preferredMode === 'study' || parsed.preferredMode === 'timed' || parsed.preferredMode === 'untimed'
          ? parsed.preferredMode
          : 'study',
      targetPercent:
        typeof parsed.targetPercent === 'number' && parsed.targetPercent >= 50 && parsed.targetPercent <= 100
          ? Math.round(parsed.targetPercent)
          : 80,
      accommodatedMultiplier:
        parsed.accommodatedMultiplier === 1.5 || parsed.accommodatedMultiplier === 2 ? parsed.accommodatedMultiplier : 1,
      keyboardShortcuts: Boolean(parsed.keyboardShortcuts),
      dailyGoalItems:
        typeof parsed.dailyGoalItems === 'number' && parsed.dailyGoalItems >= 1 && parsed.dailyGoalItems <= 100
          ? Math.round(parsed.dailyGoalItems)
          : 10,
    };
  } catch {
    return { ...DEFAULT_PREFS, preferredBlueprint: defaultBlueprintForDate() };
  }
}

export function savePrefs(prefs: PracticePrefs): boolean {
  try {
    globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function clearPrefs(): void {
  try {
    globalThis.localStorage?.removeItem(PREFS_KEY);
  } catch {
    // ignore storage errors
  }
}

export type SaveAttemptOutcome =
  | { ok: true; persisted: 'idb' | 'memory' }
  | { ok: false; conflict: true; existing: AttemptRecord }
  | { ok: false; conflict: false; error: string };

export interface StorageHealth {
  mode: 'idb' | 'memory';
  warning: string | null;
  persistedGranted: boolean | null;
}

export interface PracticeStore {
  health(): StorageHealth;
  listAttempts(): Promise<AttemptRecord[]>;
  listAttemptsBySet(setId: string): Promise<AttemptRecord[]>;
  getActiveAttempt(setId?: string): Promise<AttemptRecord | null>;
  getAttempt(id: string): Promise<AttemptRecord | null>;
  saveAttempt(attempt: AttemptRecord, force?: boolean): Promise<SaveAttemptOutcome>;
  deleteAttempt(id: string): Promise<void>;
  getSnapshot(snapshotKey: string): Promise<SetSnapshot | null>;
  getSnapshotsByKeys(snapshotKeys: string[]): Promise<Map<string, SetSnapshot>>;
  saveSnapshot(snapshot: SetSnapshot): Promise<void>;
  listSnapshots(): Promise<SetSnapshot[]>;
  listReview(): Promise<ReviewQueueItem[]>;
  listDueReview(nowMs?: number): Promise<ReviewQueueItem[]>;
  saveReviewItems(items: ReviewQueueItem[]): Promise<void>;
  listBookmarks(): Promise<BookmarkRecord[]>;
  hasBookmark(key: string): Promise<boolean>;
  saveBookmark(bm: BookmarkRecord): Promise<void>;
  deleteBookmark(key: string): Promise<void>;
  listManualLabs(): Promise<ManualLabCompletion[]>;
  getManualLab(key: string): Promise<ManualLabCompletion | null>;
  saveManualLab(rec: ManualLabCompletion): Promise<void>;
  listDownloads(): Promise<DownloadRecord[]>;
  getDownload(slug: string): Promise<DownloadRecord | null>;
  saveDownload(rec: DownloadRecord): Promise<void>;
  deleteDownload(slug: string): Promise<void>;
  clearScopes(scopes: ('attempts' | 'review' | 'bookmarks' | 'manualLabs' | 'downloads')[]): Promise<{ reclaimedRecords: number }>;
  subscribeUpdates(handler: (msg: { type: string; attemptId?: string; revision?: number; tabId?: string }) => void): () => void;
  broadcastUpdate(msg: { type: string; attemptId?: string; revision?: number }): void;
  tabId: string;
}

const STORES = ['attempts', 'snapshots', 'review', 'bookmarks', 'manualLabs', 'downloads', 'meta'] as const;

class MemoryPracticeStore implements PracticeStore {
  readonly tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;
  private attempts = new Map<string, AttemptRecord>();
  private snapshots = new Map<string, SetSnapshot>();
  private review = new Map<string, ReviewQueueItem>();
  private bookmarks = new Map<string, BookmarkRecord>();
  private manualLabs = new Map<string, ManualLabCompletion>();
  private downloads = new Map<string, DownloadRecord>();
  private warningText: string;

  constructor(warningText: string) {
    this.warningText = warningText;
  }

  health(): StorageHealth {
    return { mode: 'memory', warning: this.warningText, persistedGranted: false };
  }

  async listAttempts(): Promise<AttemptRecord[]> {
    return [...this.attempts.values()].sort((a, b) => b.startedAt - a.startedAt);
  }

  async listAttemptsBySet(setId: string): Promise<AttemptRecord[]> {
    return [...this.attempts.values()].filter((a) => a.setId === setId).sort((a, b) => b.startedAt - a.startedAt);
  }

  async getActiveAttempt(setId?: string): Promise<AttemptRecord | null> {
    const active = [...this.attempts.values()]
      .filter((a) => a.status === 'active' && (!setId || a.setId === setId))
      .sort((a, b) => b.startedAt - a.startedAt);
    return active[0] ?? null;
  }

  async getAttempt(id: string): Promise<AttemptRecord | null> {
    return this.attempts.get(id) ?? null;
  }

  async saveAttempt(attempt: AttemptRecord, force = false): Promise<SaveAttemptOutcome> {
    const existing = this.attempts.get(attempt.id);
    if (!force && existing && existing.revision >= attempt.revision) {
      return { ok: false, conflict: true, existing };
    }
    this.attempts.set(attempt.id, structuredClone(attempt));
    return { ok: true, persisted: 'memory' };
  }

  async deleteAttempt(id: string): Promise<void> {
    this.attempts.delete(id);
  }

  async getSnapshot(snapshotKey: string): Promise<SetSnapshot | null> {
    return this.snapshots.get(snapshotKey) ?? null;
  }

  async getSnapshotsByKeys(snapshotKeys: string[]): Promise<Map<string, SetSnapshot>> {
    const out = new Map<string, SetSnapshot>();
    for (const k of snapshotKeys) {
      const snap = this.snapshots.get(k);
      if (snap) out.set(k, snap);
    }
    return out;
  }

  async saveSnapshot(snapshot: SetSnapshot): Promise<void> {
    this.snapshots.set(snapshot.snapshotKey, structuredClone(snapshot));
  }

  async listSnapshots(): Promise<SetSnapshot[]> {
    return [...this.snapshots.values()];
  }

  async listReview(): Promise<ReviewQueueItem[]> {
    return [...this.review.values()];
  }

  async listDueReview(nowMs: number = Date.now()): Promise<ReviewQueueItem[]> {
    return [...this.review.values()]
      .filter((r) => !r.archived && r.dueAt <= nowMs)
      .sort((a, b) => a.dueAt - b.dueAt);
  }

  async saveReviewItems(items: ReviewQueueItem[]): Promise<void> {
    for (const item of items) this.review.set(item.key, structuredClone(item));
  }

  async listBookmarks(): Promise<BookmarkRecord[]> {
    return [...this.bookmarks.values()].sort((a, b) => b.createdAt - a.createdAt);
  }

  async hasBookmark(key: string): Promise<boolean> {
    return this.bookmarks.has(key);
  }

  async saveBookmark(bm: BookmarkRecord): Promise<void> {
    this.bookmarks.set(bm.key, structuredClone(bm));
  }

  async deleteBookmark(key: string): Promise<void> {
    this.bookmarks.delete(key);
  }

  async listManualLabs(): Promise<ManualLabCompletion[]> {
    return [...this.manualLabs.values()];
  }

  async getManualLab(key: string): Promise<ManualLabCompletion | null> {
    return this.manualLabs.get(key) ?? null;
  }

  async saveManualLab(rec: ManualLabCompletion): Promise<void> {
    this.manualLabs.set(rec.key, structuredClone(rec));
  }

  async listDownloads(): Promise<DownloadRecord[]> {
    return [...this.downloads.values()];
  }

  async getDownload(slug: string): Promise<DownloadRecord | null> {
    return this.downloads.get(slug) ?? null;
  }

  async saveDownload(rec: DownloadRecord): Promise<void> {
    this.downloads.set(rec.slug, structuredClone(rec));
  }

  async deleteDownload(slug: string): Promise<void> {
    this.downloads.delete(slug);
  }

  async clearScopes(scopes: ('attempts' | 'review' | 'bookmarks' | 'manualLabs' | 'downloads')[]): Promise<{ reclaimedRecords: number }> {
    let reclaimedRecords = 0;
    for (const s of scopes) {
      if (s === 'attempts') {
        reclaimedRecords += this.attempts.size + this.snapshots.size;
        this.attempts.clear();
        this.snapshots.clear();
      } else if (s === 'review') {
        reclaimedRecords += this.review.size;
        this.review.clear();
      } else if (s === 'bookmarks') {
        reclaimedRecords += this.bookmarks.size;
        this.bookmarks.clear();
      } else if (s === 'manualLabs') {
        reclaimedRecords += this.manualLabs.size;
        this.manualLabs.clear();
      } else if (s === 'downloads') {
        reclaimedRecords += this.downloads.size;
        this.downloads.clear();
      }
    }
    return { reclaimedRecords };
  }

  subscribeUpdates(): () => void {
    return () => {};
  }

  broadcastUpdate(): void {}
}

class IdbPracticeStore implements PracticeStore {
  readonly tabId =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `tab-${Math.random().toString(36).slice(2, 10)}`;

  private db: IDBDatabase;
  private channel: BroadcastChannel | null = null;
  private fallbackMemory: MemoryPracticeStore | null = null;
  private lastWarning: string | null = null;
  private persistedGranted: boolean | null = null;

  constructor(db: IDBDatabase) {
    this.db = db;
    if (typeof BroadcastChannel === 'function') {
      try {
        this.channel = new BroadcastChannel('ptl-practice-sync');
      } catch {
        this.channel = null;
      }
    }
  }

  setPersistedGranted(v: boolean | null) {
    this.persistedGranted = v;
  }

  health(): StorageHealth {
    if (this.fallbackMemory) return this.fallbackMemory.health();
    return { mode: 'idb', warning: this.lastWarning, persistedGranted: this.persistedGranted };
  }

  private tx<T>(
    storeNames: (typeof STORES)[number] | (typeof STORES)[number][],
    mode: IDBTransactionMode,
    fn: (stores: Record<string, IDBObjectStore>) => Promise<T> | IDBRequest<T>,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      try {
        const names = Array.isArray(storeNames) ? storeNames : [storeNames];
        const t = this.db.transaction(names, mode);
        const map: Record<string, IDBObjectStore> = {};
        for (const n of names) map[n] = t.objectStore(n);
        let result: T;
        let hasResult = false;
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error ?? new Error('IndexedDB transaction failed.'));
        t.onabort = () => reject(t.error ?? new Error('IndexedDB transaction aborted.'));

        const res = fn(map);
        if (res && 'onsuccess' in res) {
          (res as IDBRequest<T>).onsuccess = () => {
            result = (res as IDBRequest<T>).result;
            hasResult = true;
          };
        } else {
          Promise.resolve(res)
            .then((val) => {
              if (!hasResult) result = val;
            })
            .catch((err) => {
              try {
                t.abort();
              } catch {
                // ignore
              }
              reject(err);
            });
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  private reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IDB request failed'));
    });
  }

  async listAttempts(): Promise<AttemptRecord[]> {
    const all = await this.tx<AttemptRecord[]>('attempts', 'readonly', (s) => s.attempts.getAll());
    return all.sort((a, b) => b.startedAt - a.startedAt);
  }

  async listAttemptsBySet(setId: string): Promise<AttemptRecord[]> {
    const list = await this.tx<AttemptRecord[]>('attempts', 'readonly', (s) => s.attempts.index('setId').getAll(setId));
    return list.sort((a, b) => b.startedAt - a.startedAt);
  }

  async getActiveAttempt(setId?: string): Promise<AttemptRecord | null> {
    const active = await this.tx<AttemptRecord[]>('attempts', 'readonly', (s) => s.attempts.index('status').getAll('active'));
    const filtered = (setId ? active.filter((a) => a.setId === setId) : active).sort((a, b) => b.startedAt - a.startedAt);
    return filtered[0] ?? null;
  }

  async getAttempt(id: string): Promise<AttemptRecord | null> {
    const res = await this.tx<AttemptRecord | undefined>('attempts', 'readonly', (s) => s.attempts.get(id));
    return res ?? null;
  }

  async saveAttempt(attempt: AttemptRecord, force = false): Promise<SaveAttemptOutcome> {
    try {
      const outcome = await new Promise<SaveAttemptOutcome>((resolve, reject) => {
        const t = this.db.transaction(['attempts'], 'readwrite');
        const store = t.objectStore('attempts');
        const getReq = store.get(attempt.id);
        let resOutcome: SaveAttemptOutcome = { ok: true, persisted: 'idb' };

        getReq.onsuccess = () => {
          const existing = getReq.result as AttemptRecord | undefined;
          if (!force && existing && existing.revision >= attempt.revision) {
            resOutcome = { ok: false, conflict: true, existing };
            return;
          }
          store.put(attempt);
        };
        getReq.onerror = () => reject(getReq.error ?? new Error('Read failed before write.'));
        t.oncomplete = () => resolve(resOutcome);
        t.onerror = () => reject(t.error ?? new Error('Write failed.'));
        t.onabort = () => reject(t.error ?? new Error('Write aborted.'));
      });
      if (outcome.ok) {
        this.lastWarning = null;
        this.broadcastUpdate({ type: 'attempt-updated', attemptId: attempt.id, revision: attempt.revision });
      }
      return outcome;
    } catch (err) {
      const msg = (err as Error)?.message ?? 'Local storage write failed.';
      this.lastWarning = `Changes could not be saved locally (${msg}).`;
      return { ok: false, conflict: false, error: msg };
    }
  }

  async deleteAttempt(id: string): Promise<void> {
    await this.tx('attempts', 'readwrite', (s) => s.attempts.delete(id));
  }

  async getSnapshot(snapshotKey: string): Promise<SetSnapshot | null> {
    const res = await this.tx<SetSnapshot | undefined>('snapshots', 'readonly', (s) => s.snapshots.get(snapshotKey));
    return res ?? null;
  }

  async getSnapshotsByKeys(snapshotKeys: string[]): Promise<Map<string, SetSnapshot>> {
    const unique = [...new Set(snapshotKeys.filter(Boolean))];
    const out = new Map<string, SetSnapshot>();
    if (unique.length === 0) return out;
    await this.tx('snapshots', 'readonly', async (s) => {
      const results = await Promise.all(unique.map((k) => this.reqToPromise(s.snapshots.get(k))));
      for (const snap of results) {
        if (snap) out.set(snap.snapshotKey, snap);
      }
    });
    return out;
  }

  async saveSnapshot(snapshot: SetSnapshot): Promise<void> {
    await this.tx('snapshots', 'readwrite', (s) => s.snapshots.put(snapshot));
  }

  async listSnapshots(): Promise<SetSnapshot[]> {
    return this.tx<SetSnapshot[]>('snapshots', 'readonly', (s) => s.snapshots.getAll());
  }

  async listReview(): Promise<ReviewQueueItem[]> {
    return this.tx<ReviewQueueItem[]>('review', 'readonly', (s) => s.review.getAll());
  }

  async listDueReview(nowMs: number = Date.now()): Promise<ReviewQueueItem[]> {
    const range = typeof IDBKeyRange !== 'undefined' ? IDBKeyRange.upperBound(nowMs) : undefined;
    const due = await this.tx<ReviewQueueItem[]>('review', 'readonly', (s) => s.review.index('dueAt').getAll(range));
    return due.filter((r) => !r.archived).sort((a, b) => a.dueAt - b.dueAt);
  }

  async saveReviewItems(items: ReviewQueueItem[]): Promise<void> {
    if (items.length === 0) return;
    await this.tx('review', 'readwrite', async (s) => {
      await Promise.all(items.map((item) => this.reqToPromise(s.review.put(item))));
    });
  }

  async listBookmarks(): Promise<BookmarkRecord[]> {
    const list = await this.tx<BookmarkRecord[]>('bookmarks', 'readonly', (s) => s.bookmarks.getAll());
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }

  async hasBookmark(key: string): Promise<boolean> {
    const found = await this.tx<IDBValidKey | undefined>('bookmarks', 'readonly', (s) => s.bookmarks.getKey(key));
    return found !== undefined;
  }

  async saveBookmark(bm: BookmarkRecord): Promise<void> {
    await this.tx('bookmarks', 'readwrite', (s) => s.bookmarks.put(bm));
  }

  async deleteBookmark(key: string): Promise<void> {
    await this.tx('bookmarks', 'readwrite', (s) => s.bookmarks.delete(key));
  }

  async listManualLabs(): Promise<ManualLabCompletion[]> {
    return this.tx<ManualLabCompletion[]>('manualLabs', 'readonly', (s) => s.manualLabs.getAll());
  }

  async getManualLab(key: string): Promise<ManualLabCompletion | null> {
    const res = await this.tx<ManualLabCompletion | undefined>('manualLabs', 'readonly', (s) => s.manualLabs.get(key));
    return res ?? null;
  }

  async saveManualLab(rec: ManualLabCompletion): Promise<void> {
    await this.tx('manualLabs', 'readwrite', (s) => s.manualLabs.put(rec));
  }

  async listDownloads(): Promise<DownloadRecord[]> {
    return this.tx<DownloadRecord[]>('downloads', 'readonly', (s) => s.downloads.getAll());
  }

  async getDownload(slug: string): Promise<DownloadRecord | null> {
    const res = await this.tx<DownloadRecord | undefined>('downloads', 'readonly', (s) => s.downloads.get(slug));
    return res ?? null;
  }

  async saveDownload(rec: DownloadRecord): Promise<void> {
    await this.tx('downloads', 'readwrite', (s) => s.downloads.put(rec));
  }

  async deleteDownload(slug: string): Promise<void> {
    await this.tx('downloads', 'readwrite', (s) => s.downloads.delete(slug));
  }

  async clearScopes(
    scopes: ('attempts' | 'review' | 'bookmarks' | 'manualLabs' | 'downloads')[],
  ): Promise<{ reclaimedRecords: number }> {
    const storeList = new Set<(typeof STORES)[number]>();
    for (const s of scopes) {
      storeList.add(s);
      if (s === 'attempts') storeList.add('snapshots');
    }
    const targetStores = [...storeList];
    if (targetStores.length === 0) return { reclaimedRecords: 0 };

    let reclaimedRecords = 0;
    await this.tx(targetStores, 'readwrite', async (stores) => {
      for (const name of targetStores) {
        const count = await this.reqToPromise(stores[name].count());
        reclaimedRecords += count;
        await this.reqToPromise(stores[name].clear());
      }
    });
    return { reclaimedRecords };
  }

  subscribeUpdates(
    handler: (msg: { type: string; attemptId?: string; revision?: number; tabId?: string }) => void,
  ): () => void {
    const onChannel = (ev: MessageEvent) => {
      const data = ev.data as { type?: string; attemptId?: string; revision?: number; tabId?: string } | null;
      if (data && data.type && data.tabId !== this.tabId) {
        handler({ type: data.type, attemptId: data.attemptId, revision: data.revision, tabId: data.tabId });
      }
    };
    this.channel?.addEventListener('message', onChannel);
    return () => {
      this.channel?.removeEventListener('message', onChannel);
    };
  }

  broadcastUpdate(msg: { type: string; attemptId?: string; revision?: number }): void {
    try {
      this.channel?.postMessage({ ...msg, tabId: this.tabId });
    } catch {
      // ignore
    }
  }
}

let cachedStorePromise: Promise<PracticeStore> | null = null;

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof globalThis.indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }
    const req = globalThis.indexedDB.open(IDB_NAME, IDB_VERSION);
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('IndexedDB open timed out.'));
      }
    }, 4000);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('attempts')) {
        const s = db.createObjectStore('attempts', { keyPath: 'id' });
        s.createIndex('status', 'status', { unique: false });
        s.createIndex('setId', 'setId', { unique: false });
        s.createIndex('startedAt', 'startedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'snapshotKey' });
      }
      if (!db.objectStoreNames.contains('review')) {
        const s = db.createObjectStore('review', { keyPath: 'key' });
        s.createIndex('dueAt', 'dueAt', { unique: false });
        s.createIndex('setId', 'setId', { unique: false });
      }
      if (!db.objectStoreNames.contains('bookmarks')) {
        const s = db.createObjectStore('bookmarks', { keyPath: 'key' });
        s.createIndex('setId', 'setId', { unique: false });
      }
      if (!db.objectStoreNames.contains('manualLabs')) {
        const s = db.createObjectStore('manualLabs', { keyPath: 'key' });
        s.createIndex('setId', 'setId', { unique: false });
      }
      if (!db.objectStoreNames.contains('downloads')) {
        db.createObjectStore('downloads', { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    };

    req.onblocked = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error('IndexedDB upgrade blocked by another tab.'));
      }
    };
    req.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(req.error ?? new Error('Could not open IndexedDB.'));
      }
    };
    req.onsuccess = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(req.result);
      }
    };
  });
}

export async function getPracticeStore(): Promise<PracticeStore> {
  if (!cachedStorePromise) {
    cachedStorePromise = (async () => {
      try {
        const db = await openIdb();
        const store = new IdbPracticeStore(db);
        try {
          const persisted = await globalThis.navigator?.storage?.persisted?.();
          store.setPersistedGranted(typeof persisted === 'boolean' ? persisted : null);
        } catch {
          store.setPersistedGranted(null);
        }
        return store;
      } catch (err) {
        return new MemoryPracticeStore(
          `Local browser storage is unavailable (${(err as Error)?.message ?? 'private or restricted context'}). This session works in memory only and will not persist after reload.`,
        );
      }
    })();
  }
  return cachedStorePromise;
}

export function createMemoryPracticeStore(warning = 'Using in-memory storage.'): PracticeStore {
  return new MemoryPracticeStore(warning);
}

export function resetPracticeStoreCache(): void {
  cachedStorePromise = null;
}

export async function requestPersistentStorage(): Promise<{ supported: boolean; granted: boolean }> {
  try {
    if (typeof globalThis.navigator?.storage?.persist !== 'function') {
      return { supported: false, granted: false };
    }
    const granted = await globalThis.navigator.storage.persist();
    return { supported: true, granted };
  } catch {
    return { supported: false, granted: false };
  }
}

export async function estimateStorageUsage(): Promise<{ usageBytes: number | null; quotaBytes: number | null }> {
  try {
    if (typeof globalThis.navigator?.storage?.estimate !== 'function') {
      return { usageBytes: null, quotaBytes: null };
    }
    const est = await globalThis.navigator.storage.estimate();
    return { usageBytes: est.usage ?? null, quotaBytes: est.quota ?? null };
  } catch {
    return { usageBytes: null, quotaBytes: null };
  }
}
