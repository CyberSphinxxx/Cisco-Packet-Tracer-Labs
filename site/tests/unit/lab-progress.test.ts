import { describe, expect, it } from 'vitest';
import {
  LAB_PROGRESS_STORAGE_KEY,
  countCompletedLabs,
  exportLabProgressJson,
  getLabEntry,
  importLabProgressJson,
  loadLabProgress,
  setLabStatus,
  toggleLabCheck,
} from '../../src/lib/lab-progress';

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('privacy-first lab progress tracker', () => {
  it('stores and retrieves lab statuses in ptl-labs:progress:v1 without altering unknown keys', () => {
    const storage = makeMemoryStorage();
    storage.setItem('ptl-theme', 'dark');

    setLabStatus('PTL-0001', 'in_progress', storage, '2026-12-17T00:00:00Z');
    setLabStatus('PTL-0002', 'completed', storage, '2026-12-17T00:01:00Z');

    const loaded = loadLabProgress(storage);
    expect(storage.getItem('ptl-theme')).toBe('dark');
    expect(storage.getItem(LAB_PROGRESS_STORAGE_KEY)).toBeTruthy();
    expect(getLabEntry(loaded, 'PTL-0001').status).toBe('in_progress');
    expect(getLabEntry(loaded, 'PTL-0002').status).toBe('completed');
    expect(getLabEntry(loaded, 'PTL-0003').status).toBe('not_started');
  });

  it('auto-promotes not_started lab to in_progress on first verification check and computes path stats', () => {
    const storage = makeMemoryStorage();
    toggleLabCheck('PTL-0010', 'obj-0', true, storage);
    setLabStatus('PTL-0011', 'completed', storage);

    const store = loadLabProgress(storage);
    expect(getLabEntry(store, 'PTL-0010').status).toBe('in_progress');
    expect(getLabEntry(store, 'PTL-0010').checks['obj-0']).toBe(true);

    const summary = countCompletedLabs(store, ['PTL-0010', 'PTL-0011', 'PTL-0012']);
    expect(summary).toEqual({ completed: 1, inProgress: 1, total: 3, percent: 33 });
  });

  it('recovers cleanly from corrupt JSON and round-trips export/import', () => {
    const storage = makeMemoryStorage();
    storage.setItem(LAB_PROGRESS_STORAGE_KEY, '{corrupt json');
    expect(loadLabProgress(storage).labs).toEqual({});

    setLabStatus('PTL-0055', 'completed', storage, '2026-12-17T01:00:00Z');
    const json = exportLabProgressJson(storage);

    const storage2 = makeMemoryStorage();
    const res = importLabProgressJson(json, storage2);
    expect(res.ok).toBe(true);
    expect(getLabEntry(loadLabProgress(storage2), 'PTL-0055').status).toBe('completed');
    expect(importLabProgressJson('{"version":99,"labs":{}}', storage2).ok).toBe(false);
  });
});
