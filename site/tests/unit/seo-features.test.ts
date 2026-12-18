import { describe, expect, it } from 'vitest';
import { getRepository } from '../../src/lib/content/repository';
import { IOS_COMMAND_GUIDES } from '../../src/lib/seo/commands-data';
import { TROUBLESHOOT_PLAYBOOKS } from '../../src/lib/seo/troubleshoot-data';
import { TOPIC_HUBS } from '../../src/lib/seo/topics-data';
import { REFERENCE_SHEETS } from '../../src/lib/seo/references-data';

describe('SEO command explorer and troubleshooting playbooks', () => {
  const repo = getRepository();
  const labIds = new Set(repo.labs.map((l) => l.id));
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
});
