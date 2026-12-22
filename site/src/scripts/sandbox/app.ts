import { synchronize } from '../../lib/sandbox/protocols/clock';
import { chooseLab, exercises } from './chooser';
import { mountExercise } from './workshop';
import { parseIpv6 } from '../../lib/tools/ipv6';
import { resetParameters, syncParameters } from '../../lib/sandbox/networks/parameters';
import { refreshDiscovery } from '../../lib/sandbox/discovery';
import { advance } from '../../lib/sandbox/ethernet';
import { protocolDialog } from './protocols';
import {
  type Activity,
  type Project,
  deviceName,
  emptyProject,
  FILE_LIMIT,
  getDevice,
  numberOf,
  mark,
  readProject,
  start,
} from '../../lib/sandbox/model';
import type { Request, Response } from './engine.worker';
import type { EchoSource } from '../../lib/sandbox/networks/echo';
import type { PingMode } from '../../lib/sandbox/networks/ping-timing';
import { networkNotes } from '../../lib/sandbox/cli';
import { ageSwitchTables, observePing } from '../../lib/sandbox/activities';
import { button, close, dialog, el, field, make, notice, problem } from './dom';
import { DraftStore } from './storage';
import { Playback, renderBoard } from './board';
import { type Change, add, cables, moveDialog, pingDialog, settings } from './controls';
import { Terminal } from './terminal';
import { guide, results, back } from './guide';

interface Entry {
  topology?: string;
  activity: Activity;
  guide: string;
  starter?: string;
}
const catalog: Entry[] = JSON.parse(el('sb-catalog').textContent!);
for (const e of exercises)
  catalog.push({
    ...e,
    activity: { kind: 'network', id: e.id, revision: 1, title: e.title.replace(/^Capstone Project: /, '') },
  });
let updateExercise: ((network: Project) => void) | undefined;
const draftKey = (p: Project) => (p.exercise ? 'exercise:' + p.lesson : (p.lesson ?? 'free'));
const query = new URLSearchParams(location.search);
let entry = catalog.find((item) => item.activity.id === query.get('lab')) ?? catalog[0];
let activity = entry?.activity;
let serialTarget = 0;
let net: Project;
let selected = 0;
let tab: 'console' | 'settings' | 'trace' = 'console';
let temporary = query.has('temporary');
let storage: DraftStore | undefined;
let writeChain = Promise.resolve();
let dirty = false;
let pending = 0;
let revision = 0;
let undo: Project[] = [],
  redo: Project[] = [];
const playback = new Playback(() => net);
const device = () => net.devices.find((d) => d.id === selected);
const disable = (id: string, state: boolean) => {
  el<HTMLButtonElement>(id).disabled = state;
};
const storeLabel = (text: string) => {
  el('storage').textContent = text;
};

function persist() {
  if (!storage || temporary) {
    dirty = true;
    storeLabel('Temporary · download to keep');
    return;
  }
  const db = storage;
  const snapshot = net;
  const last = ++pending;
  dirty = true;
  storeLabel('Saving…');
  writeChain = writeChain
    .then(async () => {
      if (last !== pending || db !== storage) return;
      await db.save(snapshot);
      if (last === pending && db === storage) {
        dirty = false;
        storeLabel('Saved on this device');
      }
    })
    .catch((error) => {
      storage = undefined;
      storeLabel('Save failed · download a copy');
      problem(error);
    });
}
window.addEventListener('beforeunload', (e) => {
  if (dirty) e.preventDefault();
});

