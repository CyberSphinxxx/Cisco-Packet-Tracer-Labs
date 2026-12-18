import {
  checkSubnetOverlaps,
  csvSafeCell,
  ipRangeToCidr,
  summarizeIpv4Routes,
  type CidrParser,
  type OverlapInputRow,
} from '../../lib/tools/cidr';
import {
  binaryToDottedDecimal,
  calculateIpv4Subnet,
  convertIpv4,
  convertMaskWildcard,
  type Ipv4InputFormat,
} from '../../lib/tools/ipv4';
import {
  calculateFlsm,
  calculateVlsm,
  getFlsmPage,
  getFlsmRow,
  type FlsmPlan,
  type VlsmRequirement,
} from '../../lib/tools/subnet-allocation';
import {
  clearEl,
  clearFieldErrors,
  clearStale,
  copyTextWithFeedback,
  downloadTextFile,
  el,
  markStale,
  renderKvGrid,
  setFieldError,
} from './ui-helpers';
import { attachShareButton, readShareParam } from './share-preset';

let dualStackParserOverride: CidrParser | null = null;
export function registerDualStackCidrParser(parser: CidrParser): void {
  dualStackParserOverride = parser;
}

export function mountIpv4Tool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'ipv4-subnet-calculator':
      mountT01SubnetCalculator(root);
      return;
    case 'ipv4-address-converter':
      mountT02Ipv4Converter(root);
      return;
    case 'binary-to-dotted-decimal':
      mountT03BinaryToDecimal(root);
      return;
    case 'flsm-calculator':
      mountT04Flsm(root);
      return;
    case 'vlsm-calculator':
      mountT05Vlsm(root);
      return;
    case 'subnet-wildcard-mask-calculator':
      mountT06MaskWildcard(root);
      return;
    case 'ip-route-summarization':
      mountT07RouteSummarization(root);
      return;
    case 'ip-range-to-cidr':
      mountT08RangeToCidr(root);
      return;
    case 'ip-address-classifier':
      void import('./classifier-ui').then((m) => m.mountT09Classifier(root));
      return;
    case 'subnet-overlap-checker':
      mountT10OverlapChecker(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Tool "${slug}" controller not found.`));
  }
}


function makeField(
  id: string,
  labelText: string,
  opts: { mono?: boolean; value?: string; placeholder?: string; help?: string; errorName?: string } = {},
) {
  const wrap = el('div', 'tool-field');
  const label = el('label', undefined, labelText);
  label.htmlFor = id;
  const input = el('input', opts.mono ? 'tool-input tool-input-mono' : 'tool-input');
  input.id = id;
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  if (opts.value !== undefined) input.value = opts.value;
  if (opts.placeholder) input.placeholder = opts.placeholder;
  wrap.append(label, input);
  if (opts.help) wrap.appendChild(el('p', 'tool-help', opts.help));
  const err = el('p', 'tool-error');
  err.id = `${id}-err`;
  err.dataset.fieldError = opts.errorName ?? id;
  err.hidden = true;
  wrap.appendChild(err);
  return { wrap, input, err };
}

function makeWorkspacePanels(inTitle: string, outTitle: string) {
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

// ---- T01: IPv4 Subnet Calculator -------------------------------------------
function mountT01SubnetCalculator(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Inputs', 'Result summary');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy summary');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const addr = makeField('t01-address', 'IPv4 address or CIDR', {
    mono: true,
    value: readShareParam('net') ?? '192.168.1.130/26',
    placeholder: '192.168.1.130/26',
    help: 'Include /prefix or enter a separate prefix/mask below.',
    errorName: 'address',
  });
  const mask = makeField('t01-mask', 'Optional prefix or subnet mask', {
    mono: true,
    value: readShareParam('mask') ?? '',
    placeholder: '/26 or 255.255.255.192',
    help: 'Leave blank when using slash notation above.',
    errorName: 'mask',
  });
  attachShareButton(outActions, () => ({ net: addr.input.value, mask: mask.input.value }), statusLine);

  const prefixField = el('div', 'tool-field');
  const prefixLabel = el('label', undefined, 'Quick prefix length (/0–/32)');
  prefixLabel.htmlFor = 't01-prefix-range';
  const prefixRow = el('div', 'tool-actions');
  const prefixRange = el('input');
  prefixRange.id = 't01-prefix-range';
  prefixRange.type = 'range';
  prefixRange.min = '0';
  prefixRange.max = '32';
  prefixRange.value = '26';
  prefixRange.style.flex = '1';
  const prefixVal = el('span', 'tag tag-blue', '/26');
  prefixRow.append(prefixRange, prefixVal);
  prefixField.append(prefixLabel, prefixRow);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example');
  exBtn.type = 'button';
  const ex31Btn = el('button', 'btn tool-btn-sm', '/31 P2P');
  ex31Btn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, ex31Btn, resetBtn);

  form.append(addr.wrap, mask.wrap, prefixField, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let lastSummaryText = '';
  let showAndSteps = false;

  const renderResult = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = calculateIpv4Subnet(addr.input.value, mask.input.value);
    if (!res.ok) {
      if (res.field === 'mask') {
        setFieldError(mask.input, mask.err, res.message);
        mask.input.focus();
      } else {
        setFieldError(addr.input, addr.err, res.message);
        addr.input.focus();
      }
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    prefixRange.value = String(d.prefix);
    prefixVal.textContent = `/${d.prefix}`;
    statusLine.textContent = `Calculated ${d.cidr} (${d.usableHosts} usable).`;

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }
    wrap.appendChild(el('p', 'tool-banner', d.semanticsNote));

    const kv = renderKvGrid([
      { label: 'Network (CIDR)', value: d.cidr },
      { label: 'Broadcast', value: d.broadcast ?? 'N/A (no directed broadcast)' },
      { label: 'First usable', value: d.firstUsable },
      { label: 'Last usable', value: d.lastUsable },
      { label: 'Usable hosts', value: d.usableHosts },
      { label: 'Total addresses', value: d.totalAddresses },
      { label: 'Subnet mask', value: `${d.mask} (/${d.prefix})` },
      { label: 'Wildcard mask', value: d.wildcard },
      { label: 'Block size', value: d.blockSize },
      { label: 'Next network', value: d.nextNetwork ?? 'None (end of 32-bit IPv4 space)' },
    ]);
    kv.style.marginTop = 'var(--sp-3)';
    wrap.appendChild(kv);

    const bitTitle = el('h3', undefined, `32-bit address breakdown (/${d.prefix})`);
    const bitGrid = el('div', 'bit-grid');
    const ipOcts = d.binary.ip.split('.');
    const decOcts = d.inputIp.split('.');
    for (let o = 0; o < 4; o++) {
      const box = el('div', 'bit-octet');
      const head = el('div', 'bit-octet-head');
      head.append(el('span', undefined, `Octet ${o + 1}`), el('span', undefined, decOcts[o]));
      const cells = el('div', 'bit-cells');
      for (let b = 0; b < 8; b++) {
        const bitIdx = o * 8 + b;
        const isNet = bitIdx < d.prefix;
        const cell = el('span', `bit-cell ${isNet ? 'bit-net' : 'bit-host'}`, ipOcts[o][b]);
        cell.title = `Bit ${bitIdx + 1}: ${isNet ? 'Network' : 'Host'} bit`;
        cells.appendChild(cell);
      }
      box.append(head, cells);
      bitGrid.appendChild(box);
    }
    const legend = el('div', 'bit-legend');
    legend.append(
      el('span', 'tag tag-blue', `Network bits: ${d.prefix}`),
      el('span', 'tag tag-orange', `Host bits: ${32 - d.prefix}`),
    );
    wrap.append(bitTitle, bitGrid, legend);

    const andBtn = el('button', 'btn tool-btn-sm', showAndSteps ? 'Hide bitwise AND' : 'Show bitwise AND');
    andBtn.type = 'button';
    andBtn.style.marginTop = 'var(--sp-3)';
    andBtn.setAttribute('aria-expanded', String(showAndSteps));

    const andBox = el('div', 'tool-cli');
    andBox.hidden = !showAndSteps;
    const andPre = el('pre');
    andPre.textContent = [
      `IP Address : ${d.binary.ip}  (${d.inputIp})`,
      `Subnet Mask: ${d.binary.mask}  (${d.mask})`,
      `---------------------------------------------------`,
      `Network AND: ${d.binary.network}  (${d.network}/${d.prefix})`,
      `Wildcard   : ${d.binary.wildcard}  (${d.wildcard})`,
    ].join('\n');
    andBox.appendChild(andPre);

    andBtn.addEventListener('click', () => {
      showAndSteps = !showAndSteps;
      andBox.hidden = !showAndSteps;
      andBtn.textContent = showAndSteps ? 'Hide bitwise AND' : 'Show bitwise AND';
      andBtn.setAttribute('aria-expanded', String(showAndSteps));
    });
    wrap.append(andBtn, andBox);
    outBody.appendChild(wrap);

    lastSummaryText = [
      `CIDR: ${d.cidr}`,
      `Network: ${d.network}`,
      `Broadcast: ${d.broadcast ?? 'N/A'}`,
      `First usable: ${d.firstUsable}`,
      `Last usable: ${d.lastUsable}`,
      `Usable hosts: ${d.usableHosts}`,
      `Total addresses: ${d.totalAddresses}`,
      `Subnet mask: ${d.mask}`,
      `Wildcard mask: ${d.wildcard}`,
      `Next network: ${d.nextNetwork ?? 'N/A'}`,
    ].join('\n');
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    renderResult();
  });
  addr.input.addEventListener('input', () => markStale(outPanel, statusLine));
  mask.input.addEventListener('input', () => markStale(outPanel, statusLine));
  prefixRange.addEventListener('input', () => {
    const p = prefixRange.value;
    prefixVal.textContent = `/${p}`;
    const baseIp = addr.input.value.split('/')[0].trim() || '192.168.1.130';
    addr.input.value = `${baseIp}/${p}`;
    mask.input.value = '';
    renderResult();
  });
  exBtn.addEventListener('click', () => {
    addr.input.value = '192.168.1.130/26';
    mask.input.value = '';
    renderResult();
  });
  ex31Btn.addEventListener('click', () => {
    addr.input.value = '192.0.2.10/31';
    mask.input.value = '';
    renderResult();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    addr.input.value = '';
    mask.input.value = '';
    clearEl(outBody);
    outBody.appendChild(el('p', 'tool-help', 'Enter an IPv4 address and prefix or mask, then select Calculate.'));
    statusLine.textContent = 'Cleared inputs.';
    copyBtn.disabled = true;
    lastSummaryText = '';
    addr.input.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (lastSummaryText) void copyTextWithFeedback(lastSummaryText, copyBtn, statusLine);
  });

  renderResult();
}

// ---- T02: IPv4 Address Converter -------------------------------------------
function mountT02Ipv4Converter(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Input', 'Converted forms');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy all');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const fmtField = el('div', 'tool-field');
  const fmtLabel = el('label', undefined, 'Input format');
  fmtLabel.htmlFor = 't02-format';
  const fmtSelect = el('select');
  fmtSelect.id = 't02-format';
  for (const [val, label] of [
    ['dotted', 'Dotted decimal (e.g. 192.168.1.130)'],
    ['binary', '32-bit binary (continuous or 4 octets)'],
    ['integer', 'Unsigned 32-bit integer (0–4294967295)'],
    ['hex', 'Hexadecimal (e.g. C0A80182 or C0.A8.01.82)'],
  ] as const) {
    const opt = el('option', undefined, label);
    opt.value = val;
    fmtSelect.appendChild(opt);
  }
  fmtField.append(fmtLabel, fmtSelect);

  const valField = makeField('t02-value', 'IPv4 value', {
    mono: true,
    value: '192.168.1.130',
    placeholder: '192.168.1.130',
    errorName: 'value',
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Convert');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, resetBtn);

  form.append(fmtField, valField.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let copyPayload = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = convertIpv4(valField.input.value, fmtSelect.value as Ipv4InputFormat);
    if (!res.ok) {
      setFieldError(valField.input, valField.err, res.message);
      valField.input.focus();
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyBtn.disabled = true;
      return;
    }
    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `Converted ${d.dotted}.`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      renderKvGrid([
        { label: 'Dotted decimal', value: d.dotted },
        { label: 'Binary (octets)', value: d.binaryOctets },
        { label: 'Binary (32-bit)', value: d.binaryContinuous },
        { label: 'Unsigned integer', value: d.integer },
        { label: 'Hexadecimal (8-digit)', value: d.hex },
        { label: 'Hexadecimal (grouped)', value: d.hexGrouped },
      ]),
    );

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hrow = el('tr');
    for (const h of ['Octet', 'Decimal', 'Binary', 'Hex', 'Place Weight', 'Contribution']) {
      hrow.appendChild(el('th', undefined, h));
    }
    thead.appendChild(hrow);
    const tbody = el('tbody');
    for (const o of d.octets) {
      const tr = el('tr');
      tr.append(
        el('td', undefined, `Octet ${o.index}`),
        el('td', 'mono', String(o.decimal)),
        el('td', 'mono', o.binary),
        el('td', 'mono', o.hex),
        el('td', 'mono', `× ${o.weightMultiplier}`),
        el('td', 'mono', o.contribution),
      );
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.append(el('h3', undefined, 'Octet weights'), tblWrap);
    outBody.appendChild(wrap);

    copyPayload = `Dotted: ${d.dotted}\nBinary: ${d.binaryOctets}\nInteger: ${d.integer}\nHex: ${d.hex}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  valField.input.addEventListener('input', () => {
    const res = convertIpv4(valField.input.value, fmtSelect.value as Ipv4InputFormat);
    if (res.ok) render();
    else markStale(outPanel, statusLine);
  });
  fmtSelect.addEventListener('change', () => markStale(outPanel, statusLine, 'Format changed — enter matching value or Convert.'));
  exBtn.addEventListener('click', () => {
    fmtSelect.value = 'dotted';
    valField.input.value = '192.168.1.130';
    render();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    valField.input.value = '';
    clearEl(outBody);
    statusLine.textContent = 'Cleared.';
    copyBtn.disabled = true;
    valField.input.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (copyPayload) void copyTextWithFeedback(copyPayload, copyBtn, statusLine);
  });

  render();
}

