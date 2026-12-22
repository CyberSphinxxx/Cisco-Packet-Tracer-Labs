import type { Project } from '../../lib/sandbox/model';

interface Draft<T> {
  project: T;
  revision: number;
}

// A single-writer transaction compares the last observed revision, including
// after a reset. Stale tabs can still export a native file but cannot overwrite.
export class DraftStore<T = Project> {
  private revision = 0;
  private constructor(
    private db: IDBDatabase,
    private key: string,
  ) {}

  static async open<T = Project>(key: string) {
    const req = indexedDB.open('netwaypoint-sandbox', 1);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      req.onupgradeneeded = () => req.result.createObjectStore('drafts');
      req.onsuccess = () => resolve(req.result);
      req.onerror = req.onblocked = () => reject(new Error('Unable to open browser storage.'));
    });
    db.onversionchange = () => db.close();
    return new DraftStore<T>(db, key);
  }

  async read() {
    const req = this.db.transaction('drafts').objectStore('drafts').get(this.key);
    const draft = await new Promise<Draft<T> | undefined>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    this.revision = draft?.revision ?? 0;
    return draft?.project;
  }

  async save(project: T | null) {
    const tx = this.db.transaction('drafts', 'readwrite');
    const store = tx.objectStore('drafts');
    const request = store.get(this.key);
    return new Promise<void>((resolve, reject) => {
      request.onsuccess = () => {
        if ((request.result?.revision ?? 0) !== this.revision) {
          tx.abort();
          reject(new Error('Another tab saved this project. Download a copy before reloading.'));
          return;
        }
        store.put({ project, revision: this.revision + 1 }, this.key);
      };
      tx.oncomplete = () => {
        this.revision++;
        resolve();
      };
      tx.onabort = () => reject(new Error('Local save failed. Use Save copy to keep your work.'));
    });
  }
}
