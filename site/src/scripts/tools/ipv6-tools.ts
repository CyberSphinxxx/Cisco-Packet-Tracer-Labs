import {
  calculateIpv6Cidr,
  calculateIpv6Subnets,
  convertIpv6,
  generateEui64,
  getIpv6SubnetPage,
  getIpv6SubnetRow,
  type Ipv6SubnetPlan,
} from '../../lib/tools/ipv6';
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
import { attachShareButton, readShareParam } from './share-preset';

export function mountIpv6Tool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'ipv6-cidr-calculator':
      mountT11Ipv6Cidr(root);
      return;
    case 'ipv6-address-converter':
      mountT12Ipv6Converter(root);
      return;
    case 'ipv6-subnet-calculator':
      mountT13Ipv6Subnets(root);
      return;
    case 'ipv6-eui-64-generator':
      mountT14Eui64(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `IPv6 tool "${slug}" not found.`));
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

function makeField(id: string, labelText: string, value: string, placeholder: string, errName: string, help?: string) {
  const wrap = el('div', 'tool-field');
  const lbl = el('label', undefined, labelText);
  lbl.htmlFor = id;
  const input = el('input', 'tool-input tool-input-mono');
  input.id = id;
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.value = value;
  input.placeholder = placeholder;
  wrap.append(lbl, input);
  if (help) wrap.appendChild(el('p', 'tool-help', help));
  const err = el('p', 'tool-error');
  err.id = `${id}-err`;
  err.dataset.fieldError = errName;
  err.hidden = true;
  wrap.appendChild(err);
  return { wrap, input, err };
}

