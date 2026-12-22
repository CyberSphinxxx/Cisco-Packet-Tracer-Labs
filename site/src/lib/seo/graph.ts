import { getRepository } from '../content/repository';
import { getPracticeRepository } from '../practice/loader';
import { url } from '../site';
import { IMPLEMENTED_TOOLS } from '../tools/registry';
import { toolSeoBySlug } from '../tools/seo-content';
import { REFERENCE_SHEETS, referenceBySlug } from './references-data';
import { TOPIC_HUBS, topicHubBySlug } from './topics-data';

export type ResourceKind = 'topic' | 'reference' | 'tool' | 'practice' | 'lab' | 'guide';

export interface RelatedResourceLink {
  kind: ResourceKind;
  kindLabel: string;
  title: string;
  href: string;
  meta: string;
}

const KIND_LABELS: Record<ResourceKind, string> = {
  topic: 'Topic hub',
  reference: 'Cheat sheet',
  tool: 'Tool',
  practice: 'Practice',
  lab: 'Lab',
  guide: 'Guide',
};

/**
 * Validates that every cross-reference inside TOPIC_HUBS and REFERENCE_SHEETS
 * points to real published labs, docs, tools, and practice sets.
 * Throws loudly on broken references during build or unit tests.
 */
export function validateSeoGraph(): {
  topics: number;
  references: number;
  edgeCount: number;
} {
  const repo = getRepository();
  const practice = getPracticeRepository();
  const labIds = new Set(repo.labs.map((l) => l.id));
  const docSlugs = new Set(repo.docs.map((d) => d.slug));
  const toolSlugs = new Set(IMPLEMENTED_TOOLS.map((t) => t.slug));
  const practiceSlugs = new Set(practice.catalog.sets.map((s) => s.slug));
  const topicSlugs = new Set(TOPIC_HUBS.map((t) => t.slug));
  const refSlugs = new Set(REFERENCE_SHEETS.map((r) => r.slug));

  let edgeCount = 0;
  for (const hub of TOPIC_HUBS) {
    if (!refSlugs.has(hub.referenceSlug)) {
      throw new Error(`Topic hub "${hub.slug}" references unknown reference "${hub.referenceSlug}"`);
    }
    edgeCount += 1;
    for (const ts of hub.toolSlugs) {
      if (!toolSlugs.has(ts)) throw new Error(`Topic hub "${hub.slug}" references unknown tool "${ts}"`);
      edgeCount += 1;
    }
    for (const ps of hub.practiceSlugs) {
      if (!practiceSlugs.has(ps)) throw new Error(`Topic hub "${hub.slug}" references unknown practice set "${ps}"`);
      edgeCount += 1;
    }
    for (const lid of hub.labIds) {
      if (!labIds.has(lid)) throw new Error(`Topic hub "${hub.slug}" references unknown lab "${lid}"`);
      edgeCount += 1;
    }
    for (const ds of hub.docSlugs) {
      if (!docSlugs.has(ds)) throw new Error(`Topic hub "${hub.slug}" references unknown guide "${ds}"`);
      edgeCount += 1;
    }
  }

  for (const ref of REFERENCE_SHEETS) {
    if (!topicSlugs.has(ref.topicSlug)) {
      throw new Error(`Reference "${ref.slug}" references unknown topic hub "${ref.topicSlug}"`);
    }
    edgeCount += 1;
  }

  return { topics: TOPIC_HUBS.length, references: REFERENCE_SHEETS.length, edgeCount };
}

