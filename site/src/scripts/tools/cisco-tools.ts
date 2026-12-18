import {
  calculateOspfCost,
  calculateStpRoot,
  generateCiscoAcl,
  generateDhcpConfig,
  generateRouterOnAStick,
  generateStaticRoute,
  generateVlanConfig,
  type AclRuleInput,
  type BandwidthUnit,
  type CiscoConfigOutput,
  type DhcpExclusionInput,
  type OspfHopInput,
  type RoasSubifInput,
  type StpSwitchInput,
  type AccessPortInput,
  type TrunkPortInput,
  type VlanDefInput,
} from '../../lib/tools/cisco';
import {
  clearEl,
  clearStale,
  copyTextWithFeedback,
  el,
  markStale,
  renderKvGrid,
} from './ui-helpers';
import { attachShareButton, readShareParam } from './share-preset';

export function mountCiscoTool(root: HTMLElement, slug: string): void {
  switch (slug) {
    case 'cisco-acl-generator':
      mountT15Acl(root);
      return;
    case 'vlan-configuration-generator':
      mountT16Vlan(root);
      return;
    case 'dhcp-configuration-generator':
      mountT17Dhcp(root);
      return;
    case 'static-route-generator':
      mountT18StaticRoute(root);
      return;
    case 'ospf-cost-calculator':
      mountT19OspfCost(root);
      return;
    case 'stp-root-bridge-calculator':
      mountT20StpRoot(root);
      return;
    case 'router-on-a-stick-generator':
      mountT21Roas(root);
      return;
    default:
      root.appendChild(el('p', 'tool-banner', `Cisco tool "${slug}" not found.`));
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

function renderCiscoOutput(outBody: HTMLElement, statusLine: HTMLElement, out: CiscoConfigOutput): void {
  clearEl(outBody);
  const wrap = el('div', 'tool-reveal');

  for (const w of out.warnings) {
    wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));
  }
  wrap.appendChild(el('p', 'tool-banner', `Topology / Assumptions: ${out.assumptions}`));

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

function mkInputField(id: string, label: string, value: string, placeholder = '', mono = true) {
  const wrap = el('div', 'tool-field');
  const l = el('label', undefined, label);
  l.htmlFor = id;
  const inp = el('input', mono ? 'tool-input tool-input-mono' : 'tool-input');
  inp.id = id;
  inp.value = value;
  inp.placeholder = placeholder;
  inp.autocomplete = 'off';
  inp.spellcheck = false;
  wrap.append(l, inp);
  return { wrap, inp };
}

// ---- T15: Cisco ACL Generator ----------------------------------------------
function mountT15Acl(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('ACL definition', 'Generated IOS ACL');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const topRow = el('div', 'tool-field-row');
  const nameF = mkInputField('t15-name', 'ACL name', readShareParam('name') ?? 'WEB_FILTER', 'WEB_FILTER');
  const typeF = el('div', 'tool-field');
  const typeL = el('label', undefined, 'ACL type');
  typeL.htmlFor = 't15-type';
  const typeSel = el('select');
  typeSel.id = 't15-type';
  const oExt = el('option', undefined, 'Extended IPv4');
  oExt.value = 'extended';
  const oStd = el('option', undefined, 'Standard IPv4 (source only)');
  oStd.value = 'standard';
  typeSel.append(oExt, oStd);
  if (readShareParam('type') === 'standard') typeSel.value = 'standard';
  typeF.append(typeL, typeSel);
  topRow.append(nameF.wrap, typeF);

  let nextId = 1;
  let rules: AclRuleInput[] = [
    {
      id: `acl${nextId++}`,
      action: 'permit',
      protocol: 'tcp',
      source: { mode: 'wildcard', address: '192.168.10.0', wildcard: '0.0.0.255' },
      destination: { mode: 'host', address: '10.0.50.10' },
      dstPort: '443',
    },
    {
      id: `acl${nextId++}`,
      action: 'deny',
      protocol: 'ip',
      source: { mode: 'any' },
      destination: { mode: 'any' },
      dstPort: '',
    },
  ];

  const rulesWrap = el('div', 'tool-rows');
  const renderRules = () => {
    clearEl(rulesWrap);
    const isStd = typeSel.value === 'standard';
    rules.forEach((r, idx) => {
      const card = el('div', 'tool-row-card');
      const g = el('div', 'tool-row-grid');

      const actSel = el('select');
      actSel.ariaLabel = `Rule ${idx + 1} action`;
      for (const a of ['permit', 'deny'] as const) {
        const o = el('option', undefined, a);
        o.value = a;
        actSel.appendChild(o);
      }
      actSel.value = r.action;
      actSel.addEventListener('change', () => {
        r.action = actSel.value as 'permit' | 'deny';
        markStale(outPanel, statusLine);
      });

      const protoSel = el('select');
      protoSel.ariaLabel = `Rule ${idx + 1} protocol`;
      for (const p of ['ip', 'tcp', 'udp', 'icmp'] as const) {
        const o = el('option', undefined, p);
        o.value = p;
        protoSel.appendChild(o);
      }
      protoSel.value = r.protocol;
      protoSel.hidden = isStd;
      protoSel.addEventListener('change', () => {
        r.protocol = protoSel.value as AclRuleInput['protocol'];
        markStale(outPanel, statusLine);
      });

      const srcMode = el('select');
      srcMode.ariaLabel = `Rule ${idx + 1} source type`;
      for (const [v, l] of [['any', 'src: any'], ['host', 'src: host'], ['wildcard', 'src: addr+wc']] as const) {
        const o = el('option', undefined, l);
        o.value = v;
        srcMode.appendChild(o);
      }
      srcMode.value = r.source.mode;

      const srcAddr = el('input', 'tool-input tool-input-mono');
      srcAddr.ariaLabel = `Rule ${idx + 1} source IP`;
      srcAddr.placeholder = '192.168.10.0';
      srcAddr.value = r.source.address ?? '';
      srcAddr.hidden = r.source.mode === 'any';

      const srcWc = el('input', 'tool-input tool-input-mono');
      srcWc.ariaLabel = `Rule ${idx + 1} source wildcard`;
      srcWc.placeholder = '0.0.0.255';
      srcWc.value = r.source.wildcard ?? '';
      srcWc.hidden = r.source.mode !== 'wildcard';

      srcMode.addEventListener('change', () => {
        r.source.mode = srcMode.value as 'any' | 'host' | 'wildcard';
        srcAddr.hidden = r.source.mode === 'any';
        srcWc.hidden = r.source.mode !== 'wildcard';
        markStale(outPanel, statusLine);
      });
      srcAddr.addEventListener('input', () => {
        r.source.address = srcAddr.value;
        markStale(outPanel, statusLine);
      });
      srcWc.addEventListener('input', () => {
        r.source.wildcard = srcWc.value;
        markStale(outPanel, statusLine);
      });

      g.append(actSel, protoSel, srcMode, srcAddr, srcWc);

      if (!isStd) {
        const dst = r.destination ?? { mode: 'any' };
        r.destination = dst;
        const dstMode = el('select');
        dstMode.ariaLabel = `Rule ${idx + 1} destination type`;
        for (const [v, l] of [['any', 'dst: any'], ['host', 'dst: host'], ['wildcard', 'dst: addr+wc']] as const) {
          const o = el('option', undefined, l);
          o.value = v;
          dstMode.appendChild(o);
        }
        dstMode.value = dst.mode;

        const dstAddr = el('input', 'tool-input tool-input-mono');
        dstAddr.ariaLabel = `Rule ${idx + 1} destination IP`;
        dstAddr.placeholder = '10.0.50.10';
        dstAddr.value = dst.address ?? '';
        dstAddr.hidden = dst.mode === 'any';

        const dstWc = el('input', 'tool-input tool-input-mono');
        dstWc.ariaLabel = `Rule ${idx + 1} destination wildcard`;
        dstWc.placeholder = '0.0.0.255';
        dstWc.value = dst.wildcard ?? '';
        dstWc.hidden = dst.mode !== 'wildcard';

        dstMode.addEventListener('change', () => {
          dst.mode = dstMode.value as 'any' | 'host' | 'wildcard';
          dstAddr.hidden = dst.mode === 'any';
          dstWc.hidden = dst.mode !== 'wildcard';
          markStale(outPanel, statusLine);
        });
        dstAddr.addEventListener('input', () => {
          dst.address = dstAddr.value;
          markStale(outPanel, statusLine);
        });
        dstWc.addEventListener('input', () => {
          dst.wildcard = dstWc.value;
          markStale(outPanel, statusLine);
        });

        const portInp = el('input', 'tool-input tool-input-mono');
        portInp.ariaLabel = `Rule ${idx + 1} destination port`;
        portInp.placeholder = 'Port (TCP/UDP)';
        portInp.value = r.dstPort ?? '';
        portInp.addEventListener('input', () => {
          r.dstPort = portInp.value;
          markStale(outPanel, statusLine);
        });

        g.append(dstMode, dstAddr, dstWc, portInp);
      }

      const rmBtn = el('button', 'btn tool-btn-sm', 'Remove');
      rmBtn.type = 'button';
      rmBtn.disabled = rules.length <= 1;
      rmBtn.addEventListener('click', () => {
        rules = rules.filter((x) => x.id !== r.id);
        renderRules();
        markStale(outPanel, statusLine);
      });
      g.appendChild(rmBtn);
      card.appendChild(g);
      rulesWrap.appendChild(card);
    });
  };

  typeSel.addEventListener('change', () => {
    renderRules();
    markStale(outPanel, statusLine);
  });

  const addBtn = el('button', 'btn tool-btn-sm', '+ Add rule');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    rules.push({
      id: `acl${nextId++}`,
      action: 'permit',
      protocol: 'ip',
      source: { mode: 'any' },
      destination: { mode: 'any' },
    });
    renderRules();
  });

  const appRow = el('div', 'tool-field-row');
  const ifF = mkInputField('t15-if', 'Optional interface to apply', 'GigabitEthernet0/0', 'GigabitEthernet0/0');
  const dirF = el('div', 'tool-field');
  const dirL = el('label', undefined, 'Direction');
  dirL.htmlFor = 't15-dir';
  const dirSel = el('select');
  dirSel.id = 't15-dir';
  for (const d of ['in', 'out'] as const) {
    const o = el('option', undefined, d);
    o.value = d;
    dirSel.appendChild(o);
  }
  dirF.append(dirL, dirSel);
  appRow.append(ifF.wrap, dirF);

  const actions = el('div', 'tool-actions');
  const genBtn = el('button', 'btn btn-primary', 'Generate ACL');
  genBtn.type = 'submit';
  const resetBtn = el('button', 'btn tool-btn-sm', 'Reset');
  resetBtn.type = 'button';
  actions.append(genBtn, resetBtn);
  attachShareButton(actions, () => ({ name: nameF.inp.value, type: typeSel.value }), statusLine);

  form.append(topRow, rulesWrap, addBtn, appRow, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderRules();

  const run = () => {
    clearStale(outPanel);
    const res = generateCiscoAcl({
      name: nameF.inp.value,
      type: typeSel.value as 'standard' | 'extended',
      rules,
      applyInterface: ifF.inp.value,
      applyDirection: dirSel.value as 'in' | 'out',
    });
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }
    renderCiscoOutput(outBody, statusLine, res.data);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  resetBtn.addEventListener('click', () => {
    nameF.inp.value = 'WEB_FILTER';
    typeSel.value = 'extended';
    ifF.inp.value = '';
    rules = [{ id: `acl${nextId++}`, action: 'permit', protocol: 'ip', source: { mode: 'any' }, destination: { mode: 'any' } }];
    renderRules();
    clearEl(outBody);
    statusLine.textContent = 'Reset ACL inputs.';
  });

  run();
}

