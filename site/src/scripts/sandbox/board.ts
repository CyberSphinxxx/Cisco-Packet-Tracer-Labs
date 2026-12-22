import { wireless } from '../../lib/sandbox/protocols/wireless';
import {
  type Device,
  type Project,
  deviceName,
  getDevice,
  portName,
  neighbor,
  macOf,
  up,
  PORTS,
} from '../../lib/sandbox/model';
import type { Hop } from '../../lib/sandbox/ethernet';
import { button, el, make, select } from './dom';

export function position(node: HTMLElement, d: Pick<Device, 'x' | 'y'>) {
  node.style.left = d.x + '%';
  node.style.top = d.y + '%';
}

function wires(p: Project, groups: number[], moving?: Device, selected?: number) {
  const air = wireless(p.runtime?.timed ? structuredClone(p) : p, !!p.runtime?.timed);
  p = air.net;
  const svg = document.getElementById('wires')!;
  svg.replaceChildren();
  const tags = el('port-tags');
  tags.replaceChildren();
  for (const c of p.serial) {
    const a = moving?.id === c.pc ? moving : getDevice(p, c.pc);
    const b = moving?.id === c.sw ? moving : getDevice(p, c.sw);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [k, n] of Object.entries({ x1: a.x, y1: a.y - 4, x2: b.x, y2: b.y - 4 })) line.setAttribute(k, n + '%');
    line.classList.add('serial');
    svg.append(line);
    const tag = make('span', 'Console');
    tag.className = 'serial';
    position(tag, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 8 });
    tags.append(tag);
  }
  for (const { a, b } of p.links) {
    const left = moving?.id === a.device ? moving : getDevice(p, a.device);
    const right = moving?.id === b.device ? moving : getDevice(p, b.device);
    const parallels = p.exercise
      ? p.links.filter((l) => [a.device, b.device].includes(l.a.device) && [a.device, b.device].includes(l.b.device))
      : [];
    const offset = parallels.length > 1 ? (parallels.findIndex((l) => l.a === a) - (parallels.length - 1) / 2) * 3 : 0;
    const dy = Math.abs(left.x - right.x) >= Math.abs(left.y - right.y) ? offset : 0;
    const dx = dy ? 0 : offset;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [key, n] of Object.entries({ x1: left.x + dx, y1: left.y + dy, x2: right.x + dx, y2: right.y + dy }))
      line.setAttribute(key, n + '%');
    const client = air.clients.get(left.id) ?? air.clients.get(right.id);
    if (client?.beacon) {
      line.setAttribute('stroke-dasharray', '5 4');
      if (!moving && (!p.exercise || selected === a.device || selected === b.device)) {
        const tag = make('span', 'Wi-Fi · ch ' + client.beacon.settings.channel);
        tag.append(make('b', client.beacon.quality + '%'));
        position(tag, { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 });
        tags.append(tag);
      }
      svg.append(line);
      continue;
    }
    if (!up(p, a)) line.classList.add('down');
    svg.append(line);
    for (const [d, end, peer] of [
      [left, a, right],
      [right, b, left],
    ] as const) {
      if (p.exercise) {
        if (d.id !== (moving?.id ?? selected) && peer.id !== (moving?.id ?? selected)) continue;
        if (d.type === 'pc' || (peer.type !== 'pc' && d.id !== (moving?.id ?? selected))) continue;
        const tag = make('span', portName(d, end.port));
        if (d.type === 'switch') {
          const access = d.running.ports[end.port];
          tag.append(make('b', access.trunk ? 'Trunk' : 'VLAN ' + access.vlan));
        }
        const weight = offset < 0 ? 0.33 : offset > 0 ? 0.67 : 0.5;
        position(tag, { x: d.x + (peer.x - d.x) * weight + dx, y: d.y + (peer.y - d.y) * weight + dy });
        tags.append(tag);
        continue;
      }
      if (d.type !== 'switch') continue;
      const tag = make('span', PORTS[end.port]);
      const port = d.running.ports[end.port];
      if (port.explicit || port.vlan !== 1) {
        const active = d.vlans.some((v) => v.id === port.vlan);
        tag.append(make('b', active ? 'VLAN ' + port.vlan : 'Inactive'));
        tag.dataset.group = String(groups.indexOf(port.vlan));
      }
      const weight = peer.type === 'switch' ? 0.34 : p.serial.length ? 0.5 : 0.57;
      position(tag, { x: d.x + (peer.x - d.x) * weight, y: d.y + (peer.y - d.y) * weight });
      tags.append(tag);
    }
  }
}

