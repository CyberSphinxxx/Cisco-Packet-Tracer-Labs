import {
  checkBinaryAnswer,
  checkSubnetAnswer,
  generateBinaryQuestion,
  generateSubnetQuestion,
  generateVlsmQuestion,
  validateVlsmSubmission,
  type BinaryPracticeMode,
  type BinaryQuestion,
  type PracticeDifficulty,
  type SubnetCheckInput,
  type SubnetQuestion,
  type VlsmQuestion,
} from '../../lib/tools/practice';
import { baseUrl, clearEl, el } from './ui-helpers';

export function mountPracticeTool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'ipv4-subnetting-practice':
      mountT27SubnetPractice(root);
      return;
    case 'vlsm-practice':
      mountT28VlsmPractice(root);
      return;
    case 'binary-conversion-practice':
      mountT29BinaryPractice(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Practice tool "${slug}" not found.`));
  }
}

function createTimerWidget() {
  let enabled = false;
  let paused = false;
  let seconds = 0;
  let timerId: number | undefined;

  const wrap = el('div', 'tool-actions');
  const toggleBtn = el('button', 'btn tool-btn-sm', 'Enable timer (off)');
  toggleBtn.type = 'button';
  const pauseBtn = el('button', 'btn tool-btn-sm', 'Pause');
  pauseBtn.type = 'button';
  pauseBtn.hidden = true;
  const readout = el('span', 'tag', '00:00');
  readout.hidden = true;

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const tick = () => {
    if (enabled && !paused) {
      seconds++;
      readout.textContent = fmt(seconds);
    }
  };

  toggleBtn.addEventListener('click', () => {
    enabled = !enabled;
    if (enabled) {
      paused = false;
      toggleBtn.textContent = 'Disable timer';
      pauseBtn.hidden = false;
      pauseBtn.textContent = 'Pause';
      readout.hidden = false;
      if (timerId === undefined) timerId = window.setInterval(tick, 1000);
    } else {
      toggleBtn.textContent = 'Enable timer (off)';
      pauseBtn.hidden = true;
      readout.hidden = true;
    }
  });

  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  });

  const reset = () => {
    seconds = 0;
    readout.textContent = '00:00';
  };

  wrap.append(toggleBtn, pauseBtn, readout);
  return { wrap, reset };
}

// ---- T27: IPv4 Subnetting Practice -----------------------------------------
function mountT27SubnetPractice(root: HTMLElement): void {
  const wrap = el('div', 'tool-grid-single');
  const panel = el('section', 'tool-panel');
  panel.setAttribute('aria-label', 'IPv4 subnetting practice');

  const cfgRow = el('div', 'tool-field-row');
  const diffF = el('div', 'tool-field');
  const diffL = el('label', undefined, 'Difficulty');
  diffL.htmlFor = 't27-diff';
  const diffSel = el('select');
  diffSel.id = 't27-diff';
  for (const [v, l] of [
    ['easy', 'Easy (/24–/30)'],
    ['medium', 'Medium (/17–/30)'],
    ['hard', 'Hard (all octets)'],
  ] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    diffSel.appendChild(o);
  }
  diffF.append(diffL, diffSel);

  const countF = el('div', 'tool-field');
  const countL = el('label', undefined, 'Session length');
  countL.htmlFor = 't27-count';
  const countSel = el('select');
  countSel.id = 't27-count';
  for (const [v, l] of [['5', '5 questions'], ['10', '10 questions'], ['20', '20 questions'], ['0', 'Endless']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    countSel.appendChild(o);
  }
  countSel.value = '10';
  countF.append(countL, countSel);

  const edgeLbl = el('label', 'tool-check');
  const edgeCb = el('input');
  edgeCb.type = 'checkbox';
  edgeLbl.append(edgeCb, el('span', undefined, 'Include /31 & /32 edge cases (Hard)'));

  cfgRow.append(diffF, countF);

  const timer = createTimerWidget();
  const bar = el('div', 'tool-actions');
  bar.style.justifyContent = 'space-between';
  bar.style.marginTop = 'var(--sp-3)';
  const scoreTag = el('span', 'tag tag-orange', 'Score: 0 / 0');
  const progTag = el('span', 'tag tag-blue', 'Question 1 of 10');
  const restartBtn = el('button', 'btn tool-btn-sm', 'Restart session');
  restartBtn.type = 'button';
  bar.append(progTag, scoreTag, timer.wrap, restartBtn);

  const qBox = el('div', 'tool-panel');
  qBox.style.marginTop = 'var(--sp-4)';
  qBox.style.background = 'var(--bg)';

  const promptHead = el('h2', undefined, '');
  promptHead.style.fontFamily = 'var(--font-mono)';

  const form = el('form', 'tool-form');
  form.noValidate = true;
  const fieldsGrid = el('div', 'tool-field-row');

  const mkAnswerField = (key: keyof SubnetCheckInput, label: string, placeholder: string) => {
    const f = el('div', 'tool-field');
    const l = el('label', undefined, label);
    l.htmlFor = `t27-${key}`;
    const inp = el('input', 'tool-input tool-input-mono');
    inp.id = `t27-${key}`;
    inp.placeholder = placeholder;
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    const fb = el('p', 'tool-help');
    fb.hidden = true;
    f.append(l, inp, fb);
    return { f, inp, fb };
  };

  const fNet = mkAnswerField('network', 'Network address', '192.168.1.128');
  const fMask = mkAnswerField('mask', 'Subnet mask (or /prefix)', '255.255.255.192');
  const fFirst = mkAnswerField('firstUsable', 'First usable host', '192.168.1.129');
  const fLast = mkAnswerField('lastUsable', 'Last usable host', '192.168.1.190');
  const fBcast = mkAnswerField('broadcast', 'Broadcast (or N/A)', '192.168.1.191');
  const fHosts = mkAnswerField('usableHosts', 'Usable host count', '62');
  fieldsGrid.append(fNet.f, fMask.f, fFirst.f, fLast.f, fBcast.f, fHosts.f);

  const actions = el('div', 'tool-actions');
  const checkBtn = el('button', 'btn btn-primary', 'Check answer');
  checkBtn.type = 'submit';
  const hintBtn = el('button', 'btn tool-btn-sm', 'Show hint');
  hintBtn.type = 'button';
  const revealBtn = el('button', 'btn tool-btn-sm', 'Reveal solution');
  revealBtn.type = 'button';
  const nextBtn = el('button', 'btn tool-btn-sm', 'Next question');
  nextBtn.type = 'button';
  actions.append(checkBtn, hintBtn, revealBtn, nextBtn);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');

  const feedbackBox = el('div');

  form.append(fieldsGrid, actions);
  qBox.append(promptHead, form, statusLine, feedbackBox);

  const calcLink = el('p', 'tool-help');
  calcLink.style.marginTop = 'var(--sp-3)';
  const aCalc = el('a', undefined, 'Open IPv4 subnet calculator for reference');
  aCalc.href = baseUrl('/tools/ipv4-subnet-calculator/');
  calcLink.appendChild(aCalc);

  panel.append(cfgRow, edgeLbl, bar, qBox, calcLink);
  wrap.appendChild(panel);
  root.appendChild(wrap);

  let qIndex = 1;
  let score = 0;
  let attempted = 0;
  let hintStep = 0;
  let scoredThisQuestion = false;
  let revealedThisQuestion = false;
  let currentQ: SubnetQuestion;

  const allFields = [
    ['network', fNet],
    ['mask', fMask],
    ['firstUsable', fFirst],
    ['lastUsable', fLast],
    ['broadcast', fBcast],
    ['usableHosts', fHosts],
  ] as const;

  const updateHeader = () => {
    const total = Number(countSel.value);
    progTag.textContent = total > 0 ? `Question ${qIndex} of ${total}` : `Question #${qIndex} (Endless)`;
    scoreTag.textContent = `Score: ${score} / ${attempted}`;
  };

  const loadQuestion = () => {
    currentQ = generateSubnetQuestion(diffSel.value as PracticeDifficulty, {
      includeEdge: edgeCb.checked,
    });
    hintStep = 0;
    scoredThisQuestion = false;
    revealedThisQuestion = false;
    promptHead.textContent = `Target: ${currentQ.promptCidr}`;
    for (const [, f] of allFields) {
      f.inp.value = '';
      f.inp.removeAttribute('aria-invalid');
      f.fb.hidden = true;
      f.fb.textContent = '';
    }
    clearEl(feedbackBox);
    statusLine.textContent = 'Fill in the subnet properties and select Check answer.';
    updateHeader();
  };

  const check = () => {
    const input: SubnetCheckInput = {
      network: fNet.inp.value,
      mask: fMask.inp.value,
      firstUsable: fFirst.inp.value,
      lastUsable: fLast.inp.value,
      broadcast: fBcast.inp.value,
      usableHosts: fHosts.inp.value,
    };
    const res = checkSubnetAnswer(currentQ, input);

    for (const [k, f] of allFields) {
      const r = res.fields[k];
      f.fb.hidden = false;
      if (r.correct) {
        f.inp.removeAttribute('aria-invalid');
        f.fb.textContent = '✓ Correct';
      } else {
        f.inp.setAttribute('aria-invalid', 'true');
        f.fb.textContent = '× Needs review';
      }
    }

    if (!scoredThisQuestion && !revealedThisQuestion) {
      attempted++;
      if (res.allCorrect) score++;
      scoredThisQuestion = true;
    }
    updateHeader();

    clearEl(feedbackBox);
    if (res.allCorrect) {
      const msg = revealedThisQuestion
        ? '✓ Matches solution (revealed questions are practice-only and not scored).'
        : '✓ All fields correct!';
      feedbackBox.appendChild(el('p', 'tool-banner tool-banner-ok', msg));
      statusLine.textContent = msg;
    } else {
      feedbackBox.appendChild(
        el('p', 'tool-banner tool-banner-err', '× One or more fields are incorrect. Use Show hint or adjust your values.'),
      );
      statusLine.textContent = 'One or more fields need adjustment.';
    }
  };

  hintBtn.addEventListener('click', () => {
    const hint = currentQ.hints[Math.min(hintStep, currentQ.hints.length - 1)];
    hintStep++;
    const p = el('p', 'tool-banner tool-banner-warn', `ℹ Hint: ${hint}`);
    feedbackBox.prepend(p);
    statusLine.textContent = `Hint shown (${Math.min(hintStep, currentQ.hints.length)} of ${currentQ.hints.length}).`;
  });

  revealBtn.addEventListener('click', () => {
    if (!scoredThisQuestion && !revealedThisQuestion) {
      attempted++;
    }
    revealedThisQuestion = true;
    scoredThisQuestion = true;
    updateHeader();
    fNet.inp.value = currentQ.expected.network;
    fMask.inp.value = currentQ.expected.mask;
    fFirst.inp.value = currentQ.expected.firstUsable;
    fLast.inp.value = currentQ.expected.lastUsable;
    fBcast.inp.value = currentQ.expected.broadcast ?? 'N/A';
    fHosts.inp.value = currentQ.expected.usableHosts;

    clearEl(feedbackBox);
    feedbackBox.appendChild(
      el('p', 'tool-banner', 'ℹ Solution revealed (marked as practice-only, 0 points awarded).'),
    );
    const ul = el('ul', 'tool-explain-list');
    for (const line of currentQ.explanation) ul.appendChild(el('li', undefined, line));
    feedbackBox.appendChild(ul);
    statusLine.textContent = 'Worked solution revealed.';
  });

  nextBtn.addEventListener('click', () => {
    const limit = Number(countSel.value);
    if (limit > 0 && qIndex >= limit) {
      clearEl(feedbackBox);
      feedbackBox.appendChild(
        el('p', 'tool-banner tool-banner-ok', `Session complete! Final score: ${score} / ${attempted}. Select Restart session for a new set.`),
      );
      statusLine.textContent = `Session complete: ${score} / ${attempted}.`;
      return;
    }
    qIndex++;
    loadQuestion();
  });

  const restart = () => {
    qIndex = 1;
    score = 0;
    attempted = 0;
    timer.reset();
    loadQuestion();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    check();
  });
  diffSel.addEventListener('change', restart);
  countSel.addEventListener('change', restart);
  edgeCb.addEventListener('change', restart);
  restartBtn.addEventListener('click', restart);

  loadQuestion();
}

