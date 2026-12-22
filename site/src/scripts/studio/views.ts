import {
  edges,
  money,
  rates,
  rent,
  switches,
  siteName,
  type Design,
  type Brief,
} from '../../lib/studio/design';
import { assumptions, type Review } from '../../lib/studio/evaluate';

// All free text (including file data) crosses this boundary before markup.
// Remaining substitutions are numeric values, strict enums or local constants.
export const esc = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export const button = (action: string, text: string) => `<button data-action="${action}">${text}</button>`;
export const tabLink = (tab: string, text: string) => `<button data-tab="${tab}">${text}</button>`;
export const option = (key: string, value: string, label: string) =>
  `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${esc(label)}</option>`;
function select(key: string, title: string, value: string | number | boolean, labels: string[]) {
  return `<label>${title}<select data-field="${key}">${labels.map((t, i) => option(typeof value === 'string' ? t : String(i), String(typeof value === 'boolean' ? +value : value), t)).join('')}</select></label>`;
}
export function table(headers: string[], rows: (string | number)[][]) {
  return `<div class="ds-scroll" tabindex="0"><table><thead><tr>${headers.map((h) => '<th scope="col">' + h + '</th>').join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`;
}
export const staff = (b: Brief) => b.people.reduce((a, v) => a + v, 0);
export function requirements(b: Brief) {
  const target = Number(b.target);
  return `<p>${esc(b.story)}</p>
    <h3>Acceptance criteria</h3>
    <ul>
      <li>Connect ${b.people.map((n, i) => siteName(i) + ' (' + n + ')').join(', ')} to eight private servers at HQ. Size the WAN for ${b.mbps} Mbps per employee.</li>
      <li>Keep staff, guests and servers in separate VLANs and private subnets. Allow guest internet access only.</li>
      <li>Cover ${b.growth}% growth in addresses, wired ports and peak bandwidth. Stay within ${money(b.budget)} including a year of service.</li>
      <li>Meet ${b.target}% peak-load edge availability at every site.${target >= 99.9 ? ' Survive either ISP outage.' : ''}${target >= 99.95 ? ' Protect against loss of an edge and a core, tested separately.' : ''}${target >= 99.99 ? ' Survive loss of a power feed or rack.' : ''}</li>
    </ul>
    <h3>Planning assumptions</h3>${assumptions.map((a) => '<p>' + a + '</p>').join('')}`;
}
export const percent = (n: number) => Number(n.toFixed(6)) + '%';
export function metrics(d: Design, v: Review) {
  const b = d.brief,
    delta = b.budget - v.total;
  const cells = [
    ['Year one', money(v.total), delta < 0 ? money(-delta) + ' over' : money(delta) + ' left', delta < 0],
    [
      'Wired ports',
      v.sites.reduce((a, s) => a + s.ports, 0),
      staff(b) + 8 + ' needed',
      v.sites.some((s) => s.ports < s.needed),
    ],
    ['Edge estimate', percent(v.worst), b.target + '% target', v.worst < +b.target],
    ['Design score', v.score + ' / 100', v.ready ? 'Brief met' : 'Review needed', !v.ready],
  ];
  return cells
    .map(
      ([name, n, note, warn]) =>
        `<div><span>${name}</span><strong>${n}</strong><small class="${warn ? 'warn' : 'good'}">${note}</small></div>`,
    )
    .join('');
}

