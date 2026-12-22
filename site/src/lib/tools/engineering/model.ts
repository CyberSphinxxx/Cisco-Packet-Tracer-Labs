/** Deterministic, bounded teaching models. All presentation and file I/O stay in the controller. */
export type Inputs = Record<string, string>;
export const MAX_CAPTURE = 4 * 1024 * 1024;
export type Row = (string | number)[];
export interface Field {
  key: string;
  label: string;
  initial: string;
  help?: string;
  options?: string[];
  multiline?: boolean;
  min?: number;
  max?: number;
  decimal?: boolean;
  active?: (input: Inputs) => boolean;
}
export interface Report {
  stats: Record<string, string | number>;
  explanation: string;
  columns: string[];
  rows: Row[];
  /** Each step corresponds to one row. */
  steps?: string[];
  chart?: { label: string; values: number[] };
  layers?: [string, string][];
  heat?: number[][];
  heatTarget?: number;
  rack?: string[];
  graph?: { edges: [string, string, number][]; order: string[]; path: string[] };
}
export interface Experiment {
  fields: Field[];
  alternate: { label: string; values: Inputs };
  capture?: boolean;
  run: (input: Inputs, file?: ArrayBuffer) => Report;
}
export type Suite = Record<string, Experiment>;

export const field = (key: string, label: string, initial: string, help?: string): Field => ({
  key,
  label,
  initial,
  help,
});
export const area = (key: string, label: string, initial: string, help: string): Field => ({
  ...field(key, label, initial, help),
  multiline: true,
});
export const choice = (key: string, label: string, ...options: string[]): Field => ({
  ...field(key, label, options[0]),
  options,
});
export const num = (
  key: string,
  label: string,
  initial: number,
  min: number,
  max: number,
  decimal = false,
): Field => ({ ...field(key, label, String(initial)), min, max, decimal });

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function numberIn(raw: string, label: string, min: number, max: number, decimal = false) {
  const n = Number(raw);
  check(
    (decimal ? /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) : (min < 0 ? /^-?\d+$/ : /^\d+$/).test(raw)) &&
      Number.isFinite(n) &&
      n >= min &&
      n <= max &&
      (decimal || Number.isSafeInteger(n)),
    `${label} requires ${decimal ? 'a number' : 'a whole number'} from ${min} to ${max}.`,
  );
  return n;
}

export function numberedLines(raw: string, limit = 32) {
  const list = raw
    .split(/\r?\n/)
    .map((line, i) => ({ text: line.trim(), number: i + 1 }))
    .filter((line) => line.text);
  check(list.length && list.length <= limit, `Enter 1 to ${limit} nonempty lines.`);
  return list;
}

export function lines(raw: string, limit = 32) {
  return numberedLines(raw, limit).map((line) => line.text);
}

export function records(raw: string, count: number, limit?: number) {
  return numberedLines(raw, limit).map(({ text, number }) => {
    const parts = text.split(/\s+/);
    check(parts.length === count, `Line ${number} needs ${count} space-separated fields.`);
    return parts;
  });
}

export function unique(names: string[]) {
  check(
    names.every((n) => /^[a-z0-9_.-]{1,24}$/i.test(n)),
    'Use names of 1–24 letters, numbers, dots, dashes or underscores.',
  );
  check(new Set(names).size === names.length, 'Each name must be unique.');
}

export const round = (value: number, digits = 2) => Number(value.toFixed(digits));
export function defaults(exp: Experiment): Inputs {
  return Object.fromEntries(exp.fields.map((f) => [f.key, f.initial]));
}

export function evaluate(exp: Experiment, values: Inputs, file?: ArrayBuffer): Report {
  const data: Inputs = {};
  for (const f of exp.fields) {
    if (f.active && !f.active(values)) {
      data[f.key] = f.initial;
      continue;
    }
    if (exp.capture && file && f.key === 'hex') continue;
    const raw = values[f.key] ?? '';
    check(
      raw.length <= (f.multiline ? 65536 : 256),
      `Shorten ${f.label} to ${f.multiline ? '65,536' : '256'} characters.`,
    );
    const v = raw.trim();
    check(v, `Enter ${f.label}.`);
    if (f.options) check(f.options.includes(v), `Choose a valid option for ${f.label}.`);
    if (f.min !== undefined) numberIn(v, f.label, f.min, f.max!, f.decimal);
    // Preserve line numbers and IOS submode indentation in multiline input.
    data[f.key] = f.multiline ? raw : v;
  }
  return exp.run(data, file);
}
