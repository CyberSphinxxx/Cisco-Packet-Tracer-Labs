import { describe, expect, it } from 'vitest';
import { getRepository } from '../../src/lib/content/repository';
import {
  relatedForDoc,
  relatedForLab,
  relatedForPracticeSet,
  relatedForReference,
  relatedForTool,
  relatedForTopic,
  validateSeoGraph,
} from '../../src/lib/seo/graph';
import { REFERENCE_SHEETS } from '../../src/lib/seo/references-data';
import { TOPIC_HUBS } from '../../src/lib/seo/topics-data';
import { searchIndex } from '../../src/lib/site';
import { IMPLEMENTED_TOOLS } from '../../src/lib/tools/registry';
import { getPracticeRepository } from '../../src/lib/practice/loader';

describe('SEO resource graph & topic/reference coverage', () => {
  it('validates 20 topic hubs and 20 reference sheets with zero broken references', () => {
    const res = validateSeoGraph();
    expect(res.topics).toBe(20);
    expect(res.references).toBe(20);
    expect(res.edgeCount).toBeGreaterThan(50);

    const topicSlugs = new Set(TOPIC_HUBS.map((t) => t.slug));
    const refSlugs = new Set(REFERENCE_SHEETS.map((r) => r.slug));
    expect(topicSlugs.size).toBe(20);
    expect(refSlugs.size).toBe(20);
  });

  it('provides non-empty deduplicated cross-type links for every tool, practice set, lab, guide, topic, and reference', () => {
    const repo = getRepository();
    const practice = getPracticeRepository();

    for (const tool of IMPLEMENTED_TOOLS) {
      const links = relatedForTool(tool.slug);
      expect(links.length, tool.slug).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
    }

    for (const set of practice.catalog.sets) {
      const links = relatedForPracticeSet(set.slug);
      expect(links.length, set.slug).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
    }

    for (const lab of repo.labs) {
      const links = relatedForLab(lab.id);
      expect(links.length, lab.id).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
    }

    for (const doc of repo.docs) {
      const links = relatedForDoc(doc.slug);
      expect(links.length, doc.slug).toBeGreaterThanOrEqual(1);
    }

    for (const hub of TOPIC_HUBS) {
      const rel = relatedForTopic(hub.slug);
      expect(rel.reference).not.toBeNull();
      expect(rel.tools.length).toBeGreaterThanOrEqual(1);
      expect(rel.labs.length).toBeGreaterThanOrEqual(1);
    }

    for (const ref of REFERENCE_SHEETS) {
      const links = relatedForReference(ref.slug);
      expect(links.length, ref.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it('indexes topic hubs and references in searchIndex without losing lab entries', () => {
    const idx = searchIndex();
    expect(idx.entries.some((e) => e.kind === 'topic')).toBe(true);
    expect(idx.entries.some((e) => e.kind === 'reference')).toBe(true);
    expect(idx.entries.filter((e) => e.kind === 'lab')).toHaveLength(101);
  });
});