function dedupeAndLimit(items: RelatedResourceLink[], limit: number): RelatedResourceLink[] {
  const seen = new Set<string>();
  const out: RelatedResourceLink[] = [];
  for (const item of items) {
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

function makeTopicLink(slug: string): RelatedResourceLink | null {
  const t = topicHubBySlug(slug);
  if (!t) return null;
  return {
    kind: 'topic',
    kindLabel: KIND_LABELS.topic,
    title: t.title,
    href: url(`/topics/${t.slug}/`),
    meta: 'Learn → Calculate → Practice → Lab',
  };
}

function makeRefLink(slug: string): RelatedResourceLink | null {
  const r = referenceBySlug(slug);
  if (!r) return null;
  return {
    kind: 'reference',
    kindLabel: KIND_LABELS.reference,
    title: r.title,
    href: url(`/references/${r.slug}/`),
    meta: 'Printable HTML reference',
  };
}

function makeToolLink(slug: string): RelatedResourceLink | null {
  const t = IMPLEMENTED_TOOLS.find((x) => x.slug === slug);
  if (!t) return null;
  return {
    kind: 'tool',
    kindLabel: KIND_LABELS.tool,
    title: t.name,
    href: url(`/tools/${t.slug}/`),
    meta: `${t.id} interactive tool`,
  };
}

function makePracticeLink(slug: string): RelatedResourceLink | null {
  const p = getPracticeRepository().catalog.sets.find((s) => s.slug === slug);
  if (!p) return null;
  return {
    kind: 'practice',
    kindLabel: KIND_LABELS.practice,
    title: p.title,
    href: url(`/practice/sets/${p.slug}/`),
    meta: `${p.itemCount} items · ${p.estimatedMinutes} min`,
  };
}

function makeLabLink(labId: string): RelatedResourceLink | null {
  const l = getRepository().labs.find((x) => x.id === labId);
  if (!l) return null;
  return {
    kind: 'lab',
    kindLabel: KIND_LABELS.lab,
    title: `${l.id}: ${l.title}`,
    href: l.route,
    meta: l.minutes != null ? `${l.difficulty} · ${l.minutes} min` : l.difficulty,
  };
}

function makeGuideLink(docSlug: string): RelatedResourceLink | null {
  const d = getRepository().docs.find((x) => x.slug === docSlug);
  if (!d) return null;
  return {
    kind: 'guide',
    kindLabel: KIND_LABELS.guide,
    title: d.title,
    href: d.route,
    meta: 'Reference guide',
  };
}

// Link both ways between a design decision, a simulation and its verification tool.
const toolWorkflows = [
  ['T52', 'T69', 'T34'],
  ['T19', 'T53', 'T54', 'T31'],
  ['T55', 'T56', 'T53'],
  ['T36', 'T57', 'T58', 'T66'],
  ['T59', 'T60', 'T61', 'T62'],
  ['T63', 'T16', 'T30'],
  ['T64', 'T65', 'T71'],
  ['T67', 'T39', 'T71'],
  ['T68', 'T13', 'T42'],
  ['T70', 'T37', 'T38'],
  ['T71', 'T58', 'T25'],
  ['T25', 'T60', 'T61'],
  ['T72', 'T41', 'T62'],
  ['T73', 'T50', 'T43'],
  ['T74', 'T04', 'T10'],
  ['T75', 'T48', 'T73'],
  ['T01', 'T06', 'T27', 'T51'],
  ['T02', 'T03', 'T24', 'T29'],
  ['T04', 'T05', 'T28', 'T51'],
  ['T07', 'T08', 'T10', 'T30'],
  ['T09', 'T01', 'T11'],
  ['T11', 'T12', 'T13', 'T46'],
  ['T14', 'T23', 'T46'],
  ['T15', 'T33', 'T45', 'T06'],
  ['T16', 'T21', 'T17', 'T35'],
  ['T18', 'T34', 'T47'],
  ['T20', 'T49', 'T35'],
  ['T22', 'T44', 'T43'],
  ['T26', 'T32', 'T33'],
  ['T40', 'T41', 'T48'],
];

export function companionTools(id: string) {
  const matches = new Set(toolWorkflows.filter(group => group.includes(id)).flat());
  matches.delete(id);
  return [...matches]
    .map(key => IMPLEMENTED_TOOLS.find(t => t.id === key))
    .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool))
    .slice(0, 4);
}