function diagram(d: Design, i: number) {
  const s = d.sites[i],
    name = siteName(i);
  const wire = (path: string, on = true, wan = false) =>
    `<path d="${path}" fill="none" stroke="${on ? (wan ? '#82bcff' : '#67dfac') : '#70808e'}" stroke-width="2" ${on ? '' : 'stroke-dasharray="5 6"'}/>`;
  const node = (x: number, y: number, icon: string, title: string, on = true, size = 72) => {
    const field =
      icon === 'router'
        ? 'edge'
        : icon === 'switch'
          ? 'model'
          : y === 44
            ? x < 325
              ? 'primary'
              : 'backup'
            : y === 144
              ? 'routing'
              : 'segments';
    return `<g data-node="${field}" transform="translate(${x} ${y})">
    <use href="#ds-${icon}" x="${-size / 2}" y="${(-size * 5) / 12}" width="${size}" height="${(size * 5) / 6}" opacity="${on ? 1 : 0.28}"/>
    <text y="${size * 0.42 + 12}" fill="${on ? '#f2fafc' : '#afbac3'}">${title}</text></g>`;
  };
  const n = s.pair ? 2 : 1,
    active = s.count > 0;
  const multi = d.sites.length > 1;
  const right = 'Private DC';
  return `<svg class="ds-map" viewBox="0 0 650 375" role="img" aria-label="${name} logical network with ${n} edge router(s), ${s.count} access switches and ${+!!s.primary + +!!s.backup} providers">
    <g text-anchor="middle">
      ${wire('M154 46 H298 V141', !!s.primary, true)}
      ${wire('M496 46 H352 V141', !!s.backup, true)}
      ${wire('M325 144 V244', active)}
      ${wire(i ? 'M325 234 H195 V300' : 'M325 234 H116 V300', active)}
      ${i ? '' : wire('M325 234 H534 V300', active)}
      ${wire(i ? 'M325 234 H455 V300' : 'M325 255 V300', active)}
      ${multi ? wire('M364 144 H534', !!(s.primary || s.backup) && d.routing !== 'Connected only', true) : ''}
      ${multi ? node(534, 144, 'cloud', i ? 'HQ overlay' : 'Branch WAN', d.routing !== 'Connected only', 62) : ''}
      ${node(116, 44, 'cloud', s.primary ? 'ISP A · ' + rates[s.primary] + ' Mbps' : 'ISP A · Off', !!s.primary, 78)}
      ${node(534, 44, 'cloud', s.backup ? 'ISP B · ' + rates[s.backup] + ' Mbps' : 'ISP B · Off', !!s.backup, 78)}
      ${s.pair ? node(298, 139, 'router', '', true, 62) + node(352, 139, 'router', '', true, 62) : node(325, 139, 'router', '', true, 76)}
      <text x="325" y="185">${n} × ${edges[s.edge].name} edge</text>
      ${node(325, 234, 'switch', s.count + ' × ' + switches[s.model].ports + ' ports', active, 76)}
      ${node(i ? 195 : 116, 310, 'client', d.brief.people[i] + ' staff', active)}
      ${node(i ? 455 : 325, 310, 'laptop', 'Guest Wi-Fi', active)}
      ${i ? '' : node(534, 310, 'server', right, active)}
    </g></svg>`;
}
function siteButtons(d: Design, i: number) {
  return `<div class="ds-actions ds-sites">${d.sites.map((_, k) => `<button data-site="${k}" aria-pressed="${i === k}">${siteName(k)} · ${d.brief.people[k]} staff</button>`).join('')}</div>`;
}
function overview(d: Design, v: Review) {
  const hq = v.sites[0];
  const branchState = v.sites.slice(1).map((s, j) => {
    const ok = (t: typeof hq) => t.capacity > 0 && t.addresses && t.ports >= t.needed;
    const status = !s.routed
      ? 'Needs a route'
      : !ok(hq)
        ? 'Check HQ'
        : !ok(s)
          ? 'Check LAN or edge'
          : Math.min(hq.capacity - hq.demand, s.capacity - s.demand) < 0
            ? 'Below peak'
            : 'Path ready';
    const label = siteName(j + 1) + ' · ' + s.demand + ' Mbps';
    return `<div><b>${label}</b><span class="${status === 'Path ready' ? 'good' : 'warn'}">${status}</span></div>`;
  });
  return `<div class="ds-wan">
    <div><b>HQ · ${hq.demand} Mbps</b><span>${d.architecture}</span></div>
    <div class="ds-trunk" aria-hidden="true"></div>
    <div class="ds-branches">${branchState.join('')}</div>
  </div>`;
}
export function topology(d: Design, v: Review, i: number) {
  const s = d.sites[i],
    stats = v.sites[i];
  const links = rates.map((n, k) => (n ? n + ' Mbps · ' + money(rent[k]) + '/mo' : 'Disconnected'));
  const pair = ['Single', 'Dual'];
  return `${siteButtons(d, i)}
    ${d.sites.length > 1 ? overview(d, v) : ''}
    <div class="ds-layout">
      <div>
        <div class="ds-board">
          <div class="ds-row"><b>${siteName(i)} / Logical view</b><span>${d.routing} · ${s.core} core · ${s.placement}</span></div>
          <div class="ds-map-wrap">${diagram(d, i)}</div>
          <div class="ds-row"><span>Peak load <b>${stats.demand} Mbps</b></span><span>Edge capacity <b>${stats.capacity} Mbps</b></span></div>
        </div>
        <div class="ds-card ds-below">
          <h2>Network strategy</h2>
          <div class="ds-fields">
            ${d.sites.length > 1 ? select('architecture', 'Internet access', d.architecture, ['Central egress', 'Local breakout']) : ''}
            ${select('routing', 'Routing', d.routing, ['Connected only', 'Static', 'OSPF', 'EIGRP'])}
          </div>
          <p>${d.sites.length === 1 ? 'Directly connected routes cover this single office.' : (d.architecture === 'Central egress' ? 'HQ carries all branch traffic. Local breakout halves the branch load at HQ.' : 'Each branch sends web traffic directly to its ISP and application traffic to HQ.') + ' ' + (d.routing === 'Connected only' ? 'Branches need routes to reach the HQ servers.' : d.routing === 'Static' ? 'Keep both directions up to date as prefixes change.' : 'Dynamic routing adds neighbor configuration but learns new prefixes.')}</p>
        </div>
      </div>
      <section class="ds-card">
        <div class="ds-row"><h2>${siteName(i)} equipment</h2><strong>${money(v.items.filter((t) => t.site === stats.name).reduce((a, t) => a + t.total, 0))}</strong></div>
        <div class="ds-fields">
          ${select(
            'edge',
            'Edge router',
            s.edge,
            edges.map((e) => e.name + ' · ' + e.speed + ' Mbps · ' + money(e.cost)),
          )}
          ${select('pair', 'Edge units', s.pair, pair)}
          ${select('core', 'Core', s.core, ['Single', 'Stack'])}
          ${select(
            'model',
            'Access switch',
            s.model,
            switches.map((e) => e.ports + ' ports · ' + money(e.cost)),
          )}
          ${select(
            'count',
            'Switch quantity',
            s.count,
            Array.from({ length: 49 }, (_, n) => String(n)),
          )}
          ${select('power', 'Power feeds', s.power, pair)}
          ${select('placement', 'Standby placement', s.placement, ['Shared rack', 'Separate racks'])}
          ${select('primary', 'ISP A', s.primary, links)}
          ${select('backup', 'ISP B', s.backup, links)}
        </div>
        <p>Stack adds an $800 standby core. Dual feeds add $500. A second rack adds $600. Each edge unit is priced separately.</p>
        <hr>
        <div class="ds-row"><b>Growth plan</b><span>+${d.brief.growth}%</span></div>
        <p class="${stats.ports >= stats.futurePorts ? 'good' : 'warn'}">${stats.ports} ports installed · ${stats.futurePorts} forecast</p>
        <p class="${stats.capacity >= stats.future ? 'good' : 'warn'}">${stats.capacity} Mbps available · ${stats.future} forecast</p>
        ${tabLink('Addressing', 'Configure VLANs →')}
      </section>
    </div>
    <p>Select an icon to edit its settings or use the controls directly. Each icon represents a group. Dashed lines indicate absent links.</p>`;
}
export function zoneHint(z: Review['zones'][number]) {
  const status = z.errors.length
    ? z.errors.join(' ')
    : z.block && z.block.capacity >= z.future
      ? 'Growth fits'
      : 'Expand for growth';
  return (
    `<span class="${status === 'Growth fits' ? 'good' : 'warn'}">${status}</span>` +
    (z.block ? ' · Gateway ' + z.block.gateway + ' · ' + z.block.capacity + ' endpoint slots' : '')
  );
}
export function addressing(d: Design, v: Review, i: number) {
  return `${siteButtons(d, i)}
    <section class="ds-card">
      <h2>${siteName(i)} addressing plan</h2>
      <p>Enter an aligned private IPv4 network and a unique local VLAN (2–4094, excluding 1002–1005). The first usable address is the gateway.</p>
      ${v.zones
        .filter((z) => z.i === i)
        .map(
          (z) => `<div class="ds-zone">
        <div><h3>${z.key === 'server' ? 'Private data center' : z.key === 'staff' ? 'Staff' : 'Guest Wi-Fi'}</h3>
        <p>${z.demand} endpoints now · ${z.future} forecast</p></div>
        <label>VLAN ID · ${z.key}<input type="number" min="2" max="4094" data-zone="${z.key}" value="${z.vlan}"></label>
        <label>IPv4 CIDR · ${z.key}<input data-cidr="${z.key}" value="${esc(z.cidr)}" maxlength="24" spellcheck="false"></label>
        <p id="ds-hint-${z.key}" aria-live="polite">${zoneHint(z)}</p></div>`,
        )
        .join('')}
      <div class="ds-fields">${select('policy', 'Guest policy', d.sites[i].policy, ['Open', 'Internet only', 'Block all'])}</div>
      <p>${d.sites[i].policy === 'Open' ? 'Guests can reach internal destinations.' : d.sites[i].policy === 'Block all' ? 'Guests lose web access too.' : 'The edge denies guest traffic to corporate subnets.'}</p>
    </section>
    ${d.sites.length > 1 ? '<section class="ds-card ds-below"><h2>All subnets</h2><div id="ds-all">' + zoneTable(v) + '</div></section>' : ''}`;
}
export const zoneTable = (v: Review) =>
  table(
    ['Segment', 'VLAN', 'IPv4 network', 'Gateway', 'Needed / future', 'Capacity'],
    v.zones.map((z) => [
      z.name,
      z.vlan,
      esc(z.cidr),
      z.block?.gateway ?? '—',
      z.demand + ' / ' + z.future,
      z.errors.length ? 'Check plan' : (z.block?.capacity ?? '—'),
    ]),
  );
