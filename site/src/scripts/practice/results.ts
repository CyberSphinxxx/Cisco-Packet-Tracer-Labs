import { buildVirtualReviewSet, createAttempt } from '../../lib/practice/attempt';
import { domainLabel } from '../../lib/practice/blueprints';
import { formatBlueprintLabel } from '../../lib/practice/display-copy';
import { formatExpectedDisplay } from '../../lib/practice/grade';
import { getPracticeStore, loadPrefs } from '../../lib/practice/storage';
import type {
  InputAnswer,
  ItemGradeResult,
  MatchingAnswer,
  MultiAnswer,
  OrderingAnswer,
  QuizItem,
  QuizResponse,
  SingleAnswer,
} from '../../lib/practice/types';
import {
  appUrl,
  createStatusBadge,
  createStatusIcon,
  el,
  elRich,
  formatDurationMs,
  formatShortDate,
  newAttemptId,
  newSeed,
  renderExhibit,
  type StatusIconName,
  type StatusKind,
} from './ui-shared';

const ACRONYMS = new Map<string, string>([
  ['ipv4', 'IPv4'],
  ['ipv6', 'IPv6'],
  ['vlsm', 'VLSM'],
  ['flsm', 'FLSM'],
  ['cidr', 'CIDR'],
  ['dhcp', 'DHCP'],
  ['dns', 'DNS'],
  ['ospf', 'OSPF'],
  ['stp', 'STP'],
  ['acl', 'ACL'],
  ['vlan', 'VLAN'],
  ['nat', 'NAT'],
  ['pat', 'PAT'],
  ['mac', 'MAC'],
  ['tcp', 'TCP'],
  ['udp', 'UDP'],
  ['ssh', 'SSH'],
  ['eui', 'EUI'],
  ['ios', 'IOS'],
]);

