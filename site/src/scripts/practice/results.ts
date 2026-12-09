import { buildVirtualReviewSet, createAttempt } from '../../lib/practice/attempt';
import { BLUEPRINTS, domainLabel } from '../../lib/practice/blueprints';
import { formatExpectedDisplay } from '../../lib/practice/grade';
import { getPracticeStore, loadPrefs } from '../../lib/practice/storage';
import type {
  InputAnswer,
  MatchingAnswer,
  MultiAnswer,
  OrderingAnswer,
  QuizItem,
  QuizResponse,
  SingleAnswer,
} from '../../lib/practice/types';
import { appUrl, el, elRich, formatDurationMs, formatShortDate, newAttemptId, newSeed, renderExhibit } from './ui-shared';

function formatUserResponse(item: QuizItem, resp: QuizResponse | undefined): string {
  if (resp === undefined || resp === null) return 'Unanswered';
  if (item.type === 'single' && typeof resp === 'object' && 'optionId' in resp) {
    return item.options?.find((o) => o.id === resp.optionId)?.text ?? resp.optionId;
  }
  if (item.type === 'multi' && typeof resp === 'object' && 'optionIds' in resp && Array.isArray(resp.optionIds)) {
    const map = new Map((item.options ?? []).map((o) => [o.id, o.text]));
    return (resp.optionIds as string[]).map((id) => map.get(id) ?? id).join('; ') || 'Unanswered';
  }
  if (item.type === 'matching' && typeof resp === 'object' && 'pairs' in resp && Array.isArray(resp.pairs)) {
    const lMap = new Map((item.left ?? []).map((l) => [l.id, l.text]));
    const rMap = new Map((item.right ?? []).map((r) => [r.id, r.text]));
    return (resp.pairs as { leftId: string; rightId: string }[])
      .map((p) => `${lMap.get(p.leftId) ?? p.leftId} -> ${rMap.get(p.rightId) ?? p.rightId}`)
      .join('; ');
  }
  if (item.type === 'ordering' && typeof resp === 'object' && 'optionIds' in resp && Array.isArray(resp.optionIds)) {
    const map = new Map((item.options ?? []).map((o) => [o.id, o.text]));
    return (resp.optionIds as string[]).map((id, i) => `${i + 1}. ${map.get(id) ?? id}`).join(' | ');
  }
  if (item.type === 'input' && typeof resp === 'string') return resp;
  return JSON.stringify(resp);
}

