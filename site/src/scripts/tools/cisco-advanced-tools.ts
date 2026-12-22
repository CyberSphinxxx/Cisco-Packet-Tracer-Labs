import {
  DEFAULT_PROTOCOL_AD,
  evaluateAclPacket,
  evaluateEtherChannelConfig,
  generateFhrpConfig,
  generateNatPatConfig,
  generateOspfConfig,
  simulateRouteLpm,
  type EtherChannelMode,
  type OspfAreaNetworkInput,
  type SimRouteInput,
} from '../../lib/tools/cisco-advanced';
import type { CiscoConfigOutput } from '../../lib/tools/cisco';
import {
  clearEl,
  clearStale,
  copyTextWithFeedback,
  el,
  markStale,
  renderKvGrid,
} from './ui-helpers';

export function mountAdvancedCiscoTool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'ospf-configuration-generator':
      mountT31Ospf(root);
      return;
    case 'nat-pat-configuration-generator':
      mountT32NatPat(root);
      return;
    case 'acl-packet-evaluator':
      mountT33AclEval(root);
      return;
    case 'routing-table-lpm-simulator':
      mountT34LpmSim(root);
      return;
    case 'etherchannel-mismatch-checker':
      mountT35EtherChannel(root);
      return;
    case 'hsrp-vrrp-generator':
      mountT36Fhrp(root);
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

function renderCliBlock(
  outBody: HTMLElement,
  statusLine: HTMLElement,
  out: CiscoConfigOutput,
  summaryItems?: { label: string; value: string }[],
  verdictClass?: string,
  verdictText?: string,
): void {
  clearEl(outBody);
  const wrap = el('div', 'tool-reveal');

  if (verdictText) {
    wrap.appendChild(el('p', verdictClass ?? 'tool-banner', verdictText));
  }
  for (const w of out.warnings) {
    wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
  }
  if (summaryItems?.length) {
    wrap.appendChild(renderKvGrid(summaryItems));
  }
  wrap.appendChild(el('p', 'tool-banner', `Assumptions: ${out.assumptions}`));

  const cli = el('div', 'tool-cli');
  const cliHead = el('div', 'tool-cli-head');
  cliHead.appendChild(el('span', undefined, 'Educational Cisco IOS template'));
  const copyBtn = el('button', 'btn btn-ghost tool-btn-sm', 'Copy commands');
  copyBtn.type = 'button';
  const cmdText = out.commands.join('\n');
  copyBtn.addEventListener('click', () => void copyTextWithFeedback(cmdText, copyBtn, statusLine));
  cliHead.appendChild(copyBtn);
  const pre = el('pre');
  pre.textContent = cmdText;
  cli.append(cliHead, pre);
  wrap.appendChild(cli);

  if (out.commandNotes.length) {
    wrap.appendChild(el('h3', undefined, 'What each block configures'));
    const ul = el('ul', 'tool-explain-list');
    for (const n of out.commandNotes) ul.appendChild(el('li', undefined, n));
    wrap.appendChild(ul);
  }

  wrap.appendChild(el('h3', undefined, 'Read-only verification commands'));
  const verCli = el('div', 'tool-cli');
  const verPre = el('pre');
  verPre.textContent = out.verificationCommands.join('\n');
  verCli.appendChild(verPre);
  wrap.appendChild(verCli);

  outBody.appendChild(wrap);
  statusLine.textContent = `Generated ${out.commands.length} IOS command line(s).`;
}

// ---- T31: OSPFv2 / OSPFv3 Config Generator ---------------------------------

