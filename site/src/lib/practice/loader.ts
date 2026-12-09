import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRepository } from '../content/repository';
import { url } from '../site';
import { ALL_TOOLS } from '../tools/registry';
import { TARGET_SETS } from './blueprints';
import type {
  CatalogEntry,
  PracticeCatalog,
  PublicSetPayload,
  QuizItemType,
  QuizSet,
  SupportedMode,
} from './types';
import { hasErrors, validateCatalogUniqueness, validateSet } from './validate';

function resolveDefaultSetsDir(repoRoot: string): string {
  const candidates = [
    fileURLToPath(new URL('../../content/practice/sets/', import.meta.url)),
    path.join(repoRoot, 'site', 'src', 'content', 'practice', 'sets'),
    path.resolve(process.cwd(), 'src/content/practice/sets'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return candidates[1];
}

export interface LoadedPracticeSet {
  filePath: string;
  set: QuizSet;
  contentHash: string;
  entry: CatalogEntry;
}

export interface PracticeRepository {
  published: LoadedPracticeSet[];
  drafts: LoadedPracticeSet[];
  catalog: PracticeCatalog;
  bySlug: Map<string, LoadedPracticeSet>;
}

let cached: PracticeRepository | null = null;

function computeHash(rawJson: string): string {
  return crypto.createHash('sha256').update(rawJson, 'utf8').digest('hex').slice(0, 16);
}

function toCatalogEntry(set: QuizSet, contentHash: string): CatalogEntry {
  const domainDistribution: Record<string, number> = {};
  const itemTypes: Record<QuizItemType, number> = {
    single: 0,
    multi: 0,
    matching: 0,
    ordering: 0,
    input: 0,
    structured: 0,
  };
  const objectives = new Set<string>();
  const labIds = new Set<string>(set.relatedLabIds ?? []);
  const toolSlugs = new Set<string>(set.relatedToolSlugs ?? []);
  let totalPoints = 0;
  let hasExhibits = false;

  for (const item of set.items) {
    totalPoints += item.points;
    itemTypes[item.type] += 1;
    if (item.exhibit) hasExhibits = true;
    if (item.primaryDomain) {
      domainDistribution[item.primaryDomain] = (domainDistribution[item.primaryDomain] ?? 0) + 1;
    }
    if (item.objectiveRefs) {
      for (const ref of item.objectiveRefs) {
        if (!set.blueprint || ref.blueprint === set.blueprint) objectives.add(ref.objective);
      }
    }
    if (item.relatedLabIds) for (const lid of item.relatedLabIds) labIds.add(lid);
    if (item.relatedToolSlugs) for (const t of item.relatedToolSlugs) toolSlugs.add(t);
  }

  const targetSpec = TARGET_SETS.find((t) => t.slug === set.slug);
  const supportedModes: SupportedMode[] = ['study', 'timed', 'untimed'];
  const primaryDomain =
    set.primaryDomain ??
    targetSpec?.primaryDomain ??
    (Object.keys(domainDistribution).length === 1 ? Object.keys(domainDistribution)[0] : undefined);
  const course = set.course ?? targetSpec?.course;

  return {
    id: set.id,
    slug: set.slug,
    title: set.title,
    description: set.description,
    track: set.track,
    kind: set.kind,
    blueprint: set.blueprint,
    difficulty: set.difficulty,
    estimatedMinutes: set.estimatedMinutes,
    setVersion: set.setVersion,
    contentHash,
    itemCount: set.items.length,
    totalPoints,
    supportedModes,
    domainDistribution,
    itemTypes,
    ...(course ? { course } : {}),
    ...(primaryDomain ? { primaryDomain } : {}),
    objectives: [...objectives].sort(),
    relatedLabIds: [...labIds].sort(),
    relatedToolSlugs: [...toolSlugs].sort(),
    hasExhibits,
    dataUrl: url(`/practice/data/${set.slug}.json`),
  };
}

export function loadPracticeRepository(explicitSetsDir?: string): PracticeRepository {
  const repo = getRepository();
  const setsDir = explicitSetsDir ?? resolveDefaultSetsDir(repo.config.repoRoot);
  const knownLabIds = new Set(repo.labs.map((l) => l.id));
  const knownToolSlugs = new Set(ALL_TOOLS.map((t) => t.slug));

  const files = fs.existsSync(setsDir)
    ? fs
        .readdirSync(setsDir, { withFileTypes: true })
        .filter((d) => d.isFile() && d.name.endsWith('.json'))
        .map((d) => path.join(setsDir, d.name))
        .sort()
    : [];

  const published: LoadedPracticeSet[] = [];
  const drafts: LoadedPracticeSet[] = [];

  for (const filePath of files) {
    const rawText = fs.readFileSync(filePath, 'utf8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch (err) {
      throw new Error(`Invalid JSON in practice set ${filePath}: ${(err as Error).message}`);
    }
    const issues = validateSet(parsed, { knownLabIds, knownToolSlugs });
    const set = parsed as QuizSet;
    const contentHash = computeHash(rawText);

    if (set.status === 'published') {
      if (hasErrors(issues)) {
        const msg = issues
          .filter((i) => i.level === 'error')
          .slice(0, 10)
          .map((i) => `  - ${i.path}: ${i.message}`)
          .join('\n');
        throw new Error(`Published practice set ${path.basename(filePath)} failed validation:\n${msg}`);
      }
      const expectedFile = `${set.slug}.json`;
      if (path.basename(filePath) !== expectedFile) {
        throw new Error(`Published practice set filename "${path.basename(filePath)}" must match slug "${expectedFile}".`);
      }
      published.push({ filePath, set, contentHash, entry: toCatalogEntry(set, contentHash) });
    } else {
      drafts.push({ filePath, set, contentHash, entry: toCatalogEntry(set, contentHash) });
    }
  }

  const uniquenessIssues = validateCatalogUniqueness(published.map((p) => p.set));
  if (hasErrors(uniquenessIssues)) {
    throw new Error(
      `Practice catalog uniqueness error:\n${uniquenessIssues.map((i) => `  - ${i.path}: ${i.message}`).join('\n')}`,
    );
  }

  // Sort published sets in canonical target order first, then alphabetically
  const targetOrder = new Map(TARGET_SETS.map((t, i) => [t.slug, i]));
  published.sort((a, b) => {
    const ia = targetOrder.get(a.set.slug) ?? 9999;
    const ib = targetOrder.get(b.set.slug) ?? 9999;
    if (ia !== ib) return ia - ib;
    return a.set.slug.localeCompare(b.set.slug);
  });

  const entries = published.map((p) => p.entry);
  const itemCount = entries.reduce((sum, e) => sum + e.itemCount, 0);

  return {
    published,
    drafts,
    catalog: {
      schemaVersion: 1,
      generatedAt: new Date().toISOString().slice(0, 10),
      setCount: entries.length,
      itemCount,
      sets: entries,
    },
    bySlug: new Map(published.map((p) => [p.set.slug, p])),
  };
}

export function getPracticeRepository(): PracticeRepository {
  if (!cached) cached = loadPracticeRepository();
  return cached;
}

export function clearPracticeCache(): void {
  cached = null;
}

export function toPublicSetPayload(loaded: LoadedPracticeSet): PublicSetPayload {
  return {
    ...loaded.set,
    contentHash: loaded.contentHash,
  };
}