function formatToolLabel(slug: string): string {
  return slug
    .split('-')
    .map((part) => ACRONYMS.get(part.toLowerCase()) ?? part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function plainPreview(text: string, maxLen = 115): string {
  const clean = text.replace(/`([^`]+)`/g, '$1').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

type GradeState = 'correct' | 'partial' | 'incorrect' | 'unanswered';

function gradeStateOf(grade: ItemGradeResult): GradeState {
  if (grade.correct) return 'correct';
  if (grade.partial) return 'partial';
  if (!grade.answered) return 'unanswered';
  return 'incorrect';
}

function gradeBadgeMeta(grade: ItemGradeResult): { kind: StatusKind; icon: StatusIconName; label: string } {
  const pts = `${grade.earnedPoints}/${grade.possiblePoints} ${grade.possiblePoints === 1 ? 'pt' : 'pts'}`;
  if (grade.correct) return { kind: 'ok', icon: 'check', label: `Correct · ${pts}` };
  if (grade.partial) return { kind: 'warn', icon: 'partial', label: `Partial credit · ${pts}` };
  if (!grade.answered) return { kind: 'neutral', icon: 'minus', label: `Unanswered · ${pts}` };
  return { kind: 'err', icon: 'x', label: `Incorrect · ${pts}` };
}

function makeAnswerBox(
  title: string,
  kind: StatusKind,
  icon: StatusIconName,
  content: string | HTMLElement,
  opts: { mono?: boolean } = {},
): HTMLElement {
  const box = el('div', `prac-ans-box is-${kind}`);
  const head = el('div', 'prac-ans-box-head');
  head.append(createStatusIcon(icon), el('span', undefined, title));
  box.append(head);
  if (typeof content === 'string') {
    const val = elRich('div', opts.mono ? 'prac-ans-val is-mono' : 'prac-ans-val', content);
    box.append(val);
  } else {
    box.append(content);
  }
  return box;
}

function renderAnswerComparison(
  item: QuizItem,
  grade: ItemGradeResult,
  resp: QuizResponse | undefined,
  attemptOptionOrder: string[] | undefined,
): HTMLElement {
  const wrap = el('div', 'prac-ans-compare');

  if (item.type === 'single') {
    const ans = item.answer as SingleAnswer;
    const expectedText = item.options?.find((o) => o.id === ans.optionId)?.text ?? ans.optionId;
    const chosenId =
      resp && typeof resp === 'object' && 'optionId' in resp && typeof resp.optionId === 'string' ? resp.optionId : '';
    const actualText = chosenId ? item.options?.find((o) => o.id === chosenId)?.text ?? chosenId : '';

    if (grade.correct) {
      wrap.append(makeAnswerBox('Your answer (correct)', 'ok', 'check', actualText));
    } else {
      const grid = el('div', 'prac-ans-grid');
      if (!grade.answered || !actualText) {
        grid.append(makeAnswerBox('Your answer', 'neutral', 'minus', 'No response selected'));
      } else {
        grid.append(makeAnswerBox('Your answer', 'err', 'x', actualText));
      }
      grid.append(makeAnswerBox('Expected answer', 'ok', 'check', expectedText));
      wrap.append(grid);
    }
    return wrap;
  }

  if (item.type === 'multi') {
    const ans = item.answer as MultiAnswer;
    const expectedSet = new Set(ans.optionIds);
    const chosenSet = new Set(
      resp && typeof resp === 'object' && 'optionIds' in resp && Array.isArray(resp.optionIds)
        ? (resp.optionIds as string[])
        : [],
    );
    const order = attemptOptionOrder ?? (item.options ?? []).map((o) => o.id);
    const optMap = new Map((item.options ?? []).map((o) => [o.id, o.text]));

    const title = el('p', 'prac-ans-section-label', 'Option-by-option comparison');
    const ul = el('ul', 'prac-ans-list');
    for (const oid of order) {
      const text = optMap.get(oid) ?? oid;
      const isChosen = chosenSet.has(oid);
      const isExpected = expectedSet.has(oid);
      let rowClass = 'prac-ans-opt';
      let badge: HTMLElement;
      if (isChosen && isExpected) {
        rowClass += ' is-ok';
        badge = createStatusBadge('ok', 'check', 'Selected · Correct');
      } else if (isChosen && !isExpected) {
        rowClass += ' is-err';
        badge = createStatusBadge('err', 'x', 'Selected · Incorrect');
      } else if (!isChosen && isExpected) {
        rowClass += ' is-warn';
        badge = createStatusBadge('warn', 'partial', 'Missed · Expected');
      } else {
        badge = el('span', 'prac-ans-muted', 'Not selected');
      }
      const li = el('li', rowClass);
      li.append(elRich('span', 'prac-ans-opt-text', text), badge);
      ul.append(li);
    }
    wrap.append(title, ul);
    return wrap;
  }

  if (item.type === 'matching') {
    const ans = item.answer as MatchingAnswer;
    const rMap = new Map((item.right ?? []).map((r) => [r.id, r.text]));
    const expectedByLeft = new Map(ans.pairs.map((p) => [p.leftId, p.rightId]));
    const actualPairs =
      resp && typeof resp === 'object' && 'pairs' in resp && Array.isArray(resp.pairs)
        ? (resp.pairs as { leftId: string; rightId: string }[])
        : [];
    const actualByLeft = new Map(actualPairs.map((p) => [p.leftId, p.rightId]));

    const tbl = el('div', 'prac-match-compare');
    for (const leftOpt of item.left ?? []) {
      const expId = expectedByLeft.get(leftOpt.id) ?? '';
      const actId = actualByLeft.get(leftOpt.id) ?? '';
      const expText = rMap.get(expId) ?? expId;
      const actText = actId ? rMap.get(actId) ?? actId : '';
      const isRight = Boolean(actId) && actId === expId;

      const row = el('div', `prac-match-compare-row ${!actId ? 'is-neutral' : isRight ? 'is-ok' : 'is-err'}`);
      const promptCol = el('div', 'prac-match-prompt');
      promptCol.append(el('span', 'prac-ans-col-label', 'Item'), elRich('strong', undefined, leftOpt.text));

      const actCol = el('div', 'prac-match-col');
      actCol.append(
        el('span', 'prac-ans-col-label', 'Your match'),
        actId
          ? createStatusBadge(isRight ? 'ok' : 'err', isRight ? 'check' : 'x', actText)
          : createStatusBadge('neutral', 'minus', 'Unanswered'),
      );

      const expCol = el('div', 'prac-match-col');
      expCol.append(el('span', 'prac-ans-col-label', 'Expected match'), elRich('span', 'prac-ans-expected-val', expText));

      row.append(promptCol, actCol, expCol);
      tbl.append(row);
    }
    wrap.append(tbl);
    return wrap;
  }

  if (item.type === 'ordering') {
    const ans = item.answer as OrderingAnswer;
    const optMap = new Map((item.options ?? []).map((o) => [o.id, o.text]));
    const actualIds =
      resp && typeof resp === 'object' && 'optionIds' in resp && Array.isArray(resp.optionIds)
        ? (resp.optionIds as string[])
        : [];

    const grid = el('div', 'prac-ans-grid');
    const actList = el('ol', 'prac-order-compare');
    if (actualIds.length === 0) {
      grid.append(makeAnswerBox('Your sequence', 'neutral', 'minus', 'No sequence submitted'));
    } else {
      actualIds.forEach((oid, idx) => {
        const matchPos = ans.optionIds[idx] === oid;
        const li = el('li', matchPos ? 'is-ok' : 'is-err');
        li.append(
          el('span', 'prac-order-num', `${idx + 1}.`),
          elRich('span', 'prac-order-txt', optMap.get(oid) ?? oid),
          createStatusIcon(matchPos ? 'check' : 'x'),
        );
        actList.append(li);
      });
      grid.append(makeAnswerBox('Your sequence', grade.correct ? 'ok' : 'err', grade.correct ? 'check' : 'x', actList));
    }

    if (!grade.correct) {
      const expList = el('ol', 'prac-order-compare');
      ans.optionIds.forEach((oid, idx) => {
        const li = el('li', 'is-ok');
        li.append(
          el('span', 'prac-order-num', `${idx + 1}.`),
          elRich('span', 'prac-order-txt', optMap.get(oid) ?? oid),
        );
        expList.append(li);
      });
      grid.append(makeAnswerBox('Expected sequence', 'ok', 'check', expList));
    }
    wrap.append(grid);
    return wrap;
  }

  if (item.type === 'input') {
    const ans = item.answer as InputAnswer;
    const expectedStr = formatExpectedDisplay(ans.format, ans.value);
    const rawActual = typeof resp === 'string' ? resp.trim() : '';

    if (grade.correct) {
      const box = makeAnswerBox('Your answer (correct)', 'ok', 'check', rawActual || expectedStr, { mono: true });
      wrap.append(box);
      if (rawActual && rawActual !== expectedStr) {
        wrap.append(makeAnswerBox('Canonical form', 'neutral', 'check', expectedStr, { mono: true }));
      }
    } else {
      const grid = el('div', 'prac-ans-grid');
      if (!grade.answered || !rawActual) {
        grid.append(makeAnswerBox('Your answer', 'neutral', 'minus', 'No response entered'));
      } else {
        grid.append(makeAnswerBox('Your answer', 'err', 'x', rawActual, { mono: true }));
      }
      const expDisplay = ans.alternatives && ans.alternatives.length > 0
        ? `${expectedStr} (also accepted: ${ans.alternatives.join(', ')})`
        : expectedStr;
      grid.append(makeAnswerBox('Expected answer', 'ok', 'check', expDisplay, { mono: true }));
      wrap.append(grid);
    }
    return wrap;
  }

  if (item.type === 'structured' && grade.fieldDetails) {
    const title = el('p', 'prac-ans-section-label', 'Field-by-field grading');
    const list = el('div', 'prac-struct-compare');
    for (const fd of grade.fieldDetails) {
      const fState: StatusKind = fd.correct ? 'ok' : fd.answered ? 'err' : 'neutral';
      const fIcon: StatusIconName = fd.correct ? 'check' : fd.answered ? 'x' : 'minus';
      const fText = fd.correct ? 'Full credit' : fd.answered ? 'Incorrect' : 'Blank';
      const ptsText = `${fd.earnedPoints}/${fd.possiblePoints} ${fd.possiblePoints === 1 ? 'pt' : 'pts'}`;

      const row = el('div', `prac-struct-compare-row is-${fState}`);
      const head = el('div', 'prac-struct-compare-head');
      head.append(
        el('strong', undefined, fd.label),
        el('div', 'prac-struct-compare-badges'),
      );
      head.querySelector('.prac-struct-compare-badges')!.append(
        createStatusBadge(fState, fIcon, `${fText} · ${ptsText}`),
      );
      row.append(head);

      const vals = el('div', 'prac-struct-compare-vals');
      const actDiv = el('div');
      actDiv.append(
        el('span', 'prac-ans-col-label', 'Your answer'),
        el('code', 'prac-ans-code', fd.actualDisplay || 'No response'),
      );
      vals.append(actDiv);

      if (!fd.correct) {
        const expDiv = el('div');
        expDiv.append(
          el('span', 'prac-ans-col-label', 'Expected'),
          el('code', 'prac-ans-code is-expected', fd.expectedDisplay),
        );
        vals.append(expDiv);
      }
      row.append(vals);
      list.append(row);
    }
    wrap.append(title, list);
    return wrap;
  }

  return wrap;
}

async function initResults() {
  const root = document.querySelector<HTMLElement>('[data-results-root]');
  if (!root) return;

  const errBox = root.querySelector<HTMLElement>('[data-results-error]')!;
  const errMsg = root.querySelector<HTMLElement>('[data-results-error-msg]')!;
  const content = root.querySelector<HTMLElement>('[data-results-content]')!;

  const attemptId = new URLSearchParams(location.search).get('attempt')?.trim();
  if (!attemptId) {
    errMsg.textContent = 'No attempt ID provided. Open a completed assessment from Practice progress.';
    errBox.hidden = false;
    return;
  }

  const store = await getPracticeStore();
  const attempt = await store.getAttempt(attemptId);
  if (!attempt) {
    errMsg.textContent = 'That attempt record was not found in local storage.';
    errBox.hidden = false;
    return;
  }

  if (attempt.status === 'active') {
    location.replace(appUrl(`/practice/session/?attempt=${encodeURIComponent(attempt.id)}`));
    return;
  }

  const snapshot = await store.getSnapshot(attempt.snapshotKey);
  if (!snapshot || !attempt.summary || !attempt.itemGrades) {
    errMsg.textContent = 'The pinned question snapshot or grade summary for this attempt is missing.';
    errBox.hidden = false;
    return;
  }

  const set = snapshot.set;
  const prefs = loadPrefs();
  const summary = attempt.summary;
  const itemGrades = attempt.itemGrades;
  const itemMap = new Map(set.items.map((i) => [i.id, i]));

  // Status badge & header
  const statusBadgeMount = root.querySelector<HTMLElement>('[data-res-status-badge]')!;
  const isExpired = attempt.status === 'expired';
  const metTarget = summary.percent >= prefs.targetPercent;
  statusBadgeMount.replaceChildren();
  if (isExpired) {
    statusBadgeMount.className = 'status-badge status-warn';
    statusBadgeMount.append(createStatusIcon('partial'), el('span', undefined, 'Time expired — auto-submitted'));
  } else {
    statusBadgeMount.className = metTarget ? 'status-badge status-ok' : 'status-badge status-info';
    statusBadgeMount.append(createStatusIcon('check'), el('span', undefined, 'Assessment complete'));
  }

  root.querySelector<HTMLElement>('[data-res-date]')!.textContent =
    `Completed ${formatShortDate(attempt.completedAt ?? attempt.lastSavedAt)}`;
  root.querySelector<HTMLElement>('[data-res-title]')!.textContent = attempt.setTitle;
  const bpLabel = formatBlueprintLabel(attempt.blueprint) ?? 'Independent practice';
  const modeLabel =
    attempt.mode === 'timed'
      ? attempt.accommodatedTiming
        ? 'Timed (extended)'
        : 'Timed mock'
      : attempt.mode === 'untimed'
        ? 'Untimed exam'
        : attempt.mode === 'review'
          ? 'Mistake review'
          : 'Study mode';
  root.querySelector<HTMLElement>('[data-res-meta]')!.textContent =
    `${bpLabel} · ${modeLabel} · ${summary.totalItems} ${summary.totalItems === 1 ? 'item' : 'items'}`;

  // Score hero + breakdown KPIs (preserving [data-res-kpis] .prac-kpi)
  const kpiMount = root.querySelector<HTMLElement>('[data-res-kpis]')!;
  kpiMount.replaceChildren();

  const heroCard = el('div', 'prac-kpi prac-kpi-primary');
  const heroTop = el('div', 'prac-kpi-primary-top');
  heroTop.append(
    el('div', 'prac-kpi-label', 'Practice score'),
    el('span', 'prac-kpi-points', `${summary.earnedPoints} / ${summary.possiblePoints} weighted pts`),
  );
  const heroVal = el('div', 'prac-kpi-val prac-kpi-val-lg', `${summary.percent}%`);

  const targetBarWrap = el('div', 'prac-target-bar-wrap');
  const targetTrack = el('div', 'prac-bar-track prac-target-track');
  const targetFill = el('div', `prac-bar-fill ${metTarget ? 'is-ok' : 'is-warn'}`);
  targetFill.style.width = `${summary.percent}%`;
  const targetMarker = el('span', 'prac-target-marker');
  targetMarker.style.left = `${prefs.targetPercent}%`;
  targetMarker.title = `Local target: ${prefs.targetPercent}%`;
  targetTrack.append(targetFill, targetMarker);

  const delta = summary.percent - prefs.targetPercent;
  const targetNoteText =
    delta >= 0
      ? `${delta === 0 ? 'Matched' : `${delta}% above`} your ${prefs.targetPercent}% local practice target (informal study benchmark, not an official exam score).`
      : `${Math.abs(delta)}% below your ${prefs.targetPercent}% local practice target (informal study benchmark, not an official exam score).`;
  targetBarWrap.append(targetTrack, el('p', 'prac-target-note', targetNoteText));
  heroCard.append(heroTop, heroVal, targetBarWrap);
  kpiMount.append(heroCard);

  const subKpis: { label: string; value: string; tone?: StatusKind }[] = [
    { label: 'Correct', value: String(summary.correctCount), tone: 'ok' },
    { label: 'Partial', value: String(summary.partialCount), tone: 'warn' },
    { label: 'Incorrect', value: String(summary.incorrectCount), tone: 'err' },
    { label: 'Unanswered', value: String(summary.unansweredCount), tone: 'neutral' },
    { label: 'Time spent', value: formatDurationMs(summary.durationMs) },
  ];
  for (const k of subKpis) {
    const card = el('div', `prac-kpi${k.tone ? ` is-${k.tone}` : ''}`);
    const lbl = el('div', 'prac-kpi-label');
    if (k.tone) {
      lbl.append(el('span', `prac-kpi-dot is-${k.tone}`), el('span', undefined, k.label));
    } else {
      lbl.textContent = k.label;
    }
    card.append(lbl, el('div', 'prac-kpi-val', k.value));
    kpiMount.append(card);
  }

  // Domain breakdown + weak areas (n >= 5 only)
  const domBox = root.querySelector<HTMLElement>('[data-res-domains]')!;
  if (summary.domainBreakdown.length > 0) {
    domBox.hidden = false;
    const list = root.querySelector<HTMLElement>('[data-res-domain-list]')!;
    list.replaceChildren();
    const weakAreas: string[] = [];

    for (const d of summary.domainBreakdown) {
      const row = el('div', 'prac-domain-row');
      const head = el('div', 'prac-domain-head');
      head.append(
        el('strong', undefined, d.label),
        el('span', 'prac-domain-stat', `${d.accuracyPercent}% · ${d.earnedPoints}/${d.possiblePoints} pts · n=${d.itemCount}`),
      );
      const track = el('div', 'prac-bar-track');
      const fill = el('div', 'prac-bar-fill');
      fill.style.width = `${d.accuracyPercent}%`;
      fill.classList.add(d.accuracyPercent >= prefs.targetPercent ? 'is-ok' : 'is-warn');
      track.append(fill);
      row.append(head, track);
      list.append(row);

      if (d.itemCount >= 5 && d.accuracyPercent < prefs.targetPercent) {
        weakAreas.push(`${d.label} (${d.accuracyPercent}%, n=${d.itemCount})`);
      }
    }

    const weakEl = root.querySelector<HTMLElement>('[data-res-weak-note]')!;
    if (weakAreas.length > 0) {
      weakEl.textContent = `Suggested focus areas (sample size n >= 5, below your ${prefs.targetPercent}% target): ${weakAreas.join('; ')}.`;
      weakEl.hidden = false;
    }
  }

  // Action buttons
  const retakeLink = root.querySelector<HTMLAnchorElement>('[data-res-retake]')!;
  if (attempt.virtualSourceRefs) {
    retakeLink.hidden = true;
  } else {
    retakeLink.href = appUrl(`/practice/sets/${encodeURIComponent(attempt.setSlug)}/`);
  }

  const missedIds = attempt.questionOrder.filter((id) => {
    const g = itemGrades[id];
    return g && !g.correct;
  });

  const retryBtn = root.querySelector<HTMLButtonElement>('[data-res-retry-missed]')!;
  if (missedIds.length > 0) {
    retryBtn.hidden = false;
    retryBtn.textContent = `Retry ${missedIds.length} missed ${missedIds.length === 1 ? 'item' : 'items'}`;
    retryBtn.addEventListener('click', async () => {
      const entries = missedIds
        .map((id) => itemMap.get(id))
        .filter((it): it is QuizItem => Boolean(it))
        .map((it) => ({ sourceSet: set, item: it }));
      if (entries.length === 0) return;
      const { set: vSet, refs } = buildVirtualReviewSet(
        `Retry missed: ${attempt.setTitle}`,
        'Focused new attempt built from missed and unanswered items of your prior session.',
        entries,
        `retry-${attempt.setSlug}`,
      );
      const hash = `retry-${Date.now()}`;
      const newAtt = createAttempt(vSet, hash, {
        id: newAttemptId(),
        mode: 'review',
        seed: newSeed(),
        shuffleQuestions: false,
        shuffleOptions: true,
        virtualSourceRefs: refs,
      });
      await store.saveSnapshot({
        snapshotKey: newAtt.snapshotKey,
        setId: vSet.id,
        setVersion: vSet.setVersion,
        contentHash: hash,
        savedAt: Date.now(),
        set: vSet,
      });
      await store.saveAttempt(newAtt, true);
      location.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(newAtt.id)}`);
    });
  }

  // Related tools & labs from set
  const relatedLabIds = new Set<string>(set.relatedLabIds ?? []);
  const relatedTools = new Set<string>(set.relatedToolSlugs ?? []);
  for (const it of set.items) {
    it.relatedLabIds?.forEach((l) => relatedLabIds.add(l));
    it.relatedToolSlugs?.forEach((t) => relatedTools.add(t));
  }
  const relBox = root.querySelector<HTMLElement>('[data-res-related]')!;
  if (relatedTools.size > 0 || relatedLabIds.size > 0) {
    relBox.hidden = false;
    const relList = root.querySelector<HTMLElement>('[data-res-related-links]')!;
    relList.replaceChildren();
    for (const t of relatedTools) {
      const a = el('a', 'chip', `${formatToolLabel(t)} →`);
      a.href = appUrl(`/tools/${encodeURIComponent(t)}/`);
      relList.append(a);
    }
    for (const labId of relatedLabIds) {
      const a = el('a', 'chip', `Lab ${labId} →`);
      a.href = appUrl(`/labs/?q=${encodeURIComponent(labId)}`);
      relList.append(a);
    }
  }

  // Compute exact filter counts from attempt.questionOrder + itemGrades
  const filterCounts = {
    all: 0,
    missed: 0,
    incorrect: 0,
    partial: 0,
    flagged: 0,
    correct: 0,
    unanswered: 0,
  };
  for (const qid of attempt.questionOrder) {
    const g = itemGrades[qid];
    if (!itemMap.has(qid) || !g) continue;
    filterCounts.all++;
    if (!g.correct) filterCounts.missed++;
    if (g.correct) filterCounts.correct++;
    else if (g.partial) filterCounts.partial++;
    else if (!g.answered) filterCounts.unanswered++;
    else filterCounts.incorrect++;
    if (attempt.flaggedIds.includes(qid)) filterCounts.flagged++;
  }

  const filterBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-review-filter]')];
  const baseLabels: Record<string, string> = {
    all: 'All',
    missed: 'Missed & incomplete',
    incorrect: 'Incorrect',
    partial: 'Partial',
    flagged: 'Flagged',
    correct: 'Correct',
    unanswered: 'Unanswered',
  };
  for (const btn of filterBtns) {
    const key = btn.dataset.reviewFilter ?? 'all';
    const cnt = filterCounts[key as keyof typeof filterCounts] ?? 0;
    btn.textContent = `${baseLabels[key] ?? key} (${cnt})`;
    if (key !== 'all' && cnt === 0) {
      btn.classList.add('is-zero');
    }
  }

  const reviewList = root.querySelector<HTMLElement>('[data-res-review-list]')!;
  const reviewCountEl = root.querySelector<HTMLElement>('[data-res-review-count]')!;
  const reviewEmptyEl = root.querySelector<HTMLElement>('[data-res-review-empty]')!;
  const expandAllBtn = root.querySelector<HTMLButtonElement>('[data-res-expand-all]')!;
  const collapseAllBtn = root.querySelector<HTMLButtonElement>('[data-res-collapse-all]')!;
  const clearFilterBtn = root.querySelector<HTMLButtonElement>('[data-res-clear-filter]')!;

  let activeFilter = 'all';
  const totalQuestions = attempt.questionOrder.length;
  const isLongExam = totalQuestions > 15;
  const lazyThreshold = totalQuestions > 20;

  const ensureExhibitMounted = (detailsEl: HTMLDetailsElement) => {
    const slot = detailsEl.querySelector<HTMLElement>('[data-lazy-exhibit]');
    if (!slot || slot.dataset.mounted === 'true') return;
    const qid = detailsEl.dataset.qid ?? '';
    const idxNum = Number(detailsEl.dataset.qnum ?? '1');
    const item = itemMap.get(qid);
    if (item?.exhibit) {
      slot.replaceWith(
        renderExhibit(item.exhibit, {
          allowCopy: true,
          highlightPaths: true,
          idSuffix: `res-${idxNum}`,
        }),
      );
    }
  };

  const renderReviewList = () => {
    reviewList.replaceChildren();
    let visibleCount = 0;

    attempt.questionOrder.forEach((qid, idx) => {
      const item = itemMap.get(qid);
      const grade = itemGrades[qid];
      if (!item || !grade) return;

      const isFlagged = attempt.flaggedIds.includes(qid);
      const state = gradeStateOf(grade);
      const match =
        activeFilter === 'all' ||
        (activeFilter === 'missed' && !grade.correct) ||
        (activeFilter === 'incorrect' && state === 'incorrect') ||
        (activeFilter === 'partial' && state === 'partial') ||
        (activeFilter === 'flagged' && isFlagged) ||
        (activeFilter === 'correct' && grade.correct) ||
        (activeFilter === 'unanswered' && !grade.answered);
      if (!match) return;
      visibleCount++;

      const details = el('details', 'prac-review-item') as HTMLDetailsElement;
      details.dataset.gradeState = state;
      details.dataset.qid = qid;
      details.dataset.qnum = String(idx + 1);
      const defaultOpen = !isLongExam || !grade.correct || activeFilter === 'correct';
      details.open = defaultOpen;

      const summaryEl = el('summary', 'prac-review-summary');
      const topLine = el('div', 'prac-review-summary-top');
      const leftMeta = el('div', 'prac-set-tags');
      leftMeta.append(el('span', 'prac-q-num', `Q${idx + 1}`));
      const badge = gradeBadgeMeta(grade);
      leftMeta.append(createStatusBadge(badge.kind, badge.icon, badge.label));
      if (isFlagged) {
        leftMeta.append(createStatusBadge('info', 'flag', 'Flagged'));
      }
      if (item.primaryDomain && set.blueprint) {
        leftMeta.append(el('span', 'prac-review-domain', domainLabel(set.blueprint, item.primaryDomain)));
      }
      topLine.append(leftMeta, el('span', 'prac-disclosure-chevron'));

      const preview = el('span', 'prac-review-preview', plainPreview(item.prompt));
      summaryEl.append(topLine, preview);
      details.append(summaryEl);

      const body = el('div', 'prac-review-body');
      const stem = elRich('h3', 'prac-review-prompt', item.prompt);
      body.append(stem);

      if (item.exhibit) {
        if (!defaultOpen && lazyThreshold) {
          const placeholder = el('div', 'prac-lazy-exhibit');
          placeholder.dataset.lazyExhibit = 'true';
          body.append(placeholder);
        } else {
          body.append(
            renderExhibit(item.exhibit, {
              allowCopy: true,
              highlightPaths: true,
              idSuffix: `res-${idx + 1}`,
            }),
          );
        }
      }

      body.append(renderAnswerComparison(item, grade, attempt.responses[qid], attempt.optionOrders[qid]));

      const expWrap = el('div', 'prac-review-explanation');
      expWrap.append(
        el('p', 'prac-review-section-label', 'Explanation'),
        elRich('p', 'prac-review-exp-text', item.explanation),
      );
      body.append(expWrap);

      if (item.sourceIds.length > 0) {
        const sLine = el('div', 'prac-review-sources');
        sLine.append(el('span', 'prac-review-sources-label', 'References: '));
        const linkList = el('span', 'prac-review-source-links');
        let rendered = 0;
        item.sourceIds.forEach((sid) => {
          const src = set.sources[sid];
          if (!src) return;
          if (rendered > 0) linkList.append(document.createTextNode(' · '));
          const a = el('a', undefined, src.title);
          a.href = src.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          linkList.append(a);
          rendered++;
        });
        if (rendered > 0) {
          sLine.append(linkList);
          body.append(sLine);
        }
      }

      details.addEventListener('toggle', () => {
        if (details.open) ensureExhibitMounted(details);
      });

      details.append(body);
      reviewList.append(details);
    });

    reviewEmptyEl.hidden = visibleCount > 0;
    expandAllBtn.disabled = visibleCount === 0;
    collapseAllBtn.disabled = visibleCount === 0;
    reviewCountEl.textContent =
      visibleCount === totalQuestions
        ? `Showing all ${totalQuestions} ${totalQuestions === 1 ? 'question' : 'questions'}`
        : `Showing ${visibleCount} of ${totalQuestions} questions (original numbering preserved)`;
  };

  const setFilter = (nextFilter: string) => {
    activeFilter = nextFilter;
    for (const b of filterBtns) {
      b.setAttribute('aria-pressed', String(b.dataset.reviewFilter === activeFilter));
    }
    renderReviewList();
  };

  for (const btn of filterBtns) {
    btn.addEventListener('click', () => {
      setFilter(btn.dataset.reviewFilter ?? 'all');
    });
  }

  clearFilterBtn.addEventListener('click', () => setFilter('all'));

  expandAllBtn.addEventListener('click', () => {
    for (const d of reviewList.querySelectorAll<HTMLDetailsElement>('details.prac-review-item')) {
      d.open = true;
      ensureExhibitMounted(d);
    }
  });

  collapseAllBtn.addEventListener('click', () => {
    for (const d of reviewList.querySelectorAll<HTMLDetailsElement>('details.prac-review-item')) {
      d.open = false;
    }
  });

  renderReviewList();
  content.hidden = false;
}

void initResults();