// ---- T16: VLAN Configuration Generator -------------------------------------
function mountT16Vlan(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('VLANs & ports', 'Generated IOS switch config');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const platF = el('div', 'tool-field');
  const platL = el('label', undefined, 'Switch platform syntax');
  platL.htmlFor = 't16-plat';
  const platSel = el('select');
  platSel.id = 't16-plat';
  const p1 = el('option', undefined, 'Fixed 802.1Q (e.g. Catalyst 2960)');
  p1.value = 'fixed-8021q';
  const p2 = el('option', undefined, 'Multilayer (e.g. Catalyst 3560/3650)');
  p2.value = 'multilayer-encap';
  platSel.append(p1, p2);
  platF.append(platL, platSel);

  let nextId = 1;
  let vlans: VlanDefInput[] = [
    { id: `v${nextId++}`, vlanId: 10, name: 'STAFF' },
    { id: `v${nextId++}`, vlanId: 20, name: 'GUEST' },
  ];
  let accessPorts: AccessPortInput[] = [
    { id: `a${nextId++}`, interfaceName: 'FastEthernet0/1', vlanId: 10 },
    { id: `a${nextId++}`, interfaceName: 'FastEthernet0/2', vlanId: 20 },
  ];
  let trunkPorts: TrunkPortInput[] = [
    { id: `t${nextId++}`, interfaceName: 'GigabitEthernet0/1', allowedVlans: '10,20', nativeVlan: '99' },
  ];

  const vlanWrap = el('div', 'tool-rows');
  const accWrap = el('div', 'tool-rows');
  const trkWrap = el('div', 'tool-rows');

  const renderLists = () => {
    clearEl(vlanWrap);
    vlans.forEach((v) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const idInp = el('input', 'tool-input tool-input-mono');
      idInp.type = 'number';
      idInp.ariaLabel = 'VLAN ID';
      idInp.value = String(v.vlanId);
      idInp.addEventListener('input', () => {
        v.vlanId = Number(idInp.value);
        markStale(outPanel, statusLine);
      });
      const nInp = el('input', 'tool-input tool-input-mono');
      nInp.ariaLabel = 'VLAN name';
      nInp.value = v.name;
      nInp.addEventListener('input', () => {
        v.name = nInp.value;
        markStale(outPanel, statusLine);
      });
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.disabled = vlans.length <= 1;
      rm.addEventListener('click', () => {
        vlans = vlans.filter((x) => x.id !== v.id);
        renderLists();
      });
      rg.append(idInp, nInp, rm);
      card.appendChild(rg);
      vlanWrap.appendChild(card);
    });

    clearEl(accWrap);
    accessPorts.forEach((a) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const ifInp = el('input', 'tool-input tool-input-mono');
      ifInp.ariaLabel = 'Access interface';
      ifInp.value = a.interfaceName;
      ifInp.addEventListener('input', () => {
        a.interfaceName = ifInp.value;
        markStale(outPanel, statusLine);
      });
      const vInp = el('input', 'tool-input tool-input-mono');
      vInp.type = 'number';
      vInp.ariaLabel = 'Access VLAN ID';
      vInp.value = String(a.vlanId);
      vInp.addEventListener('input', () => {
        a.vlanId = Number(vInp.value);
        markStale(outPanel, statusLine);
      });
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => {
        accessPorts = accessPorts.filter((x) => x.id !== a.id);
        renderLists();
      });
      rg.append(ifInp, vInp, rm);
      card.appendChild(rg);
      accWrap.appendChild(card);
    });

    clearEl(trkWrap);
    trunkPorts.forEach((t) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const ifInp = el('input', 'tool-input tool-input-mono');
      ifInp.ariaLabel = 'Trunk interface';
      ifInp.value = t.interfaceName;
      ifInp.addEventListener('input', () => {
        t.interfaceName = ifInp.value;
        markStale(outPanel, statusLine);
      });
      const alInp = el('input', 'tool-input tool-input-mono');
      alInp.ariaLabel = 'Allowed VLANs';
      alInp.placeholder = '10,20';
      alInp.value = t.allowedVlans;
      alInp.addEventListener('input', () => {
        t.allowedVlans = alInp.value;
        markStale(outPanel, statusLine);
      });
      const natInp = el('input', 'tool-input tool-input-mono');
      natInp.ariaLabel = 'Native VLAN';
      natInp.placeholder = 'Native (opt)';
      natInp.value = t.nativeVlan ?? '';
      natInp.addEventListener('input', () => {
        t.nativeVlan = natInp.value;
        markStale(outPanel, statusLine);
      });
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => {
        trunkPorts = trunkPorts.filter((x) => x.id !== t.id);
        renderLists();
      });
      rg.append(ifInp, alInp, natInp, rm);
      card.appendChild(rg);
      trkWrap.appendChild(card);
    });
  };

  const addVlan = el('button', 'btn tool-btn-sm', '+ Add VLAN');
  addVlan.type = 'button';
  addVlan.addEventListener('click', () => {
    vlans.push({ id: `v${nextId++}`, vlanId: 30, name: 'LAB' });
    renderLists();
  });
  const addAcc = el('button', 'btn tool-btn-sm', '+ Add access port');
  addAcc.type = 'button';
  addAcc.addEventListener('click', () => {
    accessPorts.push({ id: `a${nextId++}`, interfaceName: 'FastEthernet0/3', vlanId: 10 });
    renderLists();
  });
  const addTrk = el('button', 'btn tool-btn-sm', '+ Add trunk port');
  addTrk.type = 'button';
  addTrk.addEventListener('click', () => {
    trunkPorts.push({ id: `t${nextId++}`, interfaceName: 'GigabitEthernet0/2', allowedVlans: '10,20' });
    renderLists();
  });

  const actions = el('div', 'tool-actions');
  const genBtn = el('button', 'btn btn-primary', 'Generate VLAN config');
  genBtn.type = 'submit';
  actions.appendChild(genBtn);

  form.append(
    platF,
    el('h3', undefined, 'VLAN definitions'),
    vlanWrap,
    addVlan,
    el('h3', undefined, 'Access ports'),
    accWrap,
    addAcc,
    el('h3', undefined, 'Trunk ports'),
    trkWrap,
    addTrk,
    actions,
  );
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderLists();

  const run = () => {
    clearStale(outPanel);
    const res = generateVlanConfig({
      platform: platSel.value as 'fixed-8021q' | 'multilayer-encap',
      vlans,
      accessPorts,
      trunkPorts,
    });
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }
    renderCiscoOutput(outBody, statusLine, res.data);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  run();
}