// ---- T03: Binary to Dotted Decimal -----------------------------------------
function mountT03BinaryToDecimal(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Binary octets', 'Decimal output');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy IPv4');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const octetRow = el('div', 'tool-field-row');
  const defaults = ['11000000', '10101000', '00000001', '10000010'];
  const inputs: HTMLInputElement[] = [];
  const errs: HTMLElement[] = [];

  for (let i = 0; i < 4; i++) {
    const f = makeField(`t03-o${i}`, `Octet ${i + 1} (8 bits)`, {
      mono: true,
      value: defaults[i],
      placeholder: '00000000',
      errorName: `octet-${i}`,
    });
    f.input.maxLength = 35;
    inputs.push(f.input);
    errs.push(f.err);
    octetRow.appendChild(f.wrap);
  }

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Convert');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, resetBtn);

  form.append(
    el('p', 'tool-help', 'Tip: paste a 32-bit string or dotted binary into Octet 1 to split automatically. Leading zeros are preserved.'),
    octetRow,
    actions,
  );
  inPanel.appendChild(form);
  root.appendChild(grid);

  let lastIp = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = binaryToDottedDecimal([inputs[0].value, inputs[1].value, inputs[2].value, inputs[3].value]);
    if (!res.ok) {
      const idx = res.field?.startsWith('octet-') ? Number(res.field.split('-')[1]) : 0;
      setFieldError(inputs[idx] ?? inputs[0], errs[idx] ?? errs[0], res.message);
      (inputs[idx] ?? inputs[0]).focus();
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyBtn.disabled = true;
      return;
    }
    copyBtn.disabled = false;
    const d = res.data;
    lastIp = d.dotted;
    statusLine.textContent = `Result: ${d.dotted}`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      renderKvGrid([
        { label: 'Dotted decimal', value: d.dotted },
        { label: 'Unsigned integer', value: d.integer },
        { label: 'Hexadecimal', value: d.hex },
      ]),
    );
    const list = el('div', 'tool-rows');
    list.style.marginTop = 'var(--sp-3)';
    for (const ow of d.octetWeights) {
      const card = el('div', 'tool-row-card');
      const sumText = ow.activeWeights.length ? `${ow.activeWeights.join(' + ')} = ${ow.decimal}` : '0 = 0';
      card.append(
        el('strong', undefined, `Octet ${ow.octet}: ${ow.bits}`),
        el('span', 'tool-help', `Weighted sum: ${sumText}`),
      );
      list.appendChild(card);
    }
    wrap.appendChild(list);
    outBody.appendChild(wrap);
  };

  inputs[0].addEventListener('paste', (e) => {
    const pasted = e.clipboardData?.getData('text')?.trim() ?? '';
    if (/^[01]{32}$/.test(pasted)) {
      e.preventDefault();
      for (let i = 0; i < 4; i++) inputs[i].value = pasted.slice(i * 8, (i + 1) * 8);
      render();
    } else if (/^([01]{8}\.){3}[01]{8}$/.test(pasted)) {
      e.preventDefault();
      const parts = pasted.split('.');
      for (let i = 0; i < 4; i++) inputs[i].value = parts[i];
      render();
    }
  });

  for (const inp of inputs) {
    inp.addEventListener('input', () => {
      const res = binaryToDottedDecimal([inputs[0].value, inputs[1].value, inputs[2].value, inputs[3].value]);
      if (res.ok) render();
      else markStale(outPanel, statusLine);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  exBtn.addEventListener('click', () => {
    defaults.forEach((v, i) => (inputs[i].value = v));
    render();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    inputs.forEach((inp) => (inp.value = ''));
    clearEl(outBody);
    statusLine.textContent = 'Cleared.';
    copyBtn.disabled = true;
    inputs[0].focus();
  });
  copyBtn.addEventListener('click', () => {
    if (lastIp) void copyTextWithFeedback(lastIp, copyBtn, statusLine);
  });

  render();
}

// ---- T06: Subnet & Wildcard Mask -------------------------------------------
function mountT06MaskWildcard(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Input', 'Mask & wildcard');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const modeField = el('div', 'tool-field');
  const modeLbl = el('label', undefined, 'Input mode');
  modeLbl.htmlFor = 't06-mode';
  const modeSel = el('select');
  modeSel.id = 't06-mode';
  for (const [v, l] of [
    ['prefix', 'CIDR prefix (/0–/32)'],
    ['mask', 'Contiguous subnet mask (e.g. 255.255.255.224)'],
    ['wildcard', 'Contiguous wildcard mask (e.g. 0.0.0.31)'],
  ] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    modeSel.appendChild(o);
  }
  modeField.append(modeLbl, modeSel);

  const val = makeField('t06-val', 'Value', {
    mono: true,
    value: readShareParam('val') ?? '/27',
    placeholder: '/27',
    errorName: 'value',
  });
  const sMode = readShareParam('mode');
  if (sMode === 'prefix' || sMode === 'mask' || sMode === 'wildcard') modeSel.value = sMode;
  attachShareButton(outActions, () => ({ val: val.input.value, mode: modeSel.value }), statusLine);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example (/27)');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, resetBtn);

  form.append(modeField, val.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let copyText = '';
  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = convertMaskWildcard(val.input.value, modeSel.value as 'prefix' | 'mask' | 'wildcard');
    if (!res.ok) {
      setFieldError(val.input, val.err, res.message);
      val.input.focus();
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyBtn.disabled = true;
      return;
    }
    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `/${d.prefix} = mask ${d.mask}, wildcard ${d.wildcard}.`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      renderKvGrid([
        { label: 'CIDR prefix', value: `/${d.prefix}` },
        { label: 'Subnet mask', value: d.mask },
        { label: 'Wildcard mask', value: d.wildcard },
        { label: 'Mask binary', value: d.maskBinary },
        { label: 'Wildcard binary', value: d.wildcardBinary },
        { label: 'Usable hosts', value: `${d.usableLanHosts} (${d.totalAddresses} total)` },
      ]),
    );
    outBody.appendChild(wrap);
    copyText = `Prefix: /${d.prefix}\nMask: ${d.mask}\nWildcard: ${d.wildcard}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  val.input.addEventListener('input', () => markStale(outPanel, statusLine));
  modeSel.addEventListener('change', () => markStale(outPanel, statusLine));
  exBtn.addEventListener('click', () => {
    modeSel.value = 'prefix';
    val.input.value = '/27';
    render();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    val.input.value = '';
    clearEl(outBody);
    copyBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    val.input.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (copyText) void copyTextWithFeedback(copyText, copyBtn, statusLine);
  });

  render();
}

// ---- T04: FLSM Calculator --------------------------------------------------
function mountT04Flsm(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Parent & constraint', 'Fixed-length subnets');
  const exportBtn = el('button', 'btn tool-btn-sm', 'Export CSV');
  exportBtn.type = 'button';
  outActions.appendChild(exportBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const parent = makeField('t04-parent', 'Parent network (CIDR)', {
    mono: true,
    value: readShareParam('net') ?? '192.168.1.0/24',
    placeholder: '192.168.1.0/24',
    errorName: 'parent',
  });

  const modeField = el('div', 'tool-field');
  const modeLabel = el('label', undefined, 'Split mode');
  modeLabel.htmlFor = 't04-mode';
  const modeSel = el('select');
  modeSel.id = 't04-mode';
  for (const [v, l] of [
    ['subnets', 'By requested subnet count'],
    ['hosts', 'By minimum usable hosts per subnet'],
    ['both', 'Satisfy both subnets and hosts'],
  ] as const) {
    const opt = el('option', undefined, l);
    opt.value = v;
    modeSel.appendChild(opt);
  }
  modeField.append(modeLabel, modeSel);

  const subnets = makeField('t04-subnets', 'Requested subnets', {
    mono: true,
    value: readShareParam('subnets') ?? '4',
    placeholder: '4',
    errorName: 'subnets',
  });
  const hosts = makeField('t04-hosts', 'Minimum usable hosts per subnet', {
    mono: true,
    value: readShareParam('hosts') ?? '30',
    placeholder: '30',
    errorName: 'hosts',
  });
  attachShareButton(outActions, () => ({ net: parent.input.value, subnets: subnets.input.value, hosts: hosts.input.value }), statusLine);

  const p2pLabel = el('label', 'tool-check');
  const p2pCheck = el('input');
  p2pCheck.type = 'checkbox';
  p2pLabel.append(p2pCheck, el('span', undefined, 'Allow /31 point-to-point subnets (RFC 3021)'));

  const syncModeFields = () => {
    const m = modeSel.value;
    subnets.wrap.hidden = m === 'hosts';
    hosts.wrap.hidden = m === 'subnets';
  };
  modeSel.addEventListener('change', () => {
    syncModeFields();
    markStale(outPanel, statusLine);
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example (/24 -> 4)');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, resetBtn);

  form.append(parent.wrap, modeField, subnets.wrap, hosts.wrap, p2pLabel, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  syncModeFields();

  let activePlan: FlsmPlan | null = null;
  let currentPage = 1n;
  const pageSize = 50;

  const renderPage = () => {
    if (!activePlan) return;
    const plan = activePlan;
    const { rows, page, totalPages } = getFlsmPage(plan, currentPage, pageSize);
    currentPage = page;

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');

    wrap.appendChild(
      renderKvGrid([
        { label: 'Child prefix', value: `/${plan.childPrefix} (${plan.childMask})` },
        { label: 'Borrowed bits', value: String(plan.borrowedBits) },
        { label: 'Available subnets', value: plan.availableSubnetsStr },
        { label: 'Usable hosts / subnet', value: plan.usableHostsPerSubnet },
        { label: 'Block size', value: plan.childBlockSizeStr },
        { label: 'Wildcard mask', value: plan.childWildcard },
      ]),
    );

    const pager = el('div', 'tool-actions');
    pager.style.marginTop = 'var(--sp-3)';
    const prevBtn = el('button', 'btn tool-btn-sm', 'Previous');
    prevBtn.type = 'button';
    prevBtn.disabled = page <= 1n;
    const nextBtn = el('button', 'btn tool-btn-sm', 'Next');
    nextBtn.type = 'button';
    nextBtn.disabled = page >= totalPages;
    const lastBtn = el('button', 'btn tool-btn-sm', 'Last page');
    lastBtn.type = 'button';
    lastBtn.disabled = page >= totalPages;
    const pageInfo = el('span', 'tool-help', `Page ${page.toString()} of ${totalPages.toString()} (showing ${rows.length} rows)`);

    prevBtn.addEventListener('click', () => {
      currentPage = page - 1n;
      renderPage();
    });
    nextBtn.addEventListener('click', () => {
      currentPage = page + 1n;
      renderPage();
    });
    lastBtn.addEventListener('click', () => {
      currentPage = totalPages;
      renderPage();
    });
    pager.append(prevBtn, nextBtn, lastBtn, pageInfo);
    wrap.appendChild(pager);

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['#', 'Subnet CIDR', 'First Usable', 'Last Usable', 'Broadcast']) {
      hr.appendChild(el('th', undefined, h));
    }
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const r of rows) {
      const tr = el('tr');
      tr.append(
        el('td', 'mono', r.index),
        el('td', 'mono', r.cidr),
        el('td', 'mono', r.firstUsable),
        el('td', 'mono', r.lastUsable),
        el('td', 'mono', r.broadcast ?? 'N/A (/31)'),
      );
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);
  };

  const calculate = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = calculateFlsm({
      parentCidr: parent.input.value,
      mode: modeSel.value as 'subnets' | 'hosts' | 'both',
      subnetCount: subnets.input.value,
      minHosts: hosts.input.value,
      allowP2p: p2pCheck.checked,
    });
    if (!res.ok) {
      activePlan = null;
      exportBtn.disabled = true;
      if (res.field === 'subnets') {
        setFieldError(subnets.input, subnets.err, res.message);
        subnets.input.focus();
      } else if (res.field === 'hosts') {
        setFieldError(hosts.input, hosts.err, res.message);
        hosts.input.focus();
      } else {
        setFieldError(parent.input, parent.err, res.message);
        parent.input.focus();
      }
      statusLine.textContent = res.message;
      clearEl(outBody);
      return;
    }

    activePlan = res.data;
    currentPage = 1n;
    exportBtn.disabled = false;
    statusLine.textContent =
      (res.warnings?.join(' ') ?? '') +
      ` Split ${res.data.parentCidr} into ${res.data.availableSubnetsStr} × /${res.data.childPrefix} subnets.`;
    renderPage();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    calculate();
  });
  parent.input.addEventListener('input', () => markStale(outPanel, statusLine));
  subnets.input.addEventListener('input', () => markStale(outPanel, statusLine));
  hosts.input.addEventListener('input', () => markStale(outPanel, statusLine));

  exBtn.addEventListener('click', () => {
    parent.input.value = '192.168.1.0/24';
    modeSel.value = 'subnets';
    subnets.input.value = '4';
    p2pCheck.checked = false;
    syncModeFields();
    calculate();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    activePlan = null;
    exportBtn.disabled = true;
    parent.input.value = '';
    subnets.input.value = '';
    hosts.input.value = '';
    clearEl(outBody);
    statusLine.textContent = 'Cleared.';
    parent.input.focus();
  });
  exportBtn.addEventListener('click', () => {
    if (!activePlan) return;
    const cap = 10000n;
    const limit = activePlan.availableSubnets > cap ? cap : activePlan.availableSubnets;
    const lines = ['Index,CIDR,Network,FirstUsable,LastUsable,Broadcast,UsableHosts'];
    for (let i = 0n; i < limit; i++) {
      const r = getFlsmRow(activePlan, i);
      lines.push(
        [r.index, r.cidr, r.network, r.firstUsable, r.lastUsable, r.broadcast ?? 'N/A', r.usableHosts]
          .map(csvSafeCell)
          .join(','),
      );
    }
    downloadTextFile('flsm-subnets.csv', lines.join('\n'), 'text/csv;charset=utf-8');
    statusLine.textContent =
      activePlan.availableSubnets > cap
        ? `Exported first 10,000 of ${activePlan.availableSubnetsStr} rows (export cap reached).`
        : `Exported ${limit.toString()} rows to CSV.`;
  });

  calculate();
}

// ---- T05: VLSM Calculator --------------------------------------------------
function mountT05Vlsm(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Parent & requirements', 'VLSM allocation');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy plan');
  copyBtn.type = 'button';
  const csvBtn = el('button', 'btn tool-btn-sm', 'Export CSV');
  csvBtn.type = 'button';
  outActions.append(copyBtn, csvBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const parent = makeField('t05-parent', 'Parent network (CIDR)', {
    mono: true,
    value: readShareParam('net') ?? '192.168.1.0/24',
    placeholder: '192.168.1.0/24',
    errorName: 'parent',
  });
  attachShareButton(outActions, () => ({ net: parent.input.value }), statusLine);

  const rowsWrap = el('div', 'tool-rows');
  rowsWrap.setAttribute('aria-label', 'Subnet requirements');

  let nextId = 1;
  interface RowItem {
    id: string;
    name: string;
    hosts: string;
    kind: 'lan' | 'p2p';
  }
  let rows: RowItem[] = [
    { id: `r${nextId++}`, name: 'Engineering', hosts: '100', kind: 'lan' },
    { id: `r${nextId++}`, name: 'Staff', hosts: '50', kind: 'lan' },
    { id: `r${nextId++}`, name: 'Sales', hosts: '25', kind: 'lan' },
    { id: `r${nextId++}`, name: 'Guests', hosts: '10', kind: 'lan' },
  ];

  const renderRowsEditor = () => {
    clearEl(rowsWrap);
    rows.forEach((row, idx) => {
      const card = el('div', 'tool-row-card');
      const rGrid = el('div', 'tool-row-grid');

      const nameField = el('div', 'tool-field');
      const nLbl = el('label', undefined, `Name #${idx + 1}`);
      nLbl.htmlFor = `vlsm-name-${row.id}`;
      const nInp = el('input', 'tool-input');
      nInp.id = `vlsm-name-${row.id}`;
      nInp.value = row.name;
      nInp.maxLength = 40;
      nInp.addEventListener('input', () => {
        row.name = nInp.value;
        markStale(outPanel, statusLine);
      });
      nameField.append(nLbl, nInp);

      const hostField = el('div', 'tool-field');
      const hLbl = el('label', undefined, 'Hosts needed');
      hLbl.htmlFor = `vlsm-hosts-${row.id}`;
      const hInp = el('input', 'tool-input tool-input-mono');
      hInp.id = `vlsm-hosts-${row.id}`;
      hInp.type = 'number';
      hInp.min = '1';
      hInp.value = row.hosts;
      hInp.addEventListener('input', () => {
        row.hosts = hInp.value;
        markStale(outPanel, statusLine);
      });
      hostField.append(hLbl, hInp);

      const kindField = el('div', 'tool-field');
      const kLbl = el('label', undefined, 'Type');
      kLbl.htmlFor = `vlsm-kind-${row.id}`;
      const kSel = el('select');
      kSel.id = `vlsm-kind-${row.id}`;
      const optLan = el('option', undefined, 'LAN');
      optLan.value = 'lan';
      const optP2p = el('option', undefined, 'P2P (/31)');
      optP2p.value = 'p2p';
      kSel.append(optLan, optP2p);
      kSel.value = row.kind;
      kSel.addEventListener('change', () => {
        row.kind = kSel.value as 'lan' | 'p2p';
        if (row.kind === 'p2p') {
          row.hosts = '2';
          hInp.value = '2';
        }
        markStale(outPanel, statusLine);
      });
      kindField.append(kLbl, kSel);

      const rmBtn = el('button', 'btn tool-btn-sm', 'Remove');
      rmBtn.type = 'button';
      rmBtn.setAttribute('aria-label', `Remove requirement ${row.name || idx + 1}`);
      rmBtn.disabled = rows.length <= 1;
      rmBtn.addEventListener('click', () => {
        rows = rows.filter((r) => r.id !== row.id);
        renderRowsEditor();
        markStale(outPanel, statusLine);
      });

      rGrid.append(nameField, hostField, kindField, rmBtn);
      card.appendChild(rGrid);
      rowsWrap.appendChild(card);
    });
  };

  const addRowBtn = el('button', 'btn tool-btn-sm', '+ Add subnet requirement');
  addRowBtn.type = 'button';
  addRowBtn.addEventListener('click', () => {
    const newId = `r${nextId++}`;
    rows.push({ id: newId, name: `Subnet ${rows.length + 1}`, hosts: '14', kind: 'lan' });
    renderRowsEditor();
    document.getElementById(`vlsm-name-${newId}`)?.focus();
    markStale(outPanel, statusLine);
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Allocate VLSM');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, resetBtn);

  form.append(parent.wrap, rowsWrap, addRowBtn, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderRowsEditor();

  let lastPlanCsv = '';
  let lastPlanTxt = '';

  const calculate = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const reqs: VlsmRequirement[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      hosts: Number(r.hosts),
      kind: r.kind,
    }));
    const res = calculateVlsm(parent.input.value, reqs);
    if (!res.ok) {
      if (res.field === 'parent') {
        setFieldError(parent.input, parent.err, res.message);
        parent.input.focus();
      }
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      copyBtn.disabled = true;
      csvBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    csvBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `Allocated ${d.allocations.length} subnet(s) in ${d.parentCidr}; ${d.remainingTotal} address(es) unallocated.`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');

    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }

    wrap.appendChild(
      renderKvGrid([
        { label: 'Parent space', value: `${d.parentCidr} (${d.parentTotal} addr)` },
        { label: 'Allocated addresses', value: d.allocatedTotal },
        { label: 'Unallocated addresses', value: d.remainingTotal },
        { label: 'Remaining CIDRs', value: d.remainingCidrs.join(', ') || 'None (100% allocated)' },
      ]),
    );

    const bar = el('div', 'alloc-bar');
    bar.setAttribute('aria-label', 'Proportional address space allocation');
    for (const seg of d.segments) {
      const text = seg.percent >= 28 ? seg.label : seg.percent >= 10 ? seg.label.split(' ')[0] : '';
      const s = el('div', `alloc-seg ${seg.kind === 'used' ? 'alloc-seg-used' : 'alloc-seg-free'}`, text);
      s.style.width = `${Math.max(seg.percent, 1)}%`;
      s.title = `${seg.label} (${seg.percent.toFixed(1)}%)`;
      bar.appendChild(s);
    }
    wrap.append(el('h3', undefined, 'Address space map (largest-first allocation)'), bar);

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Order', 'Name', 'Req / Usable', 'CIDR', 'Usable Range', 'Broadcast', 'Mask']) {
      hr.appendChild(el('th', undefined, h));
    }
    thead.appendChild(hr);
    const tbody = el('tbody');
    const csvLines = ['AllocOrder,InputOrder,Name,RequestedHosts,UsableHosts,CIDR,Mask,Wildcard,FirstUsable,LastUsable,Broadcast,UnusedCapacity'];
    const txtLines: string[] = [];

    d.allocations.forEach((a, i) => {
      const tr = el('tr');
      tr.append(
        el('td', 'mono', `${i + 1} (row #${a.originalOrder})`),
        el('td', undefined, a.name),
        el('td', 'mono', `${a.requestedHosts} / ${a.usableHosts}`),
        el('td', 'mono', a.cidr),
        el('td', 'mono', `${a.firstUsable} – ${a.lastUsable}`),
        el('td', 'mono', a.broadcast ?? 'N/A (/31)'),
        el('td', 'mono', a.mask),
      );
      tbody.appendChild(tr);
      csvLines.push(
        [
          String(i + 1),
          String(a.originalOrder),
          a.name,
          String(a.requestedHosts),
          a.usableHosts,
          a.cidr,
          a.mask,
          a.wildcard,
          a.firstUsable,
          a.lastUsable,
          a.broadcast ?? 'N/A',
          a.unusedCapacity,
        ]
          .map(csvSafeCell)
          .join(','),
      );
      txtLines.push(`${a.name}: ${a.cidr} (${a.firstUsable} - ${a.lastUsable}, mask ${a.mask})`);
    });
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);

    lastPlanCsv = csvLines.join('\n');
    lastPlanTxt = txtLines.join('\n');
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    calculate();
  });
  parent.input.addEventListener('input', () => markStale(outPanel, statusLine));
  exBtn.addEventListener('click', () => {
    parent.input.value = '192.168.1.0/24';
    rows = [
      { id: `r${nextId++}`, name: 'Engineering', hosts: '100', kind: 'lan' },
      { id: `r${nextId++}`, name: 'Staff', hosts: '50', kind: 'lan' },
      { id: `r${nextId++}`, name: 'Sales', hosts: '25', kind: 'lan' },
      { id: `r${nextId++}`, name: 'Guests', hosts: '10', kind: 'lan' },
    ];
    renderRowsEditor();
    calculate();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    parent.input.value = '';
    rows = [{ id: `r${nextId++}`, name: 'LAN A', hosts: '10', kind: 'lan' }];
    renderRowsEditor();
    clearEl(outBody);
    copyBtn.disabled = true;
    csvBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    parent.input.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (lastPlanTxt) void copyTextWithFeedback(lastPlanTxt, copyBtn, statusLine);
  });
  csvBtn.addEventListener('click', () => {
    if (lastPlanCsv) {
      downloadTextFile('vlsm-plan.csv', lastPlanCsv, 'text/csv;charset=utf-8');
      statusLine.textContent = 'Exported VLSM plan to CSV.';
    }
  });

  calculate();
}

