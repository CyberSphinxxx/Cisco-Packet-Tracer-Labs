import type { ToolMode } from './types';

export const TOOL_TYPES: Record<ToolMode, string> = {
  analyzer: 'Analyzer',
  calculator: 'Calculator',
  converter: 'Converter',
  generator: 'Generator',
  planner: 'Planner',
  practice: 'Practice',
  reference: 'Reference',
  simulator: 'Simulator',
  visualizer: 'Visualizer',
};

// Tokenize both the query and catalog in the same way. Treat a slash as a
// separator (TCP/UDP), but keep the number in EUI-64 attached to the name.
export function toolWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\bwi[\s-]*fi\b/g, 'wifi')
    .replace(/\beui[\s-]*64\b/g, 'eui64')
    .replace(/\bip[\s-]*v([46])\b/g, 'ipv$1')
    .replace(/\bt([1-9])\b/g, 't0$1')
    .replace(
      /\b(analyzer|calculator|converter|generator|planner|reference|simulator|visualizer|subnet|router|route|mask|port|address|command|network|packet)s\b/g,
      '$1',
    )
    .replace(/\baddresses\b/g, 'address')
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !/^(and|for|the|to|a|of|tools?)$/.test(word));
}

export function catalogEntry(id: string, name: string, terms: string) {
  const title = toolWords(name);
  return { id: id.toLowerCase(), title, words: new Set([...title, ...toolWords(terms)]) };
}

// Exact IDs and titles precede partial names, then keyword and topic matches.
// Equal scores retain the curated order from the registry.
export function toolScore(entry: ReturnType<typeof catalogEntry>, query: string[]): number {
  if (!query.length) return 1;
  if (query.length === 1 && query[0] === entry.id) return 5;
  if (entry.title.join(' ') === query.join(' ')) return 5;
  if (query.every((q, i) => entry.title[i]?.startsWith(q))) return 4;
  if (query.every((q) => entry.title.some((word) => word.startsWith(q)))) return 3;
  for (const q of query) {
    if (entry.id.startsWith(q) || entry.words.has(q)) continue;
    if (![...entry.words].some((word) => word.startsWith(q))) return 0;
  }
  return 2;
}
