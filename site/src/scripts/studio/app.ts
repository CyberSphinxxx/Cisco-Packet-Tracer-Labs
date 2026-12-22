import {
  briefSchema,
  challenges,
  designSchema,
  money,
  readSubmission,
  sameBrief,
  starter,
  type Design,
  type Brief,
} from '../../lib/studio/design';
import { evaluate } from '../../lib/studio/evaluate';
import {
  addressing,
  button,
  costs,
  esc,
  failures,
  metrics,
  option,
  paper,
  proposal,
  requirements,
  review,
  staff,
  table,
  topology,
  zoneHint,
  zoneTable,
} from './views';
import { classroom, custom, ranking, readFile } from './classroom';

const el = (id: string) => document.getElementById('ds-' + id)!;
const root = document.getElementById('studio')!;
const dialog = el('modal') as HTMLDialogElement;
const choose = el('choose') as HTMLSelectElement;
const tabs = ['Topology', 'Addressing', 'Costs', 'Failure tests', 'Review', 'Proposal', 'Classroom'];
let tab = tabs[0],
  site = 0;
const prefix = 'netwaypoint-studio:v1:';
const drafts = new Map<string, Design>(),
  revisions = new Map<string, Design[]>();
// Avoid replacing a newer design when a second tab has the same brief open.
const lastRead = new Map<string, string>();
let active = 'startup';
let d: Design;
let memory = false;
const report = (s = '') => {
  el(dialog.open ? 'error' : 'message').textContent = s;
};
function save() {
  drafts.set(active, d);
  try {
    if ((localStorage.getItem(prefix + active) ?? '') !== (lastRead.get(active) ?? '')) {
      memory = true;
      el('save').textContent = 'Changed in another tab · Download this version before reloading';
      return;
    }
    const serialized = JSON.stringify({ d, history: revisions.get(active) ?? [] });
    localStorage.setItem(prefix + active, serialized);
    lastRead.set(active, serialized);
    localStorage.setItem(prefix + 'active', active);
    memory = false;
  } catch {
    memory = true;
  }
  el('save').textContent = memory ? 'Storage unavailable · Download before leaving' : 'Saved on this device';
}
function available(id: string) {
  return Object.hasOwn(challenges, id) || (id === 'custom' && drafts.has(id));
}
function restore() {
  const damaged: string[] = [];
  for (const id of [...Object.keys(challenges), 'custom']) {
    try {
      const raw = localStorage.getItem(prefix + id);
      if (!raw) continue;
      lastRead.set(id, raw);
      const parsed = JSON.parse(raw);
      const design = designSchema.parse(parsed.d);
      if (id !== 'custom' && !sameBrief(design.brief, challenges[id])) throw Error();
      if (!Array.isArray(parsed.history) || parsed.history.length > 5) throw Error();
      const history = parsed.history.map((r: unknown) => readSubmission(r, design.brief));
      drafts.set(id, design);
      revisions.set(id, history);
    } catch {
      damaged.push(id);
    }
  }
  try {
    const id = localStorage.getItem(prefix + 'active');
    if (id && available(id)) active = id;
  } catch {
    memory = true;
  }
  if (damaged.length && !memory)
    report(
      'Could not restore some local data. Check your downloaded designs. A new edit will replace the affected draft.',
    );
  const hash = location.hash.slice(1);
  if (available(hash)) active = hash;
  d = drafts.get(active) ?? starter(challenges[active]);
  el('save').textContent = memory
    ? 'Working in memory · Download before leaving'
    : drafts.has(active)
      ? 'Restored on this device'
      : 'Edits save on this device';
}
function switchDesign(id: string, design: Design) {
  active = id;
  d = design;
  tab = tabs[0];
  site = 0;
  history.replaceState(null, '', '#' + id);
  close();
  save();
  draw();
}
function close() {
  dialog.close();
  el('dialog').replaceChildren();
  el('error').textContent = '';
}
function show(title: string, content: string) {
  el('title').textContent = title;
  el('dialog').innerHTML = content;
  el('error').textContent = '';
  dialog.showModal();
  dialog.scrollTop = 0;
}
function draw() {
  const v = evaluate(d),
    b = d.brief;
  choose.innerHTML = [...Object.keys(challenges), ...(drafts.has('custom') ? ['custom'] : [])]
    .map((id) =>
      option(id, active, id === 'custom' ? 'Custom · ' + drafts.get(id)!.brief.title : challenges[id].title),
    )
    .join('');
  el('story').innerHTML =
    `<strong>${staff(b)} employees · ${b.people.length} ${b.people.length === 1 ? 'site' : 'sites'} · ${money(b.budget)} budget</strong><p>${esc(b.story)}</p>`;
  el('metrics').innerHTML = metrics(d, v);
  el('tabs').innerHTML = tabs
    .map((t) => `<button data-tab="${t}" aria-pressed="${t === tab}">${t}</button>`)
    .join('');
  const views: Record<string, () => string> = {
    Topology: () => topology(d, v, site),
    Addressing: () => addressing(d, v, site),
    Costs: () => costs(d, v) + button('topology', 'Change equipment'),
    'Failure tests': () => failures(v) + button('topology', 'Adjust design'),
    Review: () => review(v),
    Proposal: () => proposal(d, v),
    Classroom: () => classroom(b),
  };
  el('work').innerHTML = views[tab]();
}
function go(next: string) {
  tab = next;
  draw();
  const focus = el('tabs').querySelector<HTMLButtonElement>('[aria-pressed="true"]')!;
  focus.focus({ preventScroll: true });
  if (focus.getBoundingClientRect().top < 70 || focus.getBoundingClientRect().bottom > innerHeight)
    el('tabs').scrollIntoView({ block: 'start' });
}
function files() {
  const history = revisions.get(active) ?? [];
  const rows = [d, ...history].map((r, i) => {
    const v = evaluate(r);
    return [
      i ? 'Revision ' + (history.length - i + 1) : 'Current',
      v.score + '/100',
      money(v.total),
      r.routing,
      i ? button('restore-' + (i - 1), 'Restore') : 'Editing',
    ];
  });
  show(
    'Design files',
    `<p>Each challenge has a separate local draft. Download a JSON submission for backup or classroom review. Use fictional details only.</p>
    <div class="ds-actions">${button('download', 'Download submission') + button('nwp', 'Download Sandbox .nwp')}</div>
    <label>Open submission for ${esc(d.brief.title)}<input id="ds-import" type="file" accept=".json"></label>
    <h3>Revision comparison</h3>
    <p>Keep up to five snapshots of this challenge. The oldest rolls off when you add a sixth.</p>
    ${table(['Version', 'Score', 'Year one', 'Routing', 'Action'], rows)}
    <div class="ds-actions">${button('checkpoint', 'Save revision') + button('reset', 'Reset draft') + button('clear', 'Clear all Studio data')}</div>`,
  );
}
function download(obj: unknown, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
function startBrief(brief: Brief) {
  const id = Object.keys(challenges).find((k) => sameBrief(challenges[k], brief)) ?? 'custom';
  const existing = drafts.get(id);
  if (existing && sameBrief(existing.brief, brief)) {
    switchDesign(id, existing);
    return;
  }
  if (
    existing &&
    !confirm(
      'Replace the current custom challenge and its revisions? Download any work you want to keep first.',
    )
  )
    return;
  revisions.delete(id);
  switchDesign(id, starter(brief));
}
async function action(key: string) {
  const list = revisions.get(active) ?? [];
  switch (key) {
    case 'brief':
      show('Business requirements', requirements(d.brief));
      break;
    case 'close':
      close();
      break;
    case 'files':
      files();
      break;
    case 'topology':
      go('Topology');
      break;
    case 'brief-file':
      download(d.brief, active + '-brief.json');
      break;
    case 'download':
      download(d, active + '-design.json');
      break;
    case 'print':
      window.print();
      break;
    case 'checkpoint':
      revisions.set(active, [structuredClone(d), ...list].slice(0, 5));
      save();
      if (dialog.open) files();
      report(memory ? 'Snapshot saved in memory only.' : 'Revision saved.');
      break;
    case 'reset':
      if (confirm('Reset this draft to the starter? Saved revisions will remain.'))
        switchDesign(active, starter(d.brief));
      break;
    case 'clear':
      if (!confirm('Clear all local Studio drafts, custom briefs and revisions? This cannot be undone.'))
        return;
      drafts.clear();
      lastRead.clear();
      revisions.clear();
      close();
      active = 'startup';
      site = 0;
      tab = tabs[0];
      d = starter(challenges.startup);
      history.replaceState(null, '', '#startup');
      draw();
      el('save').textContent = 'Edits save on this device';
      try {
        for (const id of [...Object.keys(challenges), 'active', 'custom']) localStorage.removeItem(prefix + id);
        sessionStorage.removeItem('netwaypoint-studio:handoff');
      } catch {
        report('Storage access denied. Clear this site’s browser data to finish removal.');
      }
      break;
    case 'sandbox':
      if (evaluate(d).zones.some((z) => z.errors.length))
        throw Error('Resolve subnet and VLAN errors on Addressing first.');
      show(
        'Open in Sandbox',
        `<p>Test staff and guest connectivity to HQ with one router, one switch and sample clients per site. The copy carries your VLANs, addressing, routing and internal guest filters.</p>
      <p>The WAN is a routed link to HQ. Internet access, circuit speeds, redundant units, port counts and power stay in Studio. This temporary copy won’t replace your Sandbox draft. Save a copy there before leaving.</p>
      <div class="ds-actions">${button('launch', 'Launch temporary copy') + button('nwp', 'Download Sandbox .nwp')}</div>`,
      );
      break;
    case 'launch':
      if (
        memory &&
        !confirm('This version has not saved locally. Open Sandbox anyway? Download first to keep a copy.')
      )
        return;
      try {
        sessionStorage.setItem('netwaypoint-studio:handoff', JSON.stringify({ ...d, notes: '', author: '' }));
      } catch {
        throw Error('Tab storage is unavailable. Download the .nwp file instead.');
      }
      close();
      const destination = root.dataset.sandbox + '?lab=free&temporary=1&studio=1';
      location.assign(destination);
      break;
    case 'nwp': {
      const snapshot = d,
        name = active;
      const { projectFor } = await import('../../lib/studio/sandbox');
      download(projectFor(snapshot), name + '.nwp');
      break;
    }
    default:
      if (key.startsWith('restore-') && confirm('Replace the current draft with this revision?'))
        switchDesign(active, structuredClone(list[Number(key.slice(8))]));
  }
}
const error = (e: unknown) => report(e instanceof Error ? e.message : 'Unable to complete the action.');
root.addEventListener('click', (e) => {
  const node = (e.target as Element).closest('[data-node]')?.getAttribute('data-node');
  if (node) {
    if (node === 'segments') go('Addressing');
    else {
      const field = el('work').querySelector<HTMLSelectElement>('[data-field="' + node + '"]');
      field?.scrollIntoView({ block: 'nearest' });
      field?.focus();
      field?.classList.add('ds-highlight');
      field?.addEventListener('blur', () => field.classList.remove('ds-highlight'), { once: true });
    }
    return;
  }
  const btn = (e.target as Element).closest('button');
  if (!btn) return;
  report();
  const { action: key, tab: next, site: index } = btn.dataset;
  if (key) void action(key).catch(error);
  else if (next) go(next);
  else if (index !== undefined) {
    site = Number(index);
    draw();
    el('work')
      .querySelector<HTMLButtonElement>('[data-site="' + site + '"]')
      ?.focus({ preventScroll: true });
  }
});
root.addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    startBrief(custom(e.target as HTMLFormElement).brief);
  } catch (err) {
    error(err);
  }
});
async function upload(input: HTMLInputElement) {
  const files = Array.from(input.files ?? []);
  if (!files.length) return;
  input.value = '';
  if (input.id === 'ds-entries') {
    const target = el('results');
    target.innerHTML = await ranking(files, d.brief);
    return;
  }
  const raw = await readFile(files[0]);
  if (!input.isConnected) return;
  if (input.id === 'ds-brief-file') {
    const b = briefSchema.safeParse(raw);
    if (!b.success) throw Error('Choose a valid Studio challenge brief.');
    startBrief(b.data);
  } else {
    const next = readSubmission(raw, d.brief);
    if (confirm('Open this submission and replace the active draft?')) switchDesign(active, next);
  }
}
root.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement | HTMLSelectElement;
  report();
  if (input === choose) {
    switchDesign(input.value, drafts.get(input.value) ?? starter(challenges[input.value]));
    return;
  }
  if (input instanceof HTMLInputElement && input.type === 'file') {
    void upload(input).catch(error);
    return;
  }
  const key = input.dataset.field;
  if (!key) return;
  const s = d.sites[site];
  const obj = Object.hasOwn(s, key) ? s : d;
  const old = Reflect.get(obj, key);
  const value =
    typeof old === 'boolean'
      ? input.value === '1'
      : typeof old === 'number'
        ? Number(input.value)
        : input.value;
  const result = designSchema.safeParse(
    obj === d
      ? { ...d, [key]: value }
      : { ...d, sites: d.sites.map((r, i) => (i === site ? { ...r, [key]: value } : r)) },
  );
  if (result.success) {
    d = result.data;
    save();
  }
  draw();
  root.querySelector<HTMLSelectElement>('[data-field="' + key + '"]')?.focus({ preventScroll: true });
});
root.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement;
  const { zone, cidr } = input.dataset;
  if (input.id === 'ds-notes') d.notes = input.value;
  else if (input.id === 'ds-author') d.author = input.value;
  else if (zone || cidr) {
    const key = zone || cidr;
    const area = key === 'server' ? d.server : key === 'staff' ? d.sites[site].staff : d.sites[site].guest;
    if (zone) {
      if (!input.validity.valid || !input.value) {
        input.setAttribute('aria-invalid', 'true');
        report('Enter a whole VLAN ID from 2 to 4094. The last valid ID is still in use.');
        return;
      }
      input.removeAttribute('aria-invalid');
      report();
      area.vlan = Number(input.value);
    } else area.cidr = input.value;
    const v = evaluate(d);
    el('metrics').innerHTML = metrics(d, v);
    for (const z of v.zones.filter((z) => z.i === site)) el('hint-' + z.key).innerHTML = zoneHint(z);
    if (el('all')) el('all').innerHTML = zoneTable(v);
  } else return;
  save();
});
window.addEventListener('beforeprint', () => {
  el('paper').innerHTML = paper(d, evaluate(d));
});
window.addEventListener('afterprint', () => el('paper').replaceChildren());
restore();
draw();
