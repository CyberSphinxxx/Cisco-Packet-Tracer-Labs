import { foundations, type PairedPing, type Plan } from './plans';
import { advanced } from './advanced';
import { capstones } from './capstones';

function equipment(id: string): Plan | undefined {
  const n = Number(id.slice(4));
  return foundations[n] ?? advanced[n] ?? capstones[id];
}

export function pairedPingFor(id: string): PairedPing | undefined {
  // The legacy gateway activity numbers its devices directly.
  if (id === 'PTL-0014') return { to: 6, gapMs: 50, starter: [4, 3] };
  return equipment(id)?.pairedPing;
}

export function planFor(id: string): Plan {
  const plan = equipment(id);
  if (!plan) throw new Error('No equipment list for ' + id);
  return plan;
}