const change: Change = (edit, resetTerminal = false) => {
  const next = structuredClone(net);
  edit(next);
  if (next.exercise) syncParameters(net, next);
  synchronize(next);
  notice();
  if (JSON.stringify(next) !== JSON.stringify(net)) {
    revision++;
    // Inspecting a table or clearing a cache shouldn't consume an undo step.
    if (
      JSON.stringify(next.devices) !== JSON.stringify(net.devices) ||
      JSON.stringify(next.links) !== JSON.stringify(net.links) ||
      JSON.stringify(next.serial) !== JSON.stringify(net.serial) ||
      JSON.stringify(next.exercise) !== JSON.stringify(net.exercise) ||
      next.evidence.prediction !== net.evidence.prediction
    ) {
      undo = [...undo.slice(net.exercise ? -59 : -24), net];
      redo = [];
    }
    net = next;
    back();
    playback.clear();
    persist();
  }
  if (resetTerminal) {
    terminal.reset();
    serialTarget = 0;
  }
  render();
};
const terminal = new Terminal(
  change,
  device,
  sendPing,
  (d) => !!net.lesson && activity.kind === 'ios-console' && d.type === 'switch' && serialTarget !== d.id,
);
function openSerial() {
  const cable = net.serial.find((c) => c.sw === selected || c.pc === selected);
  const root = dialog('Serial terminal');
  if (!cable) {
    root.append(make('p', 'Use Cables to connect the PC RS-232 port to the switch console first.'));
    return;
  }
  root.append(
    make('p', '9600 baud · 8 data bits · no parity · 1 stop bit · no flow control'),
    make('p', 'Use the exercise passwords only. Password protection is simulated.'),
    button('Open terminal', () => {
      serialTarget = cable.sw;
      close();
      change((p) => mark(p, 'serial'));
      choose(serialTarget);
      field('command').focus();
    }),
  );
}
const move = (id: number, x: number, y: number) => {
  selected = id;
  change((p) => Object.assign(getDevice(p, id), { x, y }));
};
function choose(id: number) {
  selected = id;
  const d = device();
  switchTab(d?.type === 'pc' ? 'settings' : 'console');
  render();
  if (net.exercise && d) {
    const board = el('board'),
      viewport = board.parentElement!;
    const x = (board.clientWidth * d.x) / 100,
      y = (board.clientHeight * d.y) / 100;
    if (x < viewport.scrollLeft + 55 || x > viewport.scrollLeft + viewport.clientWidth - 55)
      viewport.scrollLeft = x - viewport.clientWidth / 2;
    if (y < viewport.scrollTop + 50 || y > viewport.scrollTop + viewport.clientHeight - 70)
      viewport.scrollTop = y - viewport.clientHeight / 2;
  }
}
function switchTab(kind: typeof tab) {
  tab = kind;
  for (const name of ['console', 'settings', 'trace']) {
    el(name).hidden = name !== tab;
    el(name + '-tab').setAttribute('aria-pressed', String(name === tab));
  }
  if (kind !== 'trace') playback.pause();
  el('packet').hidden = kind !== 'trace' || !el('counter').textContent;
  if (kind === 'console') terminal.display();
  const d = device();
  if (kind === 'settings' && d) settings(net, d, change);
}
function render() {
  updateExercise?.(net);
  if (!device()) selected = net.devices[0]?.id ?? 0;
  if (!selected && tab === 'settings') switchTab('console');
  renderBoard(
    net,
    net.lesson && activity.kind === 'access-vlans' ? activity.groups.map((g) => g.vlan) : [],
    selected,
    choose,
    move,
  );
  const c = net.serial.find((c) => c.sw === selected || c.pc === selected);
  el('serial-panel').hidden = !(net.lesson && activity.kind === 'ios-console') && !c;
  el('serial-state').textContent = c
    ? serialTarget === c.sw
      ? 'Connected · 9600 8N1'
      : 'RS-232 · 9600 8N1'
    : 'Console cable disconnected';
  el('protocols').hidden = !!net.lesson && !net.exercise;
  el('time-panel').hidden =
    !!net.lesson && !net.exercise && activity.kind !== 'mac-learning' && activity.kind !== 'discovery';
  el('age').textContent = net.lesson && activity.kind === 'discovery' ? 'Advance 60 s' : 'Advance 5 min';
  el('time-state').textContent = `${Math.floor(net.clock / 1000)} s · ${net.mac.length} MAC · ${net.arp.length} ARP`;
  terminal.display();
  if (tab === 'settings' && device()) settings(net, device()!, change);
  disable('settings-tab', !selected);
  disable('move', !selected);
  disable('undo', !undo.length);
  disable('redo', !redo.length);
}

