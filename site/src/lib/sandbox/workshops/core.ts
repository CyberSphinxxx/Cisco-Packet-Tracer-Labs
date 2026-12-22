export type Values = Record<string, string>;
export type Field = { label: string; options: string[] };
export type Event = { pass: boolean; message: string };
export type Probe = { title: string; pass: boolean; events: Event[] };
export type Scenario = { goal: string; fields: Record<string, Field>; run: (settings: Values) => Probe[] };
export type Library = Record<string, Scenario>;

export function field(label: string, choices = 'Off|On'): Field {
  return { label, options: choices.split('|') };
}
export function event(pass: boolean, message: string, failure?: string): Event {
  return { pass, message: !pass && failure ? failure : message };
}
// A probe ends at its first fault. Independent probes always run from the same snapshot.
export function probe(title: string, ...path: Event[]): Probe {
  const fault = path.findIndex((step) => !step.pass);
  return { title, pass: fault < 0, events: fault < 0 ? path : path.slice(0, fault + 1) };
}
export function scenario(goal: string, fields: Scenario['fields'], run: Scenario['run']): Scenario {
  return { goal, fields, run };
}
export function defaults(s: Scenario): Values {
  return Object.fromEntries(Object.entries(s.fields).map(([key, f]) => [key, f.options[0]]));
}
export function enabled(name: string, state: string) {
  return event(state === 'On', name + ' enabled', name + ' disabled');
}
export function matches(name: string, a: string, b: string) {
  return event(a === b, `${name} · ${a} ↔ ${b}${a === b ? ' matched' : ' mismatch'}`);
}
export function path(name: string, via: string, target: string) {
  return event(
    via === target,
    `${name} via ${via}`,
    via === 'None' ? `${name} · No matching route` : `${name} via ${via} · next hop does not reach the destination`,
  );
}
export function network(ip: string, prefix: number) {
  const bits = ip.split('.').reduce((n, x) => n * 256 + Number(x), 0);
  const size = 2 ** (32 - prefix);
  return { first: Math.floor(bits / size) * size, last: Math.floor(bits / size) * size + size - 1, bits, size };
}
export function sameLan(a: string, b: string, prefix: number) {
  const net = network(a, prefix);
  return net.first === network(b, prefix).first && net.bits > net.first && net.bits < net.last;
}