// ---- T17: DHCP Configuration Generator -------------------------------------
function mountT17Dhcp(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('DHCPv4 pool', 'Generated IOS DHCP config');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const pool = mkInputField('t17-pool', 'Pool name', 'LAN_POOL', 'LAN_POOL');
  const sub = mkInputField('t17-sub', 'Subnet CIDR', '192.168.10.0/24', '192.168.10.0/24');
  const gw = mkInputField('t17-gw', 'Default gateway', '192.168.10.1', '192.168.10.1');
  const dns = mkInputField('t17-dns', 'DNS server(s) (space/comma separated)', '192.168.10.5', '192.168.10.5');
  const dom = mkInputField('t17-dom', 'Optional domain name', 'lab.local', 'lab.local');
  const lease = mkInputField('t17-lease', 'Optional lease days (1–365)', '', '1');

  const exGwLbl = el('label', 'tool-check');
  const exGwCb = el('input');
  exGwCb.type = 'checkbox';
  exGwCb.checked = true;
  exGwLbl.append(exGwCb, el('span', undefined, 'Exclude default gateway from DHCP leases'));

  let nextId = 1;
  let exclusions: DhcpExclusionInput[] = [{ id: `ex${nextId++}`, startIp: '192.168.10.2', endIp: '192.168.10.10' }];
  const exWrap = el('div', 'tool-rows');
  const renderEx = () => {
    clearEl(exWrap);
    exclusions.forEach((ex) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const sInp = el('input', 'tool-input tool-input-mono');
      sInp.ariaLabel = 'Exclusion start IP';
      sInp.placeholder = 'Start IP';
      sInp.value = ex.startIp;
      sInp.addEventListener('input', () => {
        ex.startIp = sInp.value;
        markStale(outPanel, statusLine);
      });
      const eInp = el('input', 'tool-input tool-input-mono');
      eInp.ariaLabel = 'Exclusion end IP (optional)';
      eInp.placeholder = 'End IP (opt)';
      eInp.value = ex.endIp ?? '';
      eInp.addEventListener('input', () => {
        ex.endIp = eInp.value;
        markStale(outPanel, statusLine);
      });
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.addEventListener('click', () => {
        exclusions = exclusions.filter((x) => x.id !== ex.id);
        renderEx();
      });
      rg.append(sInp, eInp, rm);
      card.appendChild(rg);
      exWrap.appendChild(card);
    });
  };

  const addEx = el('button', 'btn tool-btn-sm', '+ Add exclusion');
  addEx.type = 'button';
  addEx.addEventListener('click', () => {
    exclusions.push({ id: `ex${nextId++}`, startIp: '', endIp: '' });
    renderEx();
  });

  const relayRow = el('div', 'tool-field-row');
  const relIf = mkInputField('t17-rel-if', 'Optional relay interface', '', 'GigabitEthernet0/0.20');
  const relSrv = mkInputField('t17-rel-srv', 'Optional remote DHCP server IP', '', '10.0.50.10');
  relayRow.append(relIf.wrap, relSrv.wrap);

  const actions = el('div', 'tool-actions');
  const genBtn = el('button', 'btn btn-primary', 'Generate DHCP config');
  genBtn.type = 'submit';
  actions.appendChild(genBtn);

  form.append(
    pool.wrap,
    sub.wrap,
    gw.wrap,
    exGwLbl,
    dns.wrap,
    dom.wrap,
    lease.wrap,
    el('h3', undefined, 'Excluded address ranges'),
    exWrap,
    addEx,
    el('h3', undefined, 'Optional DHCP relay (ip helper-address)'),
    relayRow,
    actions,
  );
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderEx();

  const run = () => {
    clearStale(outPanel);
    const res = generateDhcpConfig({
      poolName: pool.inp.value,
      subnetCidr: sub.inp.value,
      gateway: gw.inp.value,
      excludeGateway: exGwCb.checked,
      dnsServers: dns.inp.value.split(/[\s,]+/).filter(Boolean),
      domainName: dom.inp.value,
      leaseDays: lease.inp.value,
      exclusions,
      relayInterface: relIf.inp.value,
      relayServerIp: relSrv.inp.value,
    });
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }
    renderCiscoOutput(outBody, statusLine, res.data);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  run();
}

