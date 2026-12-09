import {
  calculateBandwidthTransfer,
  convertMacAddress,
  convertNumberBase,
  generatePasswords,
  type BandwidthRateUnit,
  type SizeUnit,
} from '../../lib/tools/utility';
import {
  PORT_DATASET_DATE,
  PORT_DATASET_SOURCE,
  PORT_RECORDS,
  filterPorts,
  type PortProtocol,
} from '../../lib/tools/ports';
import {
  clearEl,
  clearFieldErrors,
  clearStale,
  copyTextWithFeedback,
  el,
  markStale,
  renderKvGrid,
  setFieldError,
} from './ui-helpers';

export function mountUtilityTool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'password-generator':
      mountT22PasswordGenerator(root);
      return;
    case 'mac-address-converter':
      mountT23MacConverter(root);
      return;
    case 'number-base-converter':
      mountT24BaseConverter(root);
      return;
    case 'bandwidth-transfer-calculator':
      mountT25TransferCalculator(root);
      return;
    case 'tcp-udp-port-reference':
      mountT26PortReference(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Utility tool "${slug}" not found.`));
  }
}

function makePanels(inTitle: string, outTitle: string) {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.setAttribute('aria-label', inTitle);
  inPanel.appendChild(el('h2', undefined, inTitle));

  const outPanel = el('section', 'tool-panel');
  outPanel.setAttribute('aria-label', outTitle);
  const outHead = el('div', 'tool-results-head');
  outHead.appendChild(el('h2', undefined, outTitle));
  const outActions = el('div', 'tool-actions');
  outHead.appendChild(outActions);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');

  const outBody = el('div');
  outPanel.append(outHead, statusLine, outBody);
  grid.append(inPanel, outPanel);
  return { grid, inPanel, outPanel, outActions, statusLine, outBody };
}

// ---- T22: Password Generator -----------------------------------------------
function mountT22PasswordGenerator(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Options', 'Generated passwords');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const row = el('div', 'tool-field-row');
  const lenField = el('div', 'tool-field');
  const lenLbl = el('label', undefined, 'Length (8–128)');
  lenLbl.htmlFor = 't22-len';
  const lenInp = el('input', 'tool-input tool-input-mono');
  lenInp.id = 't22-len';
  lenInp.type = 'number';
  lenInp.min = '8';
  lenInp.max = '128';
  lenInp.value = '20';
  const lenErr = el('p', 'tool-error');
  lenErr.id = 't22-len-err';
  lenErr.dataset.fieldError = 'length';
  lenErr.hidden = true;
  lenField.append(lenLbl, lenInp, lenErr);

  const cntField = el('div', 'tool-field');
  const cntLbl = el('label', undefined, 'Quantity (1–10)');
  cntLbl.htmlFor = 't22-cnt';
  const cntInp = el('input', 'tool-input tool-input-mono');
  cntInp.id = 't22-cnt';
  cntInp.type = 'number';
  cntInp.min = '1';
  cntInp.max = '10';
  cntInp.value = '3';
  const cntErr = el('p', 'tool-error');
  cntErr.id = 't22-cnt-err';
  cntErr.dataset.fieldError = 'count';
  cntErr.hidden = true;
  cntField.append(cntLbl, cntInp, cntErr);
  row.append(lenField, cntField);

  const fs = el('fieldset', 'tool-fieldset');
  fs.appendChild(el('legend', undefined, 'Character sets'));
  const mkCheck = (id: string, text: string, checked: boolean) => {
    const lbl = el('label', 'tool-check');
    const cb = el('input');
    cb.id = id;
    cb.type = 'checkbox';
    cb.checked = checked;
    lbl.append(cb, el('span', undefined, text));
    return { lbl, cb };
  };
  const up = mkCheck('t22-up', 'Uppercase (A–Z)', true);
  const lo = mkCheck('t22-lo', 'Lowercase (a–z)', true);
  const dg = mkCheck('t22-dg', 'Digits (0–9)', true);
  const sy = mkCheck('t22-sy', 'Symbols (!@#$%^&*...)', true);
  const amb = mkCheck('t22-amb', 'Exclude ambiguous characters (I, l, 1, O, 0)', false);
  const req = mkCheck('t22-req', 'Guarantee at least one character per selected group', true);
  const grpErr = el('p', 'tool-error');
  grpErr.id = 't22-grp-err';
  grpErr.dataset.fieldError = 'groups';
  grpErr.hidden = true;
  fs.append(up.lbl, lo.lbl, dg.lbl, sy.lbl, amb.lbl, req.lbl, grpErr);

  const actions = el('div', 'tool-actions');
  const genBtn = el('button', 'btn btn-primary', 'Generate passwords');
  genBtn.type = 'submit';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset defaults');
  resetBtn.type = 'button';
  actions.append(genBtn, resetBtn);

  form.append(row, fs, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  const run = () => {
    clearFieldErrors(form);
    const res = generatePasswords({
      length: Number(lenInp.value),
      count: Number(cntInp.value),
      uppercase: up.cb.checked,
      lowercase: lo.cb.checked,
      digits: dg.cb.checked,
      symbols: sy.cb.checked,
      excludeAmbiguous: amb.cb.checked,
      requireEachSelected: req.cb.checked,
    });
    if (!res.ok) {
      if (res.field === 'length') {
        setFieldError(lenInp, lenErr, res.message);
        lenInp.focus();
      } else if (res.field === 'count') {
        setFieldError(cntInp, cntErr, res.message);
        cntInp.focus();
      } else {
        setFieldError(up.cb, grpErr, res.message);
        up.cb.focus();
      }
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }

    const d = res.data;
    statusLine.textContent = `Generated ${d.passwords.length} password(s) locally via Web Crypto (~${d.entropyEstimateBits} bits search space at ${d.bitsPerChar} bits/char, alphabet ${d.alphabetSize}).`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      el('p', 'tool-banner', 'Passwords exist only in memory on this page—never saved to URL, localStorage, or history.'),
    );

    const list = el('div', 'tool-rows');
    list.style.marginTop = 'var(--sp-3)';
    d.passwords.forEach((pw, idx) => {
      const card = el('div', 'tool-row-card');
      const code = el('code', 'tool-input-mono', pw);
      code.style.overflowWrap = 'anywhere';
      code.style.userSelect = 'all';
      const copyBtn = el('button', 'btn tool-btn-sm', `Copy #${idx + 1}`);
      copyBtn.type = 'button';
      copyBtn.addEventListener('click', () => void copyTextWithFeedback(pw, copyBtn, statusLine));
      const rowBox = el('div', 'tool-actions');
      rowBox.style.justifyContent = 'space-between';
      rowBox.append(code, copyBtn);
      card.appendChild(rowBox);
      list.appendChild(card);
    });
    wrap.appendChild(list);
    outBody.appendChild(wrap);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  resetBtn.addEventListener('click', () => {
    lenInp.value = '20';
    cntInp.value = '3';
    up.cb.checked = true;
    lo.cb.checked = true;
    dg.cb.checked = true;
    sy.cb.checked = true;
    amb.cb.checked = false;
    req.cb.checked = true;
    clearStale(outPanel);
    run();
  });

  run();
}