// ---- T07: IP Route Summarization -------------------------------------------
function mountT07RouteSummarization(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('IPv4 prefixes', 'Route summary');
  const copyExactBtn = el('button', 'btn tool-btn-sm', 'Copy exact union');
  copyExactBtn.type = 'button';
  const copyCoverBtn = el('button', 'btn tool-btn-sm', 'Copy covering summary');
  copyCoverBtn.type = 'button';
  outActions.append(copyExactBtn, copyCoverBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const taField = el('div', 'tool-field');
  const taLbl = el('label', undefined, 'IPv4 CIDRs (one per line)');
  taLbl.htmlFor = 't07-routes';
  const ta = el('textarea', 'tool-textarea tool-textarea-mono');
  ta.id = 't07-routes';
  ta.value = '192.0.2.0/24\n192.0.3.0/24';
  const taErr = el('p', 'tool-error');
  taErr.id = 't07-routes-err';
  taErr.dataset.fieldError = 'routes';
  taErr.hidden = true;
  taField.append(taLbl, ta, taErr);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Summarize');
  calcBtn.type = 'submit';
  const adjBtn = el('button', 'btn tool-btn-sm', 'Adjacent example');
  adjBtn.type = 'button';
  const gapBtn = el('button', 'btn tool-btn-sm', 'Non-adjacent example');
  gapBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, adjBtn, gapBtn, resetBtn);

  form.append(taField, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let exactText = '';
  let coverText = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = summarizeIpv4Routes(ta.value);
    if (!res.ok) {
      setFieldError(ta, taErr, res.message);
      ta.focus();
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyExactBtn.disabled = true;
      copyCoverBtn.disabled = true;
      return;
    }

    copyExactBtn.disabled = false;
    copyCoverBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = d.hasGapWarning
      ? `Covering prefix ${d.coveringPrefix} includes ${d.extraAddresses} extra address(es).`
      : `Exact minimal summary: ${d.coveringPrefix}.`;

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }
    wrap.appendChild(
      renderKvGrid([
        { label: 'Smallest single covering prefix', value: d.coveringPrefix },
        { label: 'Exact minimal CIDR union', value: d.exactUnion.join(', ') },
        { label: 'Input union addresses', value: d.unionAddresses },
        { label: 'Covering addresses', value: d.coveringAddresses },
        { label: 'Extra covered addresses', value: d.extraAddresses },
        { label: 'Common leading bits', value: String(d.commonBits) },
      ]),
    );

    const cli = el('div', 'tool-cli');
    const pre = el('pre');
    pre.textContent = d.binarySteps.map((s) => `${s.cidr.padEnd(19, ' ')} ${s.bits}`).join('\n');
    cli.appendChild(pre);
    wrap.append(el('h3', undefined, 'Binary prefix alignment'), cli);
    wrap.appendChild(
      el(
        'p',
        'tool-help',
        'Note: route summarization safety depends on actual routing topology and policy, not prefix arithmetic alone.',
      ),
    );
    outBody.appendChild(wrap);

    exactText = d.exactUnion.join('\n');
    coverText = d.coveringPrefix;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  ta.addEventListener('input', () => markStale(outPanel, statusLine));
  adjBtn.addEventListener('click', () => {
    ta.value = '192.0.2.0/24\n192.0.3.0/24';
    render();
  });
  gapBtn.addEventListener('click', () => {
    ta.value = '192.0.0.0/24\n192.0.2.0/24';
    render();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    ta.value = '';
    clearEl(outBody);
    copyExactBtn.disabled = true;
    copyCoverBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    ta.focus();
  });
  copyExactBtn.addEventListener('click', () => {
    if (exactText) void copyTextWithFeedback(exactText, copyExactBtn, statusLine);
  });
  copyCoverBtn.addEventListener('click', () => {
    if (coverText) void copyTextWithFeedback(coverText, copyCoverBtn, statusLine);
  });

  render();
}

