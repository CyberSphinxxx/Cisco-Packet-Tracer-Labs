import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TARGET_SET_COUNT } from '../../../src/lib/practice/blueprints';
import { getPracticeRepository } from '../../../src/lib/practice/loader';
import {
  formatBlueprintLabel,
  getSetDisplaySummary,
  groupCatalogSets,
  SET_DISPLAY_SUMMARY,
} from '../../../src/lib/practice/display-copy';
import {
  DOC_DISPLAY_META,
  getDocDisplayLabel,
  getDocDisplaySummary,
} from '../../../src/lib/content/doc-display-copy';

describe('Practice & Guide display copy helpers', () => {
  const repo = getPracticeRepository();

  it('provides concise non-empty display summaries for all 49 published sets', () => {
    const entries = repo.catalog.sets;
    expect(entries).toHaveLength(TARGET_SET_COUNT);

    for (const entry of entries) {
      expect(SET_DISPLAY_SUMMARY[entry.slug], `missing display summary for ${entry.slug}`).toBeTruthy();
      const summary = getSetDisplaySummary(entry);
      expect(summary.length).toBeGreaterThan(20);
      expect(summary.length).toBeLessThanOrEqual(160);
    }

    expect(formatBlueprintLabel('ccna-v1.1')).toBe('CCNA v1.1');
    expect(formatBlueprintLabel('ccna-v2.0')).toBe('CCNA v2.0');
    expect(formatBlueprintLabel(null)).toBeNull();
  });

  it('groups all 49 published sets across the 6 catalog groups without duplicates or omissions', () => {
    const entries = repo.catalog.sets;
    const groups = groupCatalogSets(entries);
    expect(groups).toHaveLength(6);

    const groupedSlugs = groups.flatMap((g) => g.sets.map((s) => s.slug));
    expect(groupedSlugs).toHaveLength(entries.length);
    expect(new Set(groupedSlugs).size).toBe(entries.length);
  });

  it('provides concise summaries and labels for every guide under docs/', () => {
    const docsDir = path.resolve(process.cwd(), '..', 'docs');
    const docSlugs = fs
      .readdirSync(docsDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''))
      .sort();

    expect(docSlugs.length).toBeGreaterThanOrEqual(17);
    for (const slug of docSlugs) {
      expect(DOC_DISPLAY_META[slug], `missing DOC_DISPLAY_META for ${slug}`).toBeTruthy();
      const summary = getDocDisplaySummary(slug);
      expect(summary.length).toBeGreaterThan(20);
      expect(summary.length).toBeLessThanOrEqual(160);
      expect(getDocDisplayLabel(slug)?.length ?? 0).toBeGreaterThan(2);
    }
  });
});
