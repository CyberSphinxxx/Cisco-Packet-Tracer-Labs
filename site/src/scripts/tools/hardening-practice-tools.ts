import {
  checkCliRecallAnswer,
  checkIpv6DrillAnswer,
  checkWildcardAclAnswer,
  generateCliRecallDrill,
  generateIpv6Drill,
  generateRouteLookupDrill,
  generateSwitchHardeningConfig,
  generateWildcardAclDrill,
  sanitizeAndDiffIosConfig,
  type CliCategoryFilter,
  type CliPracticeItem,
  type Ipv6DrillQuestion,
  type RouteLookupQuestion,
  type WildcardQuestion,
} from '../../lib/tools/hardening-practice';
import {
  clearEl,
  copyTextWithFeedback,
  downloadTextFile,
  el,
  renderKvGrid,
  toolCode,
} from './ui-helpers';

export function mountHardeningPracticeTool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'ios-config-sanitizer-diff':
      mountT43SanitizerDiff(root);
      return;
    case 'switch-hardening-ssh-generator':
      mountT44SwitchHardening(root);
      return;
    case 'wildcard-acl-practice':
      mountT45WildcardPractice(root);
      return;
    case 'ipv6-addressing-practice':
      mountT46Ipv6Practice(root);
      return;
    case 'route-lookup-practice':
      mountT47RouteLookupPractice(root);
      return;
    case 'ios-cli-command-practice':
      mountT48CliRecallPractice(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Tool "${slug}" not found.`));
  }
}

function makeField(labelText: string, input: HTMLElement, hint?: string): HTMLElement {
  const wrap = el('div', 'tool-field');
  const lbl = el('label', undefined, labelText);
  if (input.id) lbl.setAttribute('for', input.id);
  wrap.append(lbl, input);
  if (hint) wrap.append(el('p', 'tool-field-hint', hint));
  return wrap;
}

// ---- T43: IOS Config Secret Sanitizer & Diff -------------------------------

function mountT43SanitizerDiff(root: HTMLElement): void {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.appendChild(el('h2', undefined, 'Running & target configs'));

  const runArea = el('textarea') as HTMLTextAreaElement;
  runArea.id = 't43-running';
  runArea.rows = 9;
  runArea.value = [
    'hostname SW-CORE-1',
    'enable secret 9 $9$exampleHash123',
    'username netadmin privilege 15 secret LabPass#2026',
    'snmp-server community SecretRO RO',
    'interface GigabitEthernet0/1',
    ' description Uplink-R1',
    ' ip address 198.51.100.2 255.255.255.252',
    'line vty 0 4',
    ' password 7 0822455D',
    ' transport input telnet ssh',
  ].join('\n');

  const tgtArea = el('textarea') as HTMLTextAreaElement;
  tgtArea.id = 't43-target';
  tgtArea.rows = 7;
  tgtArea.value = [
    'hostname SW-CORE-1',
    'enable secret <NEW_HASH>',
    'username netadmin privilege 15 secret <NEW_SECRET>',
    'interface GigabitEthernet0/1',
    ' description Uplink-R1',
    ' ip address 198.51.100.2 255.255.255.252',
    'line vty 0 4',
    ' login local',
    ' transport input ssh',
  ].join('\n');

  const pubCheck = el('input') as HTMLInputElement;
  pubCheck.type = 'checkbox';
  pubCheck.id = 't43-pub';
  const pubLbl = el('label', 'tool-check-inline');
  pubLbl.append(pubCheck, document.createTextNode(' Also redact non-RFC1918/non-doc public IPv4 addresses'));

  const runBtn = el('button', 'btn btn-primary', 'Sanitize & diff');
  runBtn.type = 'button';
  const actions = el('div', 'tool-actions', undefined);
  actions.appendChild(runBtn);

  inPanel.append(
    makeField('Running config (or single config to redact)', runArea),
    makeField('Proposed target config (optional, for diff)', tgtArea),
    pubLbl,
    actions,
  );

  const outPanel = el('section', 'tool-panel');
  outPanel.appendChild(el('h2', undefined, 'Redacted output & diff'));
  const status = el('p', 'tool-status');
  const results = el('div');
  outPanel.append(status, results);

  function render(): void {
    clearEl(results);
    const res = sanitizeAndDiffIosConfig({
      runningConfig: runArea.value,
      targetConfig: tgtArea.value,
      redactPublicIps: pubCheck.checked,
    });
    if (!res.ok) {
      results.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      return;
    }
    const d = res.data;
    results.appendChild(
      renderKvGrid([
        { label: 'Secrets redacted', value: String(d.totalRedactions) },
        { label: 'Diff lines added', value: d.hasTargetDiff ? `+${d.addedCount}` : 'n/a' },
        { label: 'Diff lines removed', value: d.hasTargetDiff ? `-${d.removedCount}` : 'n/a' },
        { label: 'Unchanged lines', value: d.hasTargetDiff ? String(d.unchangedCount) : 'n/a' },
      ]),
    );

    const pre = toolCode(d.sanitizedRunning);
    const copyBtn = el('button', 'btn tool-btn-sm', 'Copy sanitized config');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', () => copyTextWithFeedback(d.sanitizedRunning, copyBtn, status));
    const dlBtn = el('button', 'btn tool-btn-sm', 'Download .txt');
    dlBtn.type = 'button';
    dlBtn.addEventListener('click', () => downloadTextFile('sanitized-ios-config.txt', d.sanitizedRunning));
    const bar = el('div', 'tool-actions');
    bar.append(copyBtn, dlBtn);
    results.append(el('h3', undefined, 'Sanitized running config'), bar, pre);

    if (d.hasTargetDiff) {
      const diffText = d.diffLines
        .map((x) => `${x.kind === 'add' ? '+ ' : x.kind === 'del' ? '- ' : '  '}${x.line}`)
        .join('\n');
      results.append(el('h3', undefined, 'Line diff (sanitized running -> target)'), toolCode(diffText));
    }
  }

  runBtn.addEventListener('click', render);
  render();
  grid.append(inPanel, outPanel);
  root.appendChild(grid);
}

// ---- T44: Switch Hardening & SSHv2 Baseline Generator ----------------------

function mountT44SwitchHardening(root: HTMLElement): void {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.appendChild(el('h2', undefined, 'Switch hardening inputs'));

  const hostIn = el('input') as HTMLInputElement;
  hostIn.id = 't44-host';
  hostIn.value = 'SW-ACCESS-1';
  const domIn = el('input') as HTMLInputElement;
  domIn.id = 't44-dom';
  domIn.value = 'lab.local';
  const userIn = el('input') as HTMLInputElement;
  userIn.id = 't44-user';
  userIn.value = 'netadmin';
  const mgmtVlanIn = el('input') as HTMLInputElement;
  mgmtVlanIn.id = 't44-mvlan';
  mgmtVlanIn.type = 'number';
  mgmtVlanIn.value = '99';
  const mgmtIpIn = el('input') as HTMLInputElement;
  mgmtIpIn.id = 't44-mip';
  mgmtIpIn.value = '192.168.99.10/24';
  const gwIn = el('input') as HTMLInputElement;
  gwIn.id = 't44-gw';
  gwIn.value = '192.168.99.1';
  const rsaSel = el('select') as HTMLSelectElement;
  rsaSel.id = 't44-rsa';
  for (const bits of ['2048', '4096', '1024']) {
    const o = el('option', undefined, `${bits} bits`);
    o.value = bits;
    rsaSel.appendChild(o);
  }
  const accRangeIn = el('input') as HTMLInputElement;
  accRangeIn.id = 't44-acc';
  accRangeIn.value = 'Fa0/1-12';
  const accVlanIn = el('input') as HTMLInputElement;
  accVlanIn.id = 't44-avlan';
  accVlanIn.type = 'number';
  accVlanIn.value = '10';
  const unusedIn = el('input') as HTMLInputElement;
  unusedIn.id = 't44-unused';
  unusedIn.value = 'Fa0/13-24';

  const portSecChk = el('input') as HTMLInputElement;
  portSecChk.type = 'checkbox';
  portSecChk.checked = true;
  const bpduChk = el('input') as HTMLInputElement;
  bpduChk.type = 'checkbox';
  bpduChk.checked = true;

  const pSecLbl = el('label', 'tool-check-inline');
  pSecLbl.append(portSecChk, document.createTextNode(' Enable Port Security (max 2, sticky, restrict)'));
  const bpduLbl = el('label', 'tool-check-inline');
  bpduLbl.append(bpduChk, document.createTextNode(' Enable PortFast + BPDU Guard on access ports'));

  const genBtn = el('button', 'btn btn-primary', 'Generate hardening CLI');
  genBtn.type = 'button';

  inPanel.append(
    makeField('Hostname', hostIn),
    makeField('IP domain name', domIn),
    makeField('Local admin username', userIn),
    makeField('Management VLAN ID', mgmtVlanIn),
    makeField('Management SVI IPv4/CIDR', mgmtIpIn),
    makeField('Default gateway', gwIn),
    makeField('RSA key modulus', rsaSel),
    makeField('Access port range', accRangeIn),
    makeField('Access VLAN ID', accVlanIn),
    makeField('Unused shutdown range (optional)', unusedIn),
    pSecLbl,
    bpduLbl,
    genBtn,
  );

  const outPanel = el('section', 'tool-panel');
  outPanel.appendChild(el('h2', undefined, 'Cisco IOS hardening baseline'));
  const status = el('p', 'tool-status');
  const results = el('div');
  outPanel.append(status, results);

  function render(): void {
    clearEl(results);
    const res = generateSwitchHardeningConfig({
      hostname: hostIn.value,
      domainName: domIn.value,
      adminUsername: userIn.value,
      managementVlan: Number(mgmtVlanIn.value),
      managementIpCidr: mgmtIpIn.value,
      defaultGateway: gwIn.value,
      rsaModulus: Number(rsaSel.value) as 1024 | 2048 | 4096,
      execTimeoutMinutes: 10,
      accessPortRange: accRangeIn.value,
      accessVlan: Number(accVlanIn.value),
      enablePortSecurity: portSecChk.checked,
      enableBpduGuard: bpduChk.checked,
      unusedPortRange: unusedIn.value,
      bannerText: 'Authorized Lab Access Only',
    });
    if (!res.ok) {
      results.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      return;
    }
    const cliText = res.data.commands.join('\n');
    const copyBtn = el('button', 'btn tool-btn-sm', 'Copy CLI');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', () => copyTextWithFeedback(cliText, copyBtn, status));
    const dlBtn = el('button', 'btn tool-btn-sm', 'Download .txt');
    dlBtn.type = 'button';
    dlBtn.addEventListener('click', () => downloadTextFile(`${hostIn.value || 'switch'}-hardening.txt`, cliText));
    const bar = el('div', 'tool-actions');
    bar.append(copyBtn, dlBtn);
    results.append(bar, toolCode(cliText));
    for (const w of res.data.warnings) {
      results.appendChild(el('p', 'tool-banner', w));
    }
    results.append(
      el('h3', undefined, 'Verification commands'),
      toolCode(res.data.verificationCommands.join('\n')),
    );
  }

  genBtn.addEventListener('click', render);
  render();
  grid.append(inPanel, outPanel);
  root.appendChild(grid);
}

// ---- T45: Wildcard & ACL Practice Drill ------------------------------------

function mountT45WildcardPractice(root: HTMLElement): void {
  const panel = el('section', 'tool-panel');
  let diff: 'easy' | 'medium' | 'hard' = 'easy';
  let current: WildcardQuestion = generateWildcardAclDrill(diff);
  let score = 0;
  let attempts = 0;

  const head = el('div', 'tool-actions');
  const diffSel = el('select') as HTMLSelectElement;
    diffSel.setAttribute('aria-label','Question difficulty');
  for (const d of ['easy', 'medium', 'hard'] as const) {
    const o = el('option', undefined, `Difficulty: ${d}`);
    o.value = d;
    diffSel.appendChild(o);
  }
  const nextBtn = el('button', 'btn', 'New question');
  nextBtn.type = 'button';
  const scoreTag = el('span', 'tag', 'Score: 0 / 0');
  head.append(diffSel, nextBtn, scoreTag);

  const promptEl = el('p', 'tool-practice-prompt');
  const netIn = el('input') as HTMLInputElement;
  netIn.placeholder = 'Network base IP (e.g. 192.168.10.0)';
  const netWrap = makeField('Base network IP', netIn);
  const wcIn = el('input') as HTMLInputElement;
  wcIn.placeholder = 'Wildcard mask (e.g. 0.0.0.255)';
  const checkBtn = el('button', 'btn btn-primary', 'Check answer');
  checkBtn.type = 'button';
  const hintBtn = el('button', 'btn tool-btn-sm', 'Show hint');
  hintBtn.type = 'button';
  const actions = el('div', 'tool-actions');
  actions.append(checkBtn, hintBtn);
  const feedback = el('div');

  function loadQuestion(): void {
    checkBtn.disabled = false;
    current = generateWildcardAclDrill(diff);
    promptEl.textContent = current.prompt;
    netWrap.hidden = current.kind !== 'subnet-acl-match';
    netIn.value = '';
    wcIn.value = '';
    clearEl(feedback);
  }

  diffSel.addEventListener('change', () => {
    diff = diffSel.value as 'easy' | 'medium' | 'hard';
    loadQuestion();
  });
  nextBtn.addEventListener('click', loadQuestion);
  hintBtn.addEventListener('click', () => {
    clearEl(feedback);
    for (const h of current.hints) feedback.appendChild(el('p', 'tool-banner', h));
  });
  checkBtn.addEventListener('click', () => {
    checkBtn.disabled = true;
    const res = checkWildcardAclAnswer(current, wcIn.value, netIn.value);
    attempts++;
    if (res.allCorrect) score++;
    scoreTag.textContent = `Score: ${score} / ${attempts}`;
    clearEl(feedback);
    feedback.appendChild(
      el(
        'p',
        res.allCorrect ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-err',
        res.allCorrect ? 'Correct!' : `Expected wildcard ${current.expectedWildcard}${current.kind === 'subnet-acl-match' ? ` and base network ${current.expectedNetwork}` : ''}.`,
      ),
    );
    for (const line of current.explanation) feedback.appendChild(el('p', undefined, line));
  });

  panel.append(el('h2', undefined, 'ACL & wildcard mask drill'), head, promptEl, netWrap, makeField('Wildcard mask', wcIn), actions, feedback);
  loadQuestion();
  root.appendChild(panel);
}

// ---- T46: IPv6 Addressing Practice -----------------------------------------

function mountT46Ipv6Practice(root: HTMLElement): void {
  const panel = el('section', 'tool-panel');
  let q: Ipv6DrillQuestion = generateIpv6Drill();
  let score = 0;
  let total = 0;

  const scoreTag = el('span', 'tag', 'Score: 0 / 0');
  const nextBtn = el('button', 'btn', 'New prompt');
  nextBtn.type = 'button';
  const topBar = el('div', 'tool-actions');
  topBar.append(nextBtn, scoreTag);

  const promptEl = el('p', 'tool-practice-prompt');
  const ansIn = el('input') as HTMLInputElement;
  ansIn.placeholder = 'Enter canonical IPv6, expanded IPv6, EUI-64, or scope label';
  const checkBtn = el('button', 'btn btn-primary', 'Check');
  checkBtn.type = 'button';
  const hintBtn = el('button', 'btn tool-btn-sm', 'Hint');
  hintBtn.type = 'button';
  const bar = el('div', 'tool-actions');
  bar.append(checkBtn, hintBtn);
  const feedback = el('div');

  function refresh(): void {
    checkBtn.disabled = false;
    q = generateIpv6Drill();
    promptEl.textContent = q.prompt;
    ansIn.value = '';
    clearEl(feedback);
  }

  nextBtn.addEventListener('click', refresh);
  hintBtn.addEventListener('click', () => {
    clearEl(feedback);
    for (const h of q.hints) feedback.appendChild(el('p', 'tool-banner', h));
  });
  checkBtn.addEventListener('click', () => {
    checkBtn.disabled = true;
    const res = checkIpv6DrillAnswer(q, ansIn.value);
    total++;
    if (res.correct) score++;
    scoreTag.textContent = `Score: ${score} / ${total}`;
    clearEl(feedback);
    feedback.appendChild(
      el(
        'p',
        res.correct ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-err',
        res.correct ? 'Exact match!' : `Expected: ${res.normalizedExpected}`,
      ),
    );
    for (const line of q.explanation) feedback.appendChild(el('p', undefined, line));
  });

  panel.append(el('h2', undefined, 'IPv6 compression, EUI-64 & scope drill'), topBar, promptEl, makeField('Your answer', ansIn), bar, feedback);
  refresh();
  root.appendChild(panel);
}

// ---- T47: Route Lookup & AD Practice ---------------------------------------

function mountT47RouteLookupPractice(root: HTMLElement): void {
  const panel = el('section', 'tool-panel');
  let q: RouteLookupQuestion = generateRouteLookupDrill();
  let score = 0;
  let total = 0;

  const nextBtn = el('button', 'btn', 'New routing table');
  nextBtn.type = 'button';
  const scoreTag = el('span', 'tag', 'Score: 0 / 0');
  const topBar = el('div', 'tool-actions');
  topBar.append(nextBtn, scoreTag);

  const promptEl = el('p', 'tool-practice-prompt');
  const tableWrap = el('div', 'tool-table-wrap');
  const choicesWrap = el('div', 'tool-actions');
  const feedback = el('div');

  function render(): void {
    q = generateRouteLookupDrill();
    promptEl.textContent = `Which route will Cisco IOS select to forward a packet destined for ${q.targetIp}?`;
    clearEl(tableWrap);
    clearEl(choicesWrap);
    clearEl(feedback);

    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const col of ['ID', 'Code', 'Prefix', 'AD', 'Metric', 'Next-Hop', 'Exit']) hr.appendChild(el('th', undefined, col));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const r of q.routes) {
      const tr = el('tr');
      for (const val of [r.id, r.code, r.prefixCidr, String(r.ad), String(r.metric), r.nextHop, r.exitInterface]) {
        tr.appendChild(el('td', undefined, val));
      }
      tbody.appendChild(tr);

      const pickBtn = el('button', 'btn', `Select ${r.id} (${r.prefixCidr})`);
      pickBtn.type = 'button';
      pickBtn.addEventListener('click', () => {
    for (const btn of choicesWrap.querySelectorAll('button')) btn.disabled = true;
        total++;
        const ok = r.id === q.winnerId;
        if (ok) score++;
        scoreTag.textContent = `Score: ${score} / ${total}`;
        clearEl(feedback);
        feedback.appendChild(
          el('p', ok ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-err', `${ok ? 'Correct!' : `Incorrect — ${q.winnerId} wins.`} ${q.reason}`),
        );
      });
      choicesWrap.appendChild(pickBtn);
    }
    tbl.append(thead, tbody);
    tableWrap.appendChild(tbl);
  }

  nextBtn.addEventListener('click', render);
  panel.append(el('h2', undefined, 'LPM & Administrative Distance practice'), topBar, promptEl, tableWrap, choicesWrap, feedback);
  render();
  root.appendChild(panel);
}

// ---- T48: Cisco IOS CLI Recall Practice ------------------------------------

function mountT48CliRecallPractice(root: HTMLElement): void {
  const panel = el('section', 'tool-panel');
  let filter: CliCategoryFilter = 'all';
  let q: CliPracticeItem = generateCliRecallDrill(filter);
  let score = 0;
  let total = 0;

  const catSel = el('select') as HTMLSelectElement;
    catSel.setAttribute('aria-label','Command category');
  for (const c of ['all', 'switching', 'routing', 'security', 'services', 'ipv6'] as const) {
    const o = el('option', undefined, `Domain: ${c}`);
    o.value = c;
    catSel.appendChild(o);
  }
  const nextBtn = el('button', 'btn', 'Next command');
  nextBtn.type = 'button';
  const scoreTag = el('span', 'tag', 'Score: 0 / 0');
  const head = el('div', 'tool-actions');
  head.append(catSel, nextBtn, scoreTag);

  const promptEl = el('p', 'tool-practice-prompt');
  const cmdIn = el('input') as HTMLInputElement;
  cmdIn.placeholder = 'Type full Cisco IOS command (unabbreviated preferred)';
  const checkBtn = el('button', 'btn btn-primary', 'Check command');
  checkBtn.type = 'button';
  const revealBtn = el('button', 'btn tool-btn-sm', 'Reveal command');
  revealBtn.type = 'button';
  const bar = el('div', 'tool-actions');
  bar.append(checkBtn, revealBtn);
  const feedback = el('div');

  function nextQ(): void {
    checkBtn.disabled = false;
    q = generateCliRecallDrill(filter);
    promptEl.textContent = `[${q.category.toUpperCase()}] ${q.prompt}`;
    cmdIn.value = '';
    clearEl(feedback);
  }

  catSel.addEventListener('change', () => {
    filter = catSel.value as CliCategoryFilter;
    nextQ();
  });
  nextBtn.addEventListener('click', nextQ);
  revealBtn.addEventListener('click', () => {
    checkBtn.disabled = true;
    clearEl(feedback);
    feedback.appendChild(toolCode(q.canonicalCommand));
    feedback.appendChild(el('p', undefined, q.explanation));
  });
  checkBtn.addEventListener('click', () => {
    checkBtn.disabled = true;
    const res = checkCliRecallAnswer(q, cmdIn.value);
    total++;
    if (res.correct) score++;
    scoreTag.textContent = `Score: ${score} / ${total}`;
    clearEl(feedback);
    feedback.appendChild(
      el(
        'p',
        res.correct ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-err',
        res.correct ? `Correct: ${q.canonicalCommand}` : `Expected: ${q.canonicalCommand}`,
      ),
    );
    feedback.appendChild(el('p', undefined, q.explanation));
  });

  panel.append(el('h2', undefined, 'Cisco IOS CLI command recall'), head, promptEl, makeField('IOS command', cmdIn), bar, feedback);
  nextQ();
  root.appendChild(panel);
}
