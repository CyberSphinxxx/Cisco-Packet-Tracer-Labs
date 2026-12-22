import { registerRouteController } from '../../lib/navigation/lifecycle';
import { catalogEntry, toolScore, toolWords } from '../../lib/tools/catalog';

export function initToolsHub(): () => void {
  const root = document.querySelector<HTMLElement>('[data-tools-hub]');
  if (!root) return () => {};
  const abort = new AbortController();
  const { signal } = abort;
  const input = root.querySelector<HTMLInputElement>('[data-tools-search]')!;
  const topic = root.querySelector<HTMLSelectElement>('[data-tools-topic]')!;
  const type = root.querySelector<HTMLSelectElement>('[data-tools-type]')!;
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-tools-chip]')];
  const reset = root.querySelector<HTMLButtonElement>('[data-tools-reset]')!;
  const broaden = root.querySelector<HTMLButtonElement>('[data-tools-broaden]')!;
  const featured = root.querySelector<HTMLElement>('[data-tools-featured]');
  const status = root.querySelector<HTMLElement>('[data-tools-status]')!;
  const empty = root.querySelector<HTMLElement>('[data-tools-empty]')!;
  const end = root.querySelector<HTMLElement>('[data-tools-end]')!;
  const results = root.querySelector<HTMLElement>('[data-tools-results]')!;
  // Retain the original order for ties and for clearing a search. Reorder the
  // actual links so reading order, tab order and visual order stay identical.
  const groups = [...results.querySelectorAll<HTMLElement>('[data-tools-group]')].map((node) => {
    const grid = node.querySelector<HTMLElement>('.tools-grid')!;
    const cards = [...grid.querySelectorAll<HTMLAnchorElement>('[data-tool-card]')].map((link) => ({
      link,
      entry: catalogEntry(link.dataset.toolId!, link.querySelector('h3')!.textContent!, link.dataset.toolTerms!),
      score: 0,
    }));
    return { node, grid, cards, id: node.dataset.toolsGroup!, score: 0 };
  });
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0);

  function order(parent: HTMLElement, children: HTMLElement[]) {
    children.forEach((child, i) => {
      if (parent.children[i] !== child) parent.insertBefore(child, parent.children[i] ?? null);
    });
  }

  function apply() {
    const query = toolWords(input.value);
    const filtering = topic.value !== 'all' || type.value !== 'all' || !!input.value.trim();
    if (featured) featured.hidden = filtering;
    reset.hidden = !filtering;
    const counts = new Map<string, number>();
    let matches = 0;
    let available = 0;
    let shown = 0;
    for (const group of groups) {
      let count = 0;
      group.score = 0;
      const inTopic = topic.value === 'all' || topic.value === group.id;
      for (const card of group.cards) {
        const score = toolScore(card.entry, query);
        if (score) matches++;
        card.score = type.value === 'all' || type.value === card.link.dataset.toolMode ? score : 0;
        if (card.score) count++;
        card.link.hidden = !inTopic || !card.score;
        group.score = Math.max(group.score, card.score);
      }
      counts.set(group.id, count);
      available += count;
      group.node.hidden = !inTopic || count === 0;
      if (inTopic) shown += count;
      order(
        group.grid,
        [...group.cards].sort((a, b) => b.score - a.score).map((c) => c.link),
      );
    }
    order(
      results,
      [...groups].sort((a, b) => b.score - a.score).map((g) => g.node),
    );
    counts.set('all', available);
    for (const chip of chips) {
      chip.setAttribute('aria-pressed', String(chip.dataset.toolsChip === topic.value));
      chip.querySelector('.tools-chip-count')!.textContent = String(counts.get(chip.dataset.toolsChip!));
    }
    empty.hidden = shown > 0;
    end.hidden = shown < 4;
    broaden.hidden = !query.length || !matches || shown > 0;
    broaden.textContent = `Show ${matches} ${matches === 1 ? 'match' : 'matches'} across all tools`;
    status.classList.toggle('sr-only', !filtering);
    status.textContent = filtering ? `Showing ${shown} of ${total} tools` : `Showing all ${total} networking tools`;
  }

  function save() {
    const url = new URL(location.href);
    for (const [key, value] of [
      ['category', topic.value],
      ['type', type.value],
      ['q', input.value.trim()],
    ]) {
      if (!value || (key !== 'q' && value === 'all')) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    // A category anchor can otherwise scroll to an unrelated section on Back.
    if (url.hash.startsWith('#cat-') || url.hash === '#tool-directory') url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    for (const [key, select] of [
      ['category', topic],
      ['type', type],
    ] as const) {
      select.value = params.get(key) ?? 'all';
      if (select.selectedIndex < 0) select.value = 'all';
    }
    input.value = (params.get('q') ?? '').slice(0, input.maxLength);
    apply();
  }

  function update() {
    apply();
    save();
  }

  function clearFilters(keepQuery = false) {
    if (!keepQuery) input.value = '';
    type.value = topic.value = 'all';
    update();
    input.focus();
  }

  for (const chip of chips) {
    chip.addEventListener(
      'click',
      () => {
        topic.value = chip.dataset.toolsChip!;
        update();
      },
      { signal },
    );
  }
  for (const select of [topic, type]) select.addEventListener('change', update, { signal });
  input.addEventListener('input', update, { signal });
  input.addEventListener(
    'keydown',
    (event) => {
      if (event.isComposing) return;
      if (event.key === 'Escape' && input.value) {
        event.preventDefault();
        input.value = '';
        update();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const first = results.querySelector<HTMLAnchorElement>('[data-tool-card]:not([hidden])');
        (first ?? (broaden.hidden ? reset : broaden)).focus();
      }
    },
    { signal },
  );
  reset.addEventListener('click', () => clearFilters(), { signal });
  root.querySelector('[data-tools-empty-reset]')!.addEventListener('click', () => clearFilters(), { signal });
  broaden.addEventListener('click', () => clearFilters(true), { signal });
  window.addEventListener('popstate', restore, { signal });
  window.addEventListener('pageshow', restore, { signal });
  restore();
  return () => abort.abort();
}

registerRouteController('tools-hub', () => initToolsHub());
