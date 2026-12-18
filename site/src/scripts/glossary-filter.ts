import { registerRouteController } from '../lib/navigation/lifecycle';

function mountGlossaryFilter(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-glossary-page]');
  if (!root) return;

  const search = root.querySelector<HTMLInputElement>('[data-glossary-search]');
  const items = [...root.querySelectorAll<HTMLElement>('[data-glossary-item]')];
  const emptyEl = root.querySelector<HTMLElement>('[data-glossary-empty]');
  const countEl = root.querySelector<HTMLElement>('[data-glossary-count]');

  search?.addEventListener(
    'input',
    () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      for (const el of items) {
        const hay = (el.dataset.glossaryText ?? '').toLowerCase();
        const visible = !q || hay.includes(q);
        el.hidden = !visible;
        if (visible) shown += 1;
      }
      if (countEl) countEl.textContent = `Showing ${shown} of ${items.length} terms`;
      if (emptyEl) emptyEl.hidden = shown > 0;
    },
    { signal },
  );
}

if (typeof document !== 'undefined') {
  registerRouteController('glossary-filter', ({ signal }) => {
    mountGlossaryFilter(signal);
  });
}
