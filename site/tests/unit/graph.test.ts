import { describe, expect, it } from 'vitest';
import { getRepository } from '../../src/lib/content/repository';
import {
  relatedForDoc,
  relatedForLab,
  relatedForPracticeSet,
  relatedForProject,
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
  it('validates 24 topic hubs and 24 reference sheets with zero broken references', () => {
    const res = validateSeoGraph();
    expect(res.topics).toBe(24);
    expect(res.references).toBe(24);
    expect(res.edgeCount).toBeGreaterThan(100);

    const topicSlugs = new Set(TOPIC_HUBS.map((t) => t.slug));
    const refSlugs = new Set(REFERENCE_SHEETS.map((r) => r.slug));
    expect(topicSlugs.size).toBe(24);
    expect(refSlugs.size).toBe(24);
  });

  it('wires every lab, project, tool, doc, and practice set directly inside TOPIC_HUBS without gaps', () => {
    const repo = getRepository();
    const practice = getPracticeRepository();
    const hubLabIds = new Set(TOPIC_HUBS.flatMap((h) => h.labIds));
    const hubDocSlugs = new Set(TOPIC_HUBS.flatMap((h) => h.docSlugs));
    const hubToolSlugs = new Set(TOPIC_HUBS.flatMap((h) => h.toolSlugs));
    const hubPracticeSlugs = new Set(TOPIC_HUBS.flatMap((h) => h.practiceSlugs));

    for (const tool of IMPLEMENTED_TOOLS) {
      expect(hubToolSlugs.has(tool.slug), `missing hub link for tool ${tool.slug}`).toBe(true);
      const links = relatedForTool(tool.slug);
      expect(links.length, tool.slug).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
    }

    for (const set of practice.catalog.sets) {
      expect(hubPracticeSlugs.has(set.slug), `missing hub link for practice set ${set.slug}`).toBe(true);
      const links = relatedForPracticeSet(set.slug);
      expect(links.length, set.slug).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
    }

    for (const lab of repo.labs) {
      expect(hubLabIds.has(lab.id), `missing direct hub link for lab ${lab.id}`).toBe(true);
      const links = relatedForLab(lab.id);
      expect(links.length, lab.id).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
    }

    for (const doc of repo.docs) {
      expect(hubDocSlugs.has(doc.slug), `missing hub link for doc ${doc.slug}`).toBe(true);
      const links = relatedForDoc(doc.slug);
      expect(links.length, doc.slug).toBeGreaterThanOrEqual(1);
    }

    for (const project of repo.projects) {
      const links = relatedForProject(project.slug);
      expect(links.length, project.slug).toBeGreaterThanOrEqual(1);
      expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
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