function drawGuide() {
  const lesson = !!net.lesson;
  el('project-title').textContent = lesson ? activity.title : 'Free practice';
  el('lab-id').textContent = lesson ? (activity.id.startsWith('PTL-') ? activity.id : 'Capstone') : 'Ethernet';
  const guideLink = el<HTMLAnchorElement>('guide');
  el<HTMLAnchorElement>('lab-id').href = guideLink.href = entry.guide;
  guideLink.hidden = !lesson;
  el('starter').hidden = !lesson || !entry.starter;
  el<HTMLAnchorElement>('starter').href = entry.starter ?? entry.guide;
  updateExercise = undefined;
  document.querySelector('.sb-foot span')!.textContent = net.exercise
    ? 'Network simulator · Live routes, VLANs and packet policies'
    : 'Simulated Ethernet · Connected and static IPv4 routes';
  guide(activity, net, (correct) => {
    change((p) => {
      p.evidence.prediction = correct;
    });
  });
  if (net.exercise)
    updateExercise = mountExercise(activity.id, entry.topology, change, (text) => {
      for (const snapshot of [net, ...undo, ...redo]) if (snapshot.exercise) snapshot.exercise.notes = text;
      revision++;
      persist();
    });
}
function historyStep(from: Project[], to: Project[]) {
  const other = from.pop();
  if (!other) return;
  to.push(net);
  net = other;
  serialTarget = 0;
  revision++;
  terminal.reset();
  playback.clear();
  drawGuide();
  render();
  persist();
}

// Worker requests use independent snapshots. Never install a stale response
// over an edit, undo, file import, or newer check.
let worker: Worker | undefined;
let requestId = 0;
function simulate(req: Request) {
  notice();
  if (!worker) {
    worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = () => {
      worker?.terminate();
      worker = undefined;
      problem(new Error('The simulator worker could not load. Save a copy and reload to retry.'));
    };
  }
  const expected = revision;
  const id = ++requestId;
  worker.onmessage = ({ data }: MessageEvent<{ id: number; response: Response }>) => {
    if (id !== data.id || expected !== revision) return;
    const response = data.response;
    if (response.action === 'error') return problem(new Error(response.message));
    if (response.action === 'check') {
      results(activity, net, response.checks);
      return;
    }
    if (req.action !== 'ping') return;
    net = response.project;
    revision++;
    const { probes } = response;
    if (net.lesson)
      for (const [i, { source, target }] of req.sources.entries())
        observePing(net, activity, source, target, probes[i]);
    back();
    render();
    const summary = probes.map((probe, i) => {
      const { source, target } = req.sources[i];
      const device = getDevice(net, source);
      terminal.recordPing(device, target, probe);
      return `${deviceName(device)} → ${target} · ${probe.replies}/${probe.sent} replies · ${probe.reason}`;
    });
    switchTab('trace');
    playback.load(
      probes.flatMap((probe) => probe.hops).sort((a, b) => a.at - b.at),
      summary.join(' / '),
    );
    persist();
  };
  worker.postMessage({ id, req });
}
// The terminal's single-PC quick check uses a burst. The Ping dialog
// supplies its selected activity timing, including any second sender.
function sendPing(id: number, target: string, mode: PingMode = 'burst', other?: EchoSource) {
  if (!net.exercise || !parseIpv6(target).ok) numberOf(target);
  if (other) numberOf(other.target);
  selected = id;
  render();
  const sources: EchoSource[] = [{ source: id, target }];
  if (other) sources.push(other);
  simulate({ project: net, action: 'ping', sources, mode });
}

