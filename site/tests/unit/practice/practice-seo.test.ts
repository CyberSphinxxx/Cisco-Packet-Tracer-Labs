import { describe, expect, it } from 'vitest';
import { certificationBySlug } from '../../../src/lib/seo/certifications-data';
import { BLUEPRINTS, TARGET_ITEM_COUNT, TARGET_SET_COUNT } from '../../../src/lib/practice/blueprints';
import { getPracticeRepository } from '../../../src/lib/practice/loader';
import { buildPracticeSetSeo } from '../../../src/lib/practice/seo';

describe('Practice Center SEO coverage', () => {
  const repo = getPracticeRepository();

  it('keeps learner trackers consistent with exam scope and the combined CCST drill', () => {
    const weights = BLUEPRINTS['ccna-v2.0'].domains.map(({ weight }) => weight);
    expect(weights).toEqual([25, 25, 20, 20, 10]);
    expect(certificationBySlug('ccna-200-301')?.domains.map(d => d.weight)).toEqual(weights.map(w => w + '%'));
    const ccst = certificationBySlug('ccst-networking')!.domains;
    expect(ccst).toHaveLength(6);
    expect(ccst.every(d => d.weight === undefined)).toBe(true);
    for (const domain of ccst.slice(4)) expect(domain.practiceSlugs).toContain('ccst-networking-domain-5');
  });

  it('keeps individual practice examples aligned with the published catalog', async () => {
    const { default: examples } = await import('../../../src/content/practice/study-examples.json');
    expect(Object.keys(examples).sort()).toEqual(repo.published.map(({ entry }) => entry.id).sort());
  });

  it('accounts for all published sets with unique SEO titles and descriptions without leaking item answers', () => {
    expect(repo.catalog.setCount).toBe(TARGET_SET_COUNT);
    expect(repo.catalog.itemCount).toBe(TARGET_ITEM_COUNT);

    const prompts = new Set<string>();
    const explanations = new Set<string>();
    const titles = new Set<string>();
    const descs = new Set<string>();

    for (const published of repo.published) {
      const seo = buildPracticeSetSeo(published.entry);
      expect(titles.has(seo.seoTitle), `duplicate seoTitle: ${seo.seoTitle}`).toBe(false);
      expect(descs.has(seo.description), `duplicate description: ${seo.description}`).toBe(false);
      const { prompt, walkthrough } = seo.illustrativeExample;
      expect(prompts.has(prompt), published.entry.id).toBe(false);
      expect(explanations.has(walkthrough), published.entry.id).toBe(false);
      prompts.add(prompt);
      explanations.add(walkthrough);
      titles.add(seo.seoTitle);
      descs.add(seo.description);

      expect(seo.seoTitle).toContain(String(published.entry.itemCount));
      expect(seo.description).toMatch(/^[^`]+[.!?]$/);
      expect(seo.description.length).toBeLessThanOrEqual(170);
      expect(seo.illustrativeExample.prompt.length).toBeGreaterThan(20);
      expect(seo.illustrativeExample.walkthrough.length).toBeGreaterThan(30);

      // Ensure static illustrative walkthrough never embeds actual item IDs or exact answer keys
      for (const item of published.set.items) {
        expect(seo.illustrativeExample.prompt).not.toContain(item.id);
        expect(seo.illustrativeExample.walkthrough).not.toContain(item.id);
      }
    }
  });
});