// ---- T28: VLSM Practice ----------------------------------------------------
function mountT28VlsmPractice(root: HTMLElement): void {
  const wrap = el('div', 'tool-grid-single');
  const panel = el('section', 'tool-panel');
  panel.setAttribute('aria-label', 'VLSM practice');

  const topRow = el('div', 'tool-field-row');
  const diffF = el('div', 'tool-field');
  const diffL = el('label', undefined, 'Difficulty');
  diffL.htmlFor = 't28-diff';
  const diffSel = el('select');
  diffSel.id = 't28-diff';
  for (const [v, l] of [['easy', 'Easy (3 LANs in /24)'], ['medium', 'Medium (4 LANs in /23)'], ['hard', 'Hard (5 LANs in /22)']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    diffSel.appendChild(o);
  }
  diffF.append(diffL, diffSel);

  const canonLbl = el('label', 'tool-check');
  const canonCb = el('input');
  canonCb.type = 'checkbox';
  canonLbl.append(canonCb, el('span', undefined, 'Require canonical largest-first order'));
  topRow.append(diffF);

  const bar = el('div', 'tool-actions');
  bar.style.marginTop = 'var(--sp-3)';
  const scoreTag = el('span', 'tag tag-orange', 'Score: 0 / 0');
  const newBtn = el('button', 'btn tool-btn-sm', 'New scenario');
  newBtn.type = 'button';
  bar.append(scoreTag, newBtn);

  const qBox = el('div', 'tool-panel');
  qBox.style.marginTop = 'var(--sp-4)';
  qBox.style.background = 'var(--bg)';

  const parentHeading = el('h2', undefined, '');
  const form = el('form', 'tool-form');
  form.noValidate = true;
  const reqRowsWrap = el('div', 'tool-rows');

  const actions = el('div', 'tool-actions');
  const checkBtn = el('button', 'btn btn-primary', 'Check allocation');
  checkBtn.type = 'submit';
  const hintBtn = el('button', 'btn tool-btn-sm', 'Hint');
  hintBtn.type = 'button';
  const revealBtn = el('button', 'btn tool-btn-sm', 'Reveal worked solution');
  revealBtn.type = 'button';
  actions.append(checkBtn, hintBtn, revealBtn);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const fbBox = el('div');

  form.append(reqRowsWrap, actions);
  qBox.append(parentHeading, form, statusLine, fbBox);

  const calcLink = el('p', 'tool-help');
  calcLink.style.marginTop = 'var(--sp-3)';
  const aCalc = el('a', undefined, 'Open VLSM calculator');
  aCalc.href = baseUrl('/tools/vlsm-calculator/');
  calcLink.appendChild(aCalc);

  panel.append(topRow, canonLbl, bar, qBox, calcLink);
  wrap.appendChild(panel);
  root.appendChild(wrap);

  let currentQ: VlsmQuestion;
  let score = 0;
  let attempts = 0;
  let scored = false;
  let revealed = false;
  let hintIdx = 0;
  const inputsById = new Map<string, { inp: HTMLInputElement; err: HTMLElement }>();

  const load = () => {
    currentQ = generateVlsmQuestion(diffSel.value as PracticeDifficulty);
    scored = false;
    revealed = false;
    hintIdx = 0;
    parentHeading.textContent = `Parent block: ${currentQ.parentCidr}`;
    clearEl(reqRowsWrap);
    inputsById.clear();

    for (const req of currentQ.requirements) {
      const card = el('div', 'tool-row-card');
      const f = el('div', 'tool-field');
      const l = el('label', undefined, `${req.name} — needs ${req.hosts} usable hosts`);
      l.htmlFor = `t28-${req.id}`;
      const inp = el('input', 'tool-input tool-input-mono');
      inp.id = `t28-${req.id}`;
      inp.placeholder = 'e.g. 192.168.1.0/25';
      const err = el('p', 'tool-help');
      err.hidden = true;
      f.append(l, inp, err);
      card.appendChild(f);
      reqRowsWrap.appendChild(card);
      inputsById.set(req.id, { inp, err });
    }
    clearEl(fbBox);
    statusLine.textContent = 'Assign a non-overlapping CIDR inside the parent block for each requirement.';
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const answers: Record<string, string> = {};
    for (const [id, pair] of inputsById.entries()) answers[id] = pair.inp.value;

    const res = validateVlsmSubmission(currentQ, answers, canonCb.checked);
    for (const [id, pair] of inputsById.entries()) {
      const issue = res.rowIssues[id];
      pair.err.hidden = false;
      if (issue) {
        pair.inp.setAttribute('aria-invalid', 'true');
        pair.err.textContent = `× ${issue}`;
      } else {
        pair.inp.removeAttribute('aria-invalid');
        pair.err.textContent = '✓ Fits & valid';
      }
    }

    if (!scored && !revealed) {
      attempts++;
      if (res.valid) score++;
      scored = true;
    }
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
    clearEl(fbBox);
    fbBox.appendChild(el('p', `tool-banner ${res.valid ? 'tool-banner-ok' : 'tool-banner-err'}`, `${res.valid ? '✓' : '×'} ${res.summaryMessage}`));
    statusLine.textContent = res.summaryMessage;
  });

  hintBtn.addEventListener('click', () => {
    const h = currentQ.hints[Math.min(hintIdx, currentQ.hints.length - 1)];
    hintIdx++;
    fbBox.prepend(el('p', 'tool-banner tool-banner-warn', `ℹ Hint: ${h}`));
  });

  revealBtn.addEventListener('click', () => {
    if (!scored && !revealed) attempts++;
    revealed = true;
    scored = true;
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
    for (const sol of currentQ.canonicalSolution) {
      const pair = inputsById.get(sol.id);
      if (pair) pair.inp.value = sol.cidr;
    }
    clearEl(fbBox);
    fbBox.appendChild(el('p', 'tool-banner', 'ℹ Canonical largest-first solution revealed (practice-only, 0 points).'));
    statusLine.textContent = 'Worked VLSM solution revealed.';
  });

  diffSel.addEventListener('change', load);
  newBtn.addEventListener('click', load);
  load();
}