function formatExpectedAnswer(item: QuizItem): string {
  if (item.type === 'single') {
    const ans = item.answer as SingleAnswer;
    return item.options?.find((o) => o.id === ans.optionId)?.text ?? ans.optionId;
  }
  if (item.type === 'multi') {
    const ans = item.answer as MultiAnswer;
    const map = new Map((item.options ?? []).map((o) => [o.id, o.text]));
    return ans.optionIds.map((id) => map.get(id) ?? id).join('; ');
  }
  if (item.type === 'matching') {
    const ans = item.answer as MatchingAnswer;
    const lMap = new Map((item.left ?? []).map((l) => [l.id, l.text]));
    const rMap = new Map((item.right ?? []).map((r) => [r.id, r.text]));
    return ans.pairs.map((p) => `${lMap.get(p.leftId)} -> ${rMap.get(p.rightId)}`).join('; ');
  }
  if (item.type === 'ordering') {
    const ans = item.answer as OrderingAnswer;
    const map = new Map((item.options ?? []).map((o) => [o.id, o.text]));
    return ans.optionIds.map((id, i) => `${i + 1}. ${map.get(id) ?? id}`).join(' | ');
  }
  if (item.type === 'input') {
    const ans = item.answer as InputAnswer;
    return formatExpectedDisplay(ans.format, ans.value);
  }
  return '';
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

  root.querySelector<HTMLElement>('[data-res-title]')!.textContent = attempt.setTitle;
  const bpLabel = attempt.blueprint ? BLUEPRINTS[attempt.blueprint].label : 'Independent practice';
  root.querySelector<HTMLElement>('[data-res-meta]')!.textContent =
    `${bpLabel} · Mode: ${attempt.mode}${attempt.accommodatedTiming ? ' (extended)' : ''} · Completed ${formatShortDate(attempt.completedAt ?? attempt.lastSavedAt)}${attempt.status === 'expired' ? ' · Auto-submitted on timer expiration' : ''}`;

  const kpiMount = root.querySelector<HTMLElement>('[data-res-kpis]')!;
  kpiMount.replaceChildren();
  const kpis: [string, string][] = [
    ['Practice score', `${summary.percent}%`],
    ['Points', `${summary.earnedPoints} / ${summary.possiblePoints}`],
    ['Correct / Partial', `${summary.correctCount} / ${summary.partialCount}`],
    ['Missed / Blank', `${summary.incorrectCount} / ${summary.unansweredCount}`],
    ['Time spent', formatDurationMs(summary.durationMs)],
  ];
  for (const [lbl, val] of kpis) {
    const card = el('div', 'prac-kpi');
    card.append(el('div', 'prac-kpi-label', lbl), el('div', 'prac-kpi-val', val));
    kpiMount.append(card);
  }

  const benchmarkEl = root.querySelector<HTMLElement>('[data-res-benchmark]')!;
  benchmarkEl.textContent =
    summary.percent >= prefs.targetPercent
      ? `Reached your ${prefs.targetPercent}% local practice target (informal practice benchmark, not an official Cisco exam result).`
      : `Below your ${prefs.targetPercent}% local practice target (informal practice benchmark, not an official Cisco exam result).`;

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
        el('span', undefined, `${d.accuracyPercent}% (${d.earnedPoints}/${d.possiblePoints} pts · n=${d.itemCount})`),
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
      weakEl.textContent = `Actionable focus areas (sample size n >= 5): ${weakAreas.join('; ')}.`;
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
      const a = el('a', 'chip', `Tool: ${t}`);
      a.href = appUrl(`/tools/${encodeURIComponent(t)}/`);
      relList.append(a);
    }
    if (relatedLabIds.size > 0) {
      const a = el('a', 'chip', `Related Packet Tracer labs: ${[...relatedLabIds].join(', ')}`);
      a.href = appUrl(`/labs/`);
      relList.append(a);
    }
  }

  // Filterable review list
  const filterBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-review-filter]')];
  const reviewList = root.querySelector<HTMLElement>('[data-res-review-list]')!;
  let activeFilter = 'all';

  const renderReviewList = () => {
    reviewList.replaceChildren();
    let count = 0;
    attempt.questionOrder.forEach((qid, idx) => {
      const item = itemMap.get(qid);
      const grade = itemGrades[qid];
      if (!item || !grade) return;

      const isFlagged = attempt.flaggedIds.includes(qid);
      const match =
        activeFilter === 'all' ||
        (activeFilter === 'missed' && !grade.correct) ||
        (activeFilter === 'flagged' && isFlagged) ||
        (activeFilter === 'correct' && grade.correct) ||
        (activeFilter === 'unanswered' && !grade.answered);
      if (!match) return;
      count++;

      const card = el('article', 'prac-review-item');
      const head = el('div', 'prac-set-top');
      const tags = el('div', 'prac-set-tags');
      tags.append(el('span', 'tag', `Q${idx + 1}`));
      tags.append(
        el(
          'span',
          grade.correct ? 'tag tag-green' : grade.partial ? 'tag tag-orange' : 'tag',
          grade.correct
            ? `Correct (${grade.earnedPoints}/${grade.possiblePoints})`
            : grade.partial
              ? `Partial (${grade.earnedPoints}/${grade.possiblePoints})`
              : !grade.answered
                ? `Unanswered (0/${grade.possiblePoints})`
                : `Incorrect (0/${grade.possiblePoints})`,
        ),
      );
      if (isFlagged) tags.append(el('span', 'tag tag-orange', 'Flagged'));
      if (item.primaryDomain && set.blueprint) {
        tags.append(el('span', 'tag tag-blue', domainLabel(set.blueprint, item.primaryDomain)));
      }
      head.append(tags);
      card.append(head);

      const stem = elRich('h3', undefined, item.prompt);
      stem.style.fontSize = 'var(--fs-base)';
      stem.style.margin = '0.6rem 0';
      card.append(stem);

      if (item.exhibit) {
        card.append(renderExhibit(item.exhibit, { allowCopy: true, highlightPaths: true, idSuffix: `res-${idx + 1}` }));
      }

      if (item.type === 'structured' && grade.fieldDetails) {
        const ul = el('ul');
        ul.style.margin = '0 0 var(--sp-2)';
        for (const fd of grade.fieldDetails) {
          const li = el(
            'li',
            undefined,
            `${fd.label}: ${fd.earnedPoints}/${fd.possiblePoints} pt — Your answer: "${fd.actualDisplay || 'Blank'}" | Expected: "${fd.expectedDisplay}"`,
          );
          ul.append(li);
        }
        card.append(ul);
      } else {
        const pYou = el('p', undefined, `Your response: ${formatUserResponse(item, attempt.responses[qid])}`);
        pYou.style.margin = '0.25rem 0';
        pYou.style.fontSize = 'var(--fs-sm)';
        const pExp = el('p', undefined, `Expected answer: ${formatExpectedAnswer(item)}`);
        pExp.style.margin = '0.25rem 0';
        pExp.style.fontSize = 'var(--fs-sm)';
        pExp.style.fontWeight = '600';
        card.append(pYou, pExp);
      }

      const exp = elRich('p', undefined, item.explanation);
      exp.style.margin = '0.5rem 0';
      exp.style.color = 'var(--ink-2)';
      card.append(exp);

      if (item.sourceIds.length > 0) {
        const sLine = el('p');
        sLine.style.margin = '0';
        sLine.style.fontSize = 'var(--fs-xs)';
        sLine.append(el('strong', undefined, 'Reference: '));
        item.sourceIds.forEach((sid, si) => {
          const src = set.sources[sid];
          if (!src) return;
          if (si > 0) sLine.append(document.createTextNode(' · '));
          const a = el('a', undefined, src.title);
          a.href = src.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          sLine.append(a);
        });
        card.append(sLine);
      }

      reviewList.append(card);
    });

    if (count === 0) {
      reviewList.append(el('p', 'prac-lead', 'No questions match the selected review filter.'));
    }
  };

  for (const btn of filterBtns) {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.reviewFilter ?? 'all';
      for (const b of filterBtns) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      renderReviewList();
    });
  }

  renderReviewList();
  content.hidden = false;
}

void initResults();
