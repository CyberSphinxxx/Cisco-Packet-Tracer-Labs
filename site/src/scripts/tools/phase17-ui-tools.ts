import {
  simulateStpTopology,
  type StpCostStandard,
  type StpLinkInput,
  type StpNodeInput,
} from '../../lib/tools/stp-simulator';
import { lintIosConfig } from '../../lib/tools/ios-linter';
import {
  createRootSubnetNode,
  flattenSubnetTree,
  joinSubnetParent,
  setSubnetNodeLabel,
  splitSubnetNode,
  type SubnetTreeNode,
} from '../../lib/tools/subnet-tree';
import { clearEl, copyTextWithFeedback, el, renderKvGrid } from './ui-helpers';
import { attachShareButton, readShareParam } from './share-preset';

export function mountPhase17Tool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'stp-topology-simulator':
      mountT49StpSimulator(root);
      return;
    case 'ios-config-fault-linter':
      mountT50IosLinter(root);
      return;
    case 'visual-subnet-tree-splitter':
      mountT51SubnetTree(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Tool "${slug}" controller not found.`));
  }
}

// ---- T49: STP / RSTP Multi-Switch Topology Simulator -----------------------
function mountT49StpSimulator(root: HTMLElement): void {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.setAttribute('aria-label', 'Switch topology inputs');
  inPanel.appendChild(el('h2', undefined, 'Switch priorities & links'));

  const outPanel = el('section', 'tool-panel');
  outPanel.setAttribute('aria-label', 'STP election results');
  const outHead = el('div', 'tool-results-head');
  outHead.appendChild(el('h2', undefined, 'STP roles & path costs'));
  const outActions = el('div', 'tool-actions');
  outHead.appendChild(outActions);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const outBody = el('div');
  outPanel.append(outHead, statusLine, outBody);
  grid.append(inPanel, outPanel);
  root.appendChild(grid);

  const initialNodes: StpNodeInput[] = [
    { id: 'SW1', name: 'SW1-Core', priority: 24576, mac: '0001.4210.1A01' },
    { id: 'SW2', name: 'SW2-Dist', priority: 32768, mac: '0001.4210.2B02' },
    { id: 'SW3', name: 'SW3-Access', priority: 32768, mac: '0001.4210.0A03' },
  ];
  const initialLinks: StpLinkInput[] = [
    { id: 'L1', a: 'SW1', aPort: 'Gi0/1', b: 'SW2', bPort: 'Gi0/1', bandwidthMbps: 1000 },
    { id: 'L2', a: 'SW1', aPort: 'Gi0/2', b: 'SW3', bPort: 'Gi0/1', bandwidthMbps: 1000 },
    { id: 'L3', a: 'SW2', aPort: 'Fa0/24', b: 'SW3', bPort: 'Fa0/24', bandwidthMbps: 100 },
  ];

  let nodes: StpNodeInput[] = initialNodes.map((n) => ({ ...n }));
  let links: StpLinkInput[] = initialLinks.map((l) => ({ ...l }));
  let vlanId = Number(readShareParam('vlan') ?? '10') || 10;
  let standard: StpCostStandard = readShareParam('std') === 'long' ? 'long' : 'short';

  const topControls = el('div', 'tool-field-row');
  const vlanWrap = el('div', 'tool-field');
  const vlanLbl = el('label', undefined, 'VLAN ID (1–4094)');
  vlanLbl.htmlFor = 't49-vlan';
  const vlanInp = el('input', 'tool-input tool-input-mono');
  vlanInp.id = 't49-vlan';
  vlanInp.type = 'number';
  vlanInp.min = '1';
  vlanInp.max = '4094';
  vlanInp.value = String(vlanId);
  vlanWrap.append(vlanLbl, vlanInp);

  const stdWrap = el('div', 'tool-field');
  const stdLbl = el('label', undefined, 'Path cost standard');
  stdLbl.htmlFor = 't49-std';
  const stdSel = el('select');
  stdSel.id = 't49-std';
  for (const [val, txt] of [
    ['short', 'IEEE 802.1D Short (1G=4, 100M=19)'],
    ['long', 'IEEE 802.1t Long (1G=20000, 100M=200000)'],
  ] as const) {
    const o = el('option', undefined, txt);
    o.value = val;
    stdSel.appendChild(o);
  }
  stdSel.value = standard;
  stdWrap.append(stdLbl, stdSel);
  topControls.append(vlanWrap, stdWrap);

  const nodesWrap = el('div', 'tool-rows');
  const linksWrap = el('div', 'tool-rows');

  const renderInputs = () => {
    clearEl(nodesWrap);
    nodes.forEach((n, idx) => {
      const card = el('div', 'tool-row-card');
      const rGrid = el('div', 'tool-row-grid');

      const priField = el('div', 'tool-field');
      const pLbl = el('label', undefined, `${n.name} Priority`);
      pLbl.htmlFor = `t49-pri-${idx}`;
      const pSel = el('select');
      pSel.id = `t49-pri-${idx}`;
      for (let p = 0; p <= 61440; p += 4096) {
        const opt = el('option', undefined, `${p}${p === 32768 ? ' (default)' : ''}`);
        opt.value = String(p);
        pSel.appendChild(opt);
      }
      pSel.value = String(n.priority);
      pSel.addEventListener('change', () => {
        n.priority = Number(pSel.value);
        renderResult();
      });
      priField.append(pLbl, pSel);

      const macField = el('div', 'tool-field');
      const mLbl = el('label', undefined, `${n.name} Bridge MAC`);
      mLbl.htmlFor = `t49-mac-${idx}`;
      const mInp = el('input', 'tool-input tool-input-mono');
      mInp.id = `t49-mac-${idx}`;
      mInp.value = n.mac;
      mInp.addEventListener('input', () => {
        n.mac = mInp.value;
        renderResult();
      });
      macField.append(mLbl, mInp);
      rGrid.append(priField, macField);
      card.appendChild(rGrid);
      nodesWrap.appendChild(card);
    });

    clearEl(linksWrap);
    links.forEach((l, idx) => {
      const card = el('div', 'tool-row-card');
      const field = el('div', 'tool-field');
      const lbl = el('label', undefined, `${l.a} (${l.aPort}) ↔ ${l.b} (${l.bPort}) speed`);
      lbl.htmlFor = `t49-lnk-${idx}`;
      const sel = el('select');
      sel.id = `t49-lnk-${idx}`;
      for (const [bw, txt] of [
        [10000, '10 Gbps Ethernet'],
        [1000, '1 Gbps Ethernet'],
        [100, '100 Mbps FastEthernet'],
        [10, '10 Mbps Ethernet'],
      ] as const) {
        const o = el('option', undefined, txt);
        o.value = String(bw);
        sel.appendChild(o);
      }
      sel.value = String(l.bandwidthMbps);
      sel.addEventListener('change', () => {
        l.bandwidthMbps = Number(sel.value);
        renderResult();
      });
      field.append(lbl, sel);
      card.appendChild(field);
      linksWrap.appendChild(card);
    });
  };

  const presetRow = el('div', 'tool-actions');
  const macTieBtn = el('button', 'btn tool-btn-sm', 'MAC tie-break preset');
  macTieBtn.type = 'button';
  macTieBtn.addEventListener('click', () => {
    nodes.forEach((n) => (n.priority = 32768));
    renderInputs();
    renderResult();
  });
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', () => {
    nodes = initialNodes.map((n) => ({ ...n }));
    links = initialLinks.map((l) => ({ ...l }));
    vlanInp.value = '10';
    stdSel.value = 'short';
    renderInputs();
    renderResult();
  });
  presetRow.append(macTieBtn, resetBtn);

  inPanel.append(topControls, nodesWrap, linksWrap, presetRow);

  const renderResult = () => {
    vlanId = Math.max(1, Math.min(4094, Number(vlanInp.value) || 1));
    standard = stdSel.value === 'long' ? 'long' : 'short';
    const res = simulateStpTopology(nodes, links, vlanId, standard);
    clearEl(outBody);
    if (!res.ok) {
      statusLine.textContent = res.message;
      return;
    }
    const d = res.data;
    statusLine.textContent = `Root Bridge for VLAN ${d.vlanId}: ${d.rootName} (BID ${d.rootBid}).`;

    const kv = renderKvGrid([
      { label: 'Elected Root Bridge', value: d.rootName },
      { label: 'Root Bridge ID', value: d.rootBid },
      { label: 'VLAN Extended ID', value: String(d.vlanId) },
      { label: 'Cost Method', value: d.standard === 'short' ? 'IEEE 802.1D Short' : 'IEEE 802.1t Long' },
    ]);
    outBody.appendChild(kv);

    const wrap = el('div', 'tool-table-wrap');
    wrap.style.marginTop = 'var(--sp-3)';
    const table = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Switch', 'Port', 'Peer', 'Cost', 'Role', 'State', 'Reason']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const p of d.portOutcomes) {
      const tr = el('tr');
      const sw = nodes.find((x) => x.id === p.nodeId)?.name ?? p.nodeId;
      const peer = nodes.find((x) => x.id === p.peerId)?.name ?? p.peerId;
      for (const cell of [sw, p.port, peer, String(p.linkCost), p.role, p.state, p.reason]) {
        tr.appendChild(el('td', undefined, cell));
      }
      tbody.appendChild(tr);
    }
    table.append(thead, tbody);
    wrap.appendChild(table);
    outBody.appendChild(wrap);
  };

  attachShareButton(
    outActions,
    () => ({
      vlan: String(vlanId),
      std: standard,
    }),
    statusLine,
  );

  vlanInp.addEventListener('input', renderResult);
  stdSel.addEventListener('change', renderResult);
  renderInputs();
  renderResult();
}

// ---- T50: Cisco IOS Running-Config Fault Linter ----------------------------
const LINTER_SAMPLE_BROKEN = `hostname Edge-R1
enable password cisco
!
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 ipv6 address 2001:db8:10::1/64
 shutdown
!
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
!
ip dhcp pool LAN10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
!
ip nat inside source list 1 interface GigabitEthernet0/1 overload
access-list 1 permit 192.168.10.0 255.255.255.0
!
router ospf 1
 passive-interface default
 network 203.0.113.0 255.255.255.252 area 0
!
line vty 0 4
 transport input telnet`;

function mountT50IosLinter(root: HTMLElement): void {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.setAttribute('aria-label', 'Running config input');
  inPanel.appendChild(el('h2', undefined, 'Cisco IOS config snippet'));

  const outPanel = el('section', 'tool-panel');
  outPanel.setAttribute('aria-label', 'Lint findings');
  const outHead = el('div', 'tool-results-head');
  outHead.appendChild(el('h2', undefined, 'Detected config faults'));
  const outActions = el('div', 'tool-actions');
  outHead.appendChild(outActions);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const outBody = el('div');
  outPanel.append(outHead, statusLine, outBody);
  grid.append(inPanel, outPanel);
  root.appendChild(grid);

  const field = el('div', 'tool-field');
  const lbl = el('label', undefined, 'Paste Cisco IOS running-config');
  lbl.htmlFor = 't50-cfg';
  const ta = el('textarea', 'tool-textarea tool-input-mono');
  ta.id = 't50-cfg';
  ta.rows = 16;
  ta.spellcheck = false;
  ta.value = readShareParam('cfg', 800) ?? LINTER_SAMPLE_BROKEN;
  field.append(lbl, ta);

  const actions = el('div', 'tool-actions');
  const checkBtn = el('button', 'btn btn-primary', 'Analyze config');
  checkBtn.type = 'button';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Load faulty sample');
  resetBtn.type = 'button';
  const clearBtn = el('button', 'btn tool-btn-sm', 'Clear');
  clearBtn.type = 'button';
  actions.append(checkBtn, resetBtn, clearBtn);
  inPanel.append(field, actions);

  let fixSummaryText = '';
  const copyFixesBtn = el('button', 'btn tool-btn-sm', 'Copy fixes');
  copyFixesBtn.type = 'button';
  copyFixesBtn.addEventListener('click', () => {
    void copyTextWithFeedback(fixSummaryText, copyFixesBtn, statusLine);
  });
  outActions.appendChild(copyFixesBtn);
  attachShareButton(outActions, () => ({ cfg: ta.value.slice(0, 180) }), statusLine);

  const runLint = () => {
    clearEl(outBody);
    const res = lintIosConfig(ta.value);
    if (!res.ok) {
      statusLine.textContent = res.message;
      copyFixesBtn.disabled = true;
      fixSummaryText = '';
      return;
    }
    const d = res.data;
    statusLine.textContent = `${d.hostname}: ${d.errorCount} errors, ${d.warningCount} warnings, ${d.infoCount} notices.`;
    fixSummaryText = d.findings.map((f) => `! ${f.title}\n${f.fixCli}`).join('\n!\n');
    copyFixesBtn.disabled = d.findings.length === 0;

    outBody.appendChild(
      renderKvGrid([
        { label: 'Hostname', value: d.hostname },
        { label: 'Errors', value: String(d.errorCount) },
        { label: 'Warnings', value: String(d.warningCount) },
        { label: 'Best-practice notices', value: String(d.infoCount) },
      ]),
    );

    if (d.findings.length === 0) {
      const okBox = el('p', 'tool-banner');
      okBox.style.marginTop = 'var(--sp-3)';
      okBox.textContent = 'No common Packet Tracer or CCNA faults detected in this snippet.';
      outBody.appendChild(okBox);
      return;
    }

    const list = el('div', 'tool-rows');
    list.style.marginTop = 'var(--sp-3)';
    for (const f of d.findings) {
      const card = el('div', 'tool-row-card');
      const head = el('div', 'tool-actions');
      const badgeCls = f.severity === 'error' ? 'tag tag-orange' : f.severity === 'warning' ? 'tag tag-blue' : 'tag';
      head.appendChild(el('span', badgeCls, f.severity.toUpperCase()));
      if (f.line != null) head.appendChild(el('span', 'tag', `Line ${f.line}`));
      const title = el('strong', undefined, f.title);
      title.style.display = 'block';
      title.style.marginTop = 'var(--sp-2)';
      const desc = el('p', 'tool-help', f.explanation);
      desc.style.marginTop = 'var(--sp-1)';
      const pre = el('pre', 'tool-code');
      pre.style.marginTop = 'var(--sp-2)';
      pre.textContent = f.fixCli;
      card.append(head, title, desc, pre);
      list.appendChild(card);
    }
    outBody.appendChild(list);
  };

  checkBtn.addEventListener('click', runLint);
  ta.addEventListener('input', runLint);
  resetBtn.addEventListener('click', () => {
    ta.value = LINTER_SAMPLE_BROKEN;
    runLint();
  });
  clearBtn.addEventListener('click', () => {
    ta.value = '';
    runLint();
  });
  runLint();
}

// ---- T51: Visual Subnet Split / Join Tree Splitter --------------------------
function mountT51SubnetTree(root: HTMLElement): void {
  const grid = el('div', 'tool-grid');
  const inPanel = el('section', 'tool-panel');
  inPanel.setAttribute('aria-label', 'Parent CIDR input');
  inPanel.appendChild(el('h2', undefined, 'Parent network block'));

  const outPanel = el('section', 'tool-panel');
  outPanel.setAttribute('aria-label', 'Allocated subnet tree');
  const outHead = el('div', 'tool-results-head');
  outHead.appendChild(el('h2', undefined, 'Binary split/join plan'));
  const outActions = el('div', 'tool-actions');
  outHead.appendChild(outActions);

  const statusLine = el('p', 'tool-status-line');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  const outBody = el('div');
  outPanel.append(outHead, statusLine, outBody);
  grid.append(inPanel, outPanel);
  root.appendChild(grid);

  const cidrField = el('div', 'tool-field');
  const cLbl = el('label', undefined, 'Root IPv4 CIDR');
  cLbl.htmlFor = 't51-cidr';
  const cInp = el('input', 'tool-input tool-input-mono');
  cInp.id = 't51-cidr';
  cInp.value = readShareParam('net') ?? '192.168.10.0/24';
  cidrField.append(cLbl, cInp);

  const actions = el('div', 'tool-actions');
  const applyBtn = el('button', 'btn btn-primary', 'Initialize block');
  applyBtn.type = 'button';
  const exampleBtn = el('button', 'btn tool-btn-sm', 'Sample campus split');
  exampleBtn.type = 'button';
  actions.append(applyBtn, exampleBtn);
  inPanel.append(cidrField, actions);

  let markdownTable = '';
  const copyMdBtn = el('button', 'btn tool-btn-sm', 'Copy Markdown');
  copyMdBtn.type = 'button';
  copyMdBtn.addEventListener('click', () => {
    void copyTextWithFeedback(markdownTable, copyMdBtn, statusLine);
  });
  outActions.appendChild(copyMdBtn);
  attachShareButton(outActions, () => ({ net: cInp.value }), statusLine);

  const init = createRootSubnetNode(cInp.value);
  const fallback = createRootSubnetNode('192.168.10.0/24');
  let tree: SubnetTreeNode = init.ok ? init.node : (fallback.ok ? fallback.node : { id: 'root', networkInt: 0, prefix: 24, label: 'Root Pool' });
  tree = splitSubnetNode(tree, 'root');
  tree = splitSubnetNode(tree, 'root.1');

  const renderTree = () => {
    clearEl(outBody);
    const leaves = flattenSubnetTree(tree);
    statusLine.textContent = `${leaves.length} non-overlapping subnets active across ${cInp.value}.`;
    markdownTable =
      '| Label | CIDR | Usable Range | Broadcast | Hosts | Mask |\n| --- | --- | --- | --- | --- | --- |\n' +
      leaves
        .map((l) => `| ${l.label} | ${l.cidr} | ${l.firstUsable} – ${l.lastUsable} | ${l.broadcast ?? 'N/A'} | ${l.usableHosts} | ${l.mask} |`)
        .join('\n');

    const wrap = el('div', 'tool-table-wrap');
    const table = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Label', 'CIDR', 'Usable range', 'Hosts', 'Actions']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');

    for (const leaf of leaves) {
      const tr = el('tr');
      const lblCell = el('td');
      const lblInp = el('input', 'tool-input');
      lblInp.value = leaf.label;
      lblInp.ariaLabel = `Label for ${leaf.cidr}`;
      lblInp.style.minWidth = '8rem';
      lblInp.addEventListener('input', () => {
        tree = setSubnetNodeLabel(tree, leaf.id, lblInp.value);
      });
      lblCell.appendChild(lblInp);

      const actCell = el('td');
      const actGroup = el('div', 'tool-actions');
      if (leaf.canSplit) {
        const splitBtn = el('button', 'btn tool-btn-sm', 'Split');
        splitBtn.type = 'button';
        splitBtn.addEventListener('click', () => {
          tree = splitSubnetNode(tree, leaf.id);
          renderTree();
        });
        actGroup.appendChild(splitBtn);
      }
      if (leaf.canJoin && leaf.parentId) {
        const joinBtn = el('button', 'btn tool-btn-sm', 'Join');
        joinBtn.type = 'button';
        const pid = leaf.parentId;
        joinBtn.addEventListener('click', () => {
          tree = joinSubnetParent(tree, pid);
          renderTree();
        });
        actGroup.appendChild(joinBtn);
      }
      actCell.appendChild(actGroup);

      tr.append(
        lblCell,
        el('td', undefined, leaf.cidr),
        el('td', undefined, `${leaf.firstUsable} – ${leaf.lastUsable}`),
        el('td', undefined, String(leaf.usableHosts)),
        actCell,
      );
      tbody.appendChild(tr);
    }

    table.append(thead, tbody);
    wrap.appendChild(table);
    outBody.appendChild(wrap);
  };

  applyBtn.addEventListener('click', () => {
    const res = createRootSubnetNode(cInp.value);
    if (!res.ok) {
      statusLine.textContent = res.message;
      return;
    }
    tree = res.node;
    renderTree();
  });

  exampleBtn.addEventListener('click', () => {
    const res = createRootSubnetNode('10.20.0.0/22');
    if (res.ok) {
      cInp.value = '10.20.0.0/22';
      tree = splitSubnetNode(splitSubnetNode(res.node, 'root'), 'root.0');
      renderTree();
    }
  });

  renderTree();
}
