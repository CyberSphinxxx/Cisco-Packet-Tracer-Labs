import {
  computeBlueprintDomainMastery,
  computeRecentTrend,
  computeStudyStreak,
  isFinalizedAttempt,
} from '../../lib/practice/analytics';
import { buildVirtualReviewSet, createAttempt } from '../../lib/practice/attempt';
import { exportBackup, importBackup } from '../../lib/practice/backup';
import { formatBlueprintLabel } from '../../lib/practice/display-copy';
import { reconcileReviewVersions, selectDueReviewItems } from '../../lib/practice/review';
import {
  clearPrefs,
  estimateStorageUsage,
  getPracticeStore,
  loadPrefs,
  requestPersistentStorage,
} from '../../lib/practice/storage';
import type { PracticeCatalog, PublicSetPayload, QuizBlueprintId, SetSnapshot } from '../../lib/practice/types';
import { appUrl, createStatusBadge, el, formatDurationMs, formatShortDate, newAttemptId, newSeed, svgEl } from './ui-shared';

function renderTrendSvg(points: ReturnType<typeof computeRecentTrend>): HTMLElement {
  const w = 600;
  const h = 150;
  const padX = 36;
  const padY = 18;
  const svg = svgEl('svg', {
    viewBox: `0 0 ${w} ${h}`,
    class: 'prac-trend-svg',
    role: 'img',
    'aria-label': `Score trend across ${points.length} recent completed attempts`,
  });

  // 80% practice target line
  const targetY = padY + ((100 - 80) / 100) * (h - padY * 2);
  svg.append(
    svgEl('line', {
      x1: padX,
      y1: targetY,
      x2: w - padX,
      y2: targetY,
      stroke: 'var(--line-strong)',
      'stroke-dasharray': '4 4',
    }),
  );

  const coords = points.map((pt, i) => {
    const x = points.length === 1 ? w / 2 : padX + ((w - padX * 2) * i) / (points.length - 1);
    const y = padY + ((100 - pt.percent) / 100) * (h - padY * 2);
    return { x, y, pt };
  });

  const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  svg.append(
    svgEl('path', {
      d,
      fill: 'none',
      stroke: 'var(--tag-blue)',
      'stroke-width': 2.5,
    }),
  );

  for (const c of coords) {
    const circle = svgEl('circle', {
      cx: c.x,
      cy: c.y,
      r: 4.5,
      fill: c.pt.percent >= 80 ? 'var(--tag-green)' : 'var(--tag-orange)',
      stroke: 'var(--surface)',
      'stroke-width': 1.5,
    });
    const title = svgEl('title');
    title.textContent = `${c.pt.dateIso}: ${c.pt.setTitle} (${c.pt.percent}%)`;
    circle.append(title);
    svg.append(circle);
  }
  return svg as unknown as HTMLElement;
}