export function relatedForTool(toolSlug: string, limit = 4): RelatedResourceLink[] {
  const clusterSlug = toolSeoBySlug(toolSlug)?.topicClusterSlug;
  // A popular tool may be linked from several hubs. Its own lesson topic
  // must remain visible even when the first hub fills the four-link limit.
  const matchingHubs = TOPIC_HUBS.filter((h) => h.toolSlugs.includes(toolSlug) || h.slug === clusterSlug)
    .sort((a, b) => Number(b.slug === clusterSlug) - Number(a.slug === clusterSlug));
  const out: RelatedResourceLink[] = [];
  for (const h of matchingHubs) {
    const tLink = makeTopicLink(h.slug);
    if (tLink) out.push(tLink);
    const rLink = makeRefLink(h.referenceSlug);
    if (rLink) out.push(rLink);
    for (const ds of h.docSlugs) {
      const gLink = makeGuideLink(ds);
      if (gLink) out.push(gLink);
    }
  }
  return dedupeAndLimit(out, limit);
}

export function relatedForPracticeSet(setSlug: string, limit = 4): RelatedResourceLink[] {
  const matchingHubs = TOPIC_HUBS.filter((h) => h.practiceSlugs.includes(setSlug));
  const out: RelatedResourceLink[] = [];
  for (const h of matchingHubs) {
    const tLink = makeTopicLink(h.slug);
    if (tLink) out.push(tLink);
    const rLink = makeRefLink(h.referenceSlug);
    if (rLink) out.push(rLink);
  }
  // Fallback for general CCNA/course sets that cover multiple topics
  if (out.length === 0) {
    for (const slug of ['subnetting', 'routing', 'switching']) {
      const tLink = makeTopicLink(slug);
      if (tLink) out.push(tLink);
    }
    const refLink = makeRefLink('packet-tracer-troubleshooting-checklist');
    if (refLink) out.push(refLink);
  }
  return dedupeAndLimit(out, limit);
}

export function relatedForLab(labId: string, limit = 6): RelatedResourceLink[] {
  const matchingHubs = TOPIC_HUBS.filter((h) => h.labIds.includes(labId));
  const out: RelatedResourceLink[] = [];
  for (const h of matchingHubs) {
    const tLink = makeTopicLink(h.slug);
    if (tLink) out.push(tLink);
    const rLink = makeRefLink(h.referenceSlug);
    if (rLink) out.push(rLink);
    if (h.toolSlugs[0]) {
      const tl = makeToolLink(h.toolSlugs[0]);
      if (tl) out.push(tl);
    }
    if (h.practiceSlugs[0]) {
      const pl = makePracticeLink(h.practiceSlugs[0]);
      if (pl) out.push(pl);
    }
  }
  if (out.length === 0) {
    const lab = getRepository().labs.find((l) => l.id === labId);
    const fallbackSlug =
      lab?.category === 'switching'
        ? 'switching'
        : lab?.category === 'routing'
          ? 'routing'
          : lab?.category === 'ip-addressing'
            ? 'subnetting'
            : lab?.category === 'network-security'
              ? 'network-security'
              : lab?.category === 'network-services'
                ? 'ip-services'
                : lab?.category === 'troubleshooting'
                  ? 'troubleshooting'
                  : lab?.category === 'wireless-wan'
                    ? 'wireless'
                    : 'network-fundamentals';
    const tLink = makeTopicLink(fallbackSlug);
    const rLink = makeRefLink(topicHubBySlug(fallbackSlug)?.referenceSlug ?? 'packet-tracer-troubleshooting-checklist');
    if (tLink) out.push(tLink);
    if (rLink) out.push(rLink);
  }
  return dedupeAndLimit(out, limit);
}

