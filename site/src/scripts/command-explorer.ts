import { registerRouteController } from '../lib/navigation/lifecycle';

function mountCommandsHub(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-command-hub]');
  if (!root) return;

  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-cmd-chip]')];
  const search = root.querySelector<HTMLInputElement>('[data-cmd-search]');
  const cards = [...root.querySelectorAll<HTMLElement>('[data-cmd-card]')];
  const countEl = root.querySelector<HTMLElement>('[data-cmd-count]');
  const emptyEl = root.querySelector<HTMLElement>('[data-cmd-empty]');
  let activeCat = 'all';

  const apply = () => {
    const q = (search?.value ?? '').trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const cat = card.dataset.cmdCategory ?? '';
      const hay = (card.dataset.cmdSearchText ?? '').toLowerCase();
      const okCat = activeCat === 'all' || cat === activeCat;
      const okQ = !q || hay.includes(q);
      const visible = okCat && okQ;
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    if (countEl) {
      countEl.textContent = `Showing ${shown} of ${cards.length} commands`;
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
  };

  for (const chip of chips) {
    chip.addEventListener(
      'click',
      () => {
        activeCat = chip.dataset.cmdChip ?? 'all';
        for (const c of chips) c.setAttribute('aria-pressed', String(c === chip));
        apply();
      },
      { signal },
    );
  }
  search?.addEventListener('input', apply, { signal });
}

function mountCommandInspector(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-command-inspector]');
  if (!root) return;

  const tokens = [...root.querySelectorAll<HTMLButtonElement>('[data-field-id]')];
  const notes = [...root.querySelectorAll<HTMLElement>('[data-field-note]')];
  const activeTitle = root.querySelector<HTMLElement>('[data-active-field-label]');
  const activeText = root.querySelector<HTMLElement>('[data-active-field-meaning]');

  const selectField = (id: string) => {
    for (const t of tokens) {
      const hit = t.dataset.fieldId === id;
      t.setAttribute('aria-pressed', String(hit));
      t.classList.toggle('is-active', hit);
    }
    for (const n of notes) {
      const hit = n.dataset.fieldNote === id;
      n.classList.toggle('is-highlighted', hit);
      if (hit && activeTitle && activeText) {
        activeTitle.textContent = n.dataset.fieldLabel ?? '';
        activeText.textContent = n.dataset.fieldMeaning ?? '';
      }
    }
  };

  for (const tok of tokens) {
    tok.addEventListener(
      'click',
      () => {
        if (tok.dataset.fieldId) selectField(tok.dataset.fieldId);
      },
      { signal },
    );
  }

  for (const copyBtn of root.querySelectorAll<HTMLButtonElement>('[data-copy-text]')) {
    copyBtn.addEventListener(
      'click',
      async () => {
        const raw = copyBtn.dataset.copyText ?? '';
        if (!raw || !navigator.clipboard) return;
        try {
          await navigator.clipboard.writeText(raw);
          const prev = copyBtn.textContent;
          copyBtn.textContent = 'Copied';
          setTimeout(() => {
            if (!signal.aborted) copyBtn.textContent = prev;
          }, 1500);
        } catch {
          // Clipboard write denied by browser policy; leave label unchanged.
        }
      },
      { signal },
    );
  }
}

if (typeof document !== 'undefined') {
  registerRouteController('command-explorer', ({ signal }) => {
    mountCommandsHub(signal);
    mountCommandInspector(signal);
  });
}
