#!/usr/bin/env node
/**
 * Validates all Practice Center set JSON files under src/content/practice/sets/,
 * checks for exact/near duplicate stems, and prints a coverage matrix against
 * the 49-set / 950-item target.
 *
 * Usage: node scripts/validate-practice.mjs [--strict-target]
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
process.env.PTL_REPO_ROOT ??= path.resolve(siteRoot, '..');

const strictTarget = process.argv.includes('--strict-target');

const vite = await createServer({
  root: siteRoot,
  logLevel: 'silent',
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { loadPracticeRepository } = await vite.ssrLoadModule('/src/lib/practice/loader.ts');
  const { detectDuplicateStems, hasErrors, validateSet } = await vite.ssrLoadModule('/src/lib/practice/validate.ts');
  const { TARGET_ITEM_COUNT, TARGET_SETS, TARGET_SET_COUNT } = await vite.ssrLoadModule('/src/lib/practice/blueprints.ts');
  const { getRepository } = await vite.ssrLoadModule('/src/lib/content/repository.ts');
  const { ALL_TOOLS } = await vite.ssrLoadModule('/src/lib/tools/registry.ts');

  const repo = getRepository();
  const knownLabIds = new Set(repo.labs.map((l) => l.id));
  const knownToolSlugs = new Set(ALL_TOOLS.map((t) => t.slug));

  const practice = loadPracticeRepository();
  const allLoaded = [...practice.published, ...practice.drafts];
  let errorCount = 0;

  for (const d of practice.drafts) {
    const issues = validateSet(d.set, { knownLabIds, knownToolSlugs });
    if (hasErrors(issues)) {
      console.log(`DRAFT WARNING (${d.set.slug}): ${issues.filter((i) => i.level === 'error').length} issue(s)`);
    }
  }

  const dups = detectDuplicateStems(practice.published.map((p) => p.set));
  const exactDups = dups.filter((d) => d.kind === 'exact');
  const nearDups = dups.filter((d) => d.kind === 'near');

  for (const d of exactDups) {
    errorCount++;
    console.error(`EXACT DUPLICATE STEM: [${d.a.setSlug}/${d.a.itemId}] == [${d.b.setSlug}/${d.b.itemId}]: "${d.a.prompt.slice(0, 80)}"`);
  }
  for (const d of nearDups) {
    console.warn(`NEAR DUPLICATE STEM (${d.similarity}): [${d.a.setSlug}/${d.a.itemId}] ~ [${d.b.setSlug}/${d.b.itemId}]`);
  }

  const byTrack = {};
  const byBlueprint = {};
  const typeCounts = { single: 0, multi: 0, matching: 0, ordering: 0, input: 0, structured: 0 };
  let totalItems = 0;

  for (const entry of practice.catalog.sets) {
    totalItems += entry.itemCount;
    byTrack[entry.track] = byTrack[entry.track] ?? { sets: 0, items: 0 };
    byTrack[entry.track].sets += 1;
    byTrack[entry.track].items += entry.itemCount;

    const bpKey = entry.blueprint ?? 'independent';
    byBlueprint[bpKey] = byBlueprint[bpKey] ?? { sets: 0, items: 0 };
    byBlueprint[bpKey].sets += 1;
    byBlueprint[bpKey].items += entry.itemCount;

    for (const [k, v] of Object.entries(entry.itemTypes)) {
      typeCounts[k] = (typeCounts[k] ?? 0) + v;
    }
  }

  const publishedSlugs = new Set(practice.catalog.sets.map((s) => s.slug));
  const missingTargetSlugs = TARGET_SETS.filter((t) => !publishedSlugs.has(t.slug)).map((t) => t.slug);

  // Also check target item count per implemented target set
  const countMismatches = [];
  for (const t of TARGET_SETS) {
    const found = practice.catalog.sets.find((s) => s.slug === t.slug);
    if (found && found.itemCount !== t.targetItems) {
      countMismatches.push(`${t.slug}: expected ${t.targetItems}, got ${found.itemCount}`);
    }
  }

  const summary = {
    publishedSets: practice.catalog.setCount,
    publishedItems: totalItems,
    draftSets: practice.drafts.length,
    targetSets: TARGET_SET_COUNT,
    targetItems: TARGET_ITEM_COUNT,
    missingTargetSetsCount: missingTargetSlugs.length,
    byTrack,
    byBlueprint,
    itemTypes: typeCounts,
    exactDuplicateStems: exactDups.length,
    nearDuplicateStems: nearDups.length,
    countMismatches,
    totalFilesScanned: allLoaded.length,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (countMismatches.length > 0) {
    for (const m of countMismatches) console.error(`COUNT MISMATCH: ${m}`);
    errorCount += countMismatches.length;
  }
  if (strictTarget && (missingTargetSlugs.length > 0 || totalItems !== TARGET_ITEM_COUNT)) {
    console.error(`STRICT TARGET FAILED: missing ${missingTargetSlugs.join(', ')}`);
    errorCount += 1;
  }

  if (errorCount > 0) {
    process.exitCode = 1;
  } else {
    console.log('validate-practice: PASS');
  }
} finally {
  await vite.close();
}