export function relatedForDoc(docSlug: string, limit = 5): RelatedResourceLink[] {
  const matchingHubs = TOPIC_HUBS.filter((h) => h.docSlugs.includes(docSlug));
  const out: RelatedResourceLink[] = [];
  for (const h of matchingHubs) {
    const tLink = makeTopicLink(h.slug);
    if (tLink) out.push(tLink);
    const rLink = makeRefLink(h.referenceSlug);
    if (rLink) out.push(rLink);
    if (h.toolSlugs[0]) {
      const tl = makeToolLink(h.toolSlugs[0]);
      if (tl) out.push(tl);
    }
    if (h.practiceSlugs[0]) {
      const pl = makePracticeLink(h.practiceSlugs[0]);
      if (pl) out.push(pl);
    }
    if (h.labIds[0]) {
      const ll = makeLabLink(h.labIds[0]);
      if (ll) out.push(ll);
    }
  }
  if (out.length === 0) {
    for (const slug of ['network-fundamentals', 'subnetting', 'troubleshooting']) {
      const tLink = makeTopicLink(slug);
      if (tLink) out.push(tLink);
    }
  }
  return dedupeAndLimit(out, limit);
}

export function relatedForTopic(topicSlug: string) {
  const h = topicHubBySlug(topicSlug);
  if (!h) return { reference: null, tools: [], practice: [], labs: [], guides: [] };
  return {
    reference: makeRefLink(h.referenceSlug),
    tools: h.toolSlugs.map(makeToolLink).filter((x): x is RelatedResourceLink => Boolean(x)),
    practice: h.practiceSlugs.map(makePracticeLink).filter((x): x is RelatedResourceLink => Boolean(x)),
    labs: h.labIds.map(makeLabLink).filter((x): x is RelatedResourceLink => Boolean(x)),
    guides: h.docSlugs.map(makeGuideLink).filter((x): x is RelatedResourceLink => Boolean(x)),
  };
}

export function relatedForReference(refSlug: string, limit = 6): RelatedResourceLink[] {
  const ref = referenceBySlug(refSlug);
  if (!ref) return [];
  const h = topicHubBySlug(ref.topicSlug);
  if (!h) return [];
  const out: RelatedResourceLink[] = [];
  const tLink = makeTopicLink(h.slug);
  if (tLink) out.push(tLink);
  for (const ts of h.toolSlugs.slice(0, 2)) {
    const tl = makeToolLink(ts);
    if (tl) out.push(tl);
  }
  for (const ps of h.practiceSlugs.slice(0, 2)) {
    const pl = makePracticeLink(ps);
    if (pl) out.push(pl);
  }
  for (const lid of h.labIds.slice(0, 2)) {
    const ll = makeLabLink(lid);
    if (ll) out.push(ll);
  }
  return dedupeAndLimit(out, limit);
}

export function relatedForProject(projectSlug: string, limit = 6): RelatedResourceLink[] {
  const project = getRepository().projects.find((p) => p.slug === projectSlug);
  if (!project) return [];
  const linked = new Set(project.linkedLabIds);
  const matchingHubs = TOPIC_HUBS.filter((h) => h.labIds.some((id) => linked.has(id)));
  const out: RelatedResourceLink[] = [];
  for (const h of matchingHubs) {
    const tLink = makeTopicLink(h.slug);
    if (tLink) out.push(tLink);
    const rLink = makeRefLink(h.referenceSlug);
    if (rLink) out.push(rLink);
    if (h.toolSlugs[0]) {
      const tl = makeToolLink(h.toolSlugs[0]);
      if (tl) out.push(tl);
    }
    if (h.practiceSlugs[0]) {
      const pl = makePracticeLink(h.practiceSlugs[0]);
      if (pl) out.push(pl);
    }
  }
  if (out.length === 0) {
    for (const slug of ['exam-preparation', 'troubleshooting-tickets']) {
      const tLink = makeTopicLink(slug);
      if (tLink) out.push(tLink);
    }
  }
  return dedupeAndLimit(out, limit);
}
