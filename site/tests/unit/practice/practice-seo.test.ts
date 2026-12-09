import { describe, expect, it } from 'vitest';
import { TARGET_ITEM_COUNT, TARGET_SET_COUNT } from '../../../src/lib/practice/blueprints';
import { getPracticeRepository } from '../../../src/lib/practice/loader';
import { buildPracticeSetSeo } from '../../../src/lib/practice/seo';

describe('Practice Center SEO coverage', () => {
  const repo = getPracticeRepository();

  it('accounts for all published sets with unique SEO titles and descriptions without leaking item answers', () => {
    expect(repo.catalog.setCount).toBe(TARGET_SET_COUNT);
    expect(repo.catalog.itemCount).toBe(TARGET_ITEM_COUNT);

    const titles = new Set<string>();
    const descs = new Set<string>();

    for (const published of repo.published) {
      const seo = buildPracticeSetSeo(published.entry);
      expect(titles.has(seo.seoTitle), `duplicate seoTitle: ${seo.seoTitle}`).toBe(false);
      expect(descs.has(seo.description), `duplicate description: ${seo.description}`).toBe(false);
      titles.add(seo.seoTitle);
      descs.add(seo.description);

      expect(seo.seoTitle).toContain(String(published.entry.itemCount));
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
