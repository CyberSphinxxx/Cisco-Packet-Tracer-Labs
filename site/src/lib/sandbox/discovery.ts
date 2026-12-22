import {
  type Project,
  type Activity,
  type Switch,
  type Router,
  type Endpoint,
  type Device,
  atPort,
  deviceName,
  getDevice,
  up,
  mark,
  portName,
  neighbor,
} from './model';
type Protocol = 'lldp' | 'cdp';
type Equipment = Switch | Router;
type Cache = NonNullable<Project['neighbors']>;
const interval = { cdp: 60000, lldp: 30000 };
const lifetime = { cdp: 180000, lldp: 120000 };
function participates(d: Device, index: number, protocol: Protocol, tx: boolean) {
  if (d.type === 'pc') return false;
  const cfg = d.running,
    port = cfg.ports[index];
  return protocol === 'cdp'
    ? cfg.cdp !== false && port.cdp !== false
    : !!cfg.lldp && (tx ? port.transmit : port.receive) !== false;
}
export function refreshDiscovery(p: Project) {
  const cache: Cache = [];
  const receive = (local: Endpoint, remote: Endpoint, protocol: Protocol) => {
    const d = getDevice(p, local.device),
      peer = getDevice(p, remote.device);
    if (!participates(d, local.port, protocol, false) || peer.type === 'pc') return;
    const old = p.neighbors?.find(
      (x) => x.protocol === protocol && atPort(x.local, local) && atPort(x.remote, remote) && x.at <= p.clock,
    );
    if (participates(peer, remote.port, protocol, true)) {
      const last = old?.at ?? p.clock;
      const at = last + Math.floor((p.clock - last) / interval[protocol]) * interval[protocol];
      cache.push({ local, remote, protocol, at });
    } else if (old && p.clock - old.at < lifetime[protocol]) cache.push(old);
    else if (old && protocol === 'cdp') mark(p, 'age-cdp');
  };
  for (const { a, b } of p.links) {
    if (!up(p, a)) continue;
    for (const protocol of ['cdp', 'lldp'] as const) {
      receive(a, b, protocol);
      receive(b, a, protocol);
    }
  }
  p.neighbors = cache;
  return cache;
}
export function discoveryConfig(cfg: Equipment['running']) {
  return [...(cfg.cdp === false ? ['no cdp run'] : []), ...(cfg.lldp ? ['lldp run'] : [])];
}
export function portConfig(port: Equipment['running']['ports'][number]) {
  return [
    ...(port.cdp === false ? [' no cdp enable'] : []),
    ...(port.transmit === false ? [' no lldp transmit'] : []),
    ...(port.receive === false ? [' no lldp receive'] : []),
  ];
}
export function setDiscovery(p: Project, d: Equipment, command: string, ports: number[]) {
  const match = /^(no )?(cdp run|lldp run|cdp enable|lldp transmit|lldp receive)$/i.exec(command);
  if (!match) return false;
  const state = !match[1],
    setting = match[2].toLowerCase();
  refreshDiscovery(p);
  if (setting === 'cdp run') {
    d.running.cdp = state;
    if (!state) mark(p, 'disable-cdp');
  } else if (setting === 'lldp run') d.running.lldp = state;
  else {
    if (!ports.length) throw new Error('Select an interface first.');
    const key = setting === 'cdp enable' ? 'cdp' : setting === 'lldp transmit' ? 'transmit' : 'receive';
    for (const index of ports) d.running.ports[index][key] = state;
  }
  refreshDiscovery(p);
  return true;
}
export function showDiscovery(p: Project, d: Equipment, arg: string) {
  const m = /^(cdp|lldp)(?: (neighbors?(?: detail)?|entry [\w-]+|interface(?:s)?(?: \S+)?))?$/i.exec(arg);
  if (!m) return;
  const protocol = m[1].toLowerCase() as Protocol,
    op = m[2]?.toLowerCase(),
    name = protocol.toUpperCase();
  const cache = refreshDiscovery(p);
  if (protocol === 'lldp' ? !d.running.lldp : d.running.cdp === false) return name + ' is not enabled.';
  if (!op)
    return `${name} update every ${interval[protocol] / 1000} seconds · holdtime ${lifetime[protocol] / 1000} seconds`;
  if (op.startsWith('interface')) {
    const target = op.split(' ')[1]?.replace('fastethernet', 'fa').replace('gigabitethernet', 'gi');
    return (
      d.running.ports
        .flatMap((_, i) => {
          const label = portName(d, i);
          if (target && label.toLowerCase() !== target) return [];
          return [
            label +
              ' · TX ' +
              (participates(d, i, protocol, true) ? 'on' : 'off') +
              ' · RX ' +
              (participates(d, i, protocol, false) ? 'on' : 'off'),
          ];
        })
        .join('\n') || 'Unknown interface.'
    );
  }
  const filter = op.startsWith('entry ') ? op.slice(6) : undefined;
  const rows = cache
    .filter((x) => x.local.device === d.id && x.protocol === protocol)
    .flatMap((x) => {
      const peer = getDevice(p, x.remote.device);
      if (peer.type === 'pc' || (filter && filter !== deviceName(peer).toLowerCase())) return [];
      const address =
        peer.type === 'router' ? peer.running.ports[x.remote.port].ip : peer.running.svis.find((s) => !s.down)?.ip;
      const time = Math.ceil((x.at + lifetime[protocol] - p.clock) / 1000);
      const row = [
        deviceName(peer),
        portName(d, x.local.port),
        time + 's',
        peer.type === 'router' ? 'R' : 'B',
        portName(peer, x.remote.port),
      ].join('   ');
      return filter || op.endsWith('detail')
        ? [row, '  Management address: ' + (address || 'unassigned') + ' · NetWaypoint simulated ' + peer.type]
        : [row];
    });
  if (rows.length) {
    mark(p, protocol === 'cdp' ? 'read-cdp' : 'read-lldp');
    if (filter || op.endsWith('detail')) mark(p, 'read-detail');
  }
  return [
    'Device ID   Local port   Hold   Capability   Remote port',
    ...rows,
    'Total entries: ' + rows.filter((row) => !row.startsWith('  ')).length,
  ].join('\n');
}
export function discoveryChecks(p: Project, a: Extract<Activity, { kind: 'discovery' }>) {
  // Check fresh advertisements so a stale neighbor cannot earn credit.
  p.neighbors = [];
  const cache = refreshDiscovery(p);
  const node = (end: Endpoint) => p.devices.find((d) => deviceName(d) === a.nodes[end.device - 1].name);
  const test = (title: string, pass: boolean, detail: string) => ({
    title,
    pass,
    detail: pass ? 'Confirmed.' : detail,
  });
  const results = a.cables.map(({ a: left, b: right }) => {
    const first = node(left),
      second = node(right);
    const title = a.nodes[left.device - 1].name + ' ↔ ' + a.nodes[right.device - 1].name;
    if (
      !first ||
      !second ||
      first.type !== a.nodes[left.device - 1].type ||
      second.type !== a.nodes[right.device - 1].type
    )
      return test(title, false, 'Restore the named devices.');
    const src = { ...left, device: first.id },
      dst = { ...right, device: second.id };
    const peer = neighbor(p, src);
    const wired = !!peer && atPort(peer, dst) && up(p, src);
    if (second.type === 'pc')
      return test(
        title,
        wired && !participates(first, src.port, 'cdp', true),
        'Keep the PC connected and stop CDP on its access port.',
      );
    return test(
      title,
      wired && [src, dst].every((end) => cache.some((x) => x.protocol === a.protocol && atPort(x.local, end))),
      'Check both ports and ' + a.protocol.toUpperCase() + ' on both ends.',
    );
  });
  const seen = p.evidence.observed;
  results.push(
    test(
      'Inspect the map',
      seen.includes('read-cdp') && seen.includes('read-detail'),
      'Read the CDP map and the detailed neighbor report.',
    ),
  );
  if (a.protocol === 'lldp')
    results.push(
      test(
        'LLDP only',
        seen.includes('read-lldp') && p.devices.every((d) => d.type === 'pc' || d.running.cdp === false),
        'Turn off CDP on all three devices and read the LLDP table.',
      ),
    );
  else
    results.push(
      test(
        'Advertisement lifetime',
        seen.includes('age-cdp'),
        'Disable CDP on S3, advance simulated time, inspect S1 and restore advertisements.',
      ),
    );
  return results;
}
