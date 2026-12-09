/**
 * Client filter & search controller for /tools/ hub.
 */
import { registerRouteController } from '../../lib/navigation/lifecycle';

export function initToolsHub(): () => void {
  const root = document.querySelector<HTMLElement>('[data-tools-hub]');
  if (!root) return () => {};
  const abort = new AbortController();
  const { signal } = abort;

  const input = root.querySelector<HTMLInputElement>('[data-tools-search]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-tools-reset]');
  const emptyResetBtn = root.querySelector<HTMLButtonElement>('[data-tools-empty-reset]');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-tools-chip]')];
  const featured = root.querySelector<HTMLElement>('[data-tools-featured]');
  const groups = [...root.querySelectorAll<HTMLElement>('[data-tools-group]')];
  const cards = [...root.querySelectorAll<HTMLElement>('[data-tools-group] [data-tool-card]')];
  const status = root.querySelector<HTMLElement>('[data-tools-status]');
  const empty = root.querySelector<HTMLElement>('[data-tools-empty]');

  const totalCount = cards.length;
  let activeCat = new URLSearchParams(location.search).get('category') || 'all';
  if (!chips.some((c) => c.dataset.toolsChip === activeCat)) activeCat = 'all';

  const apply = () => {
    const raw = (input?.value ?? '').trim().toLowerCase();
    const words = raw.split(/\s+/).filter(Boolean);
    const filtering = activeCat !== 'all' || words.length > 0;

    if (featured) featured.hidden = filtering;
    if (resetBtn) resetBtn.hidden = !filtering;

    for (const chip of chips) {
      chip.setAttribute('aria-pressed', String(chip.dataset.toolsChip === activeCat));
    }

    let visibleCount = 0;
    for (const card of cards) {
      const cat = card.dataset.toolCategory ?? '';
      const terms = card.dataset.toolTerms ?? '';
      const matchCat = activeCat === 'all' || cat === activeCat;
      const matchQuery = words.every((w) => terms.includes(w));
      const show = matchCat && matchQuery;
      card.hidden = !show;
      if (show) visibleCount++;
    }

    for (const group of groups) {
      const groupVisible = group.querySelectorAll('[data-tool-card]:not([hidden])').length > 0;
      group.hidden = !groupVisible;
    }

    if (empty) empty.hidden = visibleCount > 0;
    if (status) {
      if (!filtering) {
        status.textContent = `Showing all ${totalCount} networking tools`;
      } else if (visibleCount === 0) {
        status.textContent = '0 tools match your current filter';
      } else {
        status.textContent = `Showing ${visibleCount} of ${totalCount} tools`;
      }
    }
  };

  const resetAll = () => {
    activeCat = 'all';
    if (input) input.value = '';
    const url = new URL(location.href);
    url.searchParams.delete('category');
    history.replaceState(null, '', url.pathname);
    apply();
    input?.focus();
  };

  for (const chip of chips) {
    chip.addEventListener(
      'click',
      () => {
        activeCat = chip.dataset.toolsChip ?? 'all';
        const url = new URL(location.href);
        if (activeCat === 'all') url.searchParams.delete('category');
        else url.searchParams.set('category', activeCat);
        history.replaceState(null, '', url.pathname + url.search);
        apply();
      },
      { signal },
    );
  }

  input?.addEventListener('input', apply, { signal });
  resetBtn?.addEventListener('click', resetAll, { signal });
  emptyResetBtn?.addEventListener('click', resetAll, { signal });

  apply();
  return () => abort.abort();
}

registerRouteController('tools-hub', () => initToolsHub());
