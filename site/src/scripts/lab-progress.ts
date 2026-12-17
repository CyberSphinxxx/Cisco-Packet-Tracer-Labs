import {
  countCompletedLabs,
  getLabEntry,
  loadLabProgress,
  setLabStatus,
  toggleLabCheck,
  type LabStatus,
} from '../lib/lab-progress';

const STATUS_LABELS: Record<LabStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

function syncLabUi(labId: string): void {
  const store = loadLabProgress();
  const entry = getLabEntry(store, labId);

  const bar = document.querySelector<HTMLElement>(`[data-lab-progress-bar="${labId}"]`);
  if (bar) {
    for (const btn of bar.querySelectorAll<HTMLButtonElement>('[data-lab-status]')) {
      const target = btn.dataset.labStatus as LabStatus;
      const active = entry.status === target;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    }
    const statusLabel = bar.querySelector<HTMLElement>('[data-lab-status-text]');
    if (statusLabel) statusLabel.textContent = STATUS_LABELS[entry.status];
  }

  const checklist = document.querySelector<HTMLElement>(`[data-lab-checklist="${labId}"]`);
  if (checklist) {
    const inputs = checklist.querySelectorAll<HTMLInputElement>('[data-lab-check-item]');
    let checkedCount = 0;
    for (const cb of inputs) {
      const key = cb.dataset.labCheckItem ?? '';
      const isChecked = Boolean(entry.checks[key]);
      cb.checked = isChecked;
      if (isChecked) checkedCount++;
    }
    const summary = checklist.querySelector<HTMLElement>('[data-lab-check-count]');
    if (summary) summary.textContent = `${checkedCount} / ${inputs.length} verified`;
  }
}

function initLabProgressBar(): void {
  const bar = document.querySelector<HTMLElement>('[data-lab-progress-bar]');
  if (!bar) return;
  const labId = bar.dataset.labProgressBar;
  if (!labId) return;

  if (bar.dataset.bound !== '1') {
    bar.dataset.bound = '1';
    for (const btn of bar.querySelectorAll<HTMLButtonElement>('[data-lab-status]')) {
      btn.addEventListener('click', () => {
        const nextStatus = btn.dataset.labStatus as LabStatus | undefined;
        if (!nextStatus) return;
        setLabStatus(labId, nextStatus);
        syncLabUi(labId);
      });
    }
    const printBtn = bar.querySelector<HTMLButtonElement>('[data-print-worksheet]');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        window.print();
      });
    }
  }

  const checklist = document.querySelector<HTMLElement>(`[data-lab-checklist="${labId}"]`);
  if (checklist && checklist.dataset.bound !== '1') {
    checklist.dataset.bound = '1';
    for (const cb of checklist.querySelectorAll<HTMLInputElement>('[data-lab-check-item]')) {
      cb.addEventListener('change', () => {
        const key = cb.dataset.labCheckItem ?? '';
        toggleLabCheck(labId, key, cb.checked);
        syncLabUi(labId);
      });
    }
  }

  syncLabUi(labId);
}

function initPathProgress(): void {
  const box = document.querySelector<HTMLElement>('[data-path-progress]');
  if (!box) return;
  const rawIds = box.dataset.pathLabIds ?? '';
  const labIds = rawIds
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (labIds.length === 0) return;

  const store = loadLabProgress();
  const stats = countCompletedLabs(store, labIds);

  const labelEl = box.querySelector<HTMLElement>('[data-path-progress-label]');
  if (labelEl) {
    labelEl.textContent = `${stats.completed} / ${stats.total} labs completed (${stats.percent}%)`;
  }
  const fillEl = box.querySelector<HTMLElement>('[data-path-progress-fill]');
  if (fillEl) {
    fillEl.style.width = `${stats.percent}%`;
  }

  for (const badge of document.querySelectorAll<HTMLElement>('[data-step-lab-id]')) {
    const id = badge.dataset.stepLabId ?? '';
    const entry = getLabEntry(store, id);
    if (entry.status === 'completed') {
      badge.textContent = 'Done';
      badge.hidden = false;
      badge.className = 'status-badge status-ok step-progress-pill';
    } else if (entry.status === 'in_progress') {
      badge.textContent = 'In progress';
      badge.hidden = false;
      badge.className = 'status-badge status-warn step-progress-pill';
    } else {
      badge.hidden = true;
    }
  }
}

export function initStudyUx(): void {
  initLabProgressBar();
  initPathProgress();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStudyUx);
  } else {
    initStudyUx();
  }
  document.addEventListener('astro:page-load', initStudyUx);
}
