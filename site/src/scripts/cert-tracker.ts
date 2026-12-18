import { registerRouteController } from '../lib/navigation/lifecycle';

const STORAGE_KEY = 'ptl-cert-tracker:v1';

type TrackerStore = Record<string, Record<string, boolean>>;

function loadStore(): TrackerStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as TrackerStore) : {};
  } catch {
    return {};
  }
}

function saveStore(store: TrackerStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage full or disabled; UI still updates in memory for this visit.
  }
}

function mountCertTracker(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-cert-tracker]');
  if (!root) return;

  const trackSlug = root.dataset.certSlug ?? '';
  if (!trackSlug) return;

  const boxes = [...root.querySelectorAll<HTMLInputElement>('[data-cert-obj]')];
  const overallLabel = root.querySelector<HTMLElement>('[data-cert-overall-label]');
  const overallFill = root.querySelector<HTMLElement>('[data-cert-overall-fill]');
  const domainLabels = [...root.querySelectorAll<HTMLElement>('[data-domain-progress]')];
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-cert-reset]');
  const printBtn = root.querySelector<HTMLButtonElement>('[data-cert-print]');
  const exportBtn = root.querySelector<HTMLButtonElement>('[data-cert-export]');
  const importInput = root.querySelector<HTMLInputElement>('[data-cert-import]');
  const statusMsg = root.querySelector<HTMLElement>('[data-cert-msg]');

  let store = loadStore();
  const trackState: Record<string, boolean> = { ...(store[trackSlug] ?? {}) };

  for (const box of boxes) {
    const id = box.dataset.certObj ?? '';
    if (id && trackState[id]) box.checked = true;
  }

  const refresh = () => {
    const total = boxes.length;
    const done = boxes.filter((b) => b.checked).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    if (overallLabel) overallLabel.textContent = `${done} / ${total} objectives checked (${pct}%)`;
    if (overallFill) overallFill.style.width = `${pct}%`;

    for (const dl of domainLabels) {
      const domId = dl.dataset.domainProgress ?? '';
      const domBoxes = boxes.filter((b) => b.dataset.certDomain === domId);
      const domDone = domBoxes.filter((b) => b.checked).length;
      dl.textContent = `${domDone} / ${domBoxes.length}`;
    }
  };

  for (const box of boxes) {
    box.addEventListener(
      'change',
      () => {
        const id = box.dataset.certObj ?? '';
        if (!id) return;
        trackState[id] = box.checked;
        store = loadStore();
        store[trackSlug] = trackState;
        saveStore(store);
        refresh();
      },
      { signal },
    );
  }

  resetBtn?.addEventListener(
    'click',
    () => {
      for (const box of boxes) {
        box.checked = false;
        const id = box.dataset.certObj ?? '';
        if (id) delete trackState[id];
      }
      store = loadStore();
      delete store[trackSlug];
      saveStore(store);
      refresh();
      if (statusMsg) statusMsg.textContent = 'Tracker cleared locally.';
    },
    { signal },
  );

  printBtn?.addEventListener(
    'click',
    () => {
      window.print();
    },
    { signal },
  );

  exportBtn?.addEventListener(
    'click',
    () => {
      const payload = JSON.stringify({ track: trackSlug, objectives: trackState }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `netwaypoint-${trackSlug}-tracker.json`;
      a.click();
      URL.revokeObjectURL(href);
      if (statusMsg) statusMsg.textContent = 'Exported JSON progress.';
    },
    { signal },
  );

  importInput?.addEventListener(
    'change',
    async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as { objectives?: Record<string, boolean> };
        if (!parsed.objectives || typeof parsed.objectives !== 'object') {
          if (statusMsg) statusMsg.textContent = 'Invalid JSON tracker file.';
          return;
        }
        for (const box of boxes) {
          const id = box.dataset.certObj ?? '';
          const val = Boolean(parsed.objectives[id]);
          box.checked = val;
          trackState[id] = val;
        }
        store = loadStore();
        store[trackSlug] = trackState;
        saveStore(store);
        refresh();
        if (statusMsg) statusMsg.textContent = 'Imported tracker progress.';
      } catch {
        if (statusMsg) statusMsg.textContent = 'Could not read JSON file.';
      } finally {
        importInput.value = '';
      }
    },
    { signal },
  );

  refresh();
}

if (typeof document !== 'undefined') {
  registerRouteController('cert-tracker', ({ signal }) => {
    mountCertTracker(signal);
  });
}