function exportFile(data: Blob, suffix: string) {
  const link = make('a');
  link.href = URL.createObjectURL(data);
  link.download = (net.lesson ?? 'Free-practice') + suffix;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function download() {
  exportFile(new Blob([JSON.stringify(net)], { type: 'application/json' }), '.nwp');
  dirty = false;
  notice('NetWaypoint project exported. Open the .nwp file here to resume. Packet Tracer needs its own starter file.');
}

async function loadProject(next: Project, save: boolean, nextEntry = entry) {
  await writeChain;
  if (net && (net.lesson !== next.lesson || !storage)) {
    if (!temporary) {
      try {
        const db = await DraftStore.open(draftKey(next));
        const existing = await db.read();
        if (save && existing && !confirm('Replace the local draft for this workspace?')) return;
        storage = db;
      } catch (error) {
        problem(error);
        return;
      }
    }
  }
  entry = nextEntry;
  activity = entry.activity;
  serialTarget = 0;
  net = next;
  revision++;
  undo = [];
  redo = [];
  selected =
    (net.lesson && activity.kind !== 'access-vlans' ? net.devices.find((d) => d.type === 'pc') : null)?.id ??
    net.devices[0]?.id ??
    0;
  terminal.reset();
  playback.clear();
  switchTab('console');
  const loc = new URL(location.href);
  loc.searchParams.set('lab', net.lesson ?? 'free');
  history.replaceState(null, '', loc);
  drawGuide();
  render();
  if (save) persist();
}

function newProject() {
  const root = dialog('Start a project');
  if (net.exercise)
    root.append(
      button('Reset settings', () => {
        change(resetParameters);
        close();
      }),
    );
  root.append(
    make('p', 'Starting again replaces that workspace’s draft. Save a copy first if you want to keep your edits.'),
  );
  function option(text: string, create: () => Project) {
    root.append(
      button(text, () => {
        const next = create();
        if ((dirty || next.lesson === net.lesson) && !confirm('Start over and replace your current work?')) return;
        close();
        notice();
        void loadProject(next, true);
      }),
    );
  }
  option(
    activity.kind === 'gateway'
      ? 'Guided lab · restore the gateway fault'
      : activity.kind === 'link-diagnostics'
        ? 'Guided lab · restore both link faults'
        : 'Guided lab · wired and addressed',
    () => start(activity),
  );
  option(
    activity.kind === 'network'
      ? 'Build the lab · disconnect all cables and clear hosts'
      : 'Build the lab · unwired PCs',
    () => start(activity, false),
  );
  option('Blank workspace', emptyProject);
  if (storage) {
    const other = make(
      'a',
      net.lesson ? 'Open free practice and its saved draft' : 'Return to the guided lab and its draft',
    );
    other.href = '?lab=' + (net.lesson ? 'free' : activity.id);
    root.append(other);
  }
  root.append(
    button('Save current copy', () => {
      download();
      close();
    }),
  );
}

function storageDialog() {
  const root = dialog('Project storage');
  root.append(
    make(
      'p',
      'Each workspace has one draft on this browser. Download a copy before clearing browser data or moving to another computer. Use fictional settings only.',
    ),
  );
  root.append(
    button('Download .nwp copy', () => {
      download();
      close();
    }),
  );
  if (storage) {
    const db = storage;
    root.append(
      button('Clear this draft and work temporarily', async () => {
        if (!confirm('Delete this local draft? Your open network will remain in memory.')) return;
        try {
          await writeChain;
          await db.save(null);
          temporary = true;
          storage = undefined;
          dirty = true;
          storeLabel('Temporary · download to keep');
          close();
        } catch (error) {
          problem(error);
        }
      }),
    );
  } else {
    root.append(make('p', 'Changes are in memory. Download before leaving.'));
  }
  const temp = make('a', 'Open a separate temporary session ↗');
  temp.href = '?lab=' + (net.lesson ?? 'free') + '&temporary=1';
  temp.target = '_blank';
  temp.rel = 'noopener';
  root.append(temp);
}

async function boot() {
  if (!entry) throw new Error('No supported labs are available.');
  const free = query.get('lab') === 'free';
  let project = free ? emptyProject() : start(activity);
  if (query.get('lab') && !free && query.get('lab') !== activity.id)
    notice('Unknown lab. Showing ' + activity.id + '.');
  if (free && temporary && query.has('studio')) {
    try {
      const raw = JSON.parse(sessionStorage.getItem('netwaypoint-studio:handoff') ?? 'null');
      const { designSchema } = await import('../../lib/studio/design');
      const { projectFor } = await import('../../lib/studio/sandbox');
      project = projectFor(designSchema.parse(raw));
      sessionStorage.removeItem('netwaypoint-studio:handoff');
      const server = project.devices.find(d => d.role === 'Server');
      notice('Design Studio · Temporary LAN and WAN model. Ping ' +
        (server?.type === 'pc' ? server.address.ip : 'HQ-server') +
        ' from staff and guest PCs. Save a copy before leaving. Carrier capacity and redundant units stay in Studio.');
    } catch {
      notice('This temporary handoff is unavailable. Return to Design Studio and open Sandbox again.', true);
    }
  }
  if (!temporary) {
    try {
      const db = await DraftStore.open(draftKey(project));
      const draft = await db.read();
      if (draft) {
        const restored = readProject(draft, activity);
        if (restored.lesson !== project.lesson) throw new Error('Wrong draft.');
        project = restored;
      }
      storage = db;
      storeLabel(draft ? 'Restored on this device' : 'Autosave on this device');
    } catch {
      temporary = true;
      notice('Could not restore local storage. Working temporarily. Download a copy before leaving.', true);
    }
  }
  await loadProject(project, false);
  el('boot').hidden = true;
  // Header controls are rendered before the module and draft database are ready.
  for (const id of ['choose-lab', 'new', 'open', 'save']) disable(id, false);
  el('workspace').hidden = false;
  el('new').onclick = newProject;
  el('choose-lab').onclick = () => chooseLab(temporary);
  el('serial-open').onclick = openSerial;
  el('age').onclick = () => {
    let expired = 0;
    change((p) => {
      if (p.lesson && activity.kind === 'discovery') {
        const previous = refreshDiscovery(p).length;
        advance(p, 60000);
        expired = previous - refreshDiscovery(p).length;
      } else if (p.exercise) {
        const count = () => p.mac.length + (p.runtime?.leases.length ?? 0) + (p.runtime?.nat.length ?? 0);
        const previous = count();
        advance(p, 300000);
        expired = previous - count();
      } else expired = ageSwitchTables(p);
    });
    el('time-state').textContent += ' · ' + expired + ' expired';
  };
  el('storage').onclick = storageDialog;
  el('undo').onclick = () => historyStep(undo, redo);
  el('redo').onclick = () => historyStep(redo, undo);
  el('save').onclick = download;
  el('notes').onclick = () => {
    exportFile(new Blob([networkNotes(net)], { type: 'text/plain;charset=utf-8' }), '-setup.txt');
    notice(
      'Setup notes include the cables, PC addresses and current switch commands. Use Save copy for a project you can reopen.',
    );
  };
  el('open').onclick = () => field('upload').click();
  field('upload').onchange = async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > FILE_LIMIT || !file.name.toLowerCase().endsWith('.nwp'))
        throw new Error('Choose a .nwp project of up to 5 MiB.');
      const raw = JSON.parse(await file.text());
      if (net.exercise && raw?.format !== 'netwaypoint')
        throw new Error('Choose a NetWaypoint network or focused exercise file.');
      const dest = catalog.find((item) => item.activity.id === raw?.lesson) ?? entry;
      const next = readProject(raw, dest.activity);
      if (!confirm('Open this project? It will replace the draft for its workspace.')) return;
      notice();
      await loadProject(next, true, dest);
    } catch (error) {
      problem(error instanceof SyntaxError ? new Error('Invalid .nwp file. Your project is unchanged.') : error);
    }
  };
  for (const type of ['settings', 'console', 'trace'] as const) el(type + '-tab').onclick = () => switchTab(type);
  el('check').onclick = () => simulate({ action: 'check', project: net, activity });
  el('add').onclick = () => add(net, change, choose);
  el('wire').onclick = () => cables(net, selected, change);
  el('move').onclick = () => moveDialog(device()!, move);
  el('ping').onclick = () => pingDialog(net, selected, sendPing, activity?.kind);
  el('protocols').onclick = () => protocolDialog(() => net, selected, change);
  let zoom = 1;
  function resize(factor: number) {
    zoom = factor;
    el('board').style.width = zoom * 100 + '%';
    el('board').style.height = zoom === 1 ? '' : `calc(clamp(22rem, 44vh, 35rem) * ${zoom})`;
    el('fit').textContent = zoom * 100 + '%';
    disable('zoom-in', zoom >= 3);
    disable('zoom-out', zoom <= 1);
  }
  el('zoom-in').onclick = () => resize(zoom + 0.25);
  el('zoom-out').onclick = () => resize(zoom - 0.25);
  el('fit').onclick = () => resize(1);
  resize(1);
}

boot().catch(problem);
