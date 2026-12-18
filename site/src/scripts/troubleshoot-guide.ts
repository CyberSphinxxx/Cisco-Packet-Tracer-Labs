import { registerRouteController } from '../lib/navigation/lifecycle';

function mountTroubleshootHub(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-troubleshoot-hub]');
  if (!root) return;

  const input = root.querySelector<HTMLInputElement>('[data-ts-search]');
  const cards = [...root.querySelectorAll<HTMLElement>('[data-ts-card]')];
  const emptyEl = root.querySelector<HTMLElement>('[data-ts-empty]');

  input?.addEventListener(
    'input',
    () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      for (const card of cards) {
        const hay = (card.dataset.tsSearchText ?? '').toLowerCase();
        const visible = !q || hay.includes(q);
        card.hidden = !visible;
        if (visible) shown += 1;
      }
      if (emptyEl) emptyEl.hidden = shown > 0;
    },
    { signal },
  );
}

function mountTroubleshootChecklist(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-troubleshoot-checklist]');
  if (!root) return;

  const boxes = [...root.querySelectorAll<HTMLInputElement>('[data-ts-check]')];
  const label = root.querySelector<HTMLElement>('[data-ts-progress-label]');
  const fill = root.querySelector<HTMLElement>('[data-ts-progress-fill]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-ts-reset]');

  const update = () => {
    const total = boxes.length;
    const done = boxes.filter((b) => b.checked).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    if (label) label.textContent = `${done} / ${total} steps verified (${pct}%)`;
    if (fill) fill.style.width = `${pct}%`;
  };

  for (const b of boxes) b.addEventListener('change', update, { signal });
  resetBtn?.addEventListener(
    'click',
    () => {
      for (const b of boxes) b.checked = false;
      update();
    },
    { signal },
  );
  update();
}

if (typeof document !== 'undefined') {
  registerRouteController('troubleshoot-guide', ({ signal }) => {
    mountTroubleshootHub(signal);
    mountTroubleshootChecklist(signal);
  });
}
