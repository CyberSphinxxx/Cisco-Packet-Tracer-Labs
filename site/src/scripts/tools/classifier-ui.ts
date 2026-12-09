import { classifyIp } from '../../lib/tools/ipv6';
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

/** T09 Dual-stack IPv4 / IPv6 Special-Use Classifier UI. */
export function mountT09Classifier(root: HTMLElement): void {
  const grid = el('div', 'tool-grid');

  const inPanel = el('section', 'tool-panel');
  inPanel.setAttribute('aria-label', 'IP address input');
  inPanel.appendChild(el('h2', undefined, 'Input'));

  const form = el('form', 'tool-form');
  form.noValidate = true;

  const addrField = el('div', 'tool-field');
  const lbl = el('label', undefined, 'IPv4 or IPv6 address');
  lbl.htmlFor = 't09-address';
  const inp = el('input', 'tool-input tool-input-mono');
  inp.id = 't09-address';
  inp.type = 'text';
  inp.autocomplete = 'off';
  inp.spellcheck = false;
  inp.value = '192.168.1.10';
  inp.placeholder = '192.168.1.10 or 2001:db8::1';
  const help = el('p', 'tool-help', 'Enter an IPv4 or IPv6 address (no DNS lookups or /prefix).');
  const err = el('p', 'tool-error');
  err.id = 't09-address-err';
  err.dataset.fieldError = 'address';
  err.hidden = true;
  addrField.append(lbl, inp, help, err);

  const actions = el('div', 'tool-actions');
  const btn = el('button', 'btn btn-primary', 'Classify');
  btn.type = 'submit';
  const ex4 = el('button', 'btn tool-btn-sm', 'IPv4 RFC 1918');
  ex4.type = 'button';
  const exCg = el('button', 'btn tool-btn-sm', 'CGNAT');
  exCg.type = 'button';
  const ex6 = el('button', 'btn tool-btn-sm', 'IPv6 ULA');
  ex6.type = 'button';
  const reset = el('button', 'btn tool-btn-sm', 'Reset');
  reset.type = 'button';
  actions.append(btn, ex4, exCg, ex6, reset);

  form.append(addrField, actions);
  inPanel.appendChild(form);

  const outPanel = el('section', 'tool-panel');
  outPanel.setAttribute('aria-label', 'Classification result');
  const head = el('div', 'tool-results-head');
  head.appendChild(el('h2', undefined, 'Classification'));
  const copyBtn = el('button', 'btn tool-btn-sm', 'Copy result');
  copyBtn.type = 'button';
  head.appendChild(copyBtn);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');

  const outBody = el('div');
  outPanel.append(head, statusLine, outBody);

  grid.append(inPanel, outPanel);
  root.appendChild(grid);

  let copyStr = '';

  const render = () => {
    clearFieldErrors(form);
    clearStale(outPanel);
    const res = classifyIp(inp.value);
    if (!res.ok) {
      setFieldError(inp, err, res.message);
      inp.focus();
      statusLine.textContent = res.message;
      clearEl(outBody);
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    const d = res.data;
    statusLine.textContent = `${d.family}: ${d.category} (${d.matchedCidr}).`;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');

    const kvItems = [
      { label: 'Address family', value: d.family },
      { label: 'Canonical address', value: d.canonical },
      { label: 'Most-specific match', value: d.matchedCidr },
      { label: 'Registry category', value: d.category },
      { label: 'Scope', value: d.scope },
      { label: 'Registry global flag', value: d.globallyReachable },
    ];
    if (d.obsoleteClassful) {
      kvItems.push({ label: 'Obsolete classful note', value: d.obsoleteClassful });
    }
    wrap.appendChild(renderKvGrid(kvItems));
    wrap.appendChild(el('p', 'tool-banner', d.explanation));
    wrap.appendChild(el('p', 'tool-help', `Source: ${d.registryDate}. Registry reachability flags describe standards intent, not live BGP routing.`));
    outBody.appendChild(wrap);

    copyStr = `${d.canonical} (${d.family})\nMatch: ${d.matchedCidr}\nCategory: ${d.category}\nScope: ${d.scope}\nGlobal flag: ${d.globallyReachable}`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
  });
  inp.addEventListener('input', () => markStale(outPanel, statusLine));
  ex4.addEventListener('click', () => {
    inp.value = '192.168.1.10';
    render();
  });
  exCg.addEventListener('click', () => {
    inp.value = '100.64.0.1';
    render();
  });
  ex6.addEventListener('click', () => {
    inp.value = 'fd12:3456:789a::1';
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
