import {
  defaults,
  evaluate,
  MAX_CAPTURE,
  type Inputs,
  type Report,
  type Suite,
} from '../../lib/tools/engineering/model';
import { el, downloadTextFile, renderKvGrid } from './ui-helpers';
import '../../styles/engineering.css';

function topology(graph: NonNullable<Report['graph']>, stage: number) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const names = [...new Set(graph.edges.flatMap(([a, b]) => [a, b]))];
  const compact =
    names.length <= 6 && names.every((n) => n.length <= 2) && graph.edges.every((e) => e[2] < 1000);
  svg.setAttribute('viewBox', compact ? '0 0 360 240' : '0 0 540 310');
  if (!compact) svg.classList.add('eng-dense');
  function draw(tag: string, attrs: Record<string, number | string>, label = '') {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    node.textContent = label;
    svg.append(node);
  }
  function point(name: string) {
    const angle = Math.PI + (2 * Math.PI * names.indexOf(name)) / names.length;
    return compact
      ? [180 + 144 * Math.cos(angle), 120 + 86 * Math.sin(angle)]
      : [270 + 210 * Math.cos(angle), 155 + 116 * Math.sin(angle)];
  }
  const settled = graph.order.slice(0, stage + 1);
  // Paint cost labels last so crossing links never obscure the text.
  const labels: { x: number; y: number; w: number }[] = [];
  for (const [a, b, w] of graph.edges) {
    const [x1, y1] = point(a),
      [x2, y2] = point(b);
    const active =
      settled.includes(a) &&
      settled.includes(b) &&
      graph.path.includes(a) &&
      graph.path.includes(b) &&
      Math.abs(graph.path.indexOf(a) - graph.path.indexOf(b)) === 1;
    draw('line', {
      x1,
      y1,
      x2,
      y2,
      stroke: active ? 'var(--tag-green)' : 'var(--line-strong)',
      'stroke-width': active ? 5 : 2,
    });
    for (const f of [0.4, 0.6, 0.5, 0.3, 0.7, 0.2, 0.8]) {
      const x = x1 + (x2 - x1) * f,
        y = y1 + (y2 - y1) * f;
      if (
        names.some((n) => {
          const [nx, ny] = point(n);
          return Math.hypot(x - nx, y - ny) < 32 + String(w).length * 3;
        })
      )
        continue;
      if (
        labels.some(
          (l) =>
            Math.abs(x - l.x) < (String(w).length + String(l.w).length) * 5 + 8 && Math.abs(y - l.y) < 24,
        )
      )
        continue;
      labels.push({ x, y, w });
      break;
    }
  }
  for (const { x, y, w } of labels) draw('text', { x, y, class: 'eng-cost' }, String(w));
  for (const n of names) {
    const [x, y] = point(n);
    draw('circle', {
      cx: x,
      cy: y,
      r: 24,
      fill: settled.includes(n) ? 'var(--tag-green-bg)' : 'var(--surface)',
      stroke: settled.includes(n) ? 'var(--tag-green)' : 'var(--line-strong)',
      'stroke-width': graph.order[stage] === n ? 5 : 2,
    });
    draw('text', { x, y, class: n.length > 3 ? 'eng-long-id' : '' }, n);
  }
  return svg;
}

