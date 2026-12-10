import { registerRouteController, type ControllerContext } from '../../lib/navigation/lifecycle';
import { createAttempt, buildVirtualReviewSet } from '../../lib/practice/attempt';
import { latestAttemptBySet } from '../../lib/practice/analytics';
import { getPracticeStore, loadPrefs } from '../../lib/practice/storage';
import type { PublicSetPayload, SetSnapshot } from '../../lib/practice/types';
import { appUrl, createStatusIcon, el, formatShortDate, newAttemptId, newSeed } from './ui-shared';

async function initHub(ctx: ControllerContext) {
  const root = document.querySelector<HTMLElement>('[data-practice-hub]');
  if (!root) return;
  const { signal, isCurrent } = ctx;

  // Filter controls
  const qInput = root.querySelector<HTMLInputElement>('[data-prac-q]');
  const trackSel = root.querySelector<HTMLSelectElement>('[data-prac-track]');
  const bpSel = root.querySelector<HTMLSelectElement>('[data-prac-blueprint]');
  const diffSel = root.querySelector<HTMLSelectElement>('[data-prac-difficulty]');
  const durSel = root.querySelector<HTMLSelectElement>('[data-prac-duration]');
  const statusEl = root.querySelector<HTMLElement>('[data-prac-status]');
  const emptyBox = root.querySelector<HTMLElement>('[data-prac-empty]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-prac-reset]');
  const emptyResetBtn = root.querySelector<HTMLButtonElement>('[data-prac-empty-reset]');
  const cards = [...root.querySelectorAll<HTMLElement>('[data-set-card]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-catalog-group]')];

  const applyFilters = () => {
    const q = (qInput?.value ?? '').trim().toLowerCase();
    const tr = trackSel?.value ?? 'all';
    const bp = bpSel?.value ?? 'all';
    const diff = diffSel?.value ?? 'all';
    const dur = durSel?.value ?? 'all';
    const hasFilter = q !== '' || tr !== 'all' || bp !== 'all' || diff !== 'all' || dur !== 'all';

    let visible = 0;
    for (const card of cards) {
      const searchText = card.dataset.searchText ?? card.dataset.title ?? '';
      const cTrack = card.dataset.track ?? '';
      const cBp = card.dataset.blueprint ?? 'none';
      const cDiff = card.dataset.difficulty ?? '';
      const cMin = Number(card.dataset.minutes ?? '0');

      const okQ = !q || searchText.includes(q) || (card.textContent ?? '').toLowerCase().includes(q);
      const okTr = tr === 'all' || cTrack === tr;
      const okBp = bp === 'all' || cBp === bp;
      const okDiff = diff === 'all' || cDiff === diff;
      const okDur =
        dur === 'all' ||
        (dur === 'short' && cMin <= 25) ||
        (dur === 'medium' && cMin > 25 && cMin <= 45) ||
        (dur === 'long' && cMin > 45);

      const show = okQ && okTr && okBp && okDiff && okDur;
      card.hidden = !show;
      if (show) visible++;
    }

    for (const group of groups) {
      const groupCards = [...group.querySelectorAll<HTMLElement>('[data-set-card]')];
      const groupVisible = groupCards.filter((c) => !c.hidden).length;
      group.hidden = groupVisible === 0;
      const countEl = group.querySelector<HTMLElement>('[data-group-count]');
      if (countEl) {
        countEl.textContent = `${groupVisible} ${groupVisible === 1 ? 'set' : 'sets'}`;
      }
    }

    if (statusEl) {
      statusEl.textContent =
        cards.length === 0
          ? 'No published sets yet.'
          : hasFilter
            ? `Showing ${visible} of ${cards.length} published sets`
            : `Showing all ${cards.length} published sets`;
    }
    if (emptyBox) emptyBox.hidden = visible > 0 || cards.length === 0;
    if (resetBtn) resetBtn.hidden = !hasFilter;
  };

  const resetFilters = () => {
    if (qInput) qInput.value = '';
    if (trackSel) trackSel.value = 'all';
    if (bpSel) bpSel.value = 'all';
    if (diffSel) diffSel.value = 'all';
    if (durSel) durSel.value = 'all';
    applyFilters();
  };

  qInput?.addEventListener('input', applyFilters, { signal });
  trackSel?.addEventListener('change', applyFilters, { signal });
  bpSel?.addEventListener('change', applyFilters, { signal });
  diffSel?.addEventListener('change', applyFilters, { signal });
  durSel?.addEventListener('change', applyFilters, { signal });
  resetBtn?.addEventListener('click', resetFilters, { signal });
  emptyResetBtn?.addEventListener('click', resetFilters, { signal });
  applyFilters();

  // Local hydration: resume banner, daily review, set badges (targeted indexed reads, zero eager snapshots)
  const store = await getPracticeStore();
  if (!isCurrent()) return;
  const [attempts, due] = await Promise.all([
    store.listAttempts(),
    store.listDueReview(Date.now()),
  ]);
  if (!isCurrent()) return;

  const activeAttempt = attempts.find((a) => a.status === 'active');
  const resumeMount = root.querySelector<HTMLElement>('[data-hub-resume]');
  const starterMount = root.querySelector<HTMLElement>('[data-hub-starter]');
  if (resumeMount && activeAttempt) {
    resumeMount.replaceChildren();
    const info = el('div');
    info.append(
      el('span', 'tag tag-orange', 'In progress'),
      el('h2', undefined, `Resume: ${activeAttempt.setTitle}`),
    );
    const h2 = info.querySelector('h2')!;
    h2.style.fontSize = 'var(--fs-md)';
    h2.style.marginTop = '0.35rem';
    const meta = el(
      'p',
      undefined,
      `Question ${activeAttempt.cursor + 1} of ${activeAttempt.questionOrder.length} · Last saved ${formatShortDate(activeAttempt.lastSavedAt)}`,
    );
    meta.style.margin = '0.25rem 0 0';
    meta.style.fontSize = 'var(--fs-sm)';
    meta.style.color = 'var(--ink-2)';
    info.append(meta);

    const actions = el('div');
    actions.style.display = 'flex';
    actions.style.gap = 'var(--sp-2)';
    const resumeLink = el('a', 'btn btn-primary', 'Resume session');
    resumeLink.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(activeAttempt.id)}`);
    actions.append(resumeLink);

    resumeMount.append(info, actions);
    resumeMount.hidden = false;
    if (starterMount) starterMount.hidden = true;
  }

  // Daily due review (up to 5 items; snapshots loaded lazily only when clicked)
  const dueMount = root.querySelector<HTMLElement>('[data-hub-daily-review]');
  if (dueMount && due.length > 0) {
    const picked = due.slice(0, 5);
    dueMount.replaceChildren();
    const left = el('div');
    left.append(el('span', 'tag tag-blue', 'Daily review'));
    const h = el('h2', undefined, `${due.length} due ${due.length === 1 ? 'item' : 'items'} ready for spaced review`);
    h.style.fontSize = 'var(--fs-md)';
    h.style.marginTop = '0.35rem';
    left.append(h);

    const btn = el('button', 'btn btn-primary prac-btn-sm', `Practice ${picked.length} due`);
    btn.type = 'button';
    btn.addEventListener('click', async () => {
      const neededKeys = [
        ...new Set(
          attempts
            .filter((a) => picked.some((r) => r.setId === a.setId && r.setVersion === a.setVersion))
            .map((a) => a.snapshotKey),
        ),
      ];
      const loadedSnaps = await store.getSnapshotsByKeys(neededKeys);
      const snapBySetVer = new Map<string, SetSnapshot>();
      for (const s of loadedSnaps.values()) {
        snapBySetVer.set(`${s.setId}@v${s.setVersion}`, s);
      }
      const entries: { sourceSet: PublicSetPayload; item: PublicSetPayload['items'][number] }[] = [];
      for (const r of picked) {
        let snap = snapBySetVer.get(`${r.setId}@v${r.setVersion}`);
        if (!snap) {
          try {
            const resp = await fetch(appUrl(`/practice/data/${encodeURIComponent(r.setSlug)}.json`));
            if (resp.ok) {
              const payload = (await resp.json()) as PublicSetPayload;
              snap = {
                snapshotKey: `${payload.id}@${payload.setVersion}:${payload.contentHash}`,
                setId: payload.id,
                setVersion: payload.setVersion,
                contentHash: payload.contentHash,
                savedAt: Date.now(),
                set: payload,
              };
              await store.saveSnapshot(snap);
            }
          } catch {
            // skip unreachable
          }
        }
        const item = snap?.set.items.find((i) => i.id === r.itemId);
        if (snap && item) {
          entries.push({ sourceSet: snap.set as PublicSetPayload, item });
        }
      }
      if (entries.length === 0) return;
      const { set, refs } = buildVirtualReviewSet(
        'Quick daily review',
        'Due items assembled locally from your completed sets.',
        entries,
        'daily-review',
      );
      const hash = `virtual-${Date.now()}`;
      const prefs = loadPrefs();
      const attempt = createAttempt(set, hash, {
        id: newAttemptId(),
        mode: 'review',
        seed: newSeed(),
        shuffleQuestions: false,
        shuffleOptions: true,
        virtualSourceRefs: refs,
        accommodatedMultiplier: prefs.accommodatedMultiplier,
      });
      await store.saveSnapshot({
        snapshotKey: attempt.snapshotKey,
        setId: set.id,
        setVersion: set.setVersion,
        contentHash: hash,
        savedAt: Date.now(),
        set,
      });
      await store.saveAttempt(attempt, true);
      location.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(attempt.id)}`);
    });

    dueMount.append(left, btn);
    dueMount.hidden = false;
  }

  // Hydrate set status badges from local attempts
  const latest = latestAttemptBySet(attempts);
  const targetPct = loadPrefs().targetPercent;
  for (const badge of root.querySelectorAll<HTMLElement>('[data-set-local-status]')) {
    const sid = badge.dataset.setLocalStatus ?? '';
    const att = latest.get(sid);
    if (!att) continue;
    const card = badge.closest<HTMLElement>('[data-set-card]');
    const actionLink = card?.querySelector<HTMLAnchorElement>('[data-set-action]');
    badge.replaceChildren();
    if (att.status === 'active') {
      badge.className = 'status-badge status-warn';
      badge.append(createStatusIcon('partial'), el('span', undefined, 'In progress'));
      badge.hidden = false;
      if (actionLink) {
        actionLink.textContent = 'Resume assessment →';
        actionLink.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(att.id)}`);
        actionLink.setAttribute('data-no-prerender', '');
      }
    } else if (att.summary) {
      const metTarget = att.summary.percent >= targetPct;
      badge.className = metTarget ? 'status-badge status-ok' : 'status-badge status-info';
      badge.append(
        createStatusIcon(metTarget ? 'check' : 'minus'),
        el('span', undefined, `Last: ${att.summary.percent}%`),
      );
      badge.hidden = false;
    }
  }
}

if (typeof document !== 'undefined') {
  registerRouteController('practice-hub', (ctx) => {
    void initHub(ctx);
  });
}