// ---- T18: Static Route Generator -------------------------------------------
function mountT18StaticRoute(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Static route parameters', 'Generated IOS route');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const famF = el('div', 'tool-field');
  const famL = el('label', undefined, 'Address family');
  famL.htmlFor = 't18-fam';
  const famSel = el('select');
  famSel.id = 't18-fam';
  for (const [v, l] of [['ipv4', 'IPv4 (ip route)'], ['ipv6', 'IPv6 (ipv6 route)']] as const) {
    const o = el('option', undefined, l);
    o.value = v;
    famSel.appendChild(o);
  }
  famF.append(famL, famSel);

  const dst = mkInputField('t18-dst', 'Destination prefix (CIDR)', '10.20.0.0/16', '10.20.0.0/16 or 2001:db8:20::/48');
  const nh = mkInputField('t18-nh', 'Next-hop IP address', '192.168.1.2', '192.168.1.2 or fe80::2');
  const exitIf = mkInputField('t18-if', 'Exit interface (required for IPv6 fe80::)', '', 'GigabitEthernet0/1');
  const ad = mkInputField('t18-ad', 'Optional administrative distance (1–255)', '', '5');

  famSel.addEventListener('change', () => {
    if (famSel.value === 'ipv6') {
      dst.inp.value = '2001:db8:20::/48';
      nh.inp.value = 'fe80::2';
      exitIf.inp.value = 'GigabitEthernet0/1';
    } else {
      dst.inp.value = '10.20.0.0/16';
      nh.inp.value = '192.168.1.2';
      exitIf.inp.value = '';
    }
    markStale(outPanel, statusLine);
  });

  const actions = el('div', 'tool-actions');
  const genBtn = el('button', 'btn btn-primary', 'Generate route');
  genBtn.type = 'submit';
  actions.appendChild(genBtn);

  form.append(famF, dst.wrap, nh.wrap, exitIf.wrap, ad.wrap, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);

  const run = () => {
    clearStale(outPanel);
    const res = generateStaticRoute({
      family: famSel.value as 'ipv4' | 'ipv6',
      destinationCidr: dst.inp.value,
      nextHop: nh.inp.value,
      exitInterface: exitIf.inp.value,
      adminDistance: ad.inp.value,
    });
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }
    renderCiscoOutput(outBody, statusLine, res.data);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  run();
}