function render(report: Report, output: HTMLElement) {
  const { stats, explanation, columns, rows, steps, chart, graph, layers, rack, heat } = report;
  const cards = renderKvGrid(Object.entries(stats).map(([label, v]) => ({ label, value: String(v) })));
  const figure = el('div', 'eng-figure');
  const trace = el('div', 'eng-trace');
  const scroll = el('div', 'tool-table-wrap');
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', 'Detailed results');
  const table = el('table', 'tool-table');
  const head = table.createTHead().insertRow();
  for (const col of columns) {
    const th = el('th', '', col);
    th.scope = 'col';
    head.append(th);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const cell of row) tr.insertCell().textContent = String(cell);
  }
  if (rows.length) scroll.append(table);
  else scroll.append(el('p', 'tool-banner', 'No results match this filter.'));
  if (layers) {
    const strip = el('div', 'eng-layers');
    for (const [key, value] of layers) {
      const part = el('div');
      part.append(el('strong', '', key), el('span', '', value));
      strip.append(part);
    }
    figure.append(strip);
  }
  if (rack) {
    const diagram = el('ol', 'eng-rack');
    diagram.setAttribute('aria-label', 'Rack elevation, highest unit first');
    rack.forEach((device, i) => {
      const item = el('li', device ? 'occupied' : '');
      item.append(el('span', '', `U${i + 1}`), el('strong', '', device || 'Free'));
      diagram.prepend(item);
    });
    figure.append(diagram);
  }
  if (heat && report.heatTarget !== undefined) {
    const target = report.heatTarget;
    const grid = el('div', 'eng-heat');
    grid.setAttribute('role', 'table');
    grid.setAttribute('aria-label', 'Signal at each cell center in dBm');
    for (const values of heat) {
      const row = el('div');
      row.setAttribute('role', 'row');
      for (const value of values) {
        const cell = el(
          'span',
          value >= target + 10 ? 'strong' : value >= target ? 'good' : value >= target - 8 ? 'fair' : 'weak',
          String(Math.floor(value)),
        );
        cell.setAttribute('role', 'cell');
        cell.setAttribute(
          'aria-label',
          `${Math.floor(value)} dBm, ${value >= target ? 'meets' : 'below'} target`,
        );
        row.append(cell);
      }
      grid.append(row);
    }
    const container = el('div', 'eng-scroll');
    container.tabIndex = 0;
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', 'Coverage heatmap');
    container.append(grid);
    const zoom = el('button', 'btn tool-btn-sm eng-zoom', 'Show RSSI values');
    zoom.onclick = () => {
      const expanded = grid.classList.toggle('eng-expanded');
      zoom.textContent = expanded ? 'Fit entire floor' : 'Show RSSI values';
      container.scrollLeft = 0;
    };
    figure.append(
      container,
      zoom,
      el(
        'p',
        'tool-help',
        `RSSI in dBm, rounded down. Green ≥ ${target + 10} · Blue ≥ ${target} · Amber ≥ ${target - 8} · Red below ${target - 8}. Underlined cells miss the target.`,
      ),
    );
  }
  if (chart) {
    const bars = el('div', 'eng-bars');
    const max = Math.max(1, ...chart.values);
    chart.values.forEach((v, i) => {
      const bar = el('div');
      bar.title = `${rows[i][0]} · ${v}`;
      bar.style.height = (v / max) * 100 + '%';
      bars.append(bar);
    });
    bars.setAttribute('aria-hidden', 'true');
    figure.append(
      el('h3', '', chart.label),
      bars,
      el('div', 'eng-axis', `${rows[0][0]} → ${rows.at(-1)![0]}  ·  Peak ${Math.max(...chart.values)}`),
    );
  }
  if (steps?.length) {
    const controls = el('div', 'tool-actions');
    const back = el('button', 'btn tool-btn-sm', 'Previous');
    const next = el('button', 'btn tool-btn-sm', 'Next');
    const slider = el('input');
    slider.type = 'range';
    slider.setAttribute('aria-label', 'Simulation step');
    slider.min = '1';
    slider.max = String(steps.length);
    const caption = el('p', 'eng-caption');
    caption.setAttribute('role', 'status');
    controls.append(back, slider, next);
    trace.append(controls, caption);
    const seek = (index: number) => {
      slider.value = String(index + 1);
      back.disabled = index === 0;
      next.disabled = index === steps.length - 1;
      caption.textContent = `${index + 1} / ${steps.length} · ${steps[index]}`;
      for (const [i, row] of [...body.rows].entries()) row.classList.toggle('eng-selected', i === index);
      if (graph) {
        const diagram = topology(graph, index);
        const current = figure.querySelector('svg');
        if (current) current.replaceWith(diagram);
        else {
          const links = el('details', 'eng-links');
          links.append(
            el('summary', '', 'Link costs'),
            el('p', 'tool-help', graph.edges.map(([a, b, w]) => `${a}–${b} (${w})`).join(' · ')),
          );
          const region = el('div', 'eng-scroll');
          region.tabIndex = 0;
          region.setAttribute('role', 'region');
          region.setAttribute('aria-label', 'Router topology. Link costs are listed below.');
          region.append(diagram);
          figure.append(region, links);
        }
      }
      figure
        .querySelectorAll('.eng-bars > div')
        .forEach((bar, i) => bar.classList.toggle('eng-selected', i === index));
    };
    next.onclick = () => seek(+slider.value);
    back.onclick = () => seek(+slider.value - 2);
    slider.oninput = () => seek(+slider.value - 1);
    seek(0);
  }
  output.replaceChildren(cards, figure, trace, el('p', 'eng-note', explanation), scroll);
}