export const costs = (d: Design, v: Review) => `<section class="ds-card">
  <h2>Bill of materials</h2>
  <p>${money(v.total - 12 * v.monthly)} equipment + ${money(v.monthly)} per month × 12 = <strong>${money(v.total)}</strong> against ${money(d.brief.budget)}.</p>
  ${table(
    ['Site', 'Item', 'Qty', 'Unit price', 'Monthly', 'Year one'],
    v.items.map((r) => [r.site, r.name, r.qty, money(r.unit), money(r.monthly), money(r.total)]),
  )}
  <p>${assumptions[4]}</p>
</section>`;

const capacity = (v: Review) =>
  table(
    ['Site', 'Ports / forecast', 'Peak / future', 'ISP A¹', 'ISP B¹', 'Edge estimate'],
    v.sites.map((s) => [
      s.name,
      s.ports + ' / ' + s.futurePorts,
      s.demand + ' / ' + s.future,
      s.a,
      s.b,
      percent(s.availability),
    ]),
  );
export function failures(v: Review) {
  return `<section class="ds-card"><h2>Failure tests</h2>
    <p>Results update with every edit. Each outage tests the same component at each site independently. Capacity checks isolate the edge from routing and LAN faults.</p>
    ${table(
      ['Scenario', 'Scope', 'Result', 'Observation'],
      v.faults.map((f) => [
        f.name,
        f.required ? 'Required' : 'Stress test',
        f.pass ? '<b class="good">Pass</b>' : '<b class="warn">Shortfall</b>',
        f.detail,
      ]),
    )}
    <h3>Site capacity</h3>
    ${capacity(v)}
    <p>¹ Rates in Mbps after the edge throughput limit. At the weakest site, the estimate corresponds to ${((100 - v.worst) * 5256).toFixed(1)} minutes of lost peak service in 365 days.</p>
    <p>${assumptions[3]}</p>
  </section>`;
}
export function review(v: Review, print = false) {
  return `<section class="ds-card"><div class="ds-row"><h2>${v.ready ? 'Brief met' : 'Design review'} · ${v.score}/100</h2>${print ? '' : tabLink('Proposal', 'Prepare proposal →')}</div>
  <p>Points reflect the fraction of sites that meet each criterion, rounded down. Every required check and failure test must pass. Stress tests are advisory.</p>
  ${v.feedback.length ? `<h3>Options to consider</h3>${v.feedback.map((f) => `<details class="ds-options" ${print || v.feedback.length === 1 ? 'open' : ''}><summary>${f.site} · ${f.advice.length} ${f.advice.length === 1 ? 'suggestion' : 'suggestions'}</summary><ul>${f.advice.map((t) => '<li>' + t + '</li>').join('')}</ul></details>`).join('')}` : ''}
  ${v.checks
    .map(
      (c) => `<div class="ds-check">
    <strong class="${c.earned === c.points ? 'good' : 'warn'}">${c.earned} / ${c.points}</strong>
    <div><h3>${c.title} · ${c.critical ? 'Required' : 'Advisory'}</h3><p>${c.detail}</p></div>
    ${print ? '' : tabLink(c.tab, c.earned === c.points ? 'Inspect' : 'Revise')}
  </div>`,
    )
    .join('')}
  <p>${v.faults.every((f) => !f.required || f.pass) ? 'All required failure tests passed.' : 'Review the required failure tests with shortfalls.'}</p>
  ${print ? '' : tabLink('Failure tests', 'See failure tests')}
  </section>`;
}
export function proposal(d: Design, v: Review) {
  return `<section class="ds-card"><div class="ds-row"><h2>Design proposal</h2>${button('print', 'Print / Save PDF')}</div>
    <p>Include a rationale with your proposal. The printable report includes the brief, topology, IP plan, costs, capacity, failure tests and evaluation.</p>
    <label>Team alias (optional)<input id="ds-author" maxlength="48" value="${esc(d.author)}" placeholder="Use a fictional name"></label>
    <label>Executive summary and trade-offs<textarea id="ds-notes" rows="8" maxlength="3000" placeholder="Why this design? Which alternatives did you reject? Describe a remaining risk and your recovery plan.">${esc(d.notes)}</textarea></label>
    <div class="ds-actions">${button('download', 'Download submission') + button('checkpoint', 'Save revision')}</div>
    <h3>Report preview</h3>
    ${capacity(v)}
  </section>`;
}
export function paper(d: Design, v: Review) {
  return `<h2>${esc(d.brief.title)} · Network design proposal</h2>
    <p>NetWaypoint Design Studio · ${esc(d.author) || 'Individual design'} · ${d.routing} · ${d.architecture}</p>
    <div class="ds-totals">${metrics(d, v)}</div>
    ${d.notes ? `<h3>Executive summary</h3><div class="ds-summary">${esc(d.notes)}</div>` : ''}
    ${requirements(d.brief)}
    <h2 class="ds-page">Site topology</h2>${d.sites.length > 1 ? overview(d, v) : ''}
    <div class="ds-figures">
    ${d.sites.map((s, i) => `<div class="ds-figure"><h3>${siteName(i)} · ${s.core} core · ${s.placement} · ${s.power ? 'Dual' : 'Single'} power · Guests - ${s.policy}</h3>${diagram(d, i)}</div>`).join('')}
    </div>
    <h3>IP addressing and VLANs</h3>
    ${zoneTable(v)}
    <div class="ds-page">${costs(d, v)}</div>
    <div class="${v.items.length > 10 ? 'ds-page' : ''}">${failures(v)}</div>
    <div class="ds-page">${review(v, true)}</div>
    <p>Local self-assessment · Modeled outcomes only. Instructor review recommended.</p>`;
}
