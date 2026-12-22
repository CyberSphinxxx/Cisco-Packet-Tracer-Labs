import { describe, expect, it } from 'vitest';
import { catalogEntry, toolScore, toolWords, TOOL_TYPES } from '../../../src/lib/tools/catalog';
import { IMPLEMENTED_TOOLS, categoryMeta, featuredTools, toolsByCategory } from '../../../src/lib/tools/registry';
import { TOOL_SEO_CONTENT } from '../../../src/lib/tools/seo-content';
import { companionTools, relatedForTool } from '../../../src/lib/seo/graph';

const entries = IMPLEMENTED_TOOLS.map((t) =>
  catalogEntry(
    t.id,
    t.name,
    [t.mode, t.slug, t.shortDescription, categoryMeta(t.category).label, t.difficulty, ...t.keywords].join(' '),
  ),
);

function find(query: string) {
  const tokens = toolWords(query);
  return entries
    .map((entry) => ({ id: entry.id, score: toolScore(entry, tokens) }))
    .filter((hit) => hit.score)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.id);
}

describe('Unified networking tools catalog', () => {
  it('partitions every live tool exactly once and covers each type', () => {
    const ordered = toolsByCategory().flatMap((group) => group.tools);
    expect(ordered).toHaveLength(75);
    expect(new Set(ordered.map((t) => t.slug)).size).toBe(ordered.length);
    expect(new Set(ordered.map((t) => t.mode))).toEqual(new Set(Object.keys(TOOL_TYPES)));
    expect(new Set(featuredTools().map((t) => t.category)).size).toBe(3);
    for (const id of ['T34', 'T49']) expect(ordered.find((t) => t.id === id)?.mode).toBe('simulator');
    for (const id of ['T33', 'T35', 'T43', 'T50']) expect(ordered.find((t) => t.id === id)?.mode).toBe('analyzer');
  });

  it('places the exact name or ID first for each tool, including punctuation and mixed case', () => {
    for (const tool of IMPLEMENTED_TOOLS) {
      expect(find(tool.id), tool.id).toEqual([tool.id.toLowerCase()]);
      expect(find(tool.name.toUpperCase())[0], tool.name).toBe(tool.id.toLowerCase());
    }
    expect(find('t1')).toEqual(['t01']);
    expect(find('Wi Fi')).toEqual(find('wifi'));
    expect(find('Wi-Fi')).toEqual(['t39', 't67']);
    expect(find('EUI64')).toEqual(find('eui-64'));
    expect(find('EUI64')).toHaveLength(2);
    expect(find('subnet calculators')).toContain('t01');
    expect(find('TCP UDP')[0]).toBe('t26');
    expect(find('bgp')[0]).toBe('t52');
    expect(find('zzzz-no-match')).toEqual([]);
  });

  it('makes every tool discoverable from another tool and leads with the lesson topic', () => {
    const inbound = new Set<string>();
    for (const t of IMPLEMENTED_TOOLS) {
      const links = companionTools(t.id);
      expect(links.length, t.id).toBeGreaterThanOrEqual(2);
      expect(new Set(links.map((item) => item.id)).size, t.id).toBe(links.length);
      expect(links.map((item) => item.id)).not.toContain(t.id);
      links.forEach((item) => inbound.add(item.id));
      const topic = TOOL_SEO_CONTENT[t.slug].topicClusterSlug;
      expect(relatedForTool(t.slug)[0]?.href, t.id).toMatch(new RegExp('/topics/' + topic + '/$'));
    }
    expect(IMPLEMENTED_TOOLS.filter(t => !inbound.has(t.id)).map(t => t.id)).toEqual([]);
  });
});