// ---- T23: MAC Address Converter --------------------------------------------
function mountT23MacConverter(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makePanels('MAC address', 'Normalized formats & OUI bits');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy formats');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const f = el('div', 'tool-field');
  const l = el('label', undefined, '48-bit MAC address');
  l.htmlFor = 't23-mac';
  const inp = el('input', 'tool-input tool-input-mono');
  inp.id = 't23-mac';
  inp.value = '00:1a:2b:3c:4d:5e';
  inp.placeholder = '00:1a:2b:3c:4d:5e, 001a.2b3c.4d5e, or 001a2b3c4d5e';
  const err = el('p', 'tool-error');
  err.id = 't23-mac-err';
  err.dataset.fieldError = 'mac';
  err.hidden = true;
  f.append(l, inp, err);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Convert');
  calcBtn.type = 'submit';
  const ex = el('button', 'btn tool-btn-sm', 'Example');
  ex.type = 'button';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(calcBtn, ex, reset);

  form.append(f, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let copyStr = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = convertMacAddress(inp.value);
    if (!res.ok) {
      setFieldError(inp, err, res.message);
      inp.focus();
      clearEl(outBody);
      statusLine.textContent = res.message;
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `Normalized MAC ${d.colonLower}.`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      renderKvGrid([
        { label: 'IEEE Colon (lower)', value: d.colonLower },
        { label: 'IEEE Colon (upper)', value: d.colonUpper },
        { label: 'Hyphen notation', value: d.hyphenUpper },
        { label: 'Cisco dotted (4-hex)', value: d.ciscoDotted },
        { label: 'Plain 12-hex', value: d.plainLower },
        { label: 'First octet binary', value: d.firstByteBinary },
        { label: 'I/G bit (bit 0)', value: d.igLabel },
        { label: 'U/L bit (bit 1)', value: d.ulLabel },
      ]),
    );
    wrap.appendChild(
      el('p', 'tool-help', 'Note: no live IEEE OUI vendor API is queried; only local format and first-octet address bits are decoded.'),
    );
    outBody.appendChild(wrap);
    copyStr = `Colon: ${d.colonLower}\nHyphen: ${d.hyphenUpper}\nCisco: ${d.ciscoDotted}\nPlain: ${d.plainLower}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  inp.addEventListener('input', () => {
    const r = convertMacAddress(inp.value);
    if (r.ok) render();
    else markStale(outPanel, statusLine);
  });
  ex.addEventListener('click', () => {
    inp.value = '00:1a:2b:3c:4d:5e';
    render();
  });
  reset.addEventListener('click', () => {
    clearFieldErrors(form);
    inp.value = '';
    clearEl(outBody);
    copyBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    inp.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (copyStr) void copyTextWithFeedback(copyStr, copyBtn, statusLine);
  });

  render();
}

// ---- T24: Number Base Converter --------------------------------------------
function mountT24BaseConverter(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makePanels('Source value & radix', 'Exact BigInt conversions');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy all');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const row = el('div', 'tool-field-row');
  const radF = el('div', 'tool-field');
  const radL = el('label', undefined, 'Source base');
  radL.htmlFor = 't24-rad';
  const radSel = el('select');
  radSel.id = 't24-rad';
  for (const [v, l] of [['10', 'Decimal (base 10)'], ['2', 'Binary (base 2)'], ['16', 'Hexadecimal (base 16)']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    radSel.appendChild(o);
  }
  radF.append(radL, radSel);

  const padF = el('div', 'tool-field');
  const padL = el('label', undefined, 'Binary zero-padding');
  padL.htmlFor = 't24-pad';
  const padSel = el('select');
  padSel.id = 't24-pad';
  for (const [v, l] of [['0', 'None (minimal)'], ['8', '8-bit'], ['16', '16-bit'], ['32', '32-bit']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    padSel.appendChild(o);
  }
  padSel.value = '8';
  padF.append(padL, padSel);
  row.append(radF, padF);

  const valF = el('div', 'tool-field');
  const valL = el('label', undefined, 'Integer value (up to 256 bits)');
  valL.htmlFor = 't24-val';
  const valInp = el('input', 'tool-input tool-input-mono');
  valInp.id = 't24-val';
  valInp.value = '192';
  const valErr = el('p', 'tool-error');
  valErr.id = 't24-val-err';
  valErr.dataset.fieldError = 'value';
  valErr.hidden = true;
  valF.append(valL, valInp, valErr);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Convert');
  calcBtn.type = 'submit';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(calcBtn, reset);

  form.append(row, valF, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let copyStr = '';
  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = convertNumberBase(
      valInp.value,
      Number(radSel.value) as 2 | 10 | 16,
      Number(padSel.value) as 0 | 8 | 16 | 32,
    );
    if (!res.ok) {
      setFieldError(valInp, valErr, res.message);
      valInp.focus();
      clearEl(outBody);
      statusLine.textContent = res.message;
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `Decimal ${d.decimal} (${d.bitLength} bits).`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }
    wrap.appendChild(
      renderKvGrid([
        { label: 'Decimal (base 10)', value: d.decimal },
        { label: 'Binary (padded)', value: d.binaryPadded },
        { label: 'Binary (unpadded)', value: d.binary },
        { label: 'Hexadecimal (base 16)', value: `0x${d.hexadecimal}` },
        { label: 'Significant bits', value: String(d.bitLength) },
      ]),
    );
    if (d.weightsNote) {
      wrap.appendChild(el('p', 'tool-help', `Positional weights: ${d.weightsNote}`));
    }
    outBody.appendChild(wrap);
    copyStr = `Decimal: ${d.decimal}\nBinary: ${d.binaryPadded}\nHex: 0x${d.hexadecimal}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  valInp.addEventListener('input', () => {
    const r = convertNumberBase(valInp.value, Number(radSel.value) as 2 | 10 | 16, Number(padSel.value) as 0 | 8 | 16 | 32);
    if (r.ok) render();
    else markStale(outPanel, statusLine);
  });
  padSel.addEventListener('change', render);
  radSel.addEventListener('change', () => markStale(outPanel, statusLine));
  reset.addEventListener('click', () => {
    clearFieldErrors(form);
    valInp.value = '';
    clearEl(outBody);
    copyBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    valInp.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (copyStr) void copyTextWithFeedback(copyStr, copyBtn, statusLine);
  });

  render();
}

// ---- T25: Bandwidth & Transfer Time Calculator -----------------------------
function mountT25TransferCalculator(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('File size & link speed', 'Estimated transfer time');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const sizeRow = el('div', 'tool-field-row');
  const sF = el('div', 'tool-field');
  const sL = el('label', undefined, 'File size');
  sL.htmlFor = 't25-size';
  const sInp = el('input', 'tool-input tool-input-mono');
  sInp.id = 't25-size';
  sInp.type = 'number';
  sInp.step = 'any';
  sInp.value = '1';
  const sErr = el('p', 'tool-error');
  sErr.id = 't25-size-err';
  sErr.dataset.fieldError = 'size';
  sErr.hidden = true;
  sF.append(sL, sInp, sErr);

  const suF = el('div', 'tool-field');
  const suL = el('label', undefined, 'Size unit (SI vs IEC)');
  suL.htmlFor = 't25-sunit';
  const suSel = el('select');
  suSel.id = 't25-sunit';
  for (const u of ['B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB'] as const) {
    const o = el('option', undefined, u);
    o.value = u;
    suSel.appendChild(o);
  }
  suSel.value = 'GB';
  suF.append(suL, suSel);
  sizeRow.append(sF, suF);

  const bwRow = el('div', 'tool-field-row');
  const bF = el('div', 'tool-field');
  const bL = el('label', undefined, 'Link bandwidth');
  bL.htmlFor = 't25-bw';
  const bInp = el('input', 'tool-input tool-input-mono');
  bInp.id = 't25-bw';
  bInp.type = 'number';
  bInp.step = 'any';
  bInp.value = '100';
  const bErr = el('p', 'tool-error');
  bErr.id = 't25-bw-err';
  bErr.dataset.fieldError = 'bandwidth';
  bErr.hidden = true;
  bF.append(bL, bInp, bErr);

  const buF = el('div', 'tool-field');
  const buL = el('label', undefined, 'Bandwidth unit');
  buL.htmlFor = 't25-bunit';
  const buSel = el('select');
  buSel.id = 't25-bunit';
  for (const u of ['bps', 'Kbps', 'Mbps', 'Gbps'] as const) {
    const o = el('option', undefined, u);
    o.value = u;
    buSel.appendChild(o);
  }
  buSel.value = 'Mbps';
  buF.append(buL, buSel);
  bwRow.append(bF, buF);

  const effF = el('div', 'tool-field');
  const effL = el('label', undefined, 'Protocol / link efficiency (%)');
  effL.htmlFor = 't25-eff';
  const effInp = el('input', 'tool-input tool-input-mono');
  effInp.id = 't25-eff';
  effInp.type = 'number';
  effInp.step = 'any';
  effInp.value = '100';
  const effErr = el('p', 'tool-error');
  effErr.id = 't25-eff-err';
  effErr.dataset.fieldError = 'efficiency';
  effErr.hidden = true;
  effF.append(effL, effInp, effErr);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate time');
  calcBtn.type = 'submit';
  const exGib = el('button', 'btn tool-btn-sm', '1 GiB @ 100 Mbps');
  exGib.type = 'button';
  actions.append(calcBtn, exGib);

  form.append(sizeRow, bwRow, effF, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = calculateBandwidthTransfer(
      Number(sInp.value),
      suSel.value as SizeUnit,
      Number(bInp.value),
      buSel.value as BandwidthRateUnit,
      Number(effInp.value),
    );
    if (!res.ok) {
      if (res.field === 'bandwidth') {
        setFieldError(bInp, bErr, res.message);
        bInp.focus();
      } else if (res.field === 'efficiency') {
        setFieldError(effInp, effErr, res.message);
        effInp.focus();
      } else {
        setFieldError(sInp, sErr, res.message);
        sInp.focus();
      }
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }

    const d = res.data;
    statusLine.textContent = `Estimated transfer time: ${d.humanDuration} (${d.seconds.toFixed(6).replace(/\.?0+$/, '')} s).`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      renderKvGrid([
        { label: 'Human duration', value: d.humanDuration },
        { label: 'Exact seconds', value: `${Number(d.seconds.toFixed(8))} s` },
        { label: 'Total data', value: `${d.totalBytes.toLocaleString()} bytes (${d.totalBits.toLocaleString()} bits)` },
        { label: 'Effective throughput', value: `${(d.effectiveBps / 1e6).toFixed(3)} Mbps` },
      ]),
    );
    wrap.appendChild(
      el('p', 'tool-banner', 'Theoretical calculation (bytes × 8 ÷ effective bps). Real TCP/UDP transfers vary with latency, window scaling, congestion, and packet loss.'),
    );
    outBody.appendChild(wrap);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  exGib.addEventListener('click', () => {
    sInp.value = '1';
    suSel.value = 'GiB';
    bInp.value = '100';
    buSel.value = 'Mbps';
    effInp.value = '100';
    render();
  });
  render();
}

// ---- T26: TCP/UDP Port Reference -------------------------------------------
function mountT26PortReference(root: HTMLElement): void {
  const wrap = el('div', 'tool-grid-single');
  const panel = el('section', 'tool-panel');
  panel.setAttribute('aria-label', 'TCP and UDP ports reference');

  const controls = el('div', 'tool-field-row');
  const qF = el('div', 'tool-field');
  const qL = el('label', undefined, 'Search port, service, or alias');
  qL.htmlFor = 't26-q';
  const qInp = el('input', 'tool-input');
  qInp.id = 't26-q';
  qInp.type = 'search';
  qInp.placeholder = 'e.g. 443, DNS, QUIC, SSH, DHCP…';
  qF.append(qL, qInp);

  const pF = el('div', 'tool-field');
  const pL = el('label', undefined, 'Protocol');
  pL.htmlFor = 't26-proto';
  const pSel = el('select');
  pSel.id = 't26-proto';
  for (const [v, l] of [['ALL', 'All (TCP & UDP)'], ['TCP', 'TCP only'], ['UDP', 'UDP only']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    pSel.appendChild(o);
  }
  pF.append(pL, pSel);

  const kF = el('div', 'tool-field');
  const kL = el('label', undefined, 'Entry type');
  kL.htmlFor = 't26-kind';
  const kSel = el('select');
  kSel.id = 't26-kind';
  for (const [v, l] of [['all', 'All entries'], ['individual', 'Individual ports'], ['ranges', 'Port ranges']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    kSel.appendChild(o);
  }
  kF.append(kL, kSel);
  controls.append(qF, pF, kF);

  const status = el('p', 'tool-status-line');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const tblWrap = el('div', 'tool-table-wrap');
  tblWrap.tabIndex = 0;
  const tbl = el('table', 'tool-table');
  const thead = el('thead');
  const hr = el('tr');
  for (const h of ['Port', 'Protocol', 'IANA Service', 'Common Aliases', 'Category', 'Notes']) {
    hr.appendChild(el('th', undefined, h));
  }
  thead.appendChild(hr);
  const tbody = el('tbody');
  tbl.append(thead, tbody);
  tblWrap.appendChild(tbl);

  const emptyBox = el('div', 'tools-empty');
  emptyBox.hidden = true;
  const emptyMsg = el('p', undefined, 'No matching port records.');
  const clearBtn = el('button', 'btn tool-btn-sm', 'Clear search');
  clearBtn.type = 'button';
  emptyBox.append(emptyMsg, clearBtn);

  const provenance = el(
    'p',
    'tool-help',
    `Curated local snapshot (${PORT_DATASET_DATE}, ${PORT_RECORDS.length} records). Reference: ${PORT_DATASET_SOURCE}. Standard assignments do not verify what listens on any live host.`,
  );
  provenance.style.marginTop = 'var(--sp-3)';

  panel.append(controls, status, tblWrap, emptyBox, provenance);
  wrap.appendChild(panel);
  root.appendChild(wrap);

  const render = () => {
    const items = filterPorts(
      qInp.value,
      pSel.value as 'ALL' | PortProtocol,
      kSel.value as 'all' | 'individual' | 'ranges',
    );
    clearEl(tbody);
    tblWrap.hidden = items.length === 0;
    emptyBox.hidden = items.length > 0;
    status.textContent = `Showing ${items.length} of ${PORT_RECORDS.length} port/protocol records.`;

    for (const r of items) {
      const tr = el('tr');
      const protoTd = el('td');
      protoTd.appendChild(el('span', `tag ${r.protocol === 'TCP' ? 'tag-blue' : 'tag-orange'}`, r.protocol));
      tr.append(
        el('td', 'mono', r.port),
        protoTd,
        el('td', 'mono', r.service),
        el('td', undefined, r.aliases.join(', ')),
        el('td', undefined, r.category),
        el('td', undefined, r.description),
      );
      tbody.appendChild(tr);
    }
  };

  qInp.addEventListener('input', render);
  pSel.addEventListener('change', render);
  kSel.addEventListener('change', render);
  clearBtn.addEventListener('click', () => {
    qInp.value = '';
    pSel.value = 'ALL';
    kSel.value = 'all';
    render();
    qInp.focus();
  });

  render();
}