// ---- T19: OSPF Cost Calculator ---------------------------------------------
function mountT19OspfCost(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Bandwidths', 'OSPFv2 cost output');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const refRow = el('div', 'tool-field-row');
  const refVal = mkInputField('t19-ref', 'Reference bandwidth', '100', '100');
  refVal.inp.type = 'number';
  refVal.inp.step = 'any';
  const refUnitF = el('div', 'tool-field');
  const refUnitL = el('label', undefined, 'Reference unit');
  refUnitL.htmlFor = 't19-ref-u';
  const refUnitSel = el('select');
  refUnitSel.id = 't19-ref-u';
  for (const u of ['Mbps', 'Gbps', 'Kbps'] as const) {
    const o = el('option', undefined, u);
    o.value = u;
    refUnitSel.appendChild(o);
  }
  refUnitF.append(refUnitL, refUnitSel);
  refRow.append(refVal.wrap, refUnitF);

  let nextId = 1;
  let hops: OspfHopInput[] = [
    { id: `h${nextId++}`, label: 'Gi0/0 (1G)', bandwidth: 1000, unit: 'Mbps' },
    { id: `h${nextId++}`, label: 'Fa0/1 (100M)', bandwidth: 100, unit: 'Mbps' },
    { id: `h${nextId++}`, label: 'Se0/0/0 (1.544M T1)', bandwidth: 1544, unit: 'Kbps' },
  ];

  const hopsWrap = el('div', 'tool-rows');
  const renderHops = () => {
    clearEl(hopsWrap);
    hops.forEach((h) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const lInp = el('input', 'tool-input');
      lInp.ariaLabel = 'Interface label';
      lInp.value = h.label;
      lInp.addEventListener('input', () => {
        h.label = lInp.value;
        markStale(outPanel, statusLine);
      });
      const bInp = el('input', 'tool-input tool-input-mono');
      bInp.type = 'number';
      bInp.step = 'any';
      bInp.ariaLabel = 'Bandwidth';
      bInp.value = String(h.bandwidth);
      bInp.addEventListener('input', () => {
        h.bandwidth = Number(bInp.value);
        markStale(outPanel, statusLine);
      });
      const uSel = el('select');
      uSel.ariaLabel = 'Bandwidth unit';
      for (const u of ['Kbps', 'Mbps', 'Gbps'] as const) {
        const o = el('option', undefined, u);
        o.value = u;
        uSel.appendChild(o);
      }
      uSel.value = h.unit;
      uSel.addEventListener('change', () => {
        h.unit = uSel.value as BandwidthUnit;
        markStale(outPanel, statusLine);
      });
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.disabled = hops.length <= 1;
      rm.addEventListener('click', () => {
        hops = hops.filter((x) => x.id !== h.id);
        renderHops();
      });
      rg.append(lInp, bInp, uSel, rm);
      card.appendChild(rg);
      hopsWrap.appendChild(card);
    });
  };

  const addHop = el('button', 'btn tool-btn-sm', '+ Add path interface');
  addHop.type = 'button';
  addHop.addEventListener('click', () => {
    hops.push({ id: `h${nextId++}`, label: `Link ${hops.length + 1}`, bandwidth: 1000, unit: 'Mbps' });
    renderHops();
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Calculate OSPF cost');
  calcBtn.type = 'submit';
  const ref10gBtn = el('button', 'btn tool-btn-sm', 'Set 10 Gbps reference');
  ref10gBtn.type = 'button';
  actions.append(calcBtn, ref10gBtn);

  form.append(refRow, el('h3', undefined, 'Interfaces / path hops'), hopsWrap, addHop, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderHops();

  const run = () => {
    clearStale(outPanel);
    const res = calculateOspfCost(Number(refVal.inp.value), refUnitSel.value as BandwidthUnit, hops);
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }

    const d = res.data;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    for (const w of d.warnings) wrap.appendChild(el('p', 'tool-banner tool-banner-warn', w));

    wrap.appendChild(
      renderKvGrid([
        { label: 'Reference bandwidth', value: `${d.referenceMbps} Mbps` },
        { label: 'Total path cost', value: String(d.totalPathCost) },
        { label: 'IOS auto-cost command', value: d.autoCostCommand ?? 'Out of standard integer range' },
      ]),
    );

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Interface', 'Bandwidth', 'Raw Ratio', 'OSPF Cost']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    for (const h of d.hops) {
      const tr = el('tr');
      tr.append(
        el('td', undefined, h.label),
        el('td', 'mono', h.bandwidthDisplay),
        el('td', 'mono', String(h.rawRatio)),
        el('td', 'mono', `${h.cost}${h.clampedToOne ? ' (min 1)' : ''}`),
      );
      tbody.appendChild(tr);
    }
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    outBody.appendChild(wrap);
    statusLine.textContent = `Total OSPF path cost: ${d.totalPathCost}.`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  ref10gBtn.addEventListener('click', () => {
    refVal.inp.value = '10';
    refUnitSel.value = 'Gbps';
    run();
  });
  run();
}

// ---- T20: STP Root Bridge Calculator ---------------------------------------
function mountT20StpRoot(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('VLAN & switches', 'PVST+ Root Election');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const vlanF = mkInputField('t20-vlan', 'VLAN ID (1–4094)', '10', '10');
  vlanF.inp.type = 'number';

  let nextId = 1;
  let switches: StpSwitchInput[] = [
    { id: `sw${nextId++}`, name: 'SW-Core', basePriority: 24576, mac: '0011.2233.4455' },
    { id: `sw${nextId++}`, name: 'SW-Dist1', basePriority: 32768, mac: '00aa.bbcc.0001' },
    { id: `sw${nextId++}`, name: 'SW-Access', basePriority: 32768, mac: '00aa.bbcc.0002' },
  ];

  const swWrap = el('div', 'tool-rows');
  const renderSwitches = () => {
    clearEl(swWrap);
    switches.forEach((sw) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const nInp = el('input', 'tool-input tool-input-mono');
      nInp.ariaLabel = 'Switch name';
      nInp.value = sw.name;
      nInp.addEventListener('input', () => {
        sw.name = nInp.value;
        markStale(outPanel, statusLine);
      });
      const pSel = el('select');
      pSel.ariaLabel = 'Base priority';
      for (let p = 0; p <= 61440; p += 4096) {
        const o = el('option', undefined, String(p));
        o.value = String(p);
        pSel.appendChild(o);
      }
      pSel.value = String(sw.basePriority);
      pSel.addEventListener('change', () => {
        sw.basePriority = Number(pSel.value);
        markStale(outPanel, statusLine);
      });
      const mInp = el('input', 'tool-input tool-input-mono');
      mInp.ariaLabel = 'Bridge MAC';
      mInp.value = sw.mac;
      mInp.addEventListener('input', () => {
        sw.mac = mInp.value;
        markStale(outPanel, statusLine);
      });
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.disabled = switches.length <= 2;
      rm.addEventListener('click', () => {
        switches = switches.filter((x) => x.id !== sw.id);
        renderSwitches();
      });
      rg.append(nInp, pSel, mInp, rm);
      card.appendChild(rg);
      swWrap.appendChild(card);
    });
  };

  const addSw = el('button', 'btn tool-btn-sm', '+ Add switch');
  addSw.type = 'button';
  addSw.addEventListener('click', () => {
    switches.push({ id: `sw${nextId++}`, name: `SW-${switches.length + 1}`, basePriority: 32768, mac: '00aa.bbcc.0099' });
    renderSwitches();
  });

  const actions = el('div', 'tool-actions');
  const calcBtn = el('button', 'btn btn-primary', 'Evaluate root bridge');
  calcBtn.type = 'submit';
  actions.appendChild(calcBtn);

  form.append(vlanF.wrap, el('h3', undefined, 'Switches in STP domain'), swWrap, addSw, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderSwitches();

  const run = () => {
    clearStale(outPanel);
    const res = calculateStpRoot(Number(vlanF.inp.value), switches);
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }

    const d = res.data;
    clearEl(outBody);
    const wrap = el('div', 'tool-reveal');
    wrap.appendChild(el('p', 'tool-banner tool-banner-ok', `Elected Root Bridge for VLAN ${d.vlanId}: ${d.rootSwitchName}`));
    wrap.appendChild(el('p', 'tool-help', d.electionReason));

    const tblWrap = el('div', 'tool-table-wrap');
    tblWrap.tabIndex = 0;
    const tbl = el('table', 'tool-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Rank', 'Switch', 'Base Priority', 'Effective Priority', 'MAC', 'Role']) hr.appendChild(el('th', undefined, h));
    thead.appendChild(hr);
    const tbody = el('tbody');
    d.switches.forEach((s, i) => {
      const tr = el('tr');
      const roleTd = el('td');
      roleTd.appendChild(el('span', `tag ${s.isRoot ? 'tag-green' : ''}`, s.isRoot ? 'Root bridge' : 'Non-root'));
      tr.append(
        el('td', 'mono', String(i + 1)),
        el('td', undefined, s.name),
        el('td', 'mono', String(s.basePriority)),
        el('td', 'mono', `${s.effectivePriority} (${s.basePriority}+${d.vlanId})`),
        el('td', 'mono', s.macNormalized),
        roleTd,
      );
      tbody.appendChild(tr);
    });
    tbl.append(thead, tbody);
    tblWrap.appendChild(tbl);
    wrap.appendChild(tblWrap);
    wrap.appendChild(el('p', 'tool-help', 'Evaluates Root Bridge election only; root/designated/blocked port roles depend on path costs and port IDs.'));
    outBody.appendChild(wrap);
    statusLine.textContent = d.electionReason;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  run();
}