export function renderBoard(
  p: Project,
  groups: number[],
  selected: number,
  choose: (id: number) => void,
  move: (id: number, x: number, y: number) => void,
) {
  const nodes = el('nodes');
  const board = el('board');
  board.classList.toggle('network', !!p.exercise);
  const widest = Math.max(...['pc', 'switch', 'router'].map((t) => p.devices.filter((d) => d.type === t).length));
  board.style.minWidth = p.exercise ? Math.max(21, Math.min(6, widest) * 8.4) + 'rem' : '';
  board.classList.toggle(
    'two-lans',
    p.devices.some((d) => d.type === 'router') && p.devices.filter((d) => d.type === 'switch').length > 1,
  );
  const picker = select('device');
  const focused = (document.activeElement as HTMLElement)?.dataset.node;
  nodes.replaceChildren();
  picker.replaceChildren();
  picker.disabled = !p.devices.length;
  el('empty').hidden = !!p.devices.length;
  let live = 0;
  const air = wireless(p.runtime?.timed ? structuredClone(p) : p, !!p.runtime?.timed);
  for (const l of air.net.links) if (up(air.net, l.a)) live++;
  const total = air.net.links.length + [...air.clients.values()].filter((x) => x.error).length;
  el('network-status').textContent = `${p.devices.length} devices · ${live}/${total} links up`;
  wires(p, groups, undefined, selected);
  for (const d of p.devices) {
    const name = deviceName(d);
    const b = button('', () => choose(d.id), 'node');
    b.dataset.node = String(d.id);
    b.dataset.kind = d.type;
    b.classList.toggle('upper', d.y >= 22 && d.y < 40);
    const info =
      d.type === 'pc'
        ? d.address.ip || d.address.v6 || 'Set IPv4'
        : (d.role ?? (d.type === 'router' ? 'Router' : 'L2 switch'));
    if (d.type === 'pc') {
      const peer = neighbor(p, { device: d.id, port: 0 });
      const sw = peer && getDevice(p, peer.device);
      b.setAttribute(
        'aria-description',
        peer && sw?.type === 'switch'
          ? portInfo(p, d, 0) + ' · VLAN ' + sw.running.ports[peer.port].vlan
          : portInfo(p, d, 0),
      );
    }
    b.setAttribute('aria-pressed', String(d.id === selected));
    const link = air.clients.get(d.id);
    const signal =
      link?.error ??
      (link?.beacon
        ? deviceName(link.beacon.ap) + ' · ' + link.beacon.settings.ssid + ' · ' + link.beacon.quality + '%'
        : '');
    if (signal) b.setAttribute('aria-description', signal);
    b.title = [name, d.role, signal, 'Select or drag to move'].filter(Boolean).join(' · ');
    const art =
      (document.getElementById('art-' + d.role?.replace(' ', '-')) as HTMLTemplateElement | null) ??
      el<HTMLTemplateElement>('art-' + d.type);
    b.append(art.content.cloneNode(true), make('b', name), make('small', info));
    position(b, d);
    nodes.append(b);
    picker.add(new Option(name, String(d.id), false, d.id === selected));
    if (b.dataset.node === focused) b.focus({ preventScroll: true });
    b.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      const area = board.getBoundingClientRect();
      const preview = { ...d };
      b.setPointerCapture(e.pointerId);
      let drag = false;
      b.onpointermove = (ev) => {
        if (!drag && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return;
        drag = true;
        b.classList.add('drag');
        preview.x = Math.max(10, Math.min(90, d.x + ((ev.clientX - e.clientX) * 100) / area.width));
        preview.y = Math.max(12, Math.min(75, d.y + ((ev.clientY - e.clientY) * 100) / area.height));
        position(b, preview);
        wires(p, groups, preview);
      };
      b.onpointerup = b.onpointercancel = (ev) => {
        b.onpointermove = b.onpointerup = b.onpointercancel = null;
        b.classList.remove('drag');
        if (!drag) return;
        if (ev.type === 'pointerup') move(d.id, preview.x, preview.y);
        else {
          position(b, d);
          wires(p, groups, undefined, selected);
        }
      };
    };
  }
  picker.onchange = () => choose(Number(picker.value));
}