export function mountEngineering(root: HTMLElement, slug: string, id: string, suite: Suite) {
  const experiment = suite[id];
  if (!experiment) throw new Error('Missing model for ' + id);
  const grid = el('div', 'tool-grid eng-grid');
  const inputs = el('section', 'tool-panel');
  const fields = el('div', 'eng-fields');
  const results = el('section', 'tool-panel');
  const output = el('div', 'eng-output');
  const hint = el('p', 'tool-help eng-table-hint', 'Scroll horizontally for more columns.');
  hint.hidden = true;
  const updateHint = () => {
    const table = output.querySelector('.tool-table-wrap');
    hint.hidden = !table || table.scrollWidth <= table.clientWidth + 1;
  };
  const header = el('div', 'tool-results-head');
  // The header follows the panel width without resizing when a hint appears.
  new ResizeObserver(updateHint).observe(header);
  const save = el('button', 'btn tool-btn-sm', 'Save report');
  header.append(el('h2', '', 'Results'), save);
  results.append(header, output);
  const controls = new Map<string, HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>();
  const file = el('input', 'tool-input');
  let binary: ArrayBuffer | undefined,
    generation = 0;
  const error = el('p', 'tool-error');
  error.id = id + '-error';
  error.setAttribute('role', 'alert');
  const status = el('span', 'sr-only');
  status.setAttribute('role', 'status');
  const clearReport = (message: string) => {
    save.disabled = true;
    save.onclick = null;
    output.replaceChildren();
    error.hidden = false;
    error.textContent = message;
    status.textContent = '';
  };
  const update = () => {
    if (file.files?.length && !binary) return;
    const values = Object.fromEntries([...controls].map(([k, c]) => [k, c.value]));
    for (const f of experiment.fields) {
      const control = controls.get(f.key)!;
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-errormessage');
      if (f.active) {
        control.disabled = !f.active(values);
        control.parentElement!.hidden = control.disabled;
      }
    }
    try {
      const report = evaluate(experiment, values, binary);
      render(report, output);
      output.querySelector('.tool-table-wrap')?.before(hint);
      updateHint();
      status.textContent = Object.entries(report.stats)
        .map(([k, v]) => k + ' ' + v)
        .join(', ');
      error.hidden = true;
      save.disabled = false;
      save.onclick = () =>
        downloadTextFile(
          slug + '.txt',
          [
            ...Object.entries(report.stats).map(([k, v]) => k + ' ' + v),
            report.explanation,
            '',
            report.columns.join('\t'),
            ...report.rows.map((r) => r.join('\t')),
            ...(report.heat
              ? [
                  '',
                  'Signal at cell centers (dBm)',
                  ...report.heat.map((row) => row.map((v) => Math.floor(v)).join('\t')),
                ]
              : []),
            ...(report.graph
              ? ['', 'Links and costs', ...report.graph.edges.map((edge) => edge.join('\t'))]
              : []),
          ].join('\n'),
        );
    } catch (err) {
      clearReport(err instanceof Error ? err.message : 'Check the inputs.');
      const field = experiment.fields.find((f) => error.textContent?.includes(f.label));
      const invalid = field && controls.get(field.key);
      if (invalid) {
        invalid.setAttribute('aria-invalid', 'true');
        invalid.setAttribute('aria-errormessage', error.id);
      }
    }
  };
  inputs.append(el('h2', '', 'Inputs'));
  if (experiment.capture) {
    const wrap = el('div', 'tool-field');
    file.type = 'file';
    file.accept = '.pcap,.cap';
    file.id = id + '-file';
    const label = el('label', '', 'Classic Ethernet PCAP · up to 4 MiB');
    label.htmlFor = file.id;
    file.onchange = async () => {
      const token = ++generation,
        selected = file.files?.[0];
      binary = undefined;
      controls.get('hex')!.disabled = Boolean(selected);
      if (!selected) return update();
      if (selected.size > MAX_CAPTURE) return clearReport('Choose a file up to 4 MiB.');
      clearReport('Reading locally…');
      try {
        const data = await selected.arrayBuffer();
        if (token !== generation) return;
        binary = data;
        update();
      } catch {
        if (token === generation) clearReport('Could not read that file.');
      }
    };
    wrap.append(
      label,
      file,
      el('p', 'tool-help', 'Only use captures you may inspect. Reset to return to hex input.'),
    );
    inputs.append(wrap);
  }
  for (const f of experiment.fields) {
    const wrapper = el('div', f.min === undefined ? 'tool-field eng-wide' : 'tool-field');
    const control = f.options
      ? el('select', 'tool-input')
      : f.multiline
        ? el('textarea', 'tool-textarea tool-textarea-mono')
        : el('input', 'tool-input');
    if (control instanceof HTMLSelectElement) {
      for (const option of f.options!) control.add(new Option(option, option));
    } else {
      control.autocomplete = 'off';
      control.spellcheck = false;
      if (control instanceof HTMLTextAreaElement)
        control.rows = Math.max(4, Math.min(10, f.initial.split('\n').length + 1));
      if (control instanceof HTMLInputElement && f.min !== undefined && f.min >= 0) {
        control.type = 'number';
        control.inputMode = f.decimal ? 'decimal' : 'numeric';
        control.min = String(f.min);
        control.max = String(f.max);
        control.step = f.decimal ? 'any' : '1';
      }
    }
    control.id = id + '-' + f.key;
    const label = el('label', '', f.label);
    label.htmlFor = control.id;
    wrapper.append(label, control);
    if (f.help) {
      const help = el('p', 'tool-help', f.help);
      help.id = control.id + '-help';
      control.setAttribute('aria-describedby', help.id);
      wrapper.append(help);
    }
    control.oninput = update;
    controls.set(f.key, control);
    fields.append(wrapper);
  }
  const load = (changes: Inputs = {}) => {
    generation++;
    file.value = '';
    binary = undefined;
    const values = { ...defaults(experiment), ...changes };
    for (const [key, control] of controls) {
      control.value = values[key];
      control.disabled = false;
    }
    update();
  };
  const actions = el('div', 'tool-actions');
  const example = el('button', 'btn tool-btn-sm', experiment.alternate.label);
  const reset = el('button', 'btn tool-btn-sm', 'Reset example');
  example.onclick = () => load(experiment.alternate.values);
  reset.onclick = () => load();
  actions.append(example, reset);
  inputs.append(
    fields,
    error,
    actions,
    el('p', 'tool-help', 'Results update locally as you edit. Example buttons replace all inputs.'),
    status,
  );
  const jump = el('button', 'btn tool-btn-sm eng-jump', 'View results');
  const edit = el('button', 'btn tool-btn-sm eng-jump', 'Edit inputs');
  inputs.tabIndex = -1;
  results.tabIndex = -1;
  function moveTo(panel: HTMLElement) {
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }
  error.tabIndex = -1;
  jump.onclick = () =>
    moveTo(error.hidden ? results : (inputs.querySelector<HTMLElement>('[aria-invalid="true"]') ?? error));
  edit.onclick = () => moveTo(inputs);
  actions.append(jump);
  header.append(edit);
  grid.append(inputs, results);
  root.append(grid);
  load();
}
