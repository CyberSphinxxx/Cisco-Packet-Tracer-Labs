import { createHash } from 'node:crypto';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { activitySchema, deviceName, start, type Activity, type Project, type PC } from '../../src/lib/sandbox/model';
import { execute, type Session } from '../../src/lib/sandbox/cli';
import { advance, pcPing } from '../../src/lib/sandbox/ethernet';
import { sendPings } from '../../src/lib/sandbox/networks/echo';
import { defaultPingMode } from '../../src/lib/sandbox/networks/ping-timing';
import { setTimed } from '../../src/lib/sandbox/protocols/clock';
import { savedRadio } from '../../src/lib/sandbox/protocols/wireless';
import { associateDhcp } from '../../src/lib/sandbox/protocols/dhcp';
import { solve } from './sandbox-solution';

interface Observed {
  sha256: string;
  devices: number;
  ios: [string, string, string, { vlans?: number[]; full?: string[]; snooping?: boolean; sourceMac?: boolean }?][];
  pings: [string, string, string, number | null, string | null][];
}
type ActivitySamples = { path: string; starter: Observed; completed: Observed };
const root = '../maintenance/sandbox/';
const capture = JSON.parse(readFileSync(root + 'packet-tracer-samples.json', 'utf8'));
const samples: Record<string, ActivitySamples> = capture.activities;
interface Recheck {
  sha256: string;
  rounds: string[];
  probes: { source: string; target: string; received: number[]; timeouts: number[]; unreachable: number[] }[];
}
const rechecks: { version: string; sentPerRound: number; captures: Record<string, Recheck> } = JSON.parse(
  readFileSync(root + 'packet-tracer-rechecks.json', 'utf8'),
);
interface ArpRun {
  sha256: string;
  at: string[];
  probes: [string, string, number, number][];
}
const arpRuns: { version: string; captures: Record<string, ArpRun> } = JSON.parse(
  readFileSync(root + 'packet-tracer-arp-rechecks.json', 'utf8'),
);

// A clock snapshot, a retry across four one-second steps, and a settled
// snapshot. These are model checkpoints, not estimates of PT wall time.
function replay(p: Project, source: number, target: string) {
  setTimed(p, true);
  const initial = pcPing(p, source, target);
  advance(p, 2000);
  // Give any switched path its listening/learning interval before retry.
  const bridges = p.runtime!.timers.filter((t) => t.kind === 'stp' || t.kind === 'lacp');
  advance(p, Math.max(0, ...bridges.map((t) => t.ready - p.clock)));
  const retry = pcPing(p, source, target, true).replies;
  advance(p, 10000);
  return { initial, retry, settled: pcPing(p, source, target).replies };
}

