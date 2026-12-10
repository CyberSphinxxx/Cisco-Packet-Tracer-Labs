import {
  applyResponse,
  checkStudyItem,
  computeRemainingMs,
  finalizeAttempt,
  isExpired,
  isItemLocked,
  revealNextHint,
  setCursor,
  toggleFlag,
} from '../../lib/practice/attempt';
import { domainLabel } from '../../lib/practice/blueprints';
import { formatExpectedDisplay } from '../../lib/practice/grade';
import { updateReviewFromAttempt } from '../../lib/practice/review';
import { getPracticeStore, loadPrefs, type PracticeStore } from '../../lib/practice/storage';
import type {
  AttemptRecord,
  BookmarkRecord,
  InputAnswer,
  ItemGradeResult,
  MatchingAnswer,
  MultiAnswer,
  OrderingAnswer,
  PublicSetPayload,
  QuizItem,
  QuizResponse,
  QuizSet,
  SingleAnswer,
  StructuredFieldFormat,
} from '../../lib/practice/types';
import { appUrl, createStatusBadge, el, elRich, formatDurationMs, renderExhibit } from './ui-shared';

const FORMAT_HINTS: Record<StructuredFieldFormat, string> = {
  ipv4: 'IPv4 dotted decimal (e.g. 192.0.2.10)',
  'ipv4-cidr': 'IPv4 CIDR prefix (e.g. 192.0.2.0/24)',
  ipv6: 'IPv6 address (e.g. 2001:db8::1)',
  'ipv6-cidr': 'IPv6 CIDR prefix (e.g. 2001:db8::/64)',
  integer: 'Whole integer without commas',
  binary: 'Binary digits (0 and 1)',
  'text-exact': 'Exact value',
  'cli-exact': 'Exact Cisco IOS command',
  choice: 'Choose an option',
};