// ---- T11: IPv6 CIDR Calculator ---------------------------------------------
function mountT11Ipv6Cidr(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makePanels('IPv6 input', 'Prefix summary');
  const copyCompBtn = el('button', 'btn tool-btn-sm', 'Copy compressed');
  copyCompBtn.type = 'button';
  const copyExpBtn = el('button', 'btn tool-btn-sm', 'Copy expanded');
  copyExpBtn.type = 'button';
  outActions.append(copyCompBtn, copyExpBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const addr = makeField('t11-addr', 'IPv6 address / prefix', readShareParam('addr') ?? '2001:db8:abcd:1234::1/64', '2001:db8:abcd:1234::1/64', 'address');
  const pref = makeField('t11-pref', 'Optional prefix override (0–128)', readShareParam('prefix') ?? '', '64', 'prefix', 'Leave blank if included after / above.');
  attachShareButton(outActions, () => ({ addr: addr.input.value, prefix: pref.input.value }), statusLine);

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate');
  calcBtn.type = 'submit';
  const ex64 = el('button', 'btn tool-btn-sm', 'Example /64');
  ex64.type = 'button';
  const ex0 = el('button', 'btn tool-btn-sm', '::/0');
  ex0.type = 'button';
  const ex128 = el('button', 'btn tool-btn-sm', '::1/128');
  ex128.type = 'button';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(calcBtn, ex64, ex0, ex128, reset);

  form.append(addr.wrap, pref.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let compVal = '';
  let expVal = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = calculateIpv6Cidr(addr.input.value, pref.input.value);
    if (!res.ok) {
      if (res.field === 'prefix') {
        setFieldError(pref.input, pref.err, res.message);
        pref.input.focus();
      } else {
        setFieldError(addr.input, addr.err, res.message);
        addr.input.focus();
      }
      clearEl(outBody);
      statusLine.textContent = res.message;
      copyCompBtn.disabled = true;
      copyExpBtn.disabled = true;
      return;
    }

    copyCompBtn.disabled = false;
    copyExpBtn.disabled = false;
    const d = res.data;
    compVal = d.cidrCompressed;
    expVal = `${d.networkExpanded}/${d.prefix}`;
    statusLine.textContent = `Prefix ${d.cidrCompressed} (${d.totalAddresses} addresses).`;

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }

    wrap.appendChild(
      renderKvGrid([
        { label: 'Network (RFC 5952)', value: d.cidrCompressed },
        { label: 'Expanded network', value: `${d.networkExpanded}/${d.prefix}` },
        { label: 'First address', value: d.firstAddress },
        { label: 'Last address', value: d.lastAddress },
        { label: 'Last expanded', value: d.lastExpanded },
        { label: 'Total addresses (exact)', value: d.totalAddresses },
      ]),
    );

    wrap.appendChild(el('h3', undefined, `Eight 16-bit hextets (/${d.prefix} prefix boundary)`));
    const hGrid = el('div', 'bit-grid');
    d.hextetsBinary.forEach((h, idx) => {
      const box = el('div', 'bit-octet');
      const head = el('div', 'bit-octet-head');
      head.append(el('span', undefined, `H${idx + 1}`), el('span', undefined, h.hex));
      const cells = el('div', 'bit-cells');
      cells.style.gridTemplateColumns = 'repeat(16, minmax(0, 1fr))';
      for (let b = 0; b < 16; b++) {
        const bitIndex = idx * 16 + b;
        const isNet = bitIndex < d.prefix;
        const c = el('span', `bit-cell ${isNet ? 'bit-net' : 'bit-host'}`, h.bits[b]);
        c.style.fontSize = '0.62rem';
        cells.appendChild(c);
      }
      box.append(head, cells);
      hGrid.appendChild(box);
    });
    wrap.appendChild(hGrid);
    outBody.appendChild(wrap);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  addr.input.addEventListener('input', () => markStale(outPanel, statusLine));
  pref.input.addEventListener('input', () => markStale(outPanel, statusLine));
  ex64.addEventListener('click', () => {
    addr.input.value = '2001:db8:abcd:1234::1/64';
    pref.input.value = '';
    render();
  });
  ex0.addEventListener('click', () => {
    addr.input.value = '::/0';
    pref.input.value = '';
    render();
  });
  ex128.addEventListener('click', () => {
    addr.input.value = '::1/128';
    pref.input.value = '';
    render();
  });
  reset.addEventListener('click', () => {
    clearFieldErrors(form);
    addr.input.value = '';
    pref.input.value = '';
    clearEl(outBody);
    copyCompBtn.disabled = true;
    copyExpBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    addr.input.focus();
  });
  copyCompBtn.addEventListener('click', () => {
    if (compVal) void copyTextWithFeedback(compVal, copyCompBtn, statusLine);
  });
  copyExpBtn.addEventListener('click', () => {
    if (expVal) void copyTextWithFeedback(expVal, copyExpBtn, statusLine);
  });

  render();
}

// ---- T12: IPv6 Address Converter -------------------------------------------
function mountT12Ipv6Converter(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makePanels('IPv6 address', 'Normalized forms');
  const copyCompBtn = el('button', 'btn tool-btn-sm', 'Copy compressed');
  copyCompBtn.type = 'button';
  const copyExpBtn = el('button', 'btn tool-btn-sm', 'Copy expanded');
  copyExpBtn.type = 'button';
  outActions.append(copyCompBtn, copyExpBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const val = makeField(
    't12-val',
    'IPv6 address (no /prefix)',
    '2001:0DB8:0000:0000:0001:0000:0000:0001',
    '2001:db8::1 or ::ffff:192.0.2.1',
    'value',
  );

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Normalize');
  calcBtn.type = 'submit';
  const ex1 = el('button', 'btn tool-btn-sm', 'Tie compression');
  ex1.type = 'button';
  const ex2 = el('button', 'btn tool-btn-sm', 'IPv4-mapped');
  ex2.type = 'button';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(calcBtn, ex1, ex2, reset);

  form.append(val.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let compStr = '';
  let expStr = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = convertIpv6(val.input.value);
    if (!res.ok) {
      setFieldError(val.input, val.err, res.message);
      val.input.focus();
      clearEl(outBody);
      statusLine.textContent = res.message;
      copyCompBtn.disabled = true;
      copyExpBtn.disabled = true;
      return;
    }

    copyCompBtn.disabled = false;
    copyExpBtn.disabled = false;
    const d = res.data;
    compStr = d.mappedMixed ?? d.compressed;
    expStr = d.expanded;
    statusLine.textContent = `Compressed: ${d.compressed}`;

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(el('p', 'tool-banner', d.note));
    const kv = [
      { label: 'RFC 5952 compressed', value: d.compressed },
      { label: 'Full 32-hex expanded', value: d.expanded },
    ];
    if (d.mappedMixed) kv.push({ label: 'IPv4-mapped mixed', value: d.mappedMixed });
    wrap.appendChild(renderKvGrid(kv));
    outBody.appendChild(wrap);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  val.input.addEventListener('input', () => markStale(outPanel, statusLine));
  ex1.addEventListener('click', () => {
    val.input.value = '2001:0DB8:0000:0000:0001:0000:0000:0001';
    render();
  });
  ex2.addEventListener('click', () => {
    val.input.value = '::ffff:192.0.2.1';
    render();
  });
  reset.addEventListener('click', () => {
    clearFieldErrors(form);
    val.input.value = '';
    clearEl(outBody);
    copyCompBtn.disabled = true;
    copyExpBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    val.input.focus();
  });
  copyCompBtn.addEventListener('click', () => {
    if (compStr) void copyTextWithFeedback(compStr, copyCompBtn, statusLine);
  });
  copyExpBtn.addEventListener('click', () => {
    if (expStr) void copyTextWithFeedback(expStr, copyExpBtn, statusLine);
  });

  render();
}

// ---- T13: IPv6 Subnet Calculator -------------------------------------------
function mountT13Ipv6Subnets(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Parent & child size', 'IPv6 child prefixes');

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const parent = makeField('t13-parent', 'Parent IPv6 CIDR', '2001:db8::/48', '2001:db8::/48', 'parent');

  const modeField = el('div', 'tool-field');
  const modeLbl = el('label', undefined, 'Split mode');
  modeLbl.htmlFor = 't13-mode';
  const modeSel = el('select');
  modeSel.id = 't13-mode';
  const o1 = el('option', undefined, 'By target child prefix (e.g. /64)');
  o1.value = 'prefix';
  const o2 = el('option', undefined, 'By requested subnet count');
  o2.value = 'count';
  modeSel.append(o1, o2);
  modeField.append(modeLbl, modeSel);

  const target = makeField('t13-target', 'Target prefix (0–128)', '64', '64', 'target');
  modeSel.addEventListener('change', () => {
    const lbl = target.wrap.querySelector('label')!;
    if (modeSel.value === 'prefix') {
      lbl.textContent = 'Target prefix (0–128)';
      target.input.value = '64';
    } else {
      lbl.textContent = 'Requested subnet count';
      target.input.value = '16';
    }
    markStale(outPanel, statusLine);
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate');
  calcBtn.type = 'submit';
  const ex48 = el('button', 'btn tool-btn-sm', '/48 -> /64');
  ex48.type = 'button';
  const ex0 = el('button', 'btn tool-btn-sm', '::/0 -> /128');
  ex0.type = 'button';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(calcBtn, ex48, ex0, reset);

  form.append(parent.wrap, modeField, target.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let activePlan: Ipv6SubnetPlan | null = null;
  let pageStr = '1';
  const pageSize = 25;

  const renderPage = () => {
    if (!activePlan) return;
    const plan = activePlan;
    const pageRes = getIpv6SubnetPage(plan, pageStr, pageSize);
    if (!pageRes.ok) return;
    const { rows, page, totalPages } = pageRes.data;
    pageStr = page.toString();

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(
      renderKvGrid([
        { label: 'Parent prefix', value: plan.parentCidr },
        { label: 'Child prefix', value: `/${plan.childPrefix} (borrowed ${plan.borrowedBits} bits)` },
        { label: 'Total child subnets', value: plan.subnetCountStr },
        { label: 'Addresses per child', value: plan.childSizeStr },
        { label: 'First child', value: plan.firstChildCidr },
        { label: 'Last child', value: plan.lastChildCidr },
      ]),
    );

    const jumpBar = el('div', 'tool-actions');
    jumpBar.style.marginTop = 'var(--sp-3)';
    const prevBtn = el('button', 'btn tool-btn-sm', 'Prev');
    prevBtn.type = 'button';
    prevBtn.disabled = page <= 1n;
    const nextBtn = el('button', 'btn tool-btn-sm', 'Next');
    nextBtn.type = 'button';
    nextBtn.disabled = page >= totalPages;
    const lastBtn = el('button', 'btn tool-btn-sm', 'Last page');
    lastBtn.type = 'button';
    lastBtn.disabled = page >= totalPages;

    const jumpInput = el('input', 'tool-input tool-input-mono');
    jumpInput.type = 'text';
    jumpInput.ariaLabel = 'Jump to 1-based subnet index';
    jumpInput.placeholder = 'Index (1..N)';
    jumpInput.style.width = '11rem';
    const jumpBtn = el('button', 'btn tool-btn-sm', 'Jump to index');
    jumpBtn.type = 'button';
    const jumpOut = el('p', 'tool-help', `Page ${page.toString()} of ${totalPages.toString()}`);

    prevBtn.addEventListener('click', () => {
      pageStr = (page - 1n).toString();
      renderPage();
    });
    nextBtn.addEventListener('click', () => {
      pageStr = (page + 1n).toString();
      renderPage();
    });
    lastBtn.addEventListener('click', () => {
      pageStr = totalPages.toString();
      renderPage();
    });
    jumpBtn.addEventListener('click', () => {
      const idxStr = jumpInput.value.trim();
      if (!/^[1-9][0-9]*$/.test(idxStr)) {
        jumpOut.textContent = 'Enter a positive integer index.';
        return;
      }
      const idx = BigInt(idxStr);
      if (idx > plan.subnetCount) {
        jumpOut.textContent = `Index exceeds total subnets (${plan.subnetCountStr}).`;
        return;
      }
      const r = getIpv6SubnetRow(plan, idx - 1n);
      jumpOut.textContent = `Index #${r.indexOneBased}: ${r.cidr} (${r.firstAddress} – ${r.lastAddress})`;
    });
    jumpBar.append(prevBtn, nextBtn, lastBtn, jumpInput, jumpBtn);
    wrap.append(jumpBar, jumpOut);

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['#', 'Child CIDR', 'First Address', 'Last Address']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const r of rows) {
      const tr = el('tr');
      tr.append(
        el('td', 'mono', r.indexOneBased),
        el('td', 'mono', r.cidr),
        el('td', 'mono', r.firstAddress),
        el('td', 'mono', r.lastAddress),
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
    const res = calculateIpv6Subnets({
      parentCidr: parent.input.value,
      mode: modeSel.value as 'prefix' | 'count',
      childPrefix: target.input.value,
      subnetCount: target.input.value,
    });
    if (!res.ok) {
      activePlan = null;
      if (res.field === 'target') {
        setFieldError(target.input, target.err, res.message);
        target.input.focus();
      } else {
        setFieldError(parent.input, parent.err, res.message);
        parent.input.focus();
      }
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }

    activePlan = res.data;
    pageStr = '1';
    statusLine.textContent =
      (res.warnings?.join(' ') ?? '') +
      ` ${res.data.subnetCountStr} child /${res.data.childPrefix} subnet(s) in ${res.data.parentCidr}.`;
    renderPage();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    calculate();
  });
  parent.input.addEventListener('input', () => markStale(outPanel, statusLine));
  target.input.addEventListener('input', () => markStale(outPanel, statusLine));
  ex48.addEventListener('click', () => {
    parent.input.value = '2001:db8::/48';
    modeSel.value = 'prefix';
    target.input.value = '64';
    calculate();
  });
  ex0.addEventListener('click', () => {
    parent.input.value = '::/0';
    modeSel.value = 'prefix';
    target.input.value = '128';
    calculate();
  });
  reset.addEventListener('click', () => {
    clearFieldErrors(form);
    activePlan = null;
    parent.input.value = '';
    target.input.value = '';
    clearEl(outBody);
    statusLine.textContent = 'Cleared.';
    parent.input.focus();
  });

  calculate();
}

// ---- T14: IPv6 Modified EUI-64 ---------------------------------------------
function mountT14Eui64(root: HTMLElement): void {
  const { grid, inPanel, outPanel, outActions, statusLine, outBody } = makePanels('MAC & prefix', 'Modified EUI-64 output');
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy output');
  copyBtn.type = 'button';
  outActions.appendChild(copyBtn);

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const mac = makeField('t14-mac', '48-bit MAC address', '00:1a:2b:3c:4d:5e', '00:1a:2b:3c:4d:5e', 'mac');
  const pref = makeField('t14-pref', 'Optional /64 IPv6 prefix', '2001:db8:1::/64', '2001:db8:1::/64', 'prefix');

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Generate EUI-64');
  calcBtn.type = 'submit';
  const ex = el('button', 'btn tool-btn-sm', 'Example');
  ex.type = 'button';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(calcBtn, ex, reset);

  form.append(mac.wrap, pref.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  let copyStr = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = generateEui64(mac.input.value, pref.input.value);
    if (!res.ok) {
      if (res.field === 'prefix') {
        setFieldError(pref.input, pref.err, res.message);
        pref.input.focus();
      } else {
        setFieldError(mac.input, mac.err, res.message);
        mac.input.focus();
      }
      clearEl(outBody);
      statusLine.textContent = res.message;
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `EUI-64 Interface ID: ${d.interfaceId}`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    if (res.warnings?.length) {
      for (const w of res.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }

    const kv = [
      { label: 'Normalized MAC', value: d.macNormalized },
      { label: 'First byte U/L flip (XOR 0x02)', value: `0x${d.originalFirstByteHex} -> 0x${d.flippedFirstByteHex}` },
      { label: 'EUI-64 Interface ID', value: d.interfaceId },
    ];
    if (d.fullAddress) kv.push({ label: 'Combined /64 address', value: d.fullAddress });
    wrap.appendChild(renderKvGrid(kv));
    outBody.appendChild(wrap);

    copyStr = d.fullAddress ? `${d.interfaceId}\n${d.fullAddress}` : d.interfaceId;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  mac.input.addEventListener('input', () => markStale(outPanel, statusLine));
  pref.input.addEventListener('input', () => markStale(outPanel, statusLine));
  ex.addEventListener('click', () => {
    mac.input.value = '00:1a:2b:3c:4d:5e';
    pref.input.value = '2001:db8:1::/64';
    render();
  });
  reset.addEventListener('click', () => {
    clearFieldErrors(form);
    mac.input.value = '';
    pref.input.value = '';
    clearEl(outBody);
    copyBtn.disabled = true;
    statusLine.textContent = 'Cleared.';
    mac.input.focus();
  });
  copyBtn.addEventListener('click', () => {
    if (copyStr) void copyTextWithFeedback(copyStr, copyBtn, statusLine);
  });

  render();
}