function mountT31Ospf(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('OSPF parameters', 'Generated OSPF config');

  const verSel = mkSelect('t31-ver', 'Protocol', [
    { value: 'ospfv2', label: 'OSPFv2 (IPv4)' },
    { value: 'ospfv3', label: 'OSPFv3 (IPv6)' },
  ], 'ospfv2');
  const pidF = mkField('t31-pid', 'Process ID (1-65535)', '1');
  const ridF = mkField('t31-rid', 'Router ID (32-bit)', '1.1.1.1');
  const refF = mkField('t31-ref', 'Reference BW (Mbps)', '1000');
  const md5F = mkField('t31-md5', 'Optional MD5 auth key (OSPFv2)', '', 'Leave empty for no auth');
  const passiveDefCb = mkCheckbox('t31-pdef', 'Use passive-interface default', true);
  const origDefCb = mkCheckbox('t31-definfo', 'Advertise default route (default-information originate)', false);

  const row1 = el('div', 'tool-row');
  row1.append(verSel.wrap, pidF.wrap);
  const row2 = el('div', 'tool-row');
  row2.append(ridF.wrap, refF.wrap);

  let rows: OspfAreaNetworkInput[] = [
    { id: '1', interfaceName: 'GigabitEthernet0/0', cidr: '192.168.10.0/24', area: 0, passive: true, pointToPoint: false },
    { id: '2', interfaceName: 'GigabitEthernet0/1', cidr: '10.1.12.0/30', area: 0, passive: false, pointToPoint: true },
  ];
  let seq = 3;
  const rowsHost = el('div');

  const syncMark = () => markStale(outPanel, statusLine);

  const renderRows = () => {
    clearEl(rowsHost);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const box = el('div', 'tool-card-row');
      box.style.border = '1px solid var(--border)';
      box.style.borderRadius = '8px';
      box.style.padding = '0.65rem';
      box.style.marginBottom = '0.5rem';

      const ifF = mkField(`t31-if-${r.id}`, `Interface #${i + 1}`, r.interfaceName);
      const cidrF = mkField(`t31-cidr-${r.id}`, 'IPv4 CIDR', r.cidr);
      const areaF = mkField(`t31-area-${r.id}`, 'Area ID', String(r.area));
      const pCb = mkCheckbox(`t31-pas-${r.id}`, 'Passive LAN', r.passive);
      const p2pCb = mkCheckbox(`t31-p2p-${r.id}`, 'Point-to-point', Boolean(r.pointToPoint));

      ifF.inp.addEventListener('input', () => { r.interfaceName = ifF.inp.value; syncMark(); });
      cidrF.inp.addEventListener('input', () => { r.cidr = cidrF.inp.value; syncMark(); });
      areaF.inp.addEventListener('input', () => { r.area = Number(areaF.inp.value); syncMark(); });
      pCb.cb.addEventListener('change', () => { r.passive = pCb.cb.checked; syncMark(); });
      p2pCb.cb.addEventListener('change', () => { r.pointToPoint = p2pCb.cb.checked; syncMark(); });

      const subRow = el('div', 'tool-row');
      subRow.append(ifF.wrap, cidrF.wrap, areaF.wrap);
      const optRow = el('div', 'tool-actions');
      optRow.append(pCb.label, p2pCb.label);
      if (rows.length > 1) {
        const rm = el('button', 'btn btn-ghost tool-btn-sm', 'Remove');
        rm.type = 'button';
        rm.addEventListener('click', () => { rows = rows.filter((x) => x.id !== r.id); renderRows(); syncMark(); });
        optRow.appendChild(rm);
      }
      box.append(subRow, optRow);
      rowsHost.appendChild(box);
    }
  };
  renderRows();

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = generateOspfConfig({
      version: verSel.sel.value as 'ospfv2' | 'ospfv3',
      processId: Number(pidF.inp.value.trim()),
      routerId: ridF.inp.value.trim(),
      referenceBandwidthMbps: Number(refF.inp.value.trim()),
      passiveDefault: passiveDefCb.cb.checked,
      originateDefault: origDefCb.cb.checked,
      md5Key: md5F.inp.value.trim(),
      networks: rows,
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    renderCliBlock(outBody, statusLine, res.data);
  };

  const addBtn = el('button', 'btn tool-btn-sm', '+ Add interface');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    rows.push({ id: String(seq++), interfaceName: `GigabitEthernet0/${rows.length}`, cidr: '172.16.1.0/24', area: 0, passive: true, pointToPoint: false });
    renderRows();
    syncMark();
  });

  const genBtn = el('button', 'btn btn-primary', 'Generate OSPF config');
  genBtn.type = 'button';
  genBtn.addEventListener('click', compute);

  for (const x of [verSel.sel, pidF.inp, ridF.inp, refF.inp, md5F.inp]) x.addEventListener('input', syncMark);
  for (const x of [passiveDefCb.cb, origDefCb.cb]) x.addEventListener('change', syncMark);

  const actions = el('div', 'tool-actions');
  actions.append(addBtn, genBtn);
  inPanel.append(row1, row2, md5F.wrap, passiveDefCb.label, origDefCb.label, el('h3', undefined, 'Interfaces & areas'), rowsHost, actions, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T32: NAT / PAT Configuration Generator --------------------------------

function mountT32NatPat(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('NAT/PAT parameters', 'Generated NAT configuration');

  const modeSel = mkSelect('t32-mode', 'Translation mode', [
    { value: 'pat-overload', label: 'Dynamic PAT (NAT Overload)' },
    { value: 'dynamic-pool', label: 'Dynamic NAT Pool (1:1 Pool)' },
    { value: 'static-1to1', label: 'Static NAT (1:1 Inside Server)' },
    { value: 'static-pat', label: 'Static PAT (Port Forwarding)' },
  ], 'pat-overload');
  const inF = mkField('t32-in', 'Inside interface(s) (comma-separated)', 'GigabitEthernet0/0');
  const outF = mkField('t32-out', 'Outside WAN interface', 'GigabitEthernet0/1');

  const cidrF = mkField('t32-cidr', 'Inside LAN subnet CIDR', '192.168.10.0/24');
  const aclF = mkField('t32-acl', 'NAT ACL name', 'NAT_INSIDE_LAN');
  const poolStartF = mkField('t32-ps', 'Public pool start IP', '203.0.113.10');
  const poolEndF = mkField('t32-pe', 'Public pool end IP', '203.0.113.14');
  const poolMaskF = mkField('t32-pm', 'Pool netmask', '255.255.255.248');

  const locIpF = mkField('t32-locip', 'Inside Local server IP', '192.168.50.10');
  const globIpF = mkField('t32-globip', 'Inside Global public IP', '203.0.113.20');
  const protoSel = mkSelect('t32-proto', 'Protocol', [{ value: 'tcp', label: 'TCP' }, { value: 'udp', label: 'UDP' }], 'tcp');
  const locPortF = mkField('t32-lport', 'Local server port', '80');
  const globPortF = mkField('t32-gport', 'Public WAN port', '80');

  const dynGroup = el('div');
  dynGroup.append(cidrF.wrap, aclF.wrap);
  const poolGroup = el('div');
  poolGroup.append(poolStartF.wrap, poolEndF.wrap, poolMaskF.wrap);
  const staticGroup = el('div');
  staticGroup.append(locIpF.wrap, globIpF.wrap);
  const portGroup = el('div');
  portGroup.append(protoSel.wrap, locPortF.wrap, globPortF.wrap);

  const syncVisibility = () => {
    const m = modeSel.sel.value;
    dynGroup.hidden = m !== 'pat-overload' && m !== 'dynamic-pool';
    poolGroup.hidden = m !== 'dynamic-pool';
    staticGroup.hidden = m !== 'static-1to1' && m !== 'static-pat';
    portGroup.hidden = m !== 'static-pat';
  };
  syncVisibility();

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = generateNatPatConfig({
      mode: modeSel.sel.value as 'pat-overload' | 'dynamic-pool' | 'static-1to1' | 'static-pat',
      insideInterfaces: inF.inp.value.split(',').map((s) => s.trim()).filter(Boolean),
      outsideInterface: outF.inp.value.trim(),
      insideCidr: cidrF.inp.value.trim(),
      aclName: aclF.inp.value.trim(),
      poolStart: poolStartF.inp.value.trim(),
      poolEnd: poolEndF.inp.value.trim(),
      poolNetmask: poolMaskF.inp.value.trim(),
      staticInsideIp: locIpF.inp.value.trim(),
      staticGlobalIp: globIpF.inp.value.trim(),
      portProto: protoSel.sel.value as 'tcp' | 'udp',
      staticLocalPort: Number(locPortF.inp.value.trim()),
      staticGlobalPort: Number(globPortF.inp.value.trim()),
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    renderCliBlock(outBody, statusLine, res.data);
  };

  modeSel.sel.addEventListener('change', () => { syncVisibility(); markStale(outPanel, statusLine); });
  for (const inp of [inF.inp, outF.inp, cidrF.inp, aclF.inp, poolStartF.inp, poolEndF.inp, poolMaskF.inp, locIpF.inp, globIpF.inp, locPortF.inp, globPortF.inp, protoSel.sel]) {
    inp.addEventListener('input', () => markStale(outPanel, statusLine));
  }

  const genBtn = el('button', 'btn btn-primary', 'Generate NAT configuration');
  genBtn.type = 'button';
  genBtn.addEventListener('click', compute);
  inPanel.append(modeSel.wrap, inF.wrap, outF.wrap, dynGroup, poolGroup, staticGroup, portGroup, genBtn, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T33: ACL Packet Evaluator & Shadow-Rule Detector ----------------------

function mountT33AclEval(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('ACL rules & test packet', 'Evaluation verdict & shadow scan');

  const aclWrap = el('div', 'tool-field');
  const aclLbl = el('label', undefined, 'Cisco IOS ACL entries (one permit/deny per line)');
  aclLbl.htmlFor = 't33-acl';
  const aclTa = document.createElement('textarea');
  aclTa.id = 't33-acl';
  aclTa.className = 'tool-input tool-input-mono';
  aclTa.rows = 7;
  aclTa.value = [
    'permit tcp 192.168.10.0 0.0.0.255 host 10.0.1.50 eq 443',
    'deny tcp 192.168.10.0 0.0.0.255 host 10.0.1.50 eq 80',
    'permit ip 192.168.10.0 0.0.0.255 any',
    'deny tcp host 192.168.10.25 any eq 22',
  ].join('\n');
  aclWrap.append(aclLbl, aclTa);

  const protoSel = mkSelect('t33-proto', 'Test packet protocol', [
    { value: 'tcp', label: 'TCP' },
    { value: 'udp', label: 'UDP' },
    { value: 'icmp', label: 'ICMP' },
  ], 'tcp');
  const srcF = mkField('t33-src', 'Source IPv4', '192.168.10.25');
  const dstF = mkField('t33-dst', 'Destination IPv4', '10.0.1.50');
  const portF = mkField('t33-port', 'Destination port (TCP/UDP)', '22');

  const pktRow1 = el('div', 'tool-row');
  pktRow1.append(protoSel.wrap, portF.wrap);
  const pktRow2 = el('div', 'tool-row');
  pktRow2.append(srcF.wrap, dstF.wrap);

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const proto = protoSel.sel.value as 'tcp' | 'udp' | 'icmp';
    const res = evaluateAclPacket(aclTa.value, {
      protocol: proto,
      srcIp: srcF.inp.value.trim(),
      dstIp: dstF.inp.value.trim(),
      dstPort: proto === 'icmp' || !portF.inp.value.trim() ? undefined : Number(portF.inp.value.trim()),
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
    const verdictCls = res.data.verdict === 'permit' ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-warn';
    const verdictText =
      res.data.matchedLine !== null
        ? `${res.data.verdict.toUpperCase()} — Matched Rule #${res.data.matchedLine}: ${res.data.matchedRaw}`
        : 'DENIED — Reached implicit deny any at end of ACL';
    wrap.appendChild(el('p', verdictCls, verdictText));

    if (res.data.shadowWarnings.length) {
      for (const sw of res.data.shadowWarnings) {
        wrap.appendChild(el('p', 'tool-banner tool-banner-err', `Shadow Alert: ${sw.reason}`));
      }
    }

    const tblWrap = el('div', 'tool-table-wrap');
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['#', 'ACE Rule', 'Result']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const t of res.data.trace) {
      const tr = el('tr');
      if (t.matched) tr.style.fontWeight = '700';
      tr.append(el('td', undefined, String(t.lineNumber)), el('td', undefined, t.raw), el('td', undefined, t.reason));
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.append(el('h3', undefined, 'Top-down packet trace'), tblWrap);

    outBody.appendChild(wrap);
    statusLine.textContent = `${verdictText} (${res.data.shadowWarnings.length} shadow warning(s)).`;
  };

  for (const x of [aclTa, srcF.inp, dstF.inp, portF.inp, protoSel.sel]) {
    x.addEventListener('input', () => markStale(outPanel, statusLine));
  }

  const evalBtn = el('button', 'btn btn-primary', 'Evaluate packet & scan shadows');
  evalBtn.type = 'button';
  evalBtn.addEventListener('click', compute);
  inPanel.append(aclWrap, pktRow1, pktRow2, evalBtn, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T34: Routing Table LPM & AD Simulator ---------------------------------

function mountT34LpmSim(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Routing table & destination IP', 'Longest-Prefix Match & AD verdict');

  const dstF = mkField('t34-dst', 'Target destination IPv4', '192.168.10.55');
  let routes: SimRouteInput[] = [
    { id: '1', code: 'S', prefixCidr: '0.0.0.0/0', ad: 1, metric: 0, nextHop: '203.0.113.1' },
    { id: '2', code: 'O', prefixCidr: '192.168.0.0/16', ad: 110, metric: 20, nextHop: '10.1.12.2' },
    { id: '3', code: 'D', prefixCidr: '192.168.10.0/24', ad: 90, metric: 28160, nextHop: '10.1.13.2' },
    { id: '4', code: 'O', prefixCidr: '192.168.10.32/27', ad: 110, metric: 11, nextHop: '10.1.14.2' },
  ];
  let seq = 5;
  const rowsHost = el('div');
  const syncMark = () => markStale(outPanel, statusLine);

  const renderRoutes = () => {
    clearEl(rowsHost);
    for (let i = 0; i < routes.length; i++) {
      const r = routes[i];
      const box = el('div');
      box.style.border = '1px solid var(--border)';
      box.style.borderRadius = '8px';
      box.style.padding = '0.6rem';
      box.style.marginBottom = '0.5rem';

      const codeSel = mkSelect(`t34-c-${r.id}`, `Source #${i + 1}`, [
        { value: 'C', label: 'C (Connected)' },
        { value: 'S', label: 'S (Static)' },
        { value: 'B', label: 'B (eBGP)' },
        { value: 'D', label: 'D (EIGRP)' },
        { value: 'O', label: 'O (OSPF)' },
        { value: 'R', label: 'R (RIP)' },
      ], r.code);
      const pfxF = mkField(`t34-p-${r.id}`, 'Prefix CIDR', r.prefixCidr);
      const adF = mkField(`t34-ad-${r.id}`, 'AD', String(r.ad));
      const metF = mkField(`t34-met-${r.id}`, 'Metric', String(r.metric));
      const nhF = mkField(`t34-nh-${r.id}`, 'Next-hop / Exit', r.nextHop);

      codeSel.sel.addEventListener('change', () => {
        r.code = codeSel.sel.value as SimRouteInput['code'];
        r.ad = DEFAULT_PROTOCOL_AD[r.code];
        adF.inp.value = String(r.ad);
        syncMark();
      });
      pfxF.inp.addEventListener('input', () => { r.prefixCidr = pfxF.inp.value; syncMark(); });
      adF.inp.addEventListener('input', () => { r.ad = Number(adF.inp.value); syncMark(); });
      metF.inp.addEventListener('input', () => { r.metric = Number(metF.inp.value); syncMark(); });
      nhF.inp.addEventListener('input', () => { r.nextHop = nhF.inp.value; syncMark(); });

      const r1 = el('div', 'tool-row');
      r1.append(codeSel.wrap, pfxF.wrap);
      const r2 = el('div', 'tool-row');
      r2.append(adF.wrap, metF.wrap, nhF.wrap);
      box.append(r1, r2);

      if (routes.length > 1) {
        const rm = el('button', 'btn btn-ghost tool-btn-sm', 'Remove route');
        rm.type = 'button';
        rm.addEventListener('click', () => { routes = routes.filter((x) => x.id !== r.id); renderRoutes(); syncMark(); });
        box.appendChild(rm);
      }
      rowsHost.appendChild(box);
    }
  };
  renderRoutes();

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = simulateRouteLpm(dstF.inp.value.trim(), routes);
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }

    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(el('p', res.data.winners.length ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-warn', res.data.decisionSummary));

    const tblWrap = el('div', 'tool-table-wrap');
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Code', 'Prefix', 'AD/Metric', 'Next-Hop', 'Evaluation']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const row of res.data.rows) {
      const tr = el('tr');
      if (row.isWinner) tr.style.fontWeight = '700';
      tr.append(
        el('td', undefined, row.code),
        el('td', undefined, row.normalizedCidr),
        el('td', undefined, `[${row.ad}/${row.metric}]`),
        el('td', undefined, row.nextHop),
        el('td', undefined, row.notes),
      );
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);
    statusLine.textContent = res.data.decisionSummary;
  };

  dstF.inp.addEventListener('input', syncMark);
  const addBtn = el('button', 'btn tool-btn-sm', '+ Add route');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    routes.push({ id: String(seq++), code: 'S', prefixCidr: '10.0.0.0/8', ad: 1, metric: 0, nextHop: '10.1.15.2' });
    renderRoutes();
    syncMark();
  });
  const simBtn = el('button', 'btn btn-primary', 'Simulate route lookup');
  simBtn.type = 'button';
  simBtn.addEventListener('click', compute);

  const actions = el('div', 'tool-actions');
  actions.append(addBtn, simBtn);
  inPanel.append(dstF.wrap, el('h3', undefined, 'Candidate routes'), rowsHost, actions, errBox);
  root.appendChild(grid);
  compute();
}

// ---- T35: EtherChannel Builder & Mismatch Checker --------------------------

function mountT35EtherChannel(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Switch A & B bundle settings', 'EtherChannel verdict & config');

  const grpF = mkField('t35-grp', 'Port-channel group (1-48)', '1');
  const typeSel = mkSelect('t35-type', 'Channel layer', [
    { value: 'l2', label: 'Layer 2 Switchport Bundle' },
    { value: 'l3', label: 'Layer 3 Routed EtherChannel (no switchport)' },
  ], 'l2');
  const ifF = mkField('t35-if', 'Member interface range', 'GigabitEthernet0/1 - 2');

  const modes: { value: EtherChannelMode; label: string }[] = [
    { value: 'active', label: 'LACP active' },
    { value: 'passive', label: 'LACP passive' },
    { value: 'desirable', label: 'PAgP desirable' },
    { value: 'auto', label: 'PAgP auto' },
    { value: 'on', label: 'Static on (no protocol)' },
  ];
  const speeds = [{ value: '1000', label: '1000 Mbps' }, { value: '100', label: '100 Mbps' }, { value: 'auto', label: 'auto' }];
  const duplexes = [{ value: 'full', label: 'full' }, { value: 'half', label: 'half' }, { value: 'auto', label: 'auto' }];
  const pmodes = [{ value: 'trunk', label: '802.1Q trunk' }, { value: 'access', label: 'access' }];

  const aMode = mkSelect('t35-am', 'Switch A mode', modes, 'active');
  const aSpd = mkSelect('t35-as', 'Switch A speed', speeds, '1000');
  const aDup = mkSelect('t35-ad', 'Switch A duplex', duplexes, 'full');
  const aPMode = mkSelect('t35-ap', 'Switch A port mode', pmodes, 'trunk');
  const aVlan = mkField('t35-av', 'Switch A Native/Access VLAN', '999');
  const aAllow = mkField('t35-aa', 'Switch A Allowed VLANs', '10,20,99');

  const bMode = mkSelect('t35-bm', 'Switch B mode', modes, 'passive');
  const bSpd = mkSelect('t35-bs', 'Switch B speed', speeds, '1000');
  const bDup = mkSelect('t35-bd', 'Switch B duplex', duplexes, 'full');
  const bPMode = mkSelect('t35-bp', 'Switch B port mode', pmodes, 'trunk');
  const bVlan = mkField('t35-bv', 'Switch B Native/Access VLAN', '999');
  const bAllow = mkField('t35-ba', 'Switch B Allowed VLANs', '10,20,99');

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = evaluateEtherChannelConfig({
      groupNumber: Number(grpF.inp.value.trim()),
      channelType: typeSel.sel.value as 'l2' | 'l3',
      interfaces: ifF.inp.value.trim(),
      switchA: {
        mode: aMode.sel.value as EtherChannelMode,
        speed: aSpd.sel.value as '100' | '1000' | 'auto',
        duplex: aDup.sel.value as 'full' | 'half' | 'auto',
        portMode: aPMode.sel.value as 'trunk' | 'access',
        vlanOrNative: Number(aVlan.inp.value.trim()) || 1,
        allowedVlans: aAllow.inp.value.trim(),
      },
      switchB: {
        mode: bMode.sel.value as EtherChannelMode,
        speed: bSpd.sel.value as '100' | '1000' | 'auto',
        duplex: bDup.sel.value as 'full' | 'half' | 'auto',
        portMode: bPMode.sel.value as 'trunk' | 'access',
        vlanOrNative: Number(bVlan.inp.value.trim()) || 1,
        allowedVlans: bAllow.inp.value.trim(),
      },
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    const cls = res.data.verdict === 'bundled' ? 'tool-banner tool-banner-ok' : 'tool-banner tool-banner-err';
    renderCliBlock(outBody, statusLine, res.data, undefined, cls, res.data.verdictTitle);
  };

  for (const w of [grpF.inp, typeSel.sel, ifF.inp, aMode.sel, aSpd.sel, aDup.sel, aPMode.sel, aVlan.inp, aAllow.inp, bMode.sel, bSpd.sel, bDup.sel, bPMode.sel, bVlan.inp, bAllow.inp]) {
    w.addEventListener('input', () => markStale(outPanel, statusLine));
  }

  const checkBtn = el('button', 'btn btn-primary', 'Check compatibility & generate CLI');
  checkBtn.type = 'button';
  checkBtn.addEventListener('click', compute);

  const topRow = el('div', 'tool-row');
  topRow.append(grpF.wrap, typeSel.wrap);
  const aRow1 = el('div', 'tool-row'); aRow1.append(aMode.wrap, aPMode.wrap);
  const aRow2 = el('div', 'tool-row'); aRow2.append(aSpd.wrap, aDup.wrap);
  const aRow3 = el('div', 'tool-row'); aRow3.append(aVlan.wrap, aAllow.wrap);
  const bRow1 = el('div', 'tool-row'); bRow1.append(bMode.wrap, bPMode.wrap);
  const bRow2 = el('div', 'tool-row'); bRow2.append(bSpd.wrap, bDup.wrap);
  const bRow3 = el('div', 'tool-row'); bRow3.append(bVlan.wrap, bAllow.wrap);

  inPanel.append(
    topRow, ifF.wrap,
    el('h3', undefined, 'Switch A settings'), aRow1, aRow2, aRow3,
    el('h3', undefined, 'Switch B settings'), bRow1, bRow2, bRow3,
    checkBtn, errBox,
  );
  root.appendChild(grid);
  compute();
}

// ---- T36: HSRP / VRRP Election & Config Generator ---------------------------

function mountT36Fhrp(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Gateway redundancy inputs', 'FHRP election & IOS configs');

  const protoSel = mkSelect('t36-proto', 'FHRP Protocol', [
    { value: 'hsrpv2', label: 'Cisco HSRPv2' },
    { value: 'hsrpv1', label: 'Cisco HSRPv1' },
    { value: 'vrrp', label: 'VRRP (RFC 5798)' },
  ], 'hsrpv2');
  const ifF = mkField('t36-if', 'LAN interface / SVI', 'GigabitEthernet0/0');
  const grpF = mkField('t36-grp', 'Group ID', '10');
  const cidrF = mkField('t36-cidr', 'LAN subnet CIDR', '192.168.10.0/24');
  const vipF = mkField('t36-vip', 'Virtual gateway IP (VIP)', '192.168.10.1');
  const aIpF = mkField('t36-aip', 'Router-A real IP', '192.168.10.2');
  const aPriF = mkField('t36-apri', 'Router-A priority (0-255)', '150');
  const aPreCb = mkCheckbox('t36-apre', 'Router-A Preempt enabled', true);
  const bIpF = mkField('t36-bip', 'Router-B real IP', '192.168.10.3');
  const bPriF = mkField('t36-bpri', 'Router-B priority (0-255)', '100');
  const bPreCb = mkCheckbox('t36-bpre', 'Router-B Preempt enabled', false);
  const trkIfF = mkField('t36-trk', 'Optional Router-A WAN track interface', 'GigabitEthernet0/1', 'e.g. GigabitEthernet0/1');
  const trkDecF = mkField('t36-dec', 'Track decrement', '60');

  const errBox = el('p', 'tool-banner tool-banner-err');
  errBox.hidden = true;

  const compute = () => {
    clearStale(outPanel);
    errBox.hidden = true;
    const res = generateFhrpConfig({
      protocol: protoSel.sel.value as 'hsrpv2' | 'hsrpv1' | 'vrrp',
      interfaceName: ifF.inp.value.trim(),
      groupId: Number(grpF.inp.value.trim() || NaN),
      subnetCidr: cidrF.inp.value.trim(),
      virtualIp: vipF.inp.value.trim(),
      routerAIp: aIpF.inp.value.trim(),
      routerAPriority: Number(aPriF.inp.value.trim() || NaN),
      routerAPreempt: aPreCb.cb.checked,
      routerBIp: bIpF.inp.value.trim(),
      routerBPriority: Number(bPriF.inp.value.trim() || NaN),
      routerBPreempt: bPreCb.cb.checked,
      trackWanInterface: trkIfF.inp.value.trim(),
      trackDecrement: Number(trkDecF.inp.value.trim()),
    });
    if (!res.ok) {
      errBox.textContent = res.message;
      errBox.hidden = false;
      clearEl(outBody);
      statusLine.textContent = res.message;
      return;
    }
    renderCliBlock(outBody, statusLine, res.data, [
      { label: 'Active / Master', value: res.data.initialWinner },
      { label: 'Virtual MAC', value: res.data.virtualMac },
      { label: 'Election reason', value: res.data.initialReason },
      { label: 'Failover note', value: res.data.failoverBehavior },
    ]);
  };

  for (const w of [protoSel.sel, ifF.inp, grpF.inp, cidrF.inp, vipF.inp, aIpF.inp, aPriF.inp, bIpF.inp, bPriF.inp, trkIfF.inp, trkDecF.inp]) {
    w.addEventListener('input', () => markStale(outPanel, statusLine));
  }
  for (const c of [aPreCb.cb, bPreCb.cb]) {
    c.addEventListener('change', () => markStale(outPanel, statusLine));
  }

  const genBtn = el('button', 'btn btn-primary', 'Compute election & generate CLI');
  genBtn.type = 'button';
  genBtn.addEventListener('click', compute);

  const r1 = el('div', 'tool-row'); r1.append(protoSel.wrap, grpF.wrap);
  const r2 = el('div', 'tool-row'); r2.append(ifF.wrap, cidrF.wrap);
  const rA = el('div', 'tool-row'); rA.append(aIpF.wrap, aPriF.wrap);
  const rB = el('div', 'tool-row'); rB.append(bIpF.wrap, bPriF.wrap);
  const rT = el('div', 'tool-row'); rT.append(trkIfF.wrap, trkDecF.wrap);

  inPanel.append(r1, r2, vipF.wrap, rA, aPreCb.label, rB, bPreCb.label, rT, genBtn, errBox);
  root.appendChild(grid);
  compute();
}