async function initRunner() {
  const root = document.querySelector<HTMLElement>('[data-session-root]');
  if (!root) return;

  const params = new URLSearchParams(location.search);
  const attemptId = params.get('attempt')?.trim();

  const bar = root.querySelector<HTMLElement>('[data-runner-bar]')!;
  const grid = root.querySelector<HTMLElement>('[data-runner-grid]')!;
  const dock = root.querySelector<HTMLElement>('[data-runner-mobile-dock]')!;
  const errBox = root.querySelector<HTMLElement>('[data-runner-error]')!;
  const errMsg = root.querySelector<HTMLElement>('[data-runner-error-msg]')!;
  const stage = root.querySelector<HTMLElement>('[data-question-stage]')!;
  const storageBanner = root.querySelector<HTMLElement>('[data-storage-banner]')!;
  const storageBannerText = root.querySelector<HTMLElement>('[data-storage-banner-text]')!;
  const conflictBanner = root.querySelector<HTMLElement>('[data-conflict-banner]')!;

  const showError = (msg: string) => {
    bar.hidden = true;
    grid.hidden = true;
    dock.hidden = true;
    errMsg.textContent = msg;
    errBox.hidden = false;
  };

  if (!attemptId) {
    showError('No attempt ID was specified in the URL. Start a set from the Practice Center.');
    return;
  }

  const store: PracticeStore = await getPracticeStore();
  const health = store.health();
  if (health.warning) {
    storageBannerText.textContent = health.warning;
    storageBanner.hidden = false;
  }

  const loadedAttempt = await store.getAttempt(attemptId);
  if (!loadedAttempt) {
    showError('This practice attempt could not be found in local browser storage.');
    return;
  }

  if (loadedAttempt.status === 'submitted' || loadedAttempt.status === 'expired') {
    location.replace(appUrl(`/practice/results/?attempt=${encodeURIComponent(loadedAttempt.id)}`));
    return;
  }

  let snapshot = await store.getSnapshot(loadedAttempt.snapshotKey);
  if (!snapshot) {
    // Attempt recovery: fetch published payload if slug matches
    try {
      const resp = await fetch(appUrl(`/practice/data/${encodeURIComponent(loadedAttempt.setSlug)}.json`));
      if (resp.ok) {
        const payload = (await resp.json()) as PublicSetPayload;
        if (payload.contentHash === loadedAttempt.contentHash && payload.setVersion === loadedAttempt.setVersion) {
          snapshot = {
            snapshotKey: loadedAttempt.snapshotKey,
            setId: payload.id,
            setVersion: payload.setVersion,
            contentHash: payload.contentHash,
            savedAt: Date.now(),
            set: payload,
          };
          await store.saveSnapshot(snapshot);
        }
      }
    } catch {
      // handled below
    }
  }

  if (!snapshot) {
    showError('The pinned assessment snapshot for this attempt is missing from local storage and could not be verified online.');
    return;
  }

  const set: QuizSet = snapshot.set;
  const itemById = new Map(set.items.map((i) => [i.id, i]));
  const prefs = loadPrefs();
  let attempt: AttemptRecord = loadedAttempt;
  let readOnlyConflict = false;
  let checkedGradeCache: Record<string, ItemGradeResult> = {};
  let timerHandle: number | undefined;
  let finalizing = false;

  // Populate already checked study items on resume
  if (attempt.mode === 'study' || attempt.mode === 'review') {
    for (const cid of attempt.checkedIds) {
      const res = checkStudyItem(attempt, set, cid, attempt.lastSavedAt);
      if (res) checkedGradeCache[cid] = res.grade;
    }
  }

  const bookmarks = await store.listBookmarks();
  const bookmarkedKeys = new Set(bookmarks.map((b) => b.key));
  const bmKeyFor = (itemId: string) => `${set.id}@v${set.setVersion}:${itemId}`;

  const titleEl = root.querySelector<HTMLElement>('[data-runner-title]')!;
  const modeEl = root.querySelector<HTMLElement>('[data-runner-mode]')!;
  const counterEl = root.querySelector<HTMLElement>('[data-runner-counter]')!;
  const saveStatusEl = root.querySelector<HTMLElement>('[data-runner-save-status]')!;
  const timerEl = root.querySelector<HTMLElement>('[data-runner-timer]')!;
  const progressEl = root.querySelector<HTMLElement>('[data-runner-progress]')!;
  const navSummaryEl = root.querySelector<HTMLElement>('[data-nav-summary]')!;
  const navGridEl = root.querySelector<HTMLElement>('[data-nav-grid]')!;
  const navDialog = root.querySelector<HTMLDialogElement>('[data-nav-dialog]')!;
  const navDialogGrid = root.querySelector<HTMLElement>('[data-nav-dialog-grid]')!;
  const submitDialog = root.querySelector<HTMLDialogElement>('[data-submit-dialog]')!;
  const submitSummaryEl = root.querySelector<HTMLElement>('[data-submit-summary]')!;

  titleEl.textContent = attempt.setTitle;
  modeEl.textContent =
    attempt.mode === 'timed'
      ? attempt.accommodatedTiming
        ? 'Timed (extended)'
        : 'Timed mock'
      : attempt.mode === 'untimed'
        ? 'Untimed exam'
        : attempt.mode === 'review'
          ? 'Mistake review'
          : 'Study';

  const persist = async (next: AttemptRecord, force = false): Promise<boolean> => {
    attempt = next;
    saveStatusEl.textContent = 'Saving…';
    const outcome = await store.saveAttempt(attempt, force);
    if (outcome.ok) {
      saveStatusEl.textContent = outcome.persisted === 'memory' ? 'In memory only' : 'Saved';
      conflictBanner.hidden = true;
      readOnlyConflict = false;
      return true;
    }
    if (outcome.conflict) {
      readOnlyConflict = true;
      conflictBanner.hidden = false;
      saveStatusEl.textContent = 'Read-only (updated elsewhere)';
      return false;
    }
    saveStatusEl.textContent = 'Not saved';
    storageBannerText.textContent = `Could not save locally: ${outcome.error}`;
    storageBanner.hidden = false;
    return false;
  };

  const finishAttempt = async (status: 'submitted' | 'expired') => {
    if (finalizing) return;
    finalizing = true;
    if (timerHandle) window.clearInterval(timerHandle);
    const finished = finalizeAttempt(attempt, set, status, Date.now());
    await persist(finished, true);
    try {
      const existingReview = await store.listReview();
      const updates = updateReviewFromAttempt(finished, set, existingReview, Date.now());
      await store.saveReviewItems(updates);
    } catch {
      // non-fatal
    }
    location.replace(appUrl(`/practice/results/?attempt=${encodeURIComponent(finished.id)}`));
  };

  // Immediate expiry check on load
  if (isExpired(attempt, Date.now())) {
    await finishAttempt('expired');
    return;
  }

  const updateTimerDisplay = () => {
    if (attempt.deadlineAt === null) {
      timerEl.hidden = true;
      return;
    }
    timerEl.hidden = false;
    const rem = computeRemainingMs(attempt, Date.now()) ?? 0;
    timerEl.textContent = formatDurationMs(rem);
    timerEl.classList.toggle('is-low', rem <= 5 * 60_000);
    if (rem <= 0) {
      void finishAttempt('expired');
    }
  };

  const answeredCount = () =>
    attempt.questionOrder.filter((id) => {
      const r = attempt.responses[id];
      if (r === undefined || r === null) return false;
      if (typeof r === 'string') return r.trim().length > 0;
      if (typeof r === 'object' && 'optionId' in r) return Boolean(r.optionId);
      if (typeof r === 'object' && 'optionIds' in r) return r.optionIds.length > 0;
      if (typeof r === 'object' && 'pairs' in r) return r.pairs.length > 0;
      return Object.values(r as Record<string, string>).some((v) => typeof v === 'string' && v.trim().length > 0);
    }).length;

  const renderNavigatorGrid = (target: HTMLElement, closeDialogOnPick: boolean) => {
    target.replaceChildren();
    attempt.questionOrder.forEach((qid, idx) => {
      const btn = el('button', 'prac-nav-num', String(idx + 1));
      btn.type = 'button';
      if (idx === attempt.cursor) btn.classList.add('is-current');
      const r = attempt.responses[qid];
      const hasResp =
        typeof r === 'string'
          ? r.trim().length > 0
          : typeof r === 'object' && r !== null
            ? 'optionId' in r
              ? Boolean(r.optionId)
              : 'optionIds' in r
                ? r.optionIds.length > 0
                : 'pairs' in r
                  ? r.pairs.length > 0
                  : Object.values(r).some((v) => String(v).trim().length > 0)
            : false;
      if (hasResp) btn.classList.add('is-answered');
      if (attempt.flaggedIds.includes(qid)) btn.classList.add('is-flagged');

      const blockedBack = attempt.strictForwardOnly && idx < attempt.cursor;
      btn.disabled = blockedBack;
      btn.setAttribute(
        'aria-label',
        `Question ${idx + 1}${hasResp ? ', answered' : ''}${attempt.flaggedIds.includes(qid) ? ', flagged' : ''}`,
      );
      btn.addEventListener('click', () => {
        if (blockedBack) return;
        void navigateTo(idx, true);
        if (closeDialogOnPick) navDialog.close();
      });
      target.append(btn);
    });
  };

  const updateChrome = () => {
    const total = attempt.questionOrder.length;
    const ans = answeredCount();
    counterEl.textContent = `Question ${attempt.cursor + 1} / ${total}`;
    navSummaryEl.textContent = `${ans} / ${total}`;
    progressEl.style.width = `${total > 0 ? Math.round((ans / total) * 100) : 0}%`;
    renderNavigatorGrid(navGridEl, false);
    if (navDialog.open) renderNavigatorGrid(navDialogGrid, true);

    const prevBtn = root.querySelector<HTMLButtonElement>('[data-mobile-prev]')!;
    const nextBtn = root.querySelector<HTMLButtonElement>('[data-mobile-next]')!;
    prevBtn.disabled = attempt.cursor <= 0 || attempt.strictForwardOnly;
    nextBtn.disabled = attempt.cursor >= total - 1;
  };

  const navigateTo = async (idx: number, focusHeading: boolean) => {
    const next = setCursor(attempt, idx, Date.now());
    if (next !== attempt) {
      await persist(next);
    }
    renderQuestion(focusHeading);
  };

  const renderFeedbackPanel = (item: QuizItem, grade: ItemGradeResult): HTMLElement => {
    const box = el('div', 'prac-feedback');
    box.classList.add(grade.correct ? 'is-ok' : grade.partial ? 'is-partial' : 'is-err');

    const pts = `${grade.earnedPoints} / ${grade.possiblePoints} ${grade.possiblePoints === 1 ? 'pt' : 'pts'}`;
    const head = el('div', 'prac-feedback-head');
    if (grade.correct) {
      head.append(createStatusBadge('ok', 'check', `Correct · ${pts}`));
    } else if (grade.partial) {
      head.append(createStatusBadge('warn', 'partial', `Partial credit · ${pts}`));
    } else if (grade.invalid) {
      head.append(createStatusBadge('err', 'x', `Invalid input · ${grade.validationError ?? '0 pts'}`));
    } else {
      head.append(createStatusBadge('err', 'x', `Incorrect · ${pts}`));
    }
    box.append(head);

    if (item.type === 'input' && !grade.correct) {
      const ans = item.answer as InputAnswer;
      const p = el('p', undefined, `Expected answer: `);
      p.style.margin = '0';
      p.append(el('code', 'prac-inline-code', formatExpectedDisplay(ans.format, ans.value)));
      box.append(p);
    } else if (item.type === 'matching' && !grade.correct) {
      const ans = item.answer as MatchingAnswer;
      const rightMap = new Map((item.right ?? []).map((r) => [r.id, r.text]));
      const leftMap = new Map((item.left ?? []).map((l) => [l.id, l.text]));
      const ul = el('ul');
      ul.style.margin = '0';
      ul.style.paddingLeft = '1.25rem';
      for (const pair of ans.pairs) {
        ul.append(el('li', undefined, `${leftMap.get(pair.leftId)} → ${rightMap.get(pair.rightId)}`));
      }
      box.append(ul);
    } else if (item.type === 'ordering' && !grade.correct) {
      const ans = item.answer as OrderingAnswer;
      const optMap = new Map((item.options ?? []).map((o) => [o.id, o.text]));
      const ol = el('ol');
      ol.style.margin = '0';
      ol.style.paddingLeft = '1.35rem';
      for (const oid of ans.optionIds) {
        ol.append(el('li', undefined, optMap.get(oid) ?? oid));
      }
      box.append(ol);
    } else if (item.type === 'structured' && grade.fieldDetails) {
      const ul = el('ul');
      ul.style.margin = '0';
      ul.style.paddingLeft = '1.25rem';
      for (const fd of grade.fieldDetails) {
        const statusTxt = fd.correct ? 'Correct' : fd.answered ? `Expected: ${fd.expectedDisplay}` : `Blank (Expected: ${fd.expectedDisplay})`;
        ul.append(el('li', undefined, `${fd.label}: ${fd.earnedPoints}/${fd.possiblePoints} pt — ${statusTxt}`));
      }
      box.append(ul);
    }

    const exp = elRich('p', 'prac-feedback-exp', item.explanation);
    box.append(exp);

    if (item.sourceIds.length > 0) {
      const srcWrap = el('p', 'prac-review-sources');
      srcWrap.style.margin = '0';
      srcWrap.append(el('span', 'prac-review-sources-label', 'Sources: '));
      item.sourceIds.forEach((sid, idx) => {
        const src = set.sources[sid];
        if (!src) return;
        if (idx > 0) srcWrap.append(document.createTextNode(' · '));
        const a = el('a', undefined, src.title);
        a.href = src.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        srcWrap.append(a);
      });
      box.append(srcWrap);
    }

    return box;
  };

  const renderQuestion = (focusHeading = false) => {
    updateChrome();
    const itemId = attempt.questionOrder[attempt.cursor];
    const item = itemById.get(itemId);
    if (!item) return;

    const isStudy = attempt.mode === 'study' || attempt.mode === 'review';
    const isChecked = isStudy && attempt.checkedIds.includes(item.id);
    const locked = readOnlyConflict || isItemLocked(attempt, item.id);
    const currentResponse = attempt.responses[item.id];
    const flagged = attempt.flaggedIds.includes(item.id);
    const bookmarked = bookmarkedKeys.has(bmKeyFor(item.id));

    const splitLayout = Boolean(item.exhibit && (item.type === 'structured' || item.exhibit.kind === 'topology' || item.exhibit.kind === 'code'));
    stage.classList.toggle('is-split', splitLayout);
    stage.replaceChildren();

    // Retrigger subtle swap animation cleanly
    stage.style.animation = 'none';
    void stage.offsetWidth;
    stage.style.animation = '';

    const exhibitContainer = item.exhibit
      ? renderExhibit(item.exhibit, {
          allowCopy: isStudy,
          highlightPaths: isChecked,
          idSuffix: `${attempt.cursor + 1}`,
        })
      : null;

    const mainCol = el('div');

    // Question header
    const qHead = el('div', 'prac-q-head');
    const metaTags = el('div', 'prac-set-eyebrow');
    const diffLabel = item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1);
    metaTags.append(
      el('span', 'prac-kind-pill is-blue', `${item.points} ${item.points === 1 ? 'pt' : 'pts'}`),
      el('span', 'prac-meta-sep', '·'),
      el('span', undefined, diffLabel),
    );
    if (item.primaryDomain && set.blueprint) {
      metaTags.append(
        el('span', 'prac-meta-sep', '·'),
        el('span', undefined, domainLabel(set.blueprint, item.primaryDomain)),
      );
    }
    qHead.append(metaTags);

    const qUtilityBtns = el('div');
    qUtilityBtns.style.display = 'flex';
    qUtilityBtns.style.gap = 'var(--sp-2)';

    const flagBtn = el('button', 'btn prac-btn-sm', flagged ? 'Flagged' : 'Flag');
    flagBtn.type = 'button';
    flagBtn.setAttribute('aria-pressed', String(flagged));
    flagBtn.addEventListener('click', async () => {
      if (readOnlyConflict) return;
      await persist(toggleFlag(attempt, item.id, Date.now()));
      renderQuestion(false);
    });

    const bmBtn = el('button', 'btn prac-btn-sm', bookmarked ? 'Saved' : 'Bookmark');
    bmBtn.type = 'button';
    bmBtn.setAttribute('aria-pressed', String(bookmarked));
    bmBtn.addEventListener('click', async () => {
      const key = bmKeyFor(item.id);
      if (bookmarkedKeys.has(key)) {
        await store.deleteBookmark(key);
        bookmarkedKeys.delete(key);
      } else {
        const bm: BookmarkRecord = {
          key,
          kind: 'item',
          setId: set.id,
          setSlug: set.slug,
          setVersion: set.setVersion,
          itemId: item.id,
          title: `${set.title} — ${item.prompt.slice(0, 72)}`,
          blueprint: set.blueprint,
          createdAt: Date.now(),
        };
        await store.saveBookmark(bm);
        bookmarkedKeys.add(key);
      }
      renderQuestion(false);
    });

    qUtilityBtns.append(flagBtn, bmBtn);
    qHead.append(qUtilityBtns);
    mainCol.append(qHead);

    const heading = elRich('h1', 'prac-q-title', item.prompt);
    heading.tabIndex = -1;
    mainCol.append(heading);

    if (item.type === 'multi' && item.selectCount) {
      const hintLine = el('p', undefined, `Select ${item.selectCount} answers.`);
      hintLine.style.color = 'var(--muted)';
      hintLine.style.fontSize = 'var(--fs-sm)';
      hintLine.style.margin = '-0.5rem 0 var(--sp-3)';
      mainCol.append(hintLine);
    }

    // Response widget
    const interactionBox = el('div');
    if (item.type === 'single') {
      const fs = el('fieldset', 'prac-options');
      fs.style.border = '0';
      fs.style.padding = '0';
      fs.style.margin = '0';
      const leg = el('legend', 'visually-hidden', 'Choose one answer');
      fs.append(leg);

      const order = attempt.optionOrders[item.id] ?? (item.options ?? []).map((o) => o.id);
      const optMap = new Map((item.options ?? []).map((o) => [o.id, o]));
      const chosen = typeof currentResponse === 'object' && currentResponse && 'optionId' in currentResponse ? currentResponse.optionId : '';
      const correctId = isChecked ? (item.answer as SingleAnswer).optionId : null;

      for (const oid of order) {
        const opt = optMap.get(oid);
        if (!opt) continue;
        const lbl = el('label', 'prac-option');
        if (locked) lbl.classList.add('is-locked');
        if (isChecked) {
          if (oid === correctId) lbl.classList.add('is-correct');
          else if (oid === chosen) lbl.classList.add('is-wrong');
        }
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `q-${item.id}`;
        input.value = oid;
        input.checked = chosen === oid;
        input.disabled = locked;
        input.addEventListener('change', () => {
          void persist(applyResponse(attempt, item.id, { optionId: oid }, Date.now())).then(() => updateChrome());
        });
        lbl.append(input, elRich('span', undefined, opt.text));
        fs.append(lbl);
      }
      interactionBox.append(fs);
    } else if (item.type === 'multi') {
      const fs = el('fieldset', 'prac-options');
      fs.style.border = '0';
      fs.style.padding = '0';
      fs.style.margin = '0';
      fs.append(el('legend', 'visually-hidden', `Select ${item.selectCount ?? 2} options`));

      const order = attempt.optionOrders[item.id] ?? (item.options ?? []).map((o) => o.id);
      const optMap = new Map((item.options ?? []).map((o) => [o.id, o]));
      const chosenSet = new Set(
        typeof currentResponse === 'object' && currentResponse && 'optionIds' in currentResponse ? currentResponse.optionIds : [],
      );
      const correctSet = isChecked ? new Set((item.answer as MultiAnswer).optionIds) : null;

      for (const oid of order) {
        const opt = optMap.get(oid);
        if (!opt) continue;
        const lbl = el('label', 'prac-option');
        if (locked) lbl.classList.add('is-locked');
        if (isChecked && correctSet) {
          if (correctSet.has(oid)) lbl.classList.add('is-correct');
          else if (chosenSet.has(oid)) lbl.classList.add('is-wrong');
        }
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = oid;
        input.checked = chosenSet.has(oid);
        input.disabled = locked;
        input.addEventListener('change', () => {
          if (input.checked) chosenSet.add(oid);
          else chosenSet.delete(oid);
          const nextResp: QuizResponse | undefined = chosenSet.size > 0 ? { optionIds: [...chosenSet] } : undefined;
          void persist(applyResponse(attempt, item.id, nextResp, Date.now())).then(() => updateChrome());
        });
        lbl.append(input, elRich('span', undefined, opt.text));
        fs.append(lbl);
      }
      interactionBox.append(fs);
    } else if (item.type === 'matching') {
      const list = el('div', 'prac-match-list');
      const rOrder = attempt.matchingRightOrders[item.id] ?? (item.right ?? []).map((r) => r.id);
      const rightMap = new Map((item.right ?? []).map((r) => [r.id, r]));
      const existingPairs =
        typeof currentResponse === 'object' &&
        currentResponse !== null &&
        'pairs' in currentResponse &&
        Array.isArray(currentResponse.pairs)
          ? (currentResponse.pairs as { leftId: string; rightId: string }[])
          : [];
      const pairMap = new Map<string, string>(existingPairs.map((p) => [p.leftId, p.rightId]));

      for (const leftOpt of item.left ?? []) {
        const row = el('div', 'prac-match-row');
        const label = el('label', undefined, leftOpt.text);
        label.htmlFor = `match-${item.id}-${leftOpt.id}`;
        label.style.fontWeight = '600';

        const select = document.createElement('select');
        select.id = `match-${item.id}-${leftOpt.id}`;
        select.disabled = locked;
        const blank = document.createElement('option');
        blank.value = '';
        blank.textContent = 'Select match…';
        select.append(blank);

        for (const rid of rOrder) {
          const ro = rightMap.get(rid);
          if (!ro) continue;
          const optEl = document.createElement('option');
          optEl.value = rid;
          optEl.textContent = ro.text;
          if (pairMap.get(leftOpt.id) === rid) optEl.selected = true;
          select.append(optEl);
        }

        select.addEventListener('change', () => {
          if (select.value) pairMap.set(leftOpt.id, select.value);
          else pairMap.delete(leftOpt.id);
          const pairs = [...pairMap.entries()].map(([leftId, rightId]) => ({ leftId, rightId }));
          const nextResp: QuizResponse | undefined = pairs.length > 0 ? { pairs } : undefined;
          void persist(applyResponse(attempt, item.id, nextResp, Date.now())).then(() => updateChrome());
        });

        row.append(label, select);
        list.append(row);
      }
      interactionBox.append(list);
    } else if (item.type === 'ordering') {
      const list = el('ol', 'prac-order-list');
      list.style.listStyle = 'none';
      list.style.padding = '0';
      list.style.margin = '0';
      const optMap = new Map((item.options ?? []).map((o) => [o.id, o]));
      const currentOrder =
        typeof currentResponse === 'object' && currentResponse && 'optionIds' in currentResponse && currentResponse.optionIds.length > 0
          ? [...currentResponse.optionIds]
          : [...(attempt.optionOrders[item.id] ?? (item.options ?? []).map((o) => o.id))];

      const commitOrder = async (nextOrder: string[]) => {
        await persist(applyResponse(attempt, item.id, { optionIds: nextOrder }, Date.now()));
        renderQuestion(false);
      };

      currentOrder.forEach((oid, idx) => {
        const opt = optMap.get(oid);
        if (!opt) return;
        const li = el('li', 'prac-order-row');
        li.append(el('span', 'prac-order-idx', `${idx + 1}.`), el('span', undefined, opt.text));
        const btns = el('div', 'prac-order-btns');
        const up = el('button', 'btn prac-btn-sm', 'Up');
        up.type = 'button';
        up.disabled = locked || idx === 0;
        up.setAttribute('aria-label', `Move "${opt.text}" up`);
        up.addEventListener('click', () => {
          const next = [...currentOrder];
          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
          void commitOrder(next);
        });

        const down = el('button', 'btn prac-btn-sm', 'Down');
        down.type = 'button';
        down.disabled = locked || idx === currentOrder.length - 1;
        down.setAttribute('aria-label', `Move "${opt.text}" down`);
        down.addEventListener('click', () => {
          const next = [...currentOrder];
          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
          void commitOrder(next);
        });
        btns.append(up, down);
        li.append(btns);
        list.append(li);
      });
      interactionBox.append(list);
    } else if (item.type === 'input') {
      const ans = item.answer as InputAnswer;
      const wrap = el('div', 'prac-field');
      const lbl = el('label', undefined, `Answer (${FORMAT_HINTS[ans.format]})`);
      lbl.htmlFor = `input-${item.id}`;
      const input = el('input', 'prac-text-input');
      input.id = `input-${item.id}`;
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.disabled = locked;
      input.value = typeof currentResponse === 'string' ? currentResponse : '';
      input.placeholder = FORMAT_HINTS[ans.format];
      input.addEventListener('input', () => {
        const val = input.value;
        void persist(applyResponse(attempt, item.id, val.length > 0 ? val : undefined, Date.now())).then(() =>
          updateChrome(),
        );
      });
      wrap.append(lbl, input);
      interactionBox.append(wrap);
    } else if (item.type === 'structured') {
      const list = el('div', 'prac-struct-list');
      const currentObj: Record<string, string> =
        typeof currentResponse === 'object' &&
        currentResponse !== null &&
        !('optionId' in currentResponse) &&
        !('optionIds' in currentResponse) &&
        !('pairs' in currentResponse)
          ? { ...(currentResponse as Record<string, string>) }
          : {};

      for (const field of item.fields ?? []) {
        const card = el('div', 'prac-struct-field');
        const head = el('div', 'prac-struct-head');
        const lbl = el('label', undefined, field.label);
        lbl.htmlFor = `sf-${item.id}-${field.id}`;
        head.append(lbl, el('span', 'tag', `${field.points} ${field.points === 1 ? 'pt' : 'pts'}`));
        card.append(head);

        if (field.format === 'choice' && field.options) {
          const select = document.createElement('select');
          select.id = `sf-${item.id}-${field.id}`;
          select.disabled = locked;
          const blank = document.createElement('option');
          blank.value = '';
          blank.textContent = 'Select option…';
          select.append(blank);
          for (const opt of field.options) {
            const o = document.createElement('option');
            o.value = opt.id;
            o.textContent = opt.text;
            if (currentObj[field.id] === opt.id) o.selected = true;
            select.append(o);
          }
          select.addEventListener('change', () => {
            if (select.value) currentObj[field.id] = select.value;
            else delete currentObj[field.id];
            const nextResp = Object.keys(currentObj).length > 0 ? { ...currentObj } : undefined;
            void persist(applyResponse(attempt, item.id, nextResp, Date.now())).then(() => updateChrome());
          });
          card.append(select);
        } else {
          const input = el('input', 'prac-text-input');
          input.id = `sf-${item.id}-${field.id}`;
          input.type = 'text';
          input.autocomplete = 'off';
          input.spellcheck = false;
          input.disabled = locked;
          input.placeholder = field.placeholder ?? FORMAT_HINTS[field.format];
          input.value = currentObj[field.id] ?? '';
          input.addEventListener('input', () => {
            if (input.value.length > 0) currentObj[field.id] = input.value;
            else delete currentObj[field.id];
            const nextResp = Object.keys(currentObj).length > 0 ? { ...currentObj } : undefined;
            void persist(applyResponse(attempt, item.id, nextResp, Date.now())).then(() => updateChrome());
          });
          card.append(input);
        }
        list.append(card);
      }
      interactionBox.append(list);
    }

    mainCol.append(interactionBox);

    // Study mode hints (never rendered in timed/untimed modes)
    if (isStudy && item.hints && item.hints.length > 0) {
      const used = attempt.hintUsage[item.id] ?? 0;
      const hintArea = el('div');
      hintArea.style.marginTop = 'var(--sp-3)';
      for (let h = 0; h < used; h++) {
        const p = el('p', 'prac-banner', `Hint ${h + 1}: ${item.hints[h]}`);
        p.style.margin = 'var(--sp-2) 0';
        p.style.padding = 'var(--sp-2) var(--sp-3)';
        hintArea.append(p);
      }
      if (used < item.hints.length && !isChecked) {
        const hBtn = el('button', 'btn prac-btn-sm', `Show hint (${used}/${item.hints.length})`);
        hBtn.type = 'button';
        hBtn.addEventListener('click', async () => {
          await persist(revealNextHint(attempt, item, Date.now()));
          renderQuestion(false);
        });
        hintArea.append(hBtn);
      }
      mainCol.append(hintArea);
    }

    // Study mode feedback (only after Check Answer; zero answer leakage in timed/untimed DOM)
    if (isChecked && checkedGradeCache[item.id]) {
      mainCol.append(renderFeedbackPanel(item, checkedGradeCache[item.id]));
    }

    // Navigation & check actions
    const actions = el('div', 'prac-q-actions');
    const leftActs = el('div');
    leftActs.style.display = 'flex';
    leftActs.style.gap = 'var(--sp-2)';

    const prevBtn = el('button', 'btn', 'Previous');
    prevBtn.type = 'button';
    prevBtn.disabled = attempt.cursor <= 0 || attempt.strictForwardOnly;
    prevBtn.addEventListener('click', () => void navigateTo(attempt.cursor - 1, true));
    leftActs.append(prevBtn);

    if (isStudy && !isChecked) {
      const checkBtn = el('button', 'btn btn-primary', 'Check answer');
      checkBtn.type = 'button';
      checkBtn.disabled = readOnlyConflict;
      checkBtn.addEventListener('click', async () => {
        // For ordering, ensure default displayed order counts if user hits Check immediately
        if (item.type === 'ordering' && !attempt.responses[item.id]) {
          const fallbackOrder = attempt.optionOrders[item.id] ?? (item.options ?? []).map((o) => o.id);
          attempt = applyResponse(attempt, item.id, { optionIds: fallbackOrder }, Date.now());
        }
        const checked = checkStudyItem(attempt, set, item.id, Date.now());
        if (!checked) return;
        checkedGradeCache[item.id] = checked.grade;
        await persist(checked.attempt);
        renderQuestion(false);
      });
      leftActs.append(checkBtn);
    }

    const rightActs = el('div');
    rightActs.style.display = 'flex';
    rightActs.style.gap = 'var(--sp-2)';

    if (attempt.cursor < attempt.questionOrder.length - 1) {
      const nextBtn = el('button', isStudy && !isChecked ? 'btn' : 'btn btn-primary', 'Next');
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', () => void navigateTo(attempt.cursor + 1, true));
      rightActs.append(nextBtn);
    } else {
      const submitBtn = el('button', 'btn btn-primary', 'Submit assessment');
      submitBtn.type = 'button';
      submitBtn.addEventListener('click', () => openSubmitDialog());
      rightActs.append(submitBtn);
    }

    actions.append(leftActs, rightActs);
    mainCol.append(actions);

    if (splitLayout && exhibitContainer) {
      stage.append(exhibitContainer, mainCol);
    } else if (exhibitContainer) {
      mainCol.insertBefore(exhibitContainer, interactionBox);
      stage.append(mainCol);
    } else {
      stage.append(mainCol);
    }

    if (focusHeading) {
      heading.focus({ preventScroll: true });
    }
  };

  const openSubmitDialog = () => {
    const total = attempt.questionOrder.length;
    const ans = answeredCount();
    const unans = total - ans;
    const flagged = attempt.flaggedIds.length;
    submitSummaryEl.textContent = `Answered: ${ans} of ${total}. Unanswered: ${unans} (scored as 0). Flagged for review: ${flagged}.`;
    submitDialog.showModal();
  };

  root.querySelector('[data-open-submit]')!.addEventListener('click', openSubmitDialog);
  root.querySelector('[data-submit-cancel]')!.addEventListener('click', () => submitDialog.close());
  root.querySelector('[data-submit-confirm]')!.addEventListener('click', () => {
    submitDialog.close();
    void finishAttempt('submitted');
  });

  const navToggleBtn = root.querySelector<HTMLButtonElement>('[data-toggle-nav-panel]')!;
  navToggleBtn.addEventListener('click', () => {
    const collapsed = grid.classList.toggle('is-nav-collapsed');
    navToggleBtn.setAttribute('aria-expanded', String(!collapsed));
  });

  root.querySelector('[data-mobile-prev]')!.addEventListener('click', () => void navigateTo(attempt.cursor - 1, true));
  root.querySelector('[data-mobile-next]')!.addEventListener('click', () => void navigateTo(attempt.cursor + 1, true));
  root.querySelector('[data-mobile-nav-open]')!.addEventListener('click', () => {
    renderNavigatorGrid(navDialogGrid, true);
    navDialog.showModal();
  });
  root.querySelector('[data-nav-dialog-close]')!.addEventListener('click', () => navDialog.close());

  root.querySelector('[data-conflict-reload]')!.addEventListener('click', async () => {
    const latest = await store.getAttempt(attempt.id);
    if (!latest) return;
    if (latest.status === 'submitted' || latest.status === 'expired') {
      location.replace(appUrl(`/practice/results/?attempt=${encodeURIComponent(latest.id)}`));
      return;
    }
    attempt = latest;
    readOnlyConflict = false;
    conflictBanner.hidden = true;
    saveStatusEl.textContent = 'Saved';
    renderQuestion(false);
  });

  root.querySelector('[data-conflict-takeover]')!.addEventListener('click', async () => {
    const latest = await store.getAttempt(attempt.id);
    const nextRev = Math.max(attempt.revision + 1, (latest?.revision ?? 0) + 1);
    readOnlyConflict = false;
    await persist({ ...attempt, revision: nextRev, lastSavedAt: Date.now() }, true);
    renderQuestion(false);
  });

  store.subscribeUpdates((msg) => {
    if (msg.type === 'attempt-updated' && msg.attemptId === attempt.id && (msg.revision ?? 0) > attempt.revision) {
      readOnlyConflict = true;
      conflictBanner.hidden = false;
      saveStatusEl.textContent = 'Read-only (updated elsewhere)';
    }
  });

  // Visibility & focus handlers for autosave + timed expiration
  document.addEventListener('visibilitychange', () => {
    if (attempt.deadlineAt !== null && isExpired(attempt, Date.now())) {
      void finishAttempt('expired');
      return;
    }
    if (document.visibilityState === 'hidden' && !readOnlyConflict) {
      void store.saveAttempt(attempt);
    } else if (document.visibilityState === 'visible') {
      updateTimerDisplay();
    }
  });
  window.addEventListener('focus', () => updateTimerDisplay());

  // Opt-in keyboard shortcuts
  if (prefs.keyboardShortcuts) {
    document.addEventListener('keydown', (e) => {
      if (submitDialog.open || navDialog.open) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName))) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'p') {
        if (attempt.cursor > 0 && !attempt.strictForwardOnly) {
          e.preventDefault();
          void navigateTo(attempt.cursor - 1, true);
        }
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') {
        if (attempt.cursor < attempt.questionOrder.length - 1) {
          e.preventDefault();
          void navigateTo(attempt.cursor + 1, true);
        }
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        const qid = attempt.questionOrder[attempt.cursor];
        if (!readOnlyConflict) void persist(toggleFlag(attempt, qid, Date.now())).then(() => renderQuestion(false));
      }
    });
  }

  bar.hidden = false;
  grid.hidden = false;
  dock.hidden = false;
  updateTimerDisplay();
  if (attempt.deadlineAt !== null) {
    timerHandle = window.setInterval(updateTimerDisplay, 1000);
  }
  renderQuestion(false);
}

const docWithPrerender = document as Document & { prerendering?: boolean };
if (docWithPrerender.prerendering) {
  document.addEventListener(
    'prerenderingchange',
    () => {
      void initRunner();
    },
    { once: true },
  );
} else {
  void initRunner();
}
