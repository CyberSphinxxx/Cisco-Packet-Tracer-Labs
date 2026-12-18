import type { APIRoute } from 'astro';
import { getRepository } from '../lib/content/repository';
import { absolute, seoPolicy } from '../lib/seo';
import { SITE_NAME, TAGLINE } from '../lib/site';

const xmlEscape = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const toRfc822 = (ymd: string | null | undefined, fallback: Date): string => {
  if (ymd && /^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    const parsed = new Date(`${ymd}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toUTCString();
  }
  return fallback.toUTCString();
};

export const GET: APIRoute = () => {
  const repo = getRepository();
  const policy = seoPolicy(process.env, import.meta.env.SITE);
  const origin = policy.site ?? new URL('https://netwaypoint.com');
  const feedUrl = new URL(`${import.meta.env.BASE_URL}rss.xml`.replace(/\/+/g, '/'), origin).toString();
  const siteLink = new URL(import.meta.env.BASE_URL || '/', origin).toString();
  const fallbackDate = new Date('2026-12-18T00:00:00Z');

  const labItems = [...repo.labs]
    .sort((a, b) => b.learningOrder - a.learningOrder)
    .slice(0, 30)
    .map((lab) => ({
      title: `${lab.id}: ${lab.title}`,
      link: absolute(lab.route, origin) ?? `${origin.origin}${lab.route}`,
      guid: `${origin.origin}${lab.route}`,
      description: lab.summary,
      pubDate: toRfc822(lab.lastReviewed, fallbackDate),
      category: 'Packet Tracer Lab',
    }));

  const projectItems = repo.projects.map((p) => ({
    title: `Capstone: ${p.title}`,
    link: absolute(p.route, origin) ?? `${origin.origin}${p.route}`,
    guid: `${origin.origin}${p.route}`,
    description: p.summary ?? `Capstone Packet Tracer project combining ${p.linkedLabIds.length} prerequisite labs.`,
    pubDate: fallbackDate.toUTCString(),
    category: 'Capstone Project',
  }));

  const docItems = repo.docs.slice(0, 15).map((d) => ({
    title: `Guide: ${d.title}`,
    link: absolute(d.route, origin) ?? `${origin.origin}${d.route}`,
    guid: `${origin.origin}${d.route}`,
    description: d.summary ?? `${d.title} networking reference guide.`,
    pubDate: fallbackDate.toUTCString(),
    category: 'Reference Guide',
  }));

  const items = [...projectItems, ...labItems, ...docItems].slice(0, 50);

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${xmlEscape(SITE_NAME)} — Labs, Capstones &amp; Reference Guides</title>\n` +
    `    <link>${xmlEscape(siteLink)}</link>\n` +
    `    <description>${xmlEscape(`${SITE_NAME}: ${TAGLINE} Cisco Packet Tracer labs, interactive calculators, practice exams, and networking guides.`)}</description>\n` +
    `    <language>en</language>\n` +
    `    <atom:link href="${xmlEscape(feedUrl)}" rel="self" type="application/rss+xml" />\n` +
    items
      .map(
        (item) =>
          `    <item>\n` +
          `      <title>${xmlEscape(item.title)}</title>\n` +
          `      <link>${xmlEscape(item.link)}</link>\n` +
          `      <guid isPermaLink="true">${xmlEscape(item.guid)}</guid>\n` +
          `      <category>${xmlEscape(item.category)}</category>\n` +
          `      <pubDate>${xmlEscape(item.pubDate)}</pubDate>\n` +
          `      <description>${xmlEscape(item.description)}</description>\n` +
          `    </item>`,
      )
      .join('\n') +
    `\n  </channel>\n</rss>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
