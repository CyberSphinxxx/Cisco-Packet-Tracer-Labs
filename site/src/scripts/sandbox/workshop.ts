import { scenarioFor } from '../../lib/sandbox/networks/build';
import { liveProbes } from '../../lib/sandbox/protocols/verification';
import { setParameter } from '../../lib/sandbox/networks/parameters';
import { equipmentList, setupChecks } from '../../lib/sandbox/networks/checks';
import type { Project } from '../../lib/sandbox/model';
import type { Probe } from '../../lib/sandbox/workshops/core';
import type { Change } from './controls';
import { el, make, options } from './dom';
function describe(result: Probe) {
  return (
    (result.pass ? 'Passed' : 'Failed') +
    ' · ' +
    result.title +
    '\n' +
    result.events.map((step) => '  ' + step.message).join('\n')
  );
}

export function mountExercise(
  id: string,
  topology: string | undefined,
  change: Change,
  writeNotes: (text: string) => void,
) {
  const s = scenarioFor(id);
  el('tasks').append(el<HTMLTemplateElement>('workshop').content.cloneNode(true));
  el('goal').textContent = s.goal;
  if (topology) {
    el<HTMLImageElement>('topology').onerror = () => (el('diagram').hidden = true);
    el<HTMLImageElement>('topology').src = el<HTMLAnchorElement>('expand').href = topology;
  } else el('diagram').hidden = true;
  const controls = new Map<string, HTMLSelectElement>();
  const notes = el<HTMLTextAreaElement>('journal');
  el('mark').onclick = () =>
    change((p) => {
      p.exercise!.baseline = { ...p.exercise!.values };
    });
  notes.oninput = () => writeNotes(notes.value);
  for (const [key, f] of Object.entries(s.fields)) {
    const select = options(
      el('parameters'),
      f.label,
      [...f.options].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map((value) => [value, value]),
    );
    select.name = key;
    controls.set(key, select);

    select.onchange = () => change((p) => setParameter(p, key, select.value));
  }
  return (network: Project) => {
    const current = network.exercise!;
    const { tests, ref } = setupChecks(network, id);
    const issues = tests.filter((x) => !x.pass);
    el('equipment').textContent = equipmentList(ref);
    el('physical').textContent = issues.length
      ? issues[0].title + ' · ' + issues[0].detail
      : 'Equipment, cables and addresses match the current settings.';
    el('physical').classList.toggle('passed', !issues.length);
    for (const [key, select] of controls) select.value = current.values[key];
    if (notes.value !== current.notes) notes.value = current.notes;
    const results = liveProbes(network, ref),
      before = s.run(current.baseline);
    const passed = results.filter((x) => x.pass).length;
    el('score').textContent = `${passed} of ${results.length} checks passed`;
    el('score').classList.toggle('all-pass', passed === results.length && !issues.length);
    const root = el('observations'),
      changes = el('comparison-body');
    const expanded = Array.from(root.querySelectorAll('details')).map((d) => d.open);
    root.replaceChildren();
    changes.replaceChildren();
    const edits = Object.entries(s.fields).filter(([k]) => current.values[k] !== current.baseline[k]);
    for (const [key, setting] of edits)
      changes.append(make('p', setting.label + ' · ' + current.baseline[key] + ' → ' + current.values[key]));
    el('changes').textContent = edits.length
      ? `${edits.length} changed since baseline · ${before.filter((x) => x.pass).length} originally passed`
      : 'Protocol checks update live. Check results also tests your network.';
    const first = results.findIndex((x) => !x.pass);
    results.forEach((result, i) => {
      const item = make('details', undefined, 'sb-probe'),
        summary = make('summary');
      item.open = expanded[i] === true || (!expanded.length && first === i);
      const badge = make('span', result.pass ? 'Pass' : 'Fail', result.pass ? 'good' : 'bad');
      summary.append(badge, make('span', result.title));
      item.append(summary);
      const list = make('ol');
      for (const event of result.events) list.append(make('li', event.message, event.pass ? '' : 'fault'));
      item.append(list);
      root.append(item);
      const prior = before[i];
      if (describe(prior) !== describe(result))
        changes.append(make('pre', 'Before · ' + describe(prior) + '\nNow · ' + describe(result)));
    });
    if (!edits.length) changes.append(make('p', 'The protocol configuration matches the baseline.'));
  };
}
