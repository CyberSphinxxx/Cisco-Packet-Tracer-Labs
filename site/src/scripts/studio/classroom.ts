import { type Design, type Brief, briefSchema, starter, readSubmission, money } from '../../lib/studio/design';
import { evaluate } from '../../lib/studio/evaluate';
import { esc, option, table, button } from './views';

export function classroom(b: Brief) {
  return `<section class="ds-card">
    <h2>Classroom challenge</h2>
    <p>Share a brief as a file. Each team opens it here, designs its network, adds an alias in Proposal and downloads a submission. Load the same brief before comparing entries. Files stay on this device.</p>
    <div class="ds-actions">${button('brief-file', 'Download current brief')}<label class="ds-upload">Open brief<input id="ds-brief-file" type="file" accept=".json"></label></div>
    <h3>Compare submissions</h3>
    <label>Choose up to 30 designs for ${esc(b.title)}<input id="ds-entries" type="file" accept=".json" multiple></label>
    <div id="ds-results" role="status"></div>
    <p>Ranked by mandatory outcomes, score, then lowest cost. Scores are recalculated locally. Review reasoning separately before assigning grades.</p>
  </section>
  <section class="ds-card ds-below">
    <h2>Create a custom brief</h2>
    <p>Start from the current requirements. The first number represents headquarters. Include up to three branches. Check feasibility before sharing.</p>
    <form id="ds-create">
      <label>Challenge name<input name="title" value="${esc(b.title)}" maxlength="60" required></label>
      <label>Scenario<textarea name="story" maxlength="500" required>${esc(b.story)}</textarea></label>
      <div class="ds-fields">
        <label>People per site (1–500)<input name="people" required maxlength="24" value="${b.people.join(', ')}"></label>
        <label>First-year budget ($)<input type="number" required name="budget" min="1000" max="2000000" value="${b.budget}"></label>
        <label>Growth (%)<input type="number" required min="1" max="100" name="growth" value="${b.growth}"></label>
        <label>Mbps per employee<input type="number" required min="1" max="10" name="mbps" value="${b.mbps}"></label>
        <label>Availability (%)<select name="target">${briefSchema.shape.target.options.map((t) => option(t, b.target, t)).join('')}</select></label>
      </div>
      <button class="ds-primary">Start custom challenge</button>
    </form>
  </section>`;
}

export function custom(form: HTMLFormElement) {
  const data = new FormData(form);
  const people = String(data.get('people'))
    .split(',')
    .map((n) => (/^\d+$/.test(n.trim()) ? Number(n) : 0));
  const result = briefSchema.safeParse({
    ...Object.fromEntries(data),
    people,
    budget: Number(data.get('budget')),
    growth: Number(data.get('growth')),
    mbps: Number(data.get('mbps')),
  });
  if (!result.success)
    throw new Error('Enter a name and scenario, with one to four comma-separated site sizes from 1 to 500.');
  return starter(result.data);
}
export async function readFile(file: File) {
  if (file.size > 64000) throw new Error('Choose a Studio JSON file smaller than 64 KB.');
  try {
    return JSON.parse(await file.text()) as unknown;
  } catch {
    throw new Error('Unable to read this JSON file.');
  }
}
export async function ranking(files: File[], brief: Brief) {
  if (files.length > 30) throw new Error('Compare up to 30 submissions at a time.');
  const rows: { d: Design; file: string; v: ReturnType<typeof evaluate> }[] = [];
  const bad: string[] = [];
  for (const f of files) {
    try {
      const d = readSubmission(await readFile(f), brief);
      rows.push({ d, file: f.name, v: evaluate(d) });
    } catch {
      bad.push(esc(f.name));
    }
  }
  rows.sort((a, b) => Number(b.v.ready) - Number(a.v.ready) || b.v.score - a.v.score || a.v.total - b.v.total);
  return (
    (bad.length ? '<p class="warn">Skipped invalid or mismatched files — ' + bad.join(', ') + '</p>' : '') +
    (rows.length
      ? table(
          ['Rank', 'Team / file', 'Brief', 'Score', 'Year one', 'Review'],
          rows.map(({ d, file, v }, i) => [
            i + 1,
            esc(d.author || file),
            v.ready ? 'Met' : 'Revise',
            v.score,
            money(v.total),
            `<details><summary>Details</summary>${esc(file)} · ${d.architecture} · ${d.routing}<p>${esc(d.notes)}</p>${v.checks
              .filter((c) => c.points !== c.earned)
              .map((c) => c.title)
              .join(', ')}</details>`,
          ]),
        )
      : '')
  );
}
