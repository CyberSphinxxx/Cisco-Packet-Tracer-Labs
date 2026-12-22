import {
  PACKET_HEADERS,
  SYSLOG_LEVELS,
  calculateMtuMss,
  evaluateWifiChannelPlan,
  generateIpv6AclConfig,
  generateMonitoringConfig,
  type HeaderProtocolId,
  type Ipv6AclRuleInput,
  type WifiApCellInput,
} from '../../lib/tools/protocol-tools';
import {
  clearEl,
  clearStale,
  copyTextWithFeedback,
  el,
  markStale,
  renderKvGrid,
} from './ui-helpers';

export function mountProtocolTool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'mtu-mss-overhead-calculator':
      mountT37MtuMss(root);
      return;
    case 'packet-header-explorer':
      mountT38HeaderExplorer(root);
      return;
    case 'wifi-channel-planner':
      mountT39WifiPlanner(root);
      return;
    case 'syslog-ntp-snmp-generator':
      mountT41Monitoring(root);
      return;
    case 'ipv6-acl-generator':
      mountT42Ipv6Acl(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Tool "${slug}" not found.`));
  }
}

function makePanels(inTitle: string, outTitle: string) {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.setAttribute('aria-label', inTitle);
  inPanel.appendChild(el('h2', undefined, inTitle));

  const outPanel = el('section', 'tool-panel');
  outPanel.setAttribute('aria-label', outTitle);
  const head = el('div', 'tool-results-head');
  head.appendChild(el('h2', undefined, outTitle));
  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const outBody = el('div');
  outPanel.append(head, statusLine, outBody);
  grid.append(inPanel, outPanel);
  return { grid, inPanel, outPanel, statusLine, outBody };
}

function mkField(id: string, label: string, value: string, placeholder = '', mono = true) {
  const wrap = el('div', 'tool-field');
  const l = el('label', undefined, label);
  l.htmlFor = id;
  const inp = el('input', mono ? 'tool-input tool-input-mono' : 'tool-input');
  inp.id = id;
  inp.type = 'text';
  inp.value = value;
  if (placeholder) inp.placeholder = placeholder;
  wrap.append(l, inp);
  return { wrap, inp };
}

function mkSelect(id: string, label: string, opts: { value: string; label: string }[], value: string) {
  const wrap = el('div', 'tool-field');
  const l = el('label', undefined, label);
  l.htmlFor = id;
  const sel = el('select', 'tool-select');
  sel.id = id;
  for (const o of opts) {
    const opt = document.createElement('option');
    opt.value = o.value;
    opt.textContent = o.label;
    if (o.value === value) opt.selected = true;
    sel.appendChild(opt);
  }
  wrap.append(l, sel);
  return { wrap, sel };
}

function mkCheckbox(id: string, labelText: string, checked: boolean) {
  const label = el('label', 'tool-check-row');
  label.style.display = 'inline-flex';
  label.style.alignItems = 'center';
  label.style.gap = '0.45rem';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.id = id;
  cb.checked = checked;
  label.append(cb, el('span', undefined, labelText));
  return { label, cb };
}

// ---- T37: MTU & TCP MSS Calculator -----------------------------------------

function mountT37MtuMss(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Link & tunnel encapsulation', 'Effective MTU & TCP MSS');

  const mtuF = mkField('t37-mtu', 'Physical / Underlay MTU (576-9216)', '1500');
  const ipSel = mkSelect('t37-ip', 'Inner IP family', [{ value: 'ipv4', label: 'IPv4 (20B)' }, { value: 'ipv6', label: 'IPv6 (40B)' }], 'ipv4');
  const dot1qSel = mkSelect('t37-q', 'VLAN tagging', [
    { value: '0', label: 'None' },
    { value: '1', label: 'IEEE 802.1Q (+4B L2)' },
    { value: '2', label: '802.1ad Q-in-Q (+8B L2)' },
  ], '0');
  const ipsecSel = mkSelect('t37-sec', 'IPsec mode', [
    { value: 'none', label: 'None' },
    { value: 'esp-tunnel', label: 'IPsec ESP Tunnel (AES-CBC, SHA-256-128)' },
    { value: 'esp-natt', label: 'IPsec ESP + NAT-T UDP 4500 (AES-CBC, SHA-256-128)' },
  ], 'none');
  const pppoeCb = mkCheckbox('t37-ppp', 'PPPoE (+8B)', false);
  const greCb = mkCheckbox('t37-gre', 'GRE IPv4 (+24B)', true);
  const vxlanCb = mkCheckbox('t37-vx', 'VXLAN (+50B)', false);
  const tsCb = mkCheckbox('t37-ts', 'TCP Timestamps Option (+12B)', false);

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = calculateMtuMss({
      linkMtu: Number(mtuF.inp.value.trim()),
      innerIpVersion: ipSel.sel.value as 'ipv4' | 'ipv6',
      dot1qCount: Number(dot1qSel.sel.value) as 0 | 1 | 2,
      pppoe: pppoeCb.cb.checked,
      gre: greCb.cb.checked,
      ipsec: ipsecSel.sel.value as 'none' | 'esp-tunnel' | 'esp-natt',
      vxlan: vxlanCb.cb.checked,
      tcpTimestamps: tsCb.cb.checked,
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(renderKvGrid([
      { label: 'Effective IP MTU', value: `${res.data.effectiveIpMtu} bytes` },
      { label: 'Advertised MSS', value: `${res.data.effectiveTcpMss} bytes` },
      {label:'TCP data with selected options',value:`${res.data.tcpPayloadBytes} bytes`},
      { label: 'Tunnel Overhead', value: `${res.data.tunnelOverheadBytes} bytes` },
      { label: 'Fragmentation Risk', value: res.data.fragmentationRisk ? 'Adjust Tunnel MTU / MSS' : 'Standard' },
    ]));

    const tblWrap = el('div', 'tool-table-wrap');
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Layer / Protocol', 'Bytes', 'Notes']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const b of res.data.breakdown) {
      const tr = el('tr');
      tr.append(el('td', undefined, b.layer), el('td', undefined, String(b.overheadBytes)), el('td', undefined, b.notes));
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.append(el('h3', undefined, 'Header byte breakdown'), tblWrap);

    const cli = el('div', 'tool-cli');
    const pre = el('pre');
    pre.textContent = res.data.iosSnippets.join('\n');
    cli.appendChild(pre);
    wrap.append(el('h3', undefined, 'Recommended Cisco IOS tunnel values'), cli);

    outBody.appendChild(wrap);
    statusLine.textContent = `Effective IP MTU: ${res.data.effectiveIpMtu} B · Advertised TCP MSS: ${res.data.effectiveTcpMss} B.`;
  };

  for (const w of [mtuF.inp, ipSel.sel, dot1qSel.sel, ipsecSel.sel, pppoeCb.cb, greCb.cb, vxlanCb.cb, tsCb.cb]) {
    w.addEventListener('input', () => markStale(outPanel, statusLine));
    w.addEventListener('change', compute);
  }
  const btn = el('button', 'btn btn-primary', 'Calculate MTU & MSS');
  btn.type = 'button';
  btn.addEventListener('click', compute);

  const r1 = el('div', 'tool-row'); r1.append(mtuF.wrap, ipSel.wrap);
  const r2 = el('div', 'tool-row'); r2.append(dot1qSel.wrap, ipsecSel.wrap);
  const checks = el('div', 'tool-actions'); checks.append(greCb.label, pppoeCb.label, vxlanCb.label, tsCb.label);
  inPanel.append(r1, r2, checks, btn, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T38: Packet Header Bit-Field Explorer ---------------------------------

function mountT38HeaderExplorer(root: HTMLElement): void {
  const { grid, inPanel, statusLine, outBody } = makePanels('Select protocol header', 'Byte & bit layout');

  const protoSel = mkSelect('t38-proto', 'Protocol header', Object.values(PACKET_HEADERS).map((p) => ({ value: p.id, label: p.name })), 'ipv4');

  const renderProto = () => {
    const spec = PACKET_HEADERS[protoSel.sel.value as HeaderProtocolId];
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(el('p', 'tool-banner', `${spec.rfc} · Minimum ${spec.minBytes} bytes — ${spec.summary}`));

    const tblWrap = el('div', 'tool-table-wrap');
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Field', 'Bits', 'Offset', 'Typical Values', 'Purpose']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const f of spec.fields) {
      const tr = el('tr');
      tr.append(
        el('td', undefined, f.name),
        el('td', undefined, String(f.bits)),
        el('td', undefined, f.offsetRange),
        el('td', undefined, f.typicalValues),
        el('td', undefined, f.purpose),
      );
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);
    statusLine.textContent = `Showing ${spec.fields.length} fields for ${spec.name}.`;
  };

  protoSel.sel.addEventListener('change', renderProto);
  inPanel.append(protoSel.wrap, el('p', 'tool-help', 'Pick any L2–L4 header to inspect exact bit widths, offsets, and exam-tested protocol values.'));
  root.appendChild(grid);
  renderProto();
}

// ---- T39: Wi-Fi Channel & Overlap Planner ----------------------------------

function mountT39WifiPlanner(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Access Point cells', 'Spectral overlap & DFS check');

  let aps: WifiApCellInput[] = [
    { id: '1', label: 'AP-Lobby', band: '2.4GHz', channel: 1, widthMhz: 20 },
    { id: '2', label: 'AP-ConfRoom', band: '2.4GHz', channel: 6, widthMhz: 20 },
    { id: '3', label: 'AP-EngWing', band: '2.4GHz', channel: 11, widthMhz: 20 },
  ];
  let seq = 4;
  const rowsHost = el('div');
  const syncMark = () => markStale(outPanel, statusLine);

  const renderRows = () => {
    clearEl(rowsHost);
    for (const ap of aps) {
      const box = el('div');
      box.style.border = '1px solid var(--border)';
      box.style.borderRadius = '8px';
      box.style.padding = '0.6rem';
      box.style.marginBottom = '0.5rem';

      const lblF = mkField(`t39-lbl-${ap.id}`, 'AP Label', ap.label, '', false);
      const bandSel = mkSelect(`t39-b-${ap.id}`, 'Band', [
        { value: '2.4GHz', label: '2.4 GHz' },
        { value: '5GHz', label: '5 GHz' },
        { value: '6GHz', label: '6 GHz' },
      ], ap.band);
      const chF = mkField(`t39-ch-${ap.id}`, 'Channel (center for 2.4 GHz / 40 MHz, primary otherwise)', String(ap.channel));
      const wSel = mkSelect(`t39-w-${ap.id}`, 'Width', [
        { value: '20', label: '20 MHz' },
        { value: '40', label: '40 MHz' },
        { value: '80', label: '80 MHz' },
        { value: '160', label: '160 MHz' },
      ], String(ap.widthMhz));

      lblF.inp.addEventListener('input', () => { ap.label = lblF.inp.value; syncMark(); });
      bandSel.sel.addEventListener('change', () => { ap.band = bandSel.sel.value as WifiApCellInput['band']; syncMark(); });
      chF.inp.addEventListener('input', () => { ap.channel = Number(chF.inp.value); syncMark(); });
      wSel.sel.addEventListener('change', () => { ap.widthMhz = Number(wSel.sel.value) as 20 | 40 | 80 | 160; syncMark(); });

      const r1 = el('div', 'tool-row'); r1.append(lblF.wrap, bandSel.wrap);
      const r2 = el('div', 'tool-row'); r2.append(chF.wrap, wSel.wrap);
      box.append(r1, r2);
      if (aps.length > 1) {
        const rm = el('button', 'btn btn-ghost tool-btn-sm', 'Remove AP');
        rm.type = 'button';
        rm.addEventListener('click', () => { aps = aps.filter((x) => x.id !== ap.id); renderRows(); syncMark(); });
        box.appendChild(rm);
      }
      rowsHost.appendChild(box);
    }
  };
  renderRows();

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = evaluateWifiChannelPlan(aps);
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(el('p', res.data.conflicts.length ? 'tool-banner tool-banner-err' : 'tool-banner tool-banner-ok', res.data.summary));
    for (const w of res.data.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    if (res.data.dfsApLabels.length) {
      wrap.appendChild(el('p', 'tool-banner', `DFS Radar-Check Channels active on: ${res.data.dfsApLabels.join(', ')}`));
    }
    for (const c of res.data.conflicts) {
      wrap.appendChild(el('p', 'tool-banner tool-banner-err', `${c.apA} <-> ${c.apB}: ${c.reason}`));
    }
    outBody.appendChild(wrap);
    statusLine.textContent = res.data.summary;
  };

  const addBtn = el('button', 'btn tool-btn-sm', '+ Add AP');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    aps.push({ id: String(seq++), label: `AP-Floor-${aps.length + 1}`, band: '5GHz', channel: 36, widthMhz: 40 });
    renderRows();
    syncMark();
  });
  const btn = el('button', 'btn btn-primary', 'Analyze channel plan');
  inPanel.appendChild(el('p','tool-help','Enter the 20 MHz primary channel for 5 or 6 GHz. For 2.4 GHz at 40 MHz, enter the bonded center channel (3–11). This model compares nominal widths and flags DFS across the full bonded block. Verify local channel availability.'));
  btn.type = 'button';
  btn.addEventListener('click', compute);
  const actions = el('div', 'tool-actions');
  actions.append(addBtn, btn);
  inPanel.append(rowsHost, actions, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T40: JSON / YAML / REST API Inspector & Converter ---------------------

export function mountT40JsonYaml(root: HTMLElement, convertJsonOrYaml: typeof import('../../lib/tools/structured-payload').convertJsonOrYaml): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('JSON or YAML input', 'Validated output');

  const modeSel = mkSelect('t40-mode', 'Conversion direction', [
    { value: 'json-to-yaml', label: 'Validate JSON -> Convert to YAML' },
    { value: 'yaml-to-json', label: 'Validate YAML -> Convert to JSON' },
  ], 'json-to-yaml');

  const taWrap = el('div', 'tool-field');
  const lbl = el('label', undefined, 'Structured payload');
  lbl.htmlFor = 't40-ta';
  const ta = document.createElement('textarea');
  ta.id = 't40-ta';
  ta.className = 'tool-input tool-input-mono';
  ta.rows = 8;
  ta.value = JSON.stringify({ device: 'Branch-SW1', vlans: [{ id: 10, name: 'Staff', active: true }] }, null, 2);
  taWrap.append(lbl, ta);

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const mode = modeSel.sel.value as 'json-to-yaml' | 'yaml-to-json';
    const res = convertJsonOrYaml(mode, ta.value);
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(el('p', 'tool-banner tool-banner-ok', `Valid ${res.data.rootType} structure.`));

    const outTitle = mode === 'json-to-yaml' ? 'Converted YAML' : 'Formatted JSON';
    const outText = mode === 'json-to-yaml' ? res.data.yaml : res.data.formattedJson;
    const cli = el('div', 'tool-cli');
    const head = el('div', 'tool-cli-head');
    head.appendChild(el('span', undefined, outTitle));
    const copyBtn = el('button', 'btn btn-ghost tool-btn-sm', 'Copy output');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', () => void copyTextWithFeedback(outText, copyBtn, statusLine));
    head.appendChild(copyBtn);
    const pre = el('pre');
    pre.textContent = outText;
    cli.append(head, pre);
    wrap.appendChild(cli);

    outBody.appendChild(wrap);
    statusLine.textContent = `Converted cleanly (${res.data.rootType}).`;
  };

  modeSel.sel.addEventListener('change', () => markStale(outPanel, statusLine));
  ta.addEventListener('input', () => markStale(outPanel, statusLine));
  const btn = el('button', 'btn btn-primary', 'Validate & convert');
  btn.type = 'button';
  btn.addEventListener('click', compute);
  inPanel.append(modeSel.wrap, taWrap, btn, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T41: Syslog, NTP & SNMPv3 Config Generator ----------------------------

function mountT41Monitoring(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Monitoring & telemetry settings', 'IOS config & captured severities');

  const logIpF = mkField('t41-log', 'Syslog collector IP', '10.0.1.100');
  const ntpIpF = mkField('t41-ntp', 'NTP server IP', '10.0.1.100');
  const trapSel = mkSelect('t41-trap', 'Syslog severity threshold', SYSLOG_LEVELS.map((s) => ({
    value: String(s.level),
    label: `${s.level} — ${s.keyword}`,
  })), '6');
  const srcIfF = mkField('t41-src', 'Optional logging source interface', 'Loopback0');
  const ntpKeyF = mkField('t41-ntpk', 'Optional NTP MD5 auth key', '', 'Leave blank for unauthenticated');
  const snmpSel = mkSelect('t41-snmp', 'SNMP version', [
    { value: 'v3-authpriv', label: 'SNMPv3 authPriv (SHA + AES-128)' },
    { value: 'v2c-ro', label: 'SNMPv2c Read-Only (Lab only)' },
  ], 'v3-authpriv');
  const grpF = mkField('t41-grp', 'SNMP group / v2c community', 'NETOPS_GRP');
  const userF = mkField('t41-u', 'SNMPv3 username', 'NETOPS_ADMIN');
  const authF = mkField('t41-ap', 'SNMPv3 SHA password (>=8 chars)', 'AuthPass123');
  const privF = mkField('t41-pp', 'SNMPv3 AES privacy key (>=8 chars)', 'PrivPass123');

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = generateMonitoringConfig({
      collectorIp: logIpF.inp.value.trim(),
      ntpServerIp: ntpIpF.inp.value.trim(),
      trapLevel: Number(trapSel.sel.value),
      sourceInterface: srcIfF.inp.value.trim(),
      ntpAuthKey: ntpKeyF.inp.value.trim(),
      snmpMode: snmpSel.sel.value as 'v3-authpriv' | 'v2c-ro',
      snmpGroupOrComm: grpF.inp.value.trim(),
      snmpV3User: userF.inp.value.trim(),
      snmpAuthPass: authF.inp.value.trim(),
      snmpPrivPass: privF.inp.value.trim(),
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    for (const w of res.data.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    wrap.appendChild(renderKvGrid([
      { label: 'Captured Syslog levels', value: res.data.capturedLevels.join(', ') },
      { label: 'Filtered out levels', value: res.data.missedLevels.length ? res.data.missedLevels.join(', ') : 'None (all 0–7)' },
    ]));

    const cli = el('div', 'tool-cli');
    const head = el('div', 'tool-cli-head');
    head.appendChild(el('span', undefined, 'Monitoring IOS template'));
    const copyBtn = el('button', 'btn btn-ghost tool-btn-sm', 'Copy commands');
    copyBtn.type = 'button';
    const cmdText = res.data.commands.join('\n');
    copyBtn.addEventListener('click', () => void copyTextWithFeedback(cmdText, copyBtn, statusLine));
    head.appendChild(copyBtn);
    const pre = el('pre');
    pre.textContent = cmdText;
    cli.append(head, pre);
    wrap.appendChild(cli);
    outBody.appendChild(wrap);
    statusLine.textContent = `Generated ${res.data.commands.length} monitoring CLI lines.`;
  };

  for (const w of [logIpF.inp, ntpIpF.inp, trapSel.sel, srcIfF.inp, ntpKeyF.inp, snmpSel.sel, grpF.inp, userF.inp, authF.inp, privF.inp]) {
    w.addEventListener('input', () => markStale(outPanel, statusLine));
  }
  const btn = el('button', 'btn btn-primary', 'Generate monitoring config');
  btn.type = 'button';
  btn.addEventListener('click', compute);
  const r1 = el('div', 'tool-row'); r1.append(logIpF.wrap, ntpIpF.wrap);
  const r2 = el('div', 'tool-row'); r2.append(trapSel.wrap, srcIfF.wrap);
  const r3 = el('div', 'tool-row'); r3.append(snmpSel.wrap, grpF.wrap);
  const r4 = el('div', 'tool-row'); r4.append(authF.wrap, privF.wrap);
  inPanel.append(r1, r2, ntpKeyF.wrap, r3, userF.wrap, r4, btn, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T42: IPv6 Extended ACL Generator --------------------------------------

function mountT42Ipv6Acl(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('IPv6 ACL rules & NDP guardrails', 'Generated IPv6 ACL CLI');

  const nameF = mkField('t42-name', 'IPv6 ACL Name', 'BRANCH_V6_POLICY');
  const ifF = mkField('t42-if', 'Optional interface (e.g. Gi0/0)', 'GigabitEthernet0/0');
  const dirSel = mkSelect('t42-dir', 'Direction', [{ value: 'in', label: 'in' }, { value: 'out', label: 'out' }], 'in');
  const ndpCb = mkCheckbox('t42-ndp', 'Insert NDP guardrails (permit icmp any any nd-ns & nd-na)', true);
  const remCb = mkCheckbox('t42-rem', 'Permit remaining IPv6 traffic at bottom (permit ipv6 any any)', true);

  let rules: Ipv6AclRuleInput[] = [
    { action: 'deny', protocol: 'tcp', sourceCidrOrAny: '2001:db8:20::/64', destCidrOrAny: '2001:db8:10::/64', dstPort: '22' },
    { action: 'permit', protocol: 'tcp', sourceCidrOrAny: 'any', destCidrOrAny: '2001:db8:10::100', dstPort: '443' },
  ];
  const rowsHost = el('div');
  const syncMark = () => markStale(outPanel, statusLine);

  const renderRules = () => {
    clearEl(rowsHost);
    rules.forEach((r, idx) => {
      const box = el('div');
      box.style.border = '1px solid var(--border)';
      box.style.borderRadius = '8px';
      box.style.padding = '0.6rem';
      box.style.marginBottom = '0.5rem';

      const actSel = mkSelect(`t42-a-${idx}`, 'Action', [{ value: 'permit', label: 'permit' }, { value: 'deny', label: 'deny' }], r.action);
      const protoSel = mkSelect(`t42-p-${idx}`, 'Proto', [
        { value: 'ipv6', label: 'ipv6' },
        { value: 'tcp', label: 'tcp' },
        { value: 'udp', label: 'udp' },
        { value: 'icmp', label: 'icmp' },
      ], r.protocol);
      const srcF = mkField(`t42-s-${idx}`, 'Source prefix / IP / any', r.sourceCidrOrAny);
      const dstF = mkField(`t42-d-${idx}`, 'Destination prefix / IP / any', r.destCidrOrAny);
      const portF = mkField(`t42-pt-${idx}`, 'Dst Port (TCP/UDP)', r.dstPort ?? '');

      actSel.sel.addEventListener('change', () => { r.action = actSel.sel.value as 'permit' | 'deny'; syncMark(); });
      const updatePort = () => {
        portF.inp.disabled = r.protocol !== 'tcp' && r.protocol !== 'udp';
        if (portF.inp.disabled) r.dstPort = portF.inp.value = '';
      };
      updatePort();
      protoSel.sel.addEventListener('change', () => { r.protocol = protoSel.sel.value as Ipv6AclRuleInput['protocol']; updatePort(); syncMark(); });
      srcF.inp.addEventListener('input', () => { r.sourceCidrOrAny = srcF.inp.value; syncMark(); });
      dstF.inp.addEventListener('input', () => { r.destCidrOrAny = dstF.inp.value; syncMark(); });
      portF.inp.addEventListener('input', () => { r.dstPort = portF.inp.value; syncMark(); });

      const r1 = el('div', 'tool-row'); r1.append(actSel.wrap, protoSel.wrap, portF.wrap);
      const r2 = el('div', 'tool-row'); r2.append(srcF.wrap, dstF.wrap);
      box.append(r1, r2);
      if (rules.length > 1) {
        const rm = el('button', 'btn btn-ghost tool-btn-sm', 'Remove rule');
        rm.type = 'button';
        rm.addEventListener('click', () => { rules = rules.filter((_, i) => i !== idx); renderRules(); syncMark(); });
        box.appendChild(rm);
      }
      rowsHost.appendChild(box);
    });
  };
  renderRules();

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = generateIpv6AclConfig({
      name: nameF.inp.value.trim(),
      applyInterface: ifF.inp.value.trim(),
      applyDirection: dirSel.sel.value as 'in' | 'out',
      includeNdpGuardrails: ndpCb.cb.checked,
      permitAnyRemainder: remCb.cb.checked,
      rules,
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    for (const w of res.data.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
    const cli = el('div', 'tool-cli');
    const head = el('div', 'tool-cli-head');
    head.appendChild(el('span', undefined, 'Cisco IOS IPv6 ACL template'));
    const copyBtn = el('button', 'btn btn-ghost tool-btn-sm', 'Copy commands');
    copyBtn.type = 'button';
    const cmdText = res.data.commands.join('\n');
    copyBtn.addEventListener('click', () => void copyTextWithFeedback(cmdText, copyBtn, statusLine));
    head.appendChild(copyBtn);
    const pre = el('pre');
    pre.textContent = cmdText;
    cli.append(head, pre);
    wrap.appendChild(cli);
    outBody.appendChild(wrap);
    statusLine.textContent = `Generated ${res.data.commands.length} IPv6 ACL CLI lines.`;
  };

  for (const w of [nameF.inp, ifF.inp, dirSel.sel]) w.addEventListener('input', syncMark);
  for (const c of [ndpCb.cb, remCb.cb]) c.addEventListener('change', syncMark);
  const addBtn = el('button', 'btn tool-btn-sm', '+ Add rule');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    rules.push({ action: 'permit', protocol: 'ipv6', sourceCidrOrAny: 'any', destCidrOrAny: 'any' });
    renderRules();
    syncMark();
  });
  const btn = el('button', 'btn btn-primary', 'Generate IPv6 ACL');
  btn.type = 'button';
  btn.addEventListener('click', compute);

  const topR = el('div', 'tool-row'); topR.append(nameF.wrap, ifF.wrap, dirSel.wrap);
  const actions = el('div', 'tool-actions'); actions.append(addBtn, btn);
  inPanel.append(topR, ndpCb.label, remCb.label, rowsHost, actions, errBox);
  root.appendChild(grid);
  compute();
}