export function portInfo(p: Project, d: Device, i: number) {
  const end = { device: d.id, port: i };
  const peer = neighbor(p, end);
  if (!peer) return 'Unconnected';
  const other = getDevice(p, peer.device);
  return `${deviceName(other)} ${portName(other, peer.port)} · ${up(p, end) ? 'Up' : 'Down'}`;
}

export class Playback {
  private hops: Hop[] = [];
  private index = 0;
  private timer?: number;
  private animation?: Animation;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private summary = '';
  constructor(private project: () => Project) {
    el('play').onclick = () => (this.timer ? this.pause() : this.play());
    el('next').onclick = () => {
      this.pause();
      this.draw(this.index + 1);
    };
    el('previous').onclick = () => {
      this.pause();
      this.draw(this.index - 1);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    this.clear();
  }
  clear() {
    this.load([], 'Send a ping from a PC to inspect each delivery.');
  }
  load(hops: Hop[], summary: string) {
    this.pause();
    this.hops = hops;
    this.summary = summary;
    this.draw(0);
    if (hops.length > 1 && !this.reduced.matches) this.play();
  }
  pause() {
    clearInterval(this.timer);
    this.timer = undefined;
    el('play').textContent = 'Play';
    this.animation?.cancel();
  }
  private play() {
    if (this.index >= this.hops.length - 1) this.index = 0;
    el('play').textContent = 'Pause';
    this.timer = window.setInterval(() => {
      this.draw(this.index + 1);
      if (this.index === this.hops.length - 1) this.pause();
    }, 780);
    this.draw(this.index);
  }
  private draw(i: number) {
    this.index = i;
    const hop = this.hops[i];
    const p = this.project();
    el('counter').textContent = hop ? `${i + 1} / ${this.hops.length}` : '';
    el<HTMLButtonElement>('previous').disabled = i <= 0;
    el<HTMLButtonElement>('next').disabled = i >= this.hops.length - 1;
    el<HTMLButtonElement>('play').disabled = this.hops.length < 2;
    const packet = el('packet');
    packet.hidden = !hop;
    const panel = el('event');
    panel.replaceChildren(make('strong', this.summary));
    if (!hop) return;
    const src = getDevice(p, hop.from.device);
    const dst = getDevice(p, hop.to.device);
    const { frame } = hop;
    panel.append(
      make(
        'div',
        `${hop.at} ms · ${frame.protocol} · ${deviceName(src)} ${portName(src, hop.from.port)} → ${deviceName(dst)} ${portName(dst, hop.to.port)}`,
      ),
      make('code', frame.sourceIP + ' → ' + frame.targetIP),
      make(
        'code',
        macOf(frame.from, frame.fromPort) +
          ' → ' +
          (frame.to === null ? 'ffff.ffff.ffff' : macOf(frame.to, frame.toPort)) +
          (frame.ttl ? ' · TTL ' + frame.ttl : ''),
      ),
      make('p', hop.detail),
    );
    this.animation?.cancel();
    position(packet, dst);
    if (!this.reduced.matches && this.timer)
      this.animation = packet.animate(
        [src, dst].map((n) => ({ left: n.x + '%', top: n.y + '%' })),
        { duration: 600 },
      );
  }
}