function consoleLines(p: Project, id: number, lines: string) {
  const d = p.devices.find((t) => t.id === id);
  if (!d || d.type === 'pc') throw new Error('Missing IOS device');
  let state: Session = { mode: 'user' };
  let out = '';
  for (const cmd of lines.split(/\r?\n/)) {
    const result = execute(p, d, state, cmd);
    state = result.session;
    out = result.output;
  }
  return out;
}
function configure(p: Project, lab: Activity, path: string) {
  switch (lab.kind) {
    case 'network':
      solve(p);
      break;
    case 'access-vlans':
    case 'ios-console':
      consoleLines(p, 1, readFileSync(path + '/configs/S1.txt', 'utf8').trimEnd() + '\n');
      break;
    case 'gateway':
      (p.devices.find((t) => t.type === 'pc') as PC).address.gateway = lab.lans[0].gateway;
      break;
    case 'discovery':
      if (lab.protocol === 'lldp')
        for (const d of p.devices) if (d.type !== 'pc') consoleLines(p, d.id, 'en\nconf t\nlldp run\nno cdp run\nend');
      break;
    case 'link-diagnostics':
      consoleLines(p, 1, 'en\nconf t\nint gi0/1\nno shut\nend');
      consoleLines(p, 2, 'en\nconf t\nint fa0/1\nspeed 100\nduplex full\nend');
      break;
    case 'static-routing':
      if (lab.exercise === 'trace')
        consoleLines(p, 3, 'en\nconf t\nip route 192.168.10.0 255.255.255.0 10.1.23.1\nend');
      else {
        (p.devices[4] as PC).address.gateway = '10.20.0.1';
        consoleLines(
          p,
          2,
          'en\nconf t\nno ip route 0.0.0.0 0.0.0.0 172.16.12.5\nip route 0.0.0.0 0.0.0.0 172.16.12.1\nend',
        );
        consoleLines(p, 1, 'en\nconf t\nip route 10.30.0.0 255.255.255.0 172.16.13.2\nend');
      }
      break;
  }
}
function compare(id: string, activity: ActivitySamples, kind: 'starter' | 'completed') {
  const path = '../' + activity.path,
    obs = activity[kind];
  const lab: Activity = existsSync(path + '/sandbox.json')
    ? activitySchema.parse(JSON.parse(readFileSync(path + '/sandbox.json', 'utf8')))
    : { id, kind: 'network', title: id, revision: 1 };
  const p = start(lab);
  if (kind === 'completed') configure(p, lab, path);
  if (
    [
      'PTL-0035',
      'PTL-0088',
      'PTL-0036',
      'PTL-0067',
      'secure-home-small-office-network',
      'hospitality-hotel-wifi-vlan-network',
    ].includes(id)
  ) {
    for (const d of p.devices) d.radio = savedRadio(p, d, kind);
    if (id === 'PTL-0035' && kind === 'starter') p.exercise!.values.dhcp = 'On';
    associateDhcp(p, true);
  }
  const find = (name: string) => p.devices.find((d) => deviceName(d).toLowerCase() === name.toLowerCase());
  const cli = obs.ios.map(([name, command, status, fields]) => {
    // The console lesson starts with a single unnamed switch. The student
    // assigns its hostname as part of the exercise.
    const d = find(name) ?? (lab.kind === 'ios-console' ? p.devices.find((node) => node.type === 'switch') : undefined);
    if (!d || d.type === 'pc') return [name, command, status, 'missing'];
    let result,
      output = '';
    try {
      output = consoleLines(structuredClone(p), d.id, 'en\n' + command);
      result = output ? 'output' : 'empty';
    } catch (error) {
      if (!(error instanceof Error) || !/(invalid input|try show|unsupported|type \?|use show)/i.test(error.message))
        throw error;
      result = 'rejected';
    }
    const label = id + ' ' + kind + ' ' + name;
    if (fields?.vlans)
      expect(
        Array.from(output.matchAll(/^\s*(\d+)\s+[\w-]+\s+active/gm), (m) => +m[1]).filter((v) => v > 1 && v < 1002),
        label,
      ).toEqual(fields.vlans);
    if (fields?.full)
      expect(Array.from(output.matchAll(/^([\d.]+)\s+\d+\s+FULL\//gm), (m) => m[1]).sort(), label).toEqual(fields.full);
    if (fields?.snooping !== undefined) expect(output.includes('snooping is enabled'), label).toBe(fields.snooping);
    if (fields?.sourceMac !== undefined)
      expect(/Source Mac Validation\s+: Enabled/.test(output), label).toBe(fields.sourceMac);
    return [name, command, status, result];
  });
  const key = id + ' ' + kind;
  const recheck = rechecks.captures[key];
  if (recheck) {
    expect(recheck.sha256).toBe(obs.sha256);
    expect(recheck.rounds).toHaveLength(3);
    expect(recheck.probes.map((t) => [t.source, t.target])).toEqual(obs.pings.map(([name, ip]) => [name, ip]));
  }
  const clients = obs.pings.map(([name, , , , source]) => {
    const byAddress = source ? p.devices.filter((d) => d.type === 'pc' && d.address.ip === source) : [];
    return find(name) ?? (byAddress.length === 1 ? byAddress[0] : undefined);
  });
  const requests = obs.pings.flatMap(([, target], index) => {
    const device = clients[index];
    if (device?.type !== 'pc') return [];
    return [{ index, source: device.id, target }];
  });
  function run(project: Project, manualGap?: number) {
    const inputs = requests.map(({ source, target }, i) =>
      manualGap === undefined ? { source, target } : { source, target, startMs: i * manualGap },
    );
    const packets = sendPings(project, inputs, defaultPingMode(project, lab.kind));
    return new Map(requests.map((r, i) => [r.index, packets[i]]));
  }
  // Every primary result comes from the same default as the browser,
  // including IPv6 and the probes with independent retry captures.
  const liveDefault = structuredClone(p);
  const automatic = run(liveDefault);
  const retryDefault = recheck && run(liveDefault);
  const settledDefault = recheck && run(liveDefault);
  const simultaneous = run(structuredClone(p), 0);
  const repeat = arpRuns.captures[key];
  if (repeat) {
    expect(repeat.sha256, key).toBe(obs.sha256);
    const live = structuredClone(p);
    // The independent second capture had different launch timings. Keep
    // testing it separately with the original manual controls.
    const initial = run(live, key === 'PTL-0022 starter' ? 50 : 0);
    const warm = run(live, 0);
    expect(
      obs.pings.map(([name, ip], i) => [name, ip, initial.get(i)?.replies, warm.get(i)?.replies]),
      key,
    ).toEqual(repeat.probes);
  }
  const probes = obs.pings.map(([name, ip, why, cold], index) => {
    const d = clients[index];
    if (!d || d.type !== 'pc') return [name, ip, cold, null, 'missing source', why];
    const packet = automatic.get(index)!;
    const result = pcPing(structuredClone(p), d.id, ip);
    if (recheck) {
      const observed = recheck.probes[index];
      const label = [id, kind, name, ip].join(' ');
      expect(deviceName(d), label).toBe(name);
      if (cold !== null) expect(observed.received[0], label).toBe(cold);
      for (const [i, count] of observed.received.entries())
        expect(count + observed.timeouts[i] + observed.unreachable[i], label).toBe(rechecks.sentPerRound);
      const { initial, retry, settled } = replay(structuredClone(p), d.id, ip);
      expect([initial.replies, retry, settled], label).toEqual(observed.received);
      expect(
        [packet.replies, retryDefault?.get(index)?.replies, settledDefault?.get(index)?.replies],
        label + ' default ping and retries',
      ).toEqual(observed.received);
      expect(result.replies, label + ' immediate forwarding').toBe(settled);
      return [
        name,
        ip,
        cold ?? observed.received[0],
        packet.replies,
        packet.reason,
        why,
        retry,
        settled,
        result.replies,
      ];
    }
    expect(Boolean(packet.replies), key + ' immediate forwarding ' + name).toBe(Boolean(result.replies));
    return [name, ip, cold, packet.replies, packet.reason, why];
  });
  const parallel = probes.map((_, i) => simultaneous.get(i)?.replies);
  return { actual: obs.devices, model: p.devices.length, cli, probes, parallel };
}
test('compares the captured Packet Tracer samples with each editable activity', () => {
  const report: Record<string, ReturnType<typeof compare>> = {};
  for (const [id, activity] of Object.entries(samples))
    for (const kind of ['starter', 'completed'] as const) {
      const sample = activity[kind];
      expect(sample, id + ' ' + kind).toBeDefined();
      expect(
        createHash('sha256')
          .update(readFileSync('../' + activity.path + '/assets/' + kind + '.pkt'))
          .digest('hex'),
        id,
      ).toBe(sample.sha256);
      report[id + ' ' + kind] = compare(id, activity, kind);
    }
  expect(Object.keys(samples).filter((id) => /^PTL-/.test(id))).toHaveLength(101);
  expect(Object.keys(report)).toHaveLength(222);
  expect(rechecks.version).toBe(capture.version);
  expect(arpRuns.version).toBe(capture.version);
  expect(Object.keys(arpRuns.captures)).toHaveLength(32);
  expect(Object.values(arpRuns.captures).flatMap((r) => r.probes)).toHaveLength(54);
  for (const key of Object.keys(arpRuns.captures)) expect(report[key], key).toBeDefined();
  expect(rechecks.sentPerRound).toBe(4);
  expect(Object.values(report).flatMap((r) => r.probes)).toHaveLength(326);
  expect(Object.keys(rechecks.captures)).toHaveLength(6);
  for (const key of Object.keys(rechecks.captures)) expect(report[key], key).toBeDefined();
  expect(Object.values(rechecks.captures).flatMap((r) => r.probes)).toHaveLength(9);
  // Unmatched sources, unfinished live pings and different results are
  // enumerated separately. Never discard mismatches or assert they passed.
  const unmatched: string[] = [],
    differences: string[] = [],
    timingSensitive: string[] = [],
    unmappedCli: string[] = [];
  for (const [key, row] of Object.entries(report)) {
    for (const [device, cmd, captured, actual] of row.cli) {
      const label = key + ' ' + device + ' ' + cmd;
      if (actual === 'missing') unmappedCli.push(label);
      else expect(actual, label).toBe(captured);
    }
    for (const [i, [device, ip, captured, actual]] of row.probes.entries()) {
      const label = key + ' ' + device + ' ' + ip;
      if (captured !== row.parallel[i]) timingSensitive.push(label);
      if (captured === null || actual === null) unmatched.push(label);
      else if (captured !== actual) differences.push(label + ' expected ' + captured + ', received ' + actual);
    }
  }
  const unresolved = { unmatched, differences, timingSensitive, unmappedCli };
  if (process.env.NWP_COMPARE_REPORT)
    writeFileSync(process.env.NWP_COMPARE_REPORT + '.gaps', JSON.stringify(unresolved, null, 2) + '\n');
  expect(unmatched).toEqual([]);
  expect(differences).toEqual([]);
  const previous = JSON.parse(readFileSync(root + 'packet-tracer-differences.json', 'utf8'));
  expect(timingSensitive).toEqual(previous.timingSensitive);
  for (const key of ['unmatched', 'differences', 'unmappedCli'] as const) {
    expect(
      unresolved[key].filter((item) => !previous[key].includes(item)),
      key,
    ).toEqual([]);
  }
  if (process.env.NWP_COMPARE_REPORT) writeFileSync(process.env.NWP_COMPARE_REPORT, JSON.stringify(report, null, 1));
}, 90000);
