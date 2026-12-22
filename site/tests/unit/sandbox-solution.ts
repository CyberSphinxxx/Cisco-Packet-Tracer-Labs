import { type Project } from '../../src/lib/sandbox/model';
import { workshops } from '../../src/lib/sandbox/workshops/catalog';
import { setParameter } from '../../src/lib/sandbox/networks/parameters';
export function solve(p: Project) {
  const s = workshops.get(p.lesson!)!,
    fields = Object.entries(s.fields);
  const values: Record<string, string> = {};
  function search(i: number): boolean {
    if (i === fields.length) return s.run(values).every((probe) => probe.pass);
    const [key, field] = fields[i];
    return field.options.some((value) => {
      values[key] = value;
      return search(i + 1);
    });
  }
  if (!search(0)) throw new Error('No solution');
  for (const [k, v] of Object.entries(values)) setParameter(p, k, v);
  return p;
}
