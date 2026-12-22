import { dialog, el, input, make } from './dom';
export interface Entry {
  id: string;
  title: string;
  guide: string;
  starter?: string;
  topology?: string;
}
export const exercises: Entry[] = JSON.parse(el('sb-exercises').textContent!);

export function chooseLab(temporary: boolean) {
  const root = dialog('Choose a lab');
  const networks: { activity: Entry }[] = JSON.parse(el('sb-catalog').textContent!);
  root.append(
    make(
      'p',
      temporary
        ? 'Temporary session. Download a copy before switching.'
        : 'Each lab has a separate draft on this device.',
    ),
  );
  const search = input(root, 'Search by name or lab number', '', 'search');
  const list = make('div', undefined, 'sb-library');
  const count = make('small');
  count.setAttribute('role', 'status');
  root.append(count, list);
  const groups: [string, { id: string; title: string }[]][] = [
    [
      'Editable networks',
      [
        ...[...networks.map((n) => n.activity), ...exercises.filter((x) => x.id.startsWith('PTL-'))].sort((a, b) =>
          a.id.localeCompare(b.id),
        ),
        { id: 'free', title: 'Free practice' },
      ],
    ],
    ['Editable capstones', exercises.filter((x) => !x.id.startsWith('PTL-'))],
  ];
  const render = () => {
    list.replaceChildren();
    let shown = 0;
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    for (const [group, entries] of groups) {
      const matches = entries.filter((item) =>
        terms.every((term) => (item.id + ' ' + item.title + ' ' + group).toLowerCase().includes(term)),
      );
      if (!matches.length) continue;
      list.append(make('h3', group));
      for (const item of matches) {
        const link = make('a', item.id.startsWith('PTL-') ? item.id + ' · ' + item.title : item.title);
        link.href = '?lab=' + encodeURIComponent(item.id) + (temporary ? '&temporary=1' : '');
        list.append(link);
        shown++;
      }
    }
    count.textContent = shown ? shown + ' available' : 'No matches. Try a different term.';
    list.scrollTop = 0;
  };
  search.oninput = render;
  render();
  search.focus();
}
