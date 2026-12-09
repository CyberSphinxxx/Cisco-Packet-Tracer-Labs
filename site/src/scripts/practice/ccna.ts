import { registerRouteController, type ControllerContext } from '../../lib/navigation/lifecycle';
import { computeBlueprintDomainMastery, isFinalizedAttempt, latestAttemptBySet } from '../../lib/practice/analytics';
import { getPracticeStore, loadPrefs, savePrefs } from '../../lib/practice/storage';
import type { QuizBlueprintId } from '../../lib/practice/types';
import { el } from './ui-shared';

async function initCcnaPage(ctx: ControllerContext) {
  const root = document.querySelector<HTMLElement>('[data-ccna-page]');
  if (!root) return;
  const { signal, isCurrent } = ctx;

  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-bp-tab]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-bp-panel]')];
  const prefs = loadPrefs();

  const selectBlueprint = (bp: QuizBlueprintId, persistPref = false) => {
    for (const tab of tabs) {
      const active = tab.dataset.bpTab === bp;
      tab.setAttribute('aria-selected', String(active));
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.bpPanel !== bp;
    }
    if (persistPref) {
      savePrefs({ ...prefs, preferredBlueprint: bp });
    }
  };

  for (const tab of tabs) {
    tab.addEventListener(
      'click',
      () => {
        const bp = tab.dataset.bpTab as QuizBlueprintId;
        selectBlueprint(bp, true);
      },
      { signal },
    );
  }

  // Respect query ?version=v2.0 or ?blueprint=ccna-v2.0, else user preference
  const qBp = new URLSearchParams(location.search).get('blueprint');
  const initialBp: QuizBlueprintId =
    qBp === 'ccna-v2.0' || qBp === 'ccna-v1.1' ? qBp : prefs.preferredBlueprint;
  selectBlueprint(initialBp, false);

  // Hydrate strictly segregated domain mastery and set badges (load only snapshots needed by latest CCNA attempts)
  const store = await getPracticeStore();
  const attempts = await store.listAttempts();
  const neededKeys: string[] = [];
  for (const bp of ['ccna-v1.1', 'ccna-v2.0'] as const) {
    const seenSets = new Set<string>();
    const scoped = attempts
      .filter((a) => isFinalizedAttempt(a) && a.blueprint === bp && !a.virtualSourceRefs)
      .sort((a, b) => (b.completedAt ?? b.lastSavedAt) - (a.completedAt ?? a.lastSavedAt));
    for (const a of scoped) {
      if (!seenSets.has(a.setId)) {
        seenSets.add(a.setId);
        if (a.itemGrades && a.snapshotKey) neededKeys.push(a.snapshotKey);
      }
    }
  }
  const snapMap = await store.getSnapshotsByKeys(neededKeys);
  if (!isCurrent()) return;

  for (const bp of ['ccna-v1.1', 'ccna-v2.0'] as const) {
    const rows = computeBlueprintDomainMastery(attempts, snapMap, bp, prefs.targetPercent);
    const mount = root.querySelector<HTMLElement>(`[data-bp-mastery="${bp}"]`);
    if (!mount) continue;
    for (const row of rows) {
      const slot = mount.querySelector<HTMLElement>(`[data-domain-acc="${row.domainId}"]`);
      const bar = mount.querySelector<HTMLElement>(`[data-domain-bar="${row.domainId}"]`);
      if (!slot) continue;
      if (row.accuracyPercent === null) {
        slot.textContent = 'Not yet attempted';
      } else {
        slot.textContent = `${row.accuracyPercent}% (${row.correctItems}/${row.attemptedItems} items)`;
        if (row.needsFocus) {
          const warnTag = el('span', 'tag tag-orange', 'Focus area');
          warnTag.style.marginLeft = '0.5rem';
          slot.append(warnTag);
        }
        if (bar) {
          bar.style.width = `${row.accuracyPercent}%`;
          bar.classList.toggle('is-ok', row.accuracyPercent >= prefs.targetPercent);
          bar.classList.toggle('is-warn', row.accuracyPercent < prefs.targetPercent);
        }
      }
    }
  }

  const latest = latestAttemptBySet(attempts);
  for (const badge of root.querySelectorAll<HTMLElement>('[data-set-local-status]')) {
    const sid = badge.dataset.setLocalStatus ?? '';
    const att = latest.get(sid);
    if (!att) continue;
    if (att.status === 'active') {
      badge.textContent = 'In progress';
      badge.className = 'tag tag-orange';
      badge.hidden = false;
    } else if (att.summary) {
      badge.textContent = `Last: ${att.summary.percent}%`;
      badge.className = att.summary.percent >= prefs.targetPercent ? 'tag tag-green' : 'tag tag-blue';
      badge.hidden = false;
    }
  }
}

if (typeof document !== 'undefined') {
  registerRouteController('practice-ccna', (ctx) => {
    void initCcnaPage(ctx);
  });
}
