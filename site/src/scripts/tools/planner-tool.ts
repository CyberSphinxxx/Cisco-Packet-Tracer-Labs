import {
  evaluateAddressPlan,
  exportPlanCsv,
  exportPlanJson,
  importPlanJson,
  type PlannerRowInput,
} from '../../lib/tools/utility';
import {
  clearEl,
  clearStale,
  copyTextWithFeedback,
  downloadTextFile,
  el,
  markStale,
  renderKvGrid,
} from './ui-helpers';

export function mountPlannerTool(root: HTMLElement, _slug: string): void {
  const wrap = el('div', 'tool-grid-single');
  const panel = el('section', 'tool-panel');
  panel.setAttribute('aria-label', 'IP addressing planner');

  let nextId = 1;
  let parentCidr = '192.168.0.0/16';
  let rows: PlannerRowInput[] = [
    { id: `p${nextId++}`, label: 'Management VLAN', vlanId: '99', cidr: '192.168.99.0/24', gateway: '192.168.99.1', notes: 'Switch SVIs and SSH' },
    { id: `p${nextId++}`, label: 'Staff LAN', vlanId: '10', cidr: '192.168.10.0/24', gateway: '192.168.10.1', notes: 'Workstations (DHCP)' },
    { id: `p${nextId++}`, label: 'Guest Wi-Fi', vlanId: '20', cidr: '192.168.20.0/24', gateway: '192.168.20.1', notes: 'Isolated guest SSID' },
    { id: `p${nextId++}`, label: 'Server DMZ', vlanId: '50', cidr: '192.168.50.0/26', gateway: '192.168.50.1', notes: 'DNS and internal HTTP' },
  ];

  const topRow = el('div', 'tool-field-row');
  const pF = el('div', 'tool-field');
  const pL = el('label', undefined, 'Optional parent CIDR bound');
  pL.htmlFor = 't30-parent';
  const pInp = el('input', 'tool-input tool-input-mono');
  pInp.id = 't30-parent';
  pInp.value = parentCidr;
  pInp.placeholder = 'e.g. 192.168.0.0/16 (blank for unrestricted)';
  pF.append(pL, pInp);
  topRow.appendChild(pF);

  const rowsWrap = el('div', 'tool-rows');
  rowsWrap.style.marginTop = 'var(--sp-3)';

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');

  const outBox = el('div');
  outBox.style.marginTop = 'var(--sp-4)';

  const renderRowsEditor = () => {
    clearEl(rowsWrap);
    rows.forEach((r, idx) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');

      const mkCell = (key: string, label: string, val: string, mono: boolean, onChange: (v: string) => void) => {
        const cf = el('div', 'tool-field');
        const inputId = `t30-${r.id}-${key}`;
        const cl = el('label', undefined, label);
        cl.htmlFor = inputId;
        const ci = el('input', mono ? 'tool-input tool-input-mono' : 'tool-input');
        ci.id = inputId;
        ci.value = val;
        ci.addEventListener('input', () => {
          onChange(ci.value);
          markStale(outBox, statusLine);
        });
        cf.append(cl, ci);
        return cf;
      };

      const rmBtn = el('button', 'btn tool-btn-sm', 'Remove');
      rmBtn.type = 'button';
      rmBtn.disabled = rows.length <= 1;
      rmBtn.addEventListener('click', () => {
        rows = rows.filter((x) => x.id !== r.id);
        renderRowsEditor();
        markStale(outBox, statusLine);
      });

      rg.append(
        mkCell('label', `Label #${idx + 1}`, r.label, false, (v) => (r.label = v)),
        mkCell('vlan', 'VLAN ID', r.vlanId, true, (v) => (r.vlanId = v)),
        mkCell('cidr', 'CIDR', r.cidr, true, (v) => (r.cidr = v)),
        mkCell('gw', 'Gateway', r.gateway, true, (v) => (r.gateway = v)),
        mkCell('notes', 'Notes', r.notes, false, (v) => (r.notes = v)),
        rmBtn,
      );
      card.appendChild(rg);
      rowsWrap.appendChild(card);
    });
  };

  const actions = el('div', 'tool-actions');
  actions.style.marginTop = 'var(--sp-3)';
  const addBtn = el('button', 'btn tool-btn-sm', '+ Add subnet row');
  addBtn.type = 'button';
  const validateBtn = el('button', 'btn btn-primary', 'Validate & summarize');
  validateBtn.type = 'button';
  const sampleBtn = el('button', 'btn tool-btn-sm', 'Sample office plan');
  sampleBtn.type = 'button';
  const csvBtn = el('button', 'btn tool-btn-sm', 'Export CSV');
  csvBtn.type = 'button';
  const jsonBtn = el('button', 'btn tool-btn-sm', 'Export JSON');
  jsonBtn.type = 'button';
  const copyJsonBtn = el('button', 'btn tool-btn-sm', 'Copy JSON');
  copyJsonBtn.type = 'button';
  const importLbl = el('label', 'btn tool-btn-sm');
  importLbl.textContent = 'Import JSON';
  const importInput = el('input');
  importInput.type = 'file';
  importInput.accept = '.json,application/json';
  importInput.className = 'visually-hidden';
  importLbl.appendChild(importInput);

  actions.append(addBtn, validateBtn, sampleBtn, csvBtn, jsonBtn, copyJsonBtn, importLbl);

  panel.append(
    el('h2', undefined, 'Address plan editor'),
    el('p', 'tool-help', 'Manual multi-subnet planner (for automatic sizing, see VLSM calculator). Nothing is auto-saved or sent remotely.'),
    topRow,
    rowsWrap,
    actions,
    statusLine,
    outBox,
  );
  wrap.appendChild(panel);
  root.appendChild(wrap);
  renderRowsEditor();

  let latestReport: ReturnType<typeof evaluateAddressPlan> | null = null;

  const evaluate = () => {
    clearStale(outBox);
    parentCidr = pInp.value;
    const res = evaluateAddressPlan(rows, parentCidr);
    latestReport = res;
    clearEl(outBox);

    if (!res.ok) {
      outBox.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }

    const d = res.data;
    if (d.warnings.length) {
      for (const w of d.warnings) outBox.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    }
    outBox.appendChild(
      renderKvGrid([
        { label: 'Total subnets', value: String(d.rows.length) },
        { label: 'Overlap conflicts', value: String(d.conflicts.length) },
        { label: 'Total validation issues', value: String(d.rowErrorCount) },
        { label: 'Parent bound', value: d.parentCidr ?? 'Unbounded' },
      ]),
    );

    if (d.conflicts.length > 0) {
      const ul = el('ul', 'tool-explain-list');
      ul.style.marginTop = 'var(--sp-3)';
      for (const c of d.conflicts) ul.appendChild(el('li', undefined, c.description));
      outBox.appendChild(ul);
    }

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Label', 'VLAN', 'CIDR', 'Mask / Prefix', 'Wildcard', 'Range', 'Capacity', 'Gateway', 'Status']) {
      hr.appendChild(el('th', undefined, h));
    }
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const r of d.rows) {
      const tr = el('tr');
      const stTd = el('td');
      if (r.issues.length === 0) {
        stTd.appendChild(el('span', 'tag tag-green', 'Valid'));
      } else {
        stTd.appendChild(el('span', 'tag tag-orange', r.issues.join(' ')));
      }
      tr.append(
        el('td', undefined, r.label),
        el('td', 'mono', r.vlanId),
        el('td', 'mono', r.normalizedCidr),
        el('td', 'mono', r.maskOrPrefix),
        el('td', 'mono', r.wildcard),
        el('td', 'mono', r.range),
        el('td', undefined, r.capacity),
        el('td', 'mono', r.gateway),
        stTd,
      );
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    outBox.appendChild(tblWrap);
    statusLine.textContent =
      d.rowErrorCount === 0
        ? `Validated ${d.rows.length} subnet(s): 0 conflicts.`
        : `Validated ${d.rows.length} subnet(s): ${d.rowErrorCount} issue(s) found.`;
  };

  addBtn.addEventListener('click', () => {
    rows.push({ id: `p${nextId++}`, label: `Subnet ${rows.length + 1}`, vlanId: '', cidr: '', gateway: '', notes: '' });
    renderRowsEditor();
  });
  validateBtn.addEventListener('click', evaluate);
  pInp.addEventListener('input', () => markStale(outBox, statusLine));
  sampleBtn.addEventListener('click', () => {
    pInp.value = '192.168.0.0/16';
    rows = [
      { id: `p${nextId++}`, label: 'Management VLAN', vlanId: '99', cidr: '192.168.99.0/24', gateway: '192.168.99.1', notes: 'Switch SVIs and SSH' },
      { id: `p${nextId++}`, label: 'Staff LAN', vlanId: '10', cidr: '192.168.10.0/24', gateway: '192.168.10.1', notes: 'Workstations (DHCP)' },
      { id: `p${nextId++}`, label: 'Guest Wi-Fi', vlanId: '20', cidr: '192.168.20.0/24', gateway: '192.168.20.1', notes: 'Isolated guest SSID' },
      { id: `p${nextId++}`, label: 'Server DMZ', vlanId: '50', cidr: '192.168.50.0/26', gateway: '192.168.50.1', notes: 'DNS and internal HTTP' },
    ];
    renderRowsEditor();
    evaluate();
  });

  csvBtn.addEventListener('click', () => {
    evaluate();
    if (latestReport?.ok) {
      downloadTextFile('ip-addressing-plan.csv', exportPlanCsv(latestReport.data), 'text/csv;charset=utf-8');
      statusLine.textContent = 'Exported plan as CSV.';
    }
  });
  jsonBtn.addEventListener('click', () => {
    downloadTextFile('ip-addressing-plan.json', exportPlanJson(rows, pInp.value), 'application/json;charset=utf-8');
    statusLine.textContent = 'Exported versioned JSON plan.';
  });
  copyJsonBtn.addEventListener('click', () => {
    void copyTextWithFeedback(exportPlanJson(rows, pInp.value), copyJsonBtn, statusLine);
  });
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importPlanJson(text);
    importInput.value = '';
    if (!res.ok) {
      statusLine.textContent = res.message;
      outBox.prepend(el('p', 'tool-banner tool-banner-err', res.message));
      return;
    }
    pInp.value = res.data.parentCidr ?? '';
    rows = res.data.rows.map((r) => ({ id: `p${nextId++}`, ...r }));
    renderRowsEditor();
    evaluate();
  });

  evaluate();
}