async function initProgressPage() {
  const root = document.querySelector<HTMLElement>('[data-progress-root]');
  if (!root) return;

  const store = await getPracticeStore();
  const prefs = loadPrefs();

  const catalogPromise: Promise<PracticeCatalog['sets']> = fetch(appUrl('/practice/catalog.json'), {
    credentials: 'same-origin',
  })
    .then(async (resp) => {
      if (!resp.ok) return [];
      const cat = (await resp.json()) as PracticeCatalog;
      return cat.sets;
    })
    .catch(() => []);

  const [catalogSets, attempts, rawReview, bookmarks, manualLabs, downloads] = await Promise.all([
    catalogPromise,
    store.listAttempts(),
    store.listReview(),
    store.listBookmarks(),
    store.listManualLabs(),
    store.listDownloads(),
  ]);

  // Load only the snapshots referenced by the latest finalized CCNA attempts
  const neededSnapKeys: string[] = [];
  for (const bp of ['ccna-v1.1', 'ccna-v2.0'] as const) {
    const seenSets = new Set<string>();
    const scoped = attempts
      .filter((a) => isFinalizedAttempt(a) && a.blueprint === bp && !a.virtualSourceRefs)
      .sort((a, b) => (b.completedAt ?? b.lastSavedAt) - (a.completedAt ?? a.lastSavedAt));
    for (const a of scoped) {
      if (!seenSets.has(a.setId)) {
        seenSets.add(a.setId);
        if (a.itemGrades && a.snapshotKey) neededSnapKeys.push(a.snapshotKey);
      }
    }
  }
  const snapMap = await store.getSnapshotsByKeys(neededSnapKeys);
  const review = catalogSets.length > 0 ? reconcileReviewVersions(rawReview, catalogSets) : rawReview;
  const due = selectDueReviewItems(review, Date.now());
  const finalized = attempts.filter(isFinalizedAttempt);
  const activeAttempts = attempts.filter((a) => a.status === 'active');
  const streak = computeStudyStreak(attempts, Date.now());

  // KPIs
  const kpiMount = root.querySelector<HTMLElement>('[data-prog-kpis]')!;
  kpiMount.replaceChildren();
  const kpis: [string, string][] = [
    ['Completed sessions', String(finalized.length)],
    ['Active streak', `${streak.currentStreakDays} ${streak.currentStreakDays === 1 ? 'day' : 'days'}`],
    ['Items today', `${streak.todayItems} / ${prefs.dailyGoalItems}`],
    ['Due for review', String(due.length)],
    ['Bookmarks', String(bookmarks.length)],
  ];
  for (const [label, val] of kpis) {
    const card = el('div', 'prac-kpi');
    card.append(el('div', 'prac-kpi-label', label), el('div', 'prac-kpi-val', val));
    kpiMount.append(card);
  }

  // Storage health
  const health = store.health();
  const est = await estimateStorageUsage();
  const storageEl = root.querySelector<HTMLElement>('[data-prog-storage-status]')!;
  const usageLabel = est.usageBytes != null ? `${Math.round(est.usageBytes / 1024)} KB used locally` : 'local usage unknown';
  storageEl.textContent =
    health.mode === 'memory'
      ? `Storage status: In-memory fallback only (${health.warning ?? 'browser storage restricted'}).`
      : `Storage status: IndexedDB active (${usageLabel}; persistent storage: ${
          health.persistedGranted === true ? 'granted' : health.persistedGranted === false ? 'best-effort' : 'not checked'
        }).`;

  const persistBtn = root.querySelector<HTMLButtonElement>('[data-prog-persist-btn]')!;
  persistBtn.addEventListener('click', async () => {
    const res = await requestPersistentStorage();
    storageEl.textContent = res.supported
      ? res.granted
        ? 'Persistent storage granted by your browser.'
        : 'Browser kept best-effort storage. Export JSON backups periodically.'
      : 'Browser does not expose StorageManager.persist(). Use JSON backups.';
  });

  // Blueprint-segregated analytics & trend
  const bpTabs = [...root.querySelectorAll<HTMLButtonElement>('[data-prog-bp-tab]')];
  const masteryMount = root.querySelector<HTMLElement>('[data-prog-mastery]')!;
  const trendMount = root.querySelector<HTMLElement>('[data-prog-trend]')!;
  let selectedScope: QuizBlueprintId | 'all-non-ccna' = prefs.preferredBlueprint;

  const renderAnalytics = () => {
    for (const b of bpTabs) {
      const on = b.dataset.progBpTab === selectedScope;
      b.setAttribute('aria-pressed', String(on));
    }
    masteryMount.replaceChildren();
    if (selectedScope === 'all-non-ccna') {
      const nonCcna = finalized.filter((a) => a.blueprint === null && !a.virtualSourceRefs);
      if (nonCcna.length === 0) {
        masteryMount.append(el('p', 'prac-lead', 'No completed Course, Topic, Skills, or Troubleshooting sessions yet.'));
      } else {
        const totalPts = nonCcna.reduce((s, a) => s + (a.summary?.earnedPoints ?? 0), 0);
        const possPts = nonCcna.reduce((s, a) => s + (a.summary?.possiblePoints ?? 0), 0);
        const avg = possPts > 0 ? Math.round((totalPts / possPts) * 100) : 0;
        masteryMount.append(
          el('p', undefined, `${nonCcna.length} completed non-CCNA session(s) · Combined points accuracy: ${avg}% (${totalPts}/${possPts} pts).`),
        );
      }
    } else {
      const rows = computeBlueprintDomainMastery(attempts, snapMap, selectedScope, prefs.targetPercent);
      const list = el('div', 'prac-domain-bars');
      for (const r of rows) {
        const row = el('div', 'prac-domain-row');
        const head = el('div', 'prac-domain-head');
        const accTxt =
          r.accuracyPercent === null
            ? 'Never attempted'
            : `${r.accuracyPercent}% (${r.earnedPoints}/${r.possiblePoints} pts · n=${r.attemptedItems})`;
        head.append(el('strong', undefined, `${r.label} (${r.weight}%)`), el('span', undefined, accTxt));
        const track = el('div', 'prac-bar-track');
        const fill = el('div', 'prac-bar-fill');
        fill.style.width = `${r.accuracyPercent ?? 0}%`;
        if (r.accuracyPercent !== null) {
          fill.classList.add(r.accuracyPercent >= prefs.targetPercent ? 'is-ok' : 'is-warn');
        }
        track.append(fill);
        row.append(head, track);
        if (r.needsFocus) {
          const note = el('span', 'tag tag-orange', 'Weak area (n >= 5)');
          note.style.justifySelf = 'start';
          row.append(note);
        }
        list.append(row);
      }
      masteryMount.append(list);
    }

    trendMount.replaceChildren();
    const trend = computeRecentTrend(attempts, selectedScope);
    if (trend.length === 0) {
      trendMount.append(el('p', 'prac-lead', 'Complete at least 3 sessions in this track/blueprint to display a trend chart.'));
    } else {
      trendMount.append(renderTrendSvg(trend));
    }
  };

  for (const b of bpTabs) {
    b.addEventListener('click', () => {
      selectedScope = (b.dataset.progBpTab ?? 'ccna-v1.1') as QuizBlueprintId | 'all-non-ccna';
      renderAnalytics();
    });
  }
  renderAnalytics();

  // Active attempts resume list
  const activeMount = root.querySelector<HTMLElement>('[data-prog-active]')!;
  if (activeAttempts.length > 0) {
    activeMount.hidden = false;
    const ul = activeMount.querySelector<HTMLElement>('[data-prog-active-list]')!;
    ul.replaceChildren();
    for (const a of activeAttempts) {
      const li = el('div', 'prac-exam-row');
      li.append(
        el('div', undefined, `${a.setTitle} — Q${a.cursor + 1}/${a.questionOrder.length} · Saved ${formatShortDate(a.lastSavedAt)}`),
      );
      const go = el('a', 'btn btn-primary prac-btn-sm', 'Resume');
      go.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(a.id)}`);
      li.append(go);
      ul.append(li);
    }
  }

  // Due review queue
  const reviewMount = root.querySelector<HTMLElement>('[data-prog-review-list]')!;
  const startDueBtn = root.querySelector<HTMLButtonElement>('[data-prog-start-due]')!;
  reviewMount.replaceChildren();
  if (due.length === 0) {
    reviewMount.append(el('p', 'prac-lead', 'No review items are currently due.'));
    startDueBtn.hidden = true;
  } else {
    startDueBtn.hidden = false;
    startDueBtn.textContent = `Start due review (${Math.min(5, due.length)} of ${due.length})`;
    startDueBtn.addEventListener('click', async () => {
      const pickedDue = due.slice(0, 5);
      const reviewSnapKeys = [
        ...new Set(
          attempts
            .filter((a) => pickedDue.some((r) => r.setId === a.setId && r.setVersion === a.setVersion))
            .map((a) => a.snapshotKey),
        ),
      ];
      const loadedSnaps = await store.getSnapshotsByKeys(reviewSnapKeys);
      const snapBySetVer = new Map<string, SetSnapshot>();
      for (const s of loadedSnaps.values()) {
        snapBySetVer.set(`${s.setId}@v${s.setVersion}`, s);
      }
      const entries: { sourceSet: PublicSetPayload; item: PublicSetPayload['items'][number] }[] = [];
      for (const r of pickedDue) {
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
            // ignore
          }
        }
        const item = snap?.set.items.find((i) => i.id === r.itemId);
        if (snap && item) entries.push({ sourceSet: snap.set as PublicSetPayload, item });
      }
      if (entries.length === 0) return;
      const { set, refs } = buildVirtualReviewSet('Due review session', 'Spaced review items from your history.', entries, 'due-review');
      const hash = `due-${Date.now()}`;
      const att = createAttempt(set, hash, {
        id: newAttemptId(),
        mode: 'review',
        seed: newSeed(),
        shuffleQuestions: false,
        shuffleOptions: true,
        virtualSourceRefs: refs,
      });
      await store.saveSnapshot({ snapshotKey: att.snapshotKey, setId: set.id, setVersion: set.setVersion, contentHash: hash, savedAt: Date.now(), set });
      await store.saveAttempt(att, true);
      location.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(att.id)}`);
    });

    const titleBySlug = new Map(catalogSets.map((s) => [s.slug, s.title]));
    const list = el('div', 'prac-review-queue-list');
    for (const d of due.slice(0, 12)) {
      const row = el('div', 'prac-review-queue-row');
      const left = el('div');
      left.append(
        el('div', 'prac-review-queue-title', titleBySlug.get(d.setSlug) ?? d.setSlug),
        el('div', 'prac-review-queue-meta', `Item ${d.itemId} · Streak ${d.streak}`),
      );
      const outcomeBadge =
        d.lastOutcome === 'correct'
          ? createStatusBadge('ok', 'check', 'Prior: Correct')
          : d.lastOutcome === 'partial'
            ? createStatusBadge('warn', 'partial', 'Prior: Partial')
            : d.lastOutcome === 'unanswered'
              ? createStatusBadge('neutral', 'minus', 'Prior: Unanswered')
              : createStatusBadge('err', 'x', 'Prior: Incorrect');
      row.append(left, outcomeBadge);
      list.append(row);
    }
    reviewMount.append(list);
    if (due.length > 12) {
      const more = el('p', 'prac-meta-text', `Showing next 12 of ${due.length} due items.`);
      more.style.margin = 'var(--sp-2) 0 0';
      reviewMount.append(more);
    }
  }

  // Bookmarks
  const bmMount = root.querySelector<HTMLElement>('[data-prog-bookmarks]')!;
  bmMount.replaceChildren();
  if (bookmarks.length === 0) {
    bmMount.append(el('p', 'prac-lead', 'No bookmarked sets or questions yet.'));
  } else {
    for (const bm of bookmarks) {
      const row = el('div', 'prac-exam-row');
      const link = el('a', undefined, bm.title);
      link.href = appUrl(`/practice/sets/${encodeURIComponent(bm.setSlug)}/`);
      const rm = el('button', 'btn prac-btn-sm', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', async () => {
        await store.deleteBookmark(bm.key);
        location.reload();
      });
      row.append(link, rm);
      bmMount.append(row);
    }
  }

  // History table (excludes abandoned)
  const histMount = root.querySelector<HTMLElement>('[data-prog-history]')!;
  histMount.replaceChildren();
  if (finalized.length === 0) {
    histMount.append(el('p', 'prac-lead', 'No completed assessments yet. Choose a set from the Practice Center to begin.'));
  } else {
    const wrap = el('div', 'prac-table-wrap');
    const table = el('table', 'prac-table');
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const h of ['Date', 'Assessment', 'Track', 'Mode', 'Score', 'Duration', 'Actions']) {
      htr.append(el('th', undefined, h));
    }
    thead.append(htr);
    table.append(thead);
    const tbody = document.createElement('tbody');
    for (const a of finalized) {
      const tr = document.createElement('tr');
      const met = (a.summary?.percent ?? 0) >= prefs.targetPercent;
      const scoreTd = document.createElement('td');
      const scoreWrap = el('div', 'prac-table-score');
      scoreWrap.append(
        createStatusBadge(met ? 'ok' : 'info', met ? 'check' : 'minus', `${a.summary!.percent}%`),
        el('span', 'prac-meta-text', `${a.summary!.earnedPoints}/${a.summary!.possiblePoints} pts`),
      );
      scoreTd.append(scoreWrap);

      tr.append(
        el('td', undefined, formatShortDate(a.completedAt ?? a.lastSavedAt)),
        el('td', undefined, a.setTitle),
        el('td', undefined, formatBlueprintLabel(a.blueprint) ?? 'Independent'),
        el('td', undefined, a.mode.charAt(0).toUpperCase() + a.mode.slice(1)),
        scoreTd,
        el('td', undefined, formatDurationMs(a.summary!.durationMs)),
      );
      const actTd = document.createElement('td');
      const view = el('a', 'btn prac-btn-sm', 'Review →');
      view.href = appUrl(`/practice/results/?attempt=${encodeURIComponent(a.id)}`);
      actTd.append(view);
      tr.append(actTd);
      tbody.append(tr);
    }
    table.append(tbody);
    wrap.append(table);
    histMount.append(wrap);
  }

  // Manual lab checklist completions
  const manualMount = root.querySelector<HTMLElement>('[data-prog-manual-labs]')!;
  manualMount.replaceChildren();
  if (manualLabs.length === 0) {
    manualMount.append(el('p', 'prac-lead', 'No manual Packet Tracer checklists recorded yet.'));
  } else {
    const ul = el('ul');
    for (const m of manualLabs) {
      ul.append(el('li', undefined, `${m.setId}: ${m.checkedSteps.length} manual step(s) checked (${formatShortDate(m.completedAt)})`));
    }
    manualMount.append(ul);
  }

  // Offline downloads summary
  const dlMount = root.querySelector<HTMLElement>('[data-prog-downloads]')!;
  if (dlMount) {
    dlMount.textContent = downloads.length === 0 ? 'No offline sets cached.' : `${downloads.length} offline set(s) cached.`;
  }

  // Backup Export / Import / Reset
  const backupMsg = root.querySelector<HTMLElement>('[data-prog-backup-msg]')!;
  root.querySelector<HTMLButtonElement>('[data-prog-export]')!.addEventListener('click', async () => {
    const payload = await exportBackup(store, location.origin);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `itnetworking-practice-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    backupMsg.textContent = `Exported ${payload.attempts.length} attempt(s) and ${payload.review.length} review item(s).`;
    backupMsg.hidden = false;
  });

  const fileInput = root.querySelector<HTMLInputElement>('[data-prog-import-file]')!;
  const importModeSel = root.querySelector<HTMLSelectElement>('[data-prog-import-mode]')!;
  root.querySelector<HTMLButtonElement>('[data-prog-import-btn]')!.addEventListener('click', async () => {
    const file = fileInput.files?.[0];
    if (!file) {
      backupMsg.textContent = 'Select a JSON backup file first.';
      backupMsg.hidden = false;
      return;
    }
    const mode = importModeSel.value === 'replace' ? 'replace' : 'merge';
    if (mode === 'replace' && !window.confirm('Replace all existing local practice history with this backup?')) {
      return;
    }
    const text = await file.text();
    const res = await importBackup(store, text, mode);
    if (!res.ok) {
      backupMsg.textContent = `Import rejected: ${res.error}`;
      backupMsg.hidden = false;
      return;
    }
    backupMsg.textContent = `Imported ${res.importedAttempts} attempt(s).${res.warnings.length ? ` (${res.warnings.join(' ')})` : ''} Reloading…`;
    backupMsg.hidden = false;
    setTimeout(() => location.reload(), 600);
  });

  root.querySelector<HTMLButtonElement>('[data-prog-clear-attempts]')!.addEventListener('click', async () => {
    if (!window.confirm('Delete all local practice attempts and snapshots? Site theme and other tools are unaffected.')) return;
    const res = await store.clearScopes(['attempts']);
    backupMsg.textContent = `Cleared ${res.reclaimedRecords} attempt/snapshot record(s). Reloading…`;
    backupMsg.hidden = false;
    setTimeout(() => location.reload(), 500);
  });

  root.querySelector<HTMLButtonElement>('[data-prog-clear-all]')!.addEventListener('click', async () => {
    if (!window.confirm('Delete ALL local Practice Center data (attempts, review queue, bookmarks, manual checklists, preferences)?')) return;
    const res = await store.clearScopes(['attempts', 'review', 'bookmarks', 'manualLabs', 'downloads']);
    clearPrefs();
    backupMsg.textContent = `Cleared ${res.reclaimedRecords} local practice record(s). Reloading…`;
    backupMsg.hidden = false;
    setTimeout(() => location.reload(), 500);
  });
}

const docWithPrerender = document as Document & { prerendering?: boolean };
if (docWithPrerender.prerendering) {
  document.addEventListener('prerenderingchange', () => void initProgressPage(), { once: true });
} else {
  void initProgressPage();
}
