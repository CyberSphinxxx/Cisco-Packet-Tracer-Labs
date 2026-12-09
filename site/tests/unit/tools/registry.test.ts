import { describe, expect, it } from 'vitest';
import {
  ALL_TOOLS,
  IMPLEMENTED_TOOLS,
  TOOL_CATEGORIES,
  featuredTools,
  toolBySlug,
} from '../../../src/lib/tools/registry';
import { calculateIpv4Subnet } from '../../../src/lib/tools/ipv4';
import { navItems, searchIndex } from '../../../src/lib/site';
import { realRepo } from '../../helpers/repo';
import vectors from '../../fixtures/tools-test-vectors.json';

describe('tools registry', () => {
  const repo = realRepo();
  const realLabIds = new Set(repo.labs.map((l) => l.id));

  it('defines all 30 tools with unique IDs and slugs', () => {
    expect(ALL_TOOLS).toHaveLength(30);
    expect(new Set(ALL_TOOLS.map((t) => t.id)).size).toBe(30);
    expect(new Set(ALL_TOOLS.map((t) => t.slug)).size).toBe(30);
    for (const t of ALL_TOOLS) {
      expect(t.slug).toMatch(/^[a-z0-9-]+$/);
      expect(TOOL_CATEGORIES.some((c) => c.id === t.category)).toBe(true);
      expect(t.howItWorks.length).toBeGreaterThan(0);
      expect(t.sources.length).toBeGreaterThan(0);
    }
  });

  it('references only real existing lab IDs', () => {
    for (const t of ALL_TOOLS) {
      for (const id of t.relatedLabIds) {
        expect(realLabIds.has(id), `${t.id} references missing lab ${id}`).toBe(true);
      }
    }
  });

  it('exposes all 30 implemented tools via toolBySlug and featuredTools', () => {
    expect(IMPLEMENTED_TOOLS).toHaveLength(30);
    for (const t of IMPLEMENTED_TOOLS) {
      expect(toolBySlug(t.slug)?.id).toBe(t.id);
    }
    for (const f of featuredTools(IMPLEMENTED_TOOLS)) {
      expect(f.implemented).toBe(true);
    }
  });

  it('integrates Tools into navItems and searchIndex without losing existing entries', () => {
    const nav = navItems();
    expect(nav.some((n) => n.label === 'Tools' && n.href.endsWith('/tools/'))).toBe(true);

    const idx = searchIndex(repo);
    expect(idx.entries.some((e) => e.kind === 'lab' && e.id === 'PTL-0001')).toBe(true);
    expect(idx.entries.some((e) => e.url.endsWith('/network-explorer/'))).toBe(true);
    expect(idx.entries.some((e) => e.url.endsWith('/tools/'))).toBe(true);
    for (const t of IMPLEMENTED_TOOLS) {
      expect(idx.entries.some((e) => e.url.endsWith(`/tools/${t.slug}/`))).toBe(true);
    }
  });
});

describe('T01 vertical slice against ipv4Subnet vectors', () => {
  it('matches all expected ipv4Subnet test vectors', () => {
    for (const v of vectors.ipv4Subnet) {
      const res = calculateIpv4Subnet(v.input);
      expect(res.ok, v.input).toBe(true);
      if (!res.ok) continue;
      expect(res.data.network).toBe(v.network);
      expect(res.data.mask).toBe(v.mask);
      expect(res.data.wildcard).toBe(v.wildcard);
      expect(res.data.broadcast).toBe(v.broadcast);
      expect(res.data.firstUsable).toBe(v.first);
      expect(res.data.lastUsable).toBe(v.last);
      expect(res.data.totalAddresses).toBe(v.total);
      expect(res.data.usableHosts).toBe(v.usable);
    }
  });
});
