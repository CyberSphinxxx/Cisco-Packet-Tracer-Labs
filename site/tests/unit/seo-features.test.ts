import { describe, expect, it } from 'vitest';
import { getRepository } from '../../src/lib/content/repository';
import { getPracticeRepository } from '../../src/lib/practice/loader';
import { IMPLEMENTED_TOOLS } from '../../src/lib/tools/registry';
import { IOS_COMMAND_GUIDES, segmentLine } from '../../src/lib/seo/commands-data';
import { TROUBLESHOOT_PLAYBOOKS } from '../../src/lib/seo/troubleshoot-data';
import { CERTIFICATION_TRACKS } from '../../src/lib/seo/certifications-data';
import { GLOSSARY_TERMS } from '../../src/lib/seo/glossary-data';
import { TOPIC_HUBS } from '../../src/lib/seo/topics-data';
import { REFERENCE_SHEETS } from '../../src/lib/seo/references-data';

describe('SEO command explorer and troubleshooting playbooks', () => {
  const repo = getRepository();
  const practice = getPracticeRepository();
  const labIds = new Set(repo.labs.map((l) => l.id));
  const docSlugs = new Set(repo.docs.map((d) => d.slug));
  const toolSlugs = new Set(IMPLEMENTED_TOOLS.map((t) => t.slug));
  const practiceSlugs = new Set(practice.catalog.sets.map((s) => s.slug));
  const projectSlugs = new Set(repo.projects.map((p) => p.slug));
  const topicSlugs = new Set(TOPIC_HUBS.map((t) => t.slug));
  const refSlugs = new Set(REFERENCE_SHEETS.map((r) => r.slug));

  it('defines 30 unique IOS command guides with valid field tokens and cross-links', () => {
    expect(IOS_COMMAND_GUIDES).toHaveLength(30);
    const slugs = new Set(IOS_COMMAND_GUIDES.map((c) => c.slug));
    const titles = new Set(IOS_COMMAND_GUIDES.map((c) => c.seoTitle));
    const descs = new Set(IOS_COMMAND_GUIDES.map((c) => c.description));
    expect(slugs.size).toBe(30);
    expect(titles.size).toBe(30);
    expect(descs.size).toBe(30);

    for (const cmd of IOS_COMMAND_GUIDES) {
      expect(topicSlugs.has(cmd.relatedTopicSlug), `${cmd.slug} topic`).toBe(true);
      expect(refSlugs.has(cmd.relatedReferenceSlug), `${cmd.slug} ref`).toBe(true);
      for (const lid of cmd.relatedLabIds) {
        expect(labIds.has(lid), `${cmd.slug} lab ${lid}`).toBe(true);
      }
      for (const line of cmd.sampleOutput) {
        const parts = segmentLine(line);
        expect(parts.map((part) => part.text).join('')).toBe(line.text);
        expect(parts.filter((part) => part.fieldId)).toHaveLength(line.fields?.length ?? 0);
        for (const f of line.fields ?? []) {
          expect(line.text.includes(f.token), `${cmd.slug} token "${f.token}"`).toBe(true);
        }
      }
    }
  });

  it('defines 16 unique troubleshooting playbooks with valid command and lab cross-links', () => {
    expect(TROUBLESHOOT_PLAYBOOKS).toHaveLength(16);
    const cmdSlugs = new Set(IOS_COMMAND_GUIDES.map((c) => c.slug));
    const slugs = new Set(TROUBLESHOOT_PLAYBOOKS.map((p) => p.slug));
    const titles = new Set(TROUBLESHOOT_PLAYBOOKS.map((p) => p.seoTitle));
    expect(slugs.size).toBe(16);
    expect(titles.size).toBe(16);

    for (const pb of TROUBLESHOOT_PLAYBOOKS) {
      expect(topicSlugs.has(pb.relatedTopicSlug), `${pb.slug} topic`).toBe(true);
      expect(pb.steps.length).toBeGreaterThanOrEqual(1);
      for (const lid of pb.relatedLabIds) {
        expect(labIds.has(lid), `${pb.slug} lab ${lid}`).toBe(true);
      }
      for (const cs of pb.relatedCommandSlugs) {
        expect(cmdSlugs.has(cs), `${pb.slug} cmd ${cs}`).toBe(true);
      }
    }
  });

  it('validates all 3 certification study trackers with real resources', () => {
    expect(CERTIFICATION_TRACKS).toHaveLength(3);
    const slugs = new Set(CERTIFICATION_TRACKS.map((c) => c.slug));
    expect(slugs.size).toBe(3);

    for (const track of CERTIFICATION_TRACKS) {
      for (const ps of track.projectSlugs) {
        expect(projectSlugs.has(ps), `${track.slug} project ${ps}`).toBe(true);
      }
      for (const dom of track.domains) {
        for (const ds of dom.docSlugs) expect(docSlugs.has(ds), `${dom.id} doc ${ds}`).toBe(true);
        for (const ts of dom.toolSlugs) expect(toolSlugs.has(ts), `${dom.id} tool ${ts}`).toBe(true);
        for (const ps of dom.practiceSlugs) expect(practiceSlugs.has(ps), `${dom.id} practice ${ps}`).toBe(true);
        for (const lid of dom.labIds) expect(labIds.has(lid), `${dom.id} lab ${lid}`).toBe(true);
      }
    }
  });

  it('validates all 64 glossary terms have unique ids and valid internal links', () => {
    expect(GLOSSARY_TERMS).toHaveLength(64);
    expect(new Set(GLOSSARY_TERMS.map((g) => g.id)).size).toBe(64);
    for (const g of GLOSSARY_TERMS) {
      expect(g.definition.length).toBeGreaterThan(20);
      expect(g.linkHref.startsWith('/')).toBe(true);
    }
  });
});

describe('command annotation boundaries', () => {
  it('marks the EIGRP Hold and Q columns without splitting the neighbor address', () => {
    const line = IOS_COMMAND_GUIDES.find((guide) => guide.slug === 'show-ip-eigrp-neighbors')!.sampleOutput[1];
    const marked = segmentLine(line).map((part) => part.fieldId ? '[' + part.text + ']' : part.text).join('');
    expect(marked.replace(/ +/g, ' ')).toBe('0 10.1.12.2 Gi0/0 [12] 00:08:14 14 200 [0] 15');
  });

  it('rejects missing, ambiguous, misaligned and overlapping annotations', () => {
    const field = { id: 'counter', token: '1', label: 'Count', meaning: 'packets' };
    expect(() => segmentLine({ text: '0', fields: [field] })).toThrow(/Invalid/);
    expect(() => segmentLine({ text: '11', fields: [field] })).toThrow(/Ambiguous/);
    expect(() => segmentLine({ text: '10', fields: [{ ...field, start: 1 }] })).toThrow(/Invalid/);
    expect(() => segmentLine({ text: '1', fields: [field, field] })).toThrow(/Overlapping/);
  });
});