// ---- T29: Binary Conversion Practice ---------------------------------------
function mountT29BinaryPractice(root: HTMLElement): void {
  const wrap = el('div', 'tool-grid-single');
  const panel = el('section', 'tool-panel');
  panel.setAttribute('aria-label', 'Binary conversion practice');

  const cfgRow = el('div', 'tool-field-row');
  const modeF = el('div', 'tool-field');
  const modeL = el('label', undefined, 'Mode');
  modeL.htmlFor = 't29-mode';
  const modeSel = el('select');
  modeSel.id = 't29-mode';
  for (const [v, l] of [
    ['mixed', 'Mixed (binary, decimal & hex)'],
    ['dec-to-bin', 'Decimal -> Binary'],
    ['bin-to-dec', 'Binary -> Decimal'],
    ['hex', 'Hexadecimal <-> Decimal'],
  ] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    modeSel.appendChild(o);
  }
  modeF.append(modeL, modeSel);

  const widthF = el('div', 'tool-field');
  const widthL = el('label', undefined, 'Bit width');
  widthL.htmlFor = 't29-width';
  const widthSel = el('select');
  widthSel.id = 't29-width';
  for (const [v, l] of [['8', '8-bit (0–255, octet)'], ['16', '16-bit (hextet)'], ['32', '32-bit']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    widthSel.appendChild(o);
  }
  widthF.append(widthL, widthSel);
  cfgRow.append(modeF, widthF);

  const bar = el('div', 'tool-actions');
  bar.style.marginTop = 'var(--sp-3)';
  const scoreTag = el('span', 'tag tag-orange', 'Score: 0 / 0');
  const nextBtn = el('button', 'btn tool-btn-sm', 'Next question');
  nextBtn.type = 'button';
  bar.append(scoreTag, nextBtn);

  const qBox = el('div', 'tool-panel');
  qBox.style.marginTop = 'var(--sp-4)';
  qBox.style.background = 'var(--bg)';
  const qTitle = el('h2', undefined, '');
  const qVal = el('p', 'tool-input-mono', '');
  qVal.style.fontSize = 'var(--fs-lg)';
  qVal.style.fontWeight = '650';

  const form = el('form', 'tool-form');
  form.noValidate = true;
  const ansF = el('div', 'tool-field');
  const ansL = el('label', undefined, 'Your answer');
  ansL.htmlFor = 't29-ans';
  const ansInp = el('input', 'tool-input tool-input-mono');
  ansInp.id = 't29-ans';
  ansInp.autocomplete = 'off';
  ansF.append(ansL, ansInp);

  const actions = el('div', 'tool-actions');
  const checkBtn = el('button', 'btn btn-primary', 'Check');
  checkBtn.type = 'submit';
  const revealBtn = el('button', 'btn tool-btn-sm', 'Reveal');
  revealBtn.type = 'button';
  actions.append(checkBtn, revealBtn);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const fbBox = el('div');

  form.append(ansF, actions);
  qBox.append(qTitle, qVal, form, statusLine, fbBox);

  const links = el('p', 'tool-help');
  links.style.marginTop = 'var(--sp-3)';
  const a1 = el('a', undefined, 'Binary to dotted decimal');
  a1.href = baseUrl('/tools/binary-to-dotted-decimal/');
  const a2 = el('a', undefined, 'Number base converter');
  a2.href = baseUrl('/tools/number-base-converter/');
  links.append(a1, document.createTextNode(' · '), a2);

  panel.append(cfgRow, bar, qBox, links);
  wrap.appendChild(panel);
  root.appendChild(wrap);

  let currentQ: BinaryQuestion;
  let score = 0;
  let attempts = 0;
  let scored = false;
  let revealed = false;

  const load = () => {
    currentQ = generateBinaryQuestion(
      modeSel.value as BinaryPracticeMode,
      Number(widthSel.value) as 8 | 16 | 32,
    );
    scored = false;
    revealed = false;
    qTitle.textContent = currentQ.promptLabel;
    qVal.textContent = currentQ.promptValue;
    ansInp.value = '';
    ansInp.removeAttribute('aria-invalid');
    clearEl(fbBox);
    statusLine.textContent = 'Enter your conversion and select Check.';
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = checkBinaryAnswer(currentQ, ansInp.value);
    clearEl(fbBox);
    if (!res.ok) {
      ansInp.setAttribute('aria-invalid', 'true');
      fbBox.appendChild(el('p', 'tool-banner tool-banner-err', `× ${res.message}`));
      statusLine.textContent = res.message;
      ansInp.focus();
      return;
    }
    if (!scored && !revealed) {
      attempts++;
      if (res.data.correct) score++;
      scored = true;
    }
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
    if (res.data.correct) {
      ansInp.removeAttribute('aria-invalid');
      fbBox.appendChild(el('p', 'tool-banner tool-banner-ok', `✓ Correct! ${currentQ.weightsBreakdown}`));
      statusLine.textContent = 'Correct!';
    } else {
      ansInp.setAttribute('aria-invalid', 'true');
      fbBox.appendChild(el('p', 'tool-banner tool-banner-err', '× Incorrect. Check your bit weights or select Reveal.'));
      statusLine.textContent = 'Incorrect answer.';
    }
  });

  revealBtn.addEventListener('click', () => {
    if (!scored && !revealed) attempts++;
    revealed = true;
    scored = true;
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
    ansInp.value = currentQ.expectedCanonical;
    clearEl(fbBox);
    fbBox.appendChild(el('p', 'tool-banner', `ℹ Solution (practice-only): ${currentQ.weightsBreakdown}`));
    statusLine.textContent = 'Solution revealed.';
  });

  modeSel.addEventListener('change', load);
  widthSel.addEventListener('change', load);
  nextBtn.addEventListener('click', load);
  load();
}
