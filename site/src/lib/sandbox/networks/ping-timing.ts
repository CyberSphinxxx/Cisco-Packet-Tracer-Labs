import type { Project } from '../model';
import { workshops } from '../workshops/catalog';
import { defaults } from '../workshops/core';
import { pairedPingFor, planFor } from './catalog';

export type PingMode = 'burst' | 'spaced' | 'arp' | 'startup';

// Use the original activity settings, independent of the student's saved
// comparison baseline and grade.
function phase(p: Project) {
  const exercise = p.exercise;
  const scenario = exercise && workshops.get(exercise.lesson);
  return exercise && scenario && Object.entries(defaults(scenario)).some(([k, v]) => exercise.values[k] !== v)
    ? 'edited'
    : 'starter';
}

export function defaultPingMode(p: Project, kind?: string): PingMode {
  if (p.runtime?.timed) return p.runtime.autoPing ? 'spaced' : 'burst';
  if (p.exercise) {
    const start = planFor(p.exercise.lesson).startOnPing;
    return p.clock === 0 && p.runtime?.autoPing !== false && start && phase(p) === start ? 'startup' : 'arp';
  }
  return ['gateway', 'static-routing', 'link-diagnostics'].includes(kind ?? '') ? 'arp' : 'burst';
}

// Only the original two stations pinging the same server use this preset.
// Resolve the live devices so renaming, readdressing and file reloads work.
export function pairedPingTiming(p: Project, a: number, b: number, target: string) {
  const pair = p.lesson && pairedPingFor(p.lesson);
  if (!pair || !target) return;
  const station = (slot: number) => p.devices.find((d) => d.type === 'pc' && (p.exercise ? d.slot : d.id) === slot);
  const destination = station(pair.to);
  if (destination?.type !== 'pc' || destination.address.ip !== target) return;

  const order = pair[phase(p)];
  if (!order) return;
  const first = station(order[0])?.id;
  const second = station(order[1])?.id;
  if ((first === a && second === b) || (first === b && second === a)) return { first, gapMs: pair.gapMs };
}