// ---- T08: IP Range to CIDR -------------------------------------------------
function mountT08RangeToCidr(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Inclusive IPv4 range', 'Exact CIDR cover');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy CIDRs');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const start = makeField('t08-start', 'Start IPv4 address', {
    mono: true,
    value: '192.0.2.5',
    placeholder: '192.0.2.5',
    errorName: 'start',
  });
  const end = makeField('t08-end', 'End IPv4 address', {
    mono: true,
    value: '192.0.2.10',
    placeholder: '192.0.2.10',
    errorName: 'end',
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Convert range');
  calcBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(calcBtn, exBtn, resetBtn);

  form.append(start.wrap, end.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let copyList = '';
  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = ipRangeToCidr(start.input.value, end.input.value);
    if (!res.ok) {
      if (res.field === 'end') {
        setFieldError(end.input, end.err, res.message);
        end.input.focus();
      } else {
        setFieldError(start.input, start.err, res.message);
        start.input.focus();
      }
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `${d.cidrs.length} exact CIDR block(s) covering ${d.totalAddresses} address(es).`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['CIDR Block', 'Addresses', 'Range']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const c of d.cidrs) {
      const tr = el('tr');
      tr.append(el('td', 'mono', c.cidr), el('td', 'mono', c.addresses), el('td', 'mono', c.range));
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);
    copyList = d.cidrs.map((c) => c.cidr).join('\n');
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  start.input.addEventListener('input', () => markStale(outPanel, statusLine));
  end.input.addEventListener('input', () => markStale(outPanel, statusLine));
  exBtn.addEventListener('click', () => {
    start.input.value = '192.0.2.5';
    end.input.value = '192.0.2.10';
    render();
  });
  resetBtn.addEventListener('click', () => {
    clearFieldErrors(form);
    start.input.value = '';
    end.input.value = '';
    clearEl(outBody);
    copyBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    start.input.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (copyList) void copyTextWithFeedback(copyList, copyBtn, statusLine);
  });

  render();
}

// ---- T10: Subnet Overlap Checker (dual-stack capable) ----------------------
function mountT10OverlapChecker(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makeWorkspacePanels('Subnets to check', 'Overlap report');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy report');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  let nextId = 1;
  let rows: OverlapInputRow[] = [
    { id: `o${nextId++}`, label: 'Core LAN', cidr: '10.0.0.0/8' },
    { id: `o${nextId++}`, label: 'Branch A', cidr: '10.1.0.0/16' },
    { id: `o${nextId++}`, label: 'Edge DMZ', cidr: '192.0.2.0/25' },
    { id: `o${nextId++}`, label: 'Edge Guest', cidr: '192.0.2.128/25' },
  ];

  const rowsWrap = el('div', 'tool-rows');
  const renderRows = () => {
    clearEl(rowsWrap);
    rows.forEach((r, idx) => {
      const card = el('div', 'tool-row-card');
      const rGrid = el('div', 'tool-row-grid');

      const lf = el('div', 'tool-field');
      const ll = el('label', undefined, `Label #${idx + 1}`);
      ll.htmlFor = `ov-l-${r.id}`;
      const li = el('input', 'tool-input');
      li.id = `ov-l-${r.id}`;
      li.value = r.label;
      li.addEventListener('input', () => {
        r.label = li.value;
        markStale(outPanel, statusLine);
      });
      lf.append(ll, li);

      const cf = el('div', 'tool-field');
      const cl = el('label', undefined, 'CIDR');
      cl.htmlFor = `ov-c-${r.id}`;
      const ci = el('input', 'tool-input tool-input-mono');
      ci.id = `ov-c-${r.id}`;
      ci.value = r.cidr;
      ci.placeholder = '10.0.0.0/8 or 2001:db8::/32';
      ci.addEventListener('input', () => {
        r.cidr = ci.value;
        markStale(outPanel, statusLine);
      });
      cf.append(cl, ci);

      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.disabled = rows.length <= 2;
      rm.addEventListener('click', () => {
        rows = rows.filter((x) => x.id !== r.id);
        renderRows();
        markStale(outPanel, statusLine);
      });

      rGrid.append(lf, cf, rm);
      card.appendChild(rGrid);
      rowsWrap.appendChild(card);
    });
  };

  const addBtn = el('button', 'btn tool-btn-sm', '+ Add subnet');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    const id = `o${nextId++}`;
    rows.push({ id, label: `Subnet ${rows.length + 1}`, cidr: '' });
    renderRows();
    document.getElementById(`ov-c-${id}`)?.focus();
  });

  const actions = el('div', 'tool-actions');
  const checkBtn = el('button', 'btn btn-primary', 'Check overlaps');
  checkBtn.type = 'submit';
  const exBtn = el('button', 'btn tool-btn-sm', 'Example');
  exBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(checkBtn, exBtn, resetBtn);

  form.append(rowsWrap, addBtn, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderRows();

  let reportTxt = '';

  const runCheck = async () => {
    clearStale(outPanel);
    if (!dualStackParserOverride) {
      try {
        const ipv6Mod = await import('../../lib/tools/ipv6');
        dualStackParserOverride = ipv6Mod.parseDualStackCidr;
      } catch {
        // Fallback to IPv4-only if IPv6 module not yet available
      }
    }
    const res = checkSubnetOverlaps(rows, dualStackParserOverride ?? undefined);
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }

    if (d.conflicts.length === 0) {
      wrap.appendChild(el('p', 'tool-banner tool-banner-ok', 'No overlaps detected. All checked prefixes are disjoint within their address family.'));
      statusLine.textContent = `Checked ${d.rows.length} subnet(s): 0 conflicts.`;
    } else {
      wrap.appendChild(el('p', 'tool-banner tool-banner-err', `Found ${d.conflicts.length} overlap conflict(s).`));
      statusLine.textContent = `Found ${d.conflicts.length} overlap conflict(s).`;
      const ul = el('ul', 'tool-explain-list');
      ul.style.marginTop = 'var(--sp-3)';
      for (const c of d.conflicts) {
        ul.appendChild(el('li', undefined, `[${c.family}] ${c.description}`));
      }
      wrap.appendChild(ul);
    }

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Label', 'Family', 'Normalized CIDR', 'Status']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const r of d.rows) {
      const tr = el('tr');
      const statusTag = el('span', `tag ${r.hasConflict ? 'tag-orange' : 'tag-green'}`, r.hasConflict ? 'Conflict' : 'Disjoint');
      const tdStatus = el('td');
      tdStatus.appendChild(statusTag);
      tr.append(el('td', undefined, r.label), el('td', undefined, r.family), el('td', 'mono', r.normalizedCidr), tdStatus);
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);

    reportTxt =
      d.conflicts.length === 0
        ? `No overlaps across ${d.rows.length} subnets.`
        : d.conflicts.map((c) => `[${c.family}] ${c.description}`).join('\n');
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void runCheck();
  });
  exBtn.addEventListener('click', () => {
    rows = [
      { id: `o${nextId++}`, label: 'Core LAN', cidr: '10.0.0.0/8' },
      { id: `o${nextId++}`, label: 'Branch A', cidr: '10.1.0.0/16' },
      { id: `o${nextId++}`, label: 'Edge DMZ', cidr: '192.0.2.0/25' },
      { id: `o${nextId++}`, label: 'Edge Guest', cidr: '192.0.2.128/25' },
    ];
    renderRows();
    void runCheck();
  });
  resetBtn.addEventListener('click', () => {
    rows = [
      { id: `o${nextId++}`, label: 'Subnet 1', cidr: '' },
      { id: `o${nextId++}`, label: 'Subnet 2', cidr: '' },
    ];
    renderRows();
    clearEl(outBody);
    copyBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
  });
  copyBtn.addEventListener('click', () => {
    if (reportTxt) void copyTextWithFeedback(reportTxt, copyBtn, statusLine);
  });

  void runCheck();
}
