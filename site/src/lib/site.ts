/**
 * Presentation helpers shared by pages. No content lives here: everything
 * is derived from the repository view models.
 */
import { getRepository, type Lab, type Repository } from './content/repository';
import { getPracticeRepository } from './practice/loader';
import { REFERENCE_SHEETS } from './seo/references-data';
import { TOPIC_HUBS } from './seo/topics-data';
import { IOS_COMMAND_GUIDES } from './seo/commands-data';
import { TROUBLESHOOT_PLAYBOOKS } from './seo/troubleshoot-data';
import { CERTIFICATION_TRACKS } from './seo/certifications-data';
import { GLOSSARY_TERMS } from './seo/glossary-data';
import { IMPLEMENTED_TOOLS, categoryMeta } from './tools/registry';
import { TOOL_TYPES } from './tools/catalog';

export const SITE_NAME = 'NetWaypoint';
export const SITE_MAINTAINER = 'John Lemar Gonzales';
export const SITE_CONTACT_EMAIL = 'johnlemargonzales@gmail.com';
export const SITE_CONTACT_URL = `mailto:${SITE_CONTACT_EMAIL}`;
export const SHORT_NAME = 'NetWaypoint';
export const TAGLINE = 'Your path to networking mastery.';

export function url(path: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  const b = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${b}${path.startsWith('/') ? path : `/${path}`}`;
}

export interface NavItem {
  label: string;
  href: string;
  /** Active when the current path starts with this prefix. */
  match: string;
}

/**
 * The header's main sections. The capstone project stays reachable from the
 * footer, the labs catalogue and the learning paths.
 */
export function navItems(): NavItem[] {
  return [
    { label: 'Labs', href: url('/labs/'), match: url('/labs/') },
    { label: 'Learning paths', href: url('/learning-paths/'), match: url('/learning-paths/') },
    { label: 'Guides', href: url('/docs/'), match: url('/docs/') },
    { label: 'Tools', href: url('/tools/'), match: url('/tools/') },
    { label: 'Practice', href: url('/practice/'), match: url('/practice/') },
    { label: 'Network explorer', href: url('/network-explorer/'), match: url('/network-explorer/') },
  ];
}

/** The beginner learning path (by slug), else the first path the README lists. */
export function beginnerPath(repo: Repository = getRepository()) {
  return repo.paths.find((p) => /beginner/.test(p.slug)) ?? repo.paths[0];
}

/** Labs of a learning path, in path order (each lab once). */
export function pathLabs(path: Repository['paths'][number] | undefined, repo: Repository = getRepository()): Lab[] {
  if (!path) return [];
  const ids = [...new Set(path.steps.filter((s) => s.labId).map((s) => s.labId!))];
  return ids.map((id) => labById(id, repo)).filter((l): l is Lab => Boolean(l));
}

/** "Start with lab 1": the first lab of the beginner path, else the first lab in learning order. */
export function startLab(repo: Repository = getRepository()): Lab | undefined {
  return pathLabs(beginnerPath(repo), repo)[0] ?? repo.labs[0];
}

/** Topics that say nothing on their own here: "Cisco IOS" and the category names. */
function genericTopics(repo: Repository): Set<string> {
  return new Set(['cisco-ios', ...repo.categories.map((c) => c.slug)]);
}

/** Configurable topics across the labs, in learning order (generic ones left out). */
export function labTopics(repo: Repository = getRepository()): string[] {
  const generic = genericTopics(repo);
  return [...new Set(repo.labs.flatMap((l) => l.topics))].filter((t) => !generic.has(t));
}

/**
 * Short shortcut links for the hero ("Popular:"): the most advanced lab in
 * each topic area that the beginner path does not already list, then the
 * remaining ones, most advanced first. Each is named by its most specific
 * topic (the rarest across the library), e.g. "OSPF" or "ACLs".
 */
export function popularLabs(repo: Repository = getRepository(), limit = 5): { lab: Lab; label: string }[] {
  const beginner = new Set(pathLabs(beginnerPath(repo), repo).map((l) => l.id));
  const pool = repo.labs.filter((l) => !beginner.has(l.id)).sort((a, b) => b.learningOrder - a.learningOrder);
  const picked: Lab[] = [];
  for (const c of repo.categories) {
    const lab = pool.find((l) => l.category === c.slug);
    if (lab) picked.push(lab);
  }
  for (const l of pool) if (!picked.includes(l)) picked.push(l);
  const counts = new Map(repo.topics.map((t) => [t.slug, t.count]));
  const generic = genericTopics(repo);
  const out: { lab: Lab; label: string }[] = [];
  for (const lab of picked) {
    const specific = lab.topics.filter((t) => !generic.has(t));
    if (!specific.length) continue;
    const topic = specific.reduce((best, t) => ((counts.get(t) ?? 0) < (counts.get(best) ?? 0) ? t : best));
    const label = repo.topics.find((t) => t.slug === topic)?.label ?? topic;
    if (!out.some((o) => o.label === label)) out.push({ lab, label });
    if (out.length === limit) break;
  }
  return out;
}

export function categoryLabel(slug: string, repo: Repository = getRepository()): string {
  return repo.categories.find((c) => c.slug === slug)?.label ?? slug;
}

export function difficultyLabel(d: string): string {
  return d.charAt(0).toUpperCase() + d.slice(1);
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
}

export function minutesLabel(m: number | null): string {
  return m == null ? 'Time not estimated' : `${m} min`;
}

const SIM_LABELS: Record<string, string> = {
  tested_pass: 'Tested in Packet Tracer',
  tested_fail: 'Simulator test failed',
  not_tested: 'Not yet tested in Packet Tracer',
  not_applicable: 'No simulator file',
};

export function simulatorLabel(status: string): string {
  return SIM_LABELS[status] ?? status;
}

export function labById(id: string, repo: Repository = getRepository()): Lab | undefined {
  return repo.labs.find((l) => l.id === id);
}

/** Previous/next lab in the curated learning order. */
export function neighbours(lab: Lab, repo: Repository = getRepository()) {
  const i = repo.labs.findIndex((l) => l.id === lab.id);
  return { prev: repo.labs[i - 1] ?? null, next: repo.labs[i + 1] ?? null };
}

/** Related labs: shared topics first (excluding the ubiquitous ones), then same category. */
export function relatedLabs(lab: Lab, repo: Repository = getRepository(), limit = 3): Lab[] {
  const common = new Set(repo.topics.filter((t) => t.count > repo.labs.length / 2).map((t) => t.slug));
  return repo.labs
    .filter((l) => l.id !== lab.id)
    .map((l) => ({
      l,
      score: l.topics.filter((t) => !common.has(t) && lab.topics.includes(t)).length * 2 + (l.category === lab.category ? 1 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.l.learningOrder - b.l.learningOrder)
    .slice(0, limit)
    .map((x) => x.l);
}

/**
 * A short name for a lab where space is tight (the homepage path track),
 * derived from its title: the first clause, without a leading verb such as
 * "Configuring" or the vendor name. "Configuring Cisco Router Interfaces"
 * becomes "Router Interfaces"; "MAC Address Learning and ARP Operation"
 * becomes "MAC Address Learning". The full title stays available as a tooltip.
 */
const FRIENDLY_LAB_TITLES: Record<string, string> = {
  'PTL-0008': 'Your first commands',
  'PTL-0002': 'Router interfaces',
  'PTL-0005': 'Check connected networks',
  'PTL-0015': 'Subnetting',
  'PTL-0016': 'MAC addresses and ARP',
  'PTL-0009': 'VLANs',
  'PTL-0014': 'Default gateways',
};

export function shortLabTitle(title: string, id?: string): string {
  if (id && FRIENDLY_LAB_TITLES[id]) return FRIENDLY_LAB_TITLES[id];
  let t = title.split(/:\s| - | and | with /)[0].trim();
  t = t.replace(/^(Configuring|Configure|Verifying|Verify|Implementing|Implement|Understanding|Introduction to)\s+/i, '');
  t = t.replace(/^Cisco\s+(?=\S)/, '');
  return t || title;
}

/** "about 4 hours" / "45 min" for a list of labs (labs without an estimate count as zero). */
export function totalTimeLabel(labs: Lab[]): string {
  const total = labs.reduce((n, l) => n + (l.minutes ?? 0), 0);
  if (total < 60) return `${total} min`;
  const hours = Math.round(total / 60);
  return `about ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

/** One entry in the instant search index (search-index.json). */
export interface SearchEntry {
  kind: 'lab' | 'project' | 'path' | 'guide' | 'tool' | 'practice' | 'topic' | 'reference';
  url: string;
  title: string;
  /** Lab ID, e.g. PTL-0009 (labs only). */
  id?: string;
  /** One line under the title, e.g. "Switching · Beginner · 35 min". */
  meta: string;
  summary: string;
  /** Specific topics, as plain words, for the "Covers" line. */
  covers: string[];
  starter?: { url: string; fileName: string };
  /** Lower-case text the client matches against (title, ID, topics, objectives...). */
  terms: string;
}

export interface SearchIndex {
  entries: SearchEntry[];
  /** URLs suggested before anything is typed (the first lab, then popular ones). */
  featured: string[];
}

/** The instant search index, built from the same view models as the pages. */
export function searchIndex(repo: Repository = getRepository()): SearchIndex {
  const generic = genericTopics(repo);
  const topicLabel = (slug: string) => repo.topics.find((t) => t.slug === slug)?.label ?? slug;
  const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' ').toLowerCase();
  const labs: SearchEntry[] = repo.labs.map((lab) => {
    const category = categoryLabel(lab.category, repo);
    const specific = lab.topics.filter((t) => !generic.has(t));
    return {
      kind: 'lab',
      url: lab.route,
      title: lab.title,
      id: lab.id,
      meta: [category, difficultyLabel(lab.difficulty), lab.minutes != null ? `${lab.minutes} min` : null].filter(Boolean).join(' · '),
      summary: lab.summary,
      covers: specific.slice(0, 3).map((t) => t.replace(/-/g, ' ')),
      ...(lab.starter ? { starter: { url: lab.starter.url, fileName: lab.starter.fileName } } : {}),
      terms: join(lab.id, lab.id.replace(/^PTL-0*/, ''), lab.title, category, lab.difficulty, ...lab.topics.map((t) => `${t.replace(/-/g, ' ')} ${topicLabel(t)}`), ...lab.objectives, ...lab.devices),
    };
  });
  const projectsHub: SearchEntry = {
    kind: 'project',
    url: url('/projects/'),
    title: 'Capstone projects',
    meta: `Capstones hub · ${repo.projects.length} projects`,
    summary: 'Multi-device Cisco Packet Tracer capstone scenarios combining switching, routing, services, wireless, and security.',
    covers: ['Multi-device', 'Starter + completed .pkt', 'Verification'],
    terms: 'capstone projects portfolio multi-device topologies packet tracer scenarios',
  };
  const projects: SearchEntry[] = repo.projects.map((p) => ({
    kind: 'project', url: p.route, title: p.title, meta: 'Capstone project', summary: p.summary ?? '', covers: [],
    ...(p.starter ? { starter: { url: p.starter.url, fileName: p.starter.fileName } } : {}),
    terms: join(p.title, 'capstone project'),
  }));
  const paths: SearchEntry[] = repo.paths.map((p) => ({
    kind: 'path', url: p.route, title: p.title, meta: `Learning path · ${pathLabs(p, repo).length} labs`, summary: p.summary ?? '', covers: [],
    terms: join(p.title, 'learning path'),
  }));
  const guides: SearchEntry[] = repo.docs.map((d) => ({
    kind: 'guide', url: d.route, title: d.title, meta: 'Guide', summary: d.summary ?? '', covers: [],
    terms: join(d.title, d.slug.replace(/-/g, ' '), 'guide'),
  }));
  const start = startLab(repo);
  const featured = [...new Set([start?.route, ...popularLabs(repo).map((p) => p.lab.route)].filter((u): u is string => Boolean(u)))].slice(0, 6);
  const explorer: SearchEntry = {
    kind: 'tool', url: url('/network-explorer/'), title: 'Network explorer', meta: 'Interactive networking tool',
    summary: 'Explore animated HTTPS, Wi-Fi, DNS, DHCP, NAT, VLAN, IPv6, SSH, and operations conversations. Inspect packets and devices and check your understanding.',
    covers: ['Packet flow', '18 conversations', 'Network devices'],
    terms: 'network explorer animation animated packets visualization server switch router firewall wifi wi-fi https tls dns http dhcp relay arp ping icmp acl nat pat vlan ipv6 ssh ntp syslog tftp dmz interactive tool',
  };
  const toolsHub: SearchEntry = {
    kind: 'tool',
    url: url('/tools/'),
    title: 'Networking tools',
    meta: `Tools hub · ${IMPLEMENTED_TOOLS.length} interactive tools`,
    summary: 'Browser tools for subnetting, Cisco IOS, routing simulations, packet analysis and network design.',
    covers: ['Subnet calculators', 'Cisco IOS templates', 'Protocol simulators', 'Practice drills'],
    terms: 'networking tools subnet calculator vlsm flsm ipv4 ipv6 wildcard cidr cisco acl vlan dhcp practice planner',
  };
  const toolEntries: SearchEntry[] = IMPLEMENTED_TOOLS.map((t) => {
    const catLabel = categoryMeta(t.category).label;
    return {
      kind: 'tool',
      url: url(`/tools/${t.slug}/`),
      title: t.name,
      meta: `${catLabel} · ${TOOL_TYPES[t.mode]} · ${t.id}`,
      summary: t.shortDescription,
      covers: t.keywords.slice(0, 3),
      terms: join(t.id, t.mode, t.slug.replace(/-/g, ' '), t.name, t.shortDescription, catLabel, ...t.keywords),
    };
  });
  const practiceRepo = getPracticeRepository();
  const practiceHub: SearchEntry = {
    kind: 'practice',
    url: url('/practice/'),
    title: 'Networking Practice Center',
    meta: `Practice · ${practiceRepo.catalog.setCount} sets · ${practiceRepo.catalog.itemCount} items`,
    summary: 'Original CCNA 200-301 v1.1 and v2.0 mocks, ITN/SRWE/ENSA course exams, topic drills, skills assessments, and troubleshooting cases graded in your browser.',
    covers: ['CCNA v1.1 & v2.0', 'Topic drills', 'Troubleshooting cases'],
    terms: 'practice center ccna mock exam itn srwe ensa troubleshooting skills assessment quiz subnetting ospf vlan stp nat acl',
  };
  const practiceEntries: SearchEntry[] = practiceRepo.catalog.sets.map((s) => {
    const metaParts = [
      `Practice (${s.track})`,
      s.blueprint ?? null,
      `${s.itemCount} items`,
      `${s.estimatedMinutes} min`,
    ].filter(Boolean);
    const domainKeys = Object.keys(s.domainDistribution);
    return {
      kind: 'practice',
      url: url(`/practice/sets/${s.slug}/`),
      title: s.title,
      meta: metaParts.join(' · '),
      summary: s.description,
      covers: [s.track, s.difficulty, ...(s.blueprint ? [s.blueprint] : [])].filter(Boolean),
      terms: join(s.slug.replace(/-/g, ' '), s.title, s.description, s.track, s.kind, s.blueprint, ...domainKeys, ...s.objectives, ...s.relatedToolSlugs),
    };
  });
  const topicEntries: SearchEntry[] = TOPIC_HUBS.map((h) => ({
    kind: 'topic',
    url: url(`/topics/${h.slug}/`),
    title: `${h.title} topic hub`,
    meta: `Topic hub · ${h.toolSlugs.length} tools · ${h.labIds.length} labs`,
    summary: h.summary,
    covers: h.learningSequence.map((s) => s.stage),
    terms: join(h.slug.replace(/-/g, ' '), h.title, h.summary, h.definition),
  }));
  const referenceEntries: SearchEntry[] = REFERENCE_SHEETS.map((r) => ({
    kind: 'reference',
    url: url(`/references/${r.slug}/`),
    title: r.title,
    meta: 'Cheat sheet · Printable HTML',
    summary: r.summary,
    covers: r.tables.map((t) => t.caption).slice(0, 2),
    terms: join(r.slug.replace(/-/g, ' '), r.topicSlug.replace(/-/g, ' '), r.title, r.summary, ...r.keyTakeaways),
  }));
  const commandEntries: SearchEntry[] = IOS_COMMAND_GUIDES.map((c) => ({
    kind: 'reference',
    url: url(`/commands/${c.slug}/`),
    title: c.command,
    meta: `IOS Command · ${c.category}`,
    summary: c.summary,
    covers: [c.category],
    terms: join(c.command, c.slug.replace(/-/g, ' '), c.category, c.summary, ...c.syntax),
  }));
  const troubleshootEntries: SearchEntry[] = TROUBLESHOOT_PLAYBOOKS.map((t) => ({
    kind: 'guide',
    url: url(`/troubleshoot/${t.slug}/`),
    title: t.title,
    meta: `Troubleshoot · ${t.osiLayer}`,
    summary: t.symptom,
    covers: [t.osiLayer],
    terms: join(t.title, t.slug.replace(/-/g, ' '), t.symptom, t.osiLayer, ...t.steps.map((s) => s.command)),
  }));
  const certEntries: SearchEntry[] = CERTIFICATION_TRACKS.map((c) => ({
    kind: 'practice',
    url: url(`/certifications/${c.slug}/`),
    title: c.name,
    meta: `Certification tracker · ${c.examCode}`,
    summary: c.summary,
    covers: [c.examCode],
    terms: join(c.name, c.slug.replace(/-/g, ' '), c.examCode, c.summary),
  }));
  const glossaryEntry: SearchEntry = {
    kind: 'reference',
    url: url('/glossary/'),
    title: 'Networking glossary',
    meta: `Glossary · ${GLOSSARY_TERMS.length} terms A–Z`,
    summary: 'Concise networking definitions across subnetting, switching, routing, security, and NetOps.',
    covers: ['A–Z Definitions', 'IOS Terms'],
    terms: join('glossary terms definitions', ...GLOSSARY_TERMS.map((t) => t.term)),
  };
  return {
    entries: [
      ...labs,
      projectsHub,
      ...projects,
      ...paths,
      ...guides,
      explorer,
      toolsHub,
      ...toolEntries,
      practiceHub,
      ...practiceEntries,
      ...topicEntries,
      ...referenceEntries,
      ...commandEntries,
      ...troubleshootEntries,
      ...certEntries,
      glossaryEntry,
    ],
    featured,
  };
}

/** Learning paths that include a lab, with the step number. */
export function pathsContaining(labId: string, repo: Repository = getRepository()) {
  return repo.paths
    .map((p) => ({ path: p, step: p.steps.find((s) => s.labId === labId) }))
    .filter((x): x is { path: (typeof repo.paths)[number]; step: NonNullable<typeof x.step> } => Boolean(x.step));
}