// ---- T21: Router-on-a-Stick Generator --------------------------------------
function mountT21Roas(root: HTMLElement): void {
  const { grid, inPanel, outPanel, statusLine, outBody } = makePanels('Router & VLAN gateways', 'Generated IOS subinterfaces');
  const form = el('form', 'tool-form');
  form.noValidate = true;

  const topRow = el('div', 'tool-field-row');
  const rIf = mkInputField('t21-rif', 'Physical router interface', 'GigabitEthernet0/0', 'GigabitEthernet0/0');
  const swIf = mkInputField('t21-swif', 'Optional switch trunk port', 'GigabitEthernet0/1', 'GigabitEthernet0/1');
  topRow.append(rIf.wrap, swIf.wrap);

  let nextId = 1;
  let subifs: RoasSubifInput[] = [
    { id: `ro${nextId++}`, vlanId: 10, subifNumber: '10', gatewayCidr: '192.168.10.1/24', isNative: false },
    { id: `ro${nextId++}`, vlanId: 20, subifNumber: '20', gatewayCidr: '192.168.20.1/24', isNative: false },
  ];

  const subWrap = el('div', 'tool-rows');
  const renderSubifs = () => {
    clearEl(subWrap);
    subifs.forEach((s) => {
      const card = el('div', 'tool-row-card');
      const rg = el('div', 'tool-row-grid');
      const vInp = el('input', 'tool-input tool-input-mono');
      vInp.type = 'number';
      vInp.ariaLabel = 'VLAN ID';
      vInp.value = String(s.vlanId);
      vInp.addEventListener('input', () => {
        s.vlanId = Number(vInp.value);
        markStale(outPanel, statusLine);
      });
      const subInp = el('input', 'tool-input tool-input-mono');
      subInp.ariaLabel = 'Subinterface number';
      subInp.placeholder = 'Subif #';
      subInp.value = s.subifNumber ?? '';
      subInp.addEventListener('input', () => {
        s.subifNumber = subInp.value;
        markStale(outPanel, statusLine);
      });
      const gwInp = el('input', 'tool-input tool-input-mono');
      gwInp.ariaLabel = 'Gateway IP/prefix';
      gwInp.value = s.gatewayCidr;
      gwInp.addEventListener('input', () => {
        s.gatewayCidr = gwInp.value;
        markStale(outPanel, statusLine);
      });
      const natLbl = el('label', 'tool-check');
      const natCb = el('input');
      natCb.type = 'checkbox';
      natCb.checked = s.isNative;
      natCb.addEventListener('change', () => {
        s.isNative = natCb.checked;
        markStale(outPanel, statusLine);
      });
      natLbl.append(natCb, el('span', undefined, 'Native'));
      const rm = el('button', 'btn tool-btn-sm', 'Remove');
      rm.type = 'button';
      rm.disabled = subifs.length <= 1;
      rm.addEventListener('click', () => {
        subifs = subifs.filter((x) => x.id !== s.id);
        renderSubifs();
      });
      rg.append(vInp, subInp, gwInp, natLbl, rm);
      card.appendChild(rg);
      subWrap.appendChild(card);
    });
  };

  const addSub = el('button', 'btn tool-btn-sm', '+ Add VLAN subinterface');
  addSub.type = 'button';
  addSub.addEventListener('click', () => {
    const vlan = 10 * (subifs.length + 1);
    subifs.push({ id: `ro${nextId++}`, vlanId: vlan, subifNumber: String(vlan), gatewayCidr: `192.168.${vlan}.1/24`, isNative: false });
    renderSubifs();
  });

  const actions = el('div', 'tool-actions');
  const genBtn = el('button', 'btn btn-primary', 'Generate ROAS config');
  genBtn.type = 'submit';
  actions.appendChild(genBtn);

  form.append(topRow, el('h3', undefined, 'VLAN subinterfaces'), subWrap, addSub, actions);
  inPanel.appendChild(form);
  root.appendChild(grid);
  renderSubifs();

  const run = () => {
    clearStale(outPanel);
    const res = generateRouterOnAStick({
      routerInterface: rIf.inp.value,
      switchTrunkInterface: swIf.inp.value,
      subinterfaces: subifs,
    });
    if (!res.ok) {
      clearEl(outBody);
      outBody.appendChild(el('p', 'tool-banner tool-banner-err', res.message));
      statusLine.textContent = res.message;
      return;
    }
    renderCiscoOutput(outBody, statusLine, res.data);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  run();
}
