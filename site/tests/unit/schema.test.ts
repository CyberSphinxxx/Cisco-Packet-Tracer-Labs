import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { scriptJson } from '../../src/lib/json';
import { REFERENCE_SHEETS } from '../../src/lib/seo/references-data';
import {
  collectionPageSchema,
  quizLandingSchema,
  techArticleSchema,
  webApplicationSchema,
  websiteSchema,
} from '../../src/lib/seo/schema';
import { TOPIC_HUBS } from '../../src/lib/seo/topics-data';
import { IMPLEMENTED_TOOLS } from '../../src/lib/tools/registry';
import { SITE_ROOT } from '../helpers/repo';

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8).toString('hex'), filePath).toBe('89504e470d0a1a0a');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('JSON-LD structured data builders', () => {
  const site = new URL('https://netwaypoint.com');

  it('builds valid schema objects without fake ratings or answer keys (P17, P29)', () => {
    const siteSchema = websiteSchema(site, '/', 'Home description');
    expect(siteSchema.name).toBe('NetWaypoint');
    expect(siteSchema.alternateName).toBe('itnetworking');
    expect((siteSchema.publisher as Record<string, unknown>).name).toBe('NetWaypoint');
    const schemas = [
      siteSchema,
      webApplicationSchema({ name: 'IPv4 subnet calculator', description: 'Calc', pathname: '/tools/ipv4-subnet-calculator/', site }),
      techArticleSchema({ headline: 'IPv4 subnetting', description: 'Hub', pathname: '/topics/subnetting/', site, dateModified: '2026-12-09' }),
      quizLandingSchema({ name: 'CCNA Mock 1', description: '80 items', pathname: '/practice/sets/ccna-v1-1-mock-1/', site, itemCount: 80, estimatedMinutes: 120, difficulty: 'Intermediate' }),
      collectionPageSchema({ name: 'Tools', description: 'All tools', pathname: '/tools/', site, items: [{ name: 'T01', path: '/tools/ipv4-subnet-calculator/' }] }),
    ];

    for (const obj of schemas) {
      const serialized = scriptJson(obj);
      expect(serialized).not.toContain('</script');
      expect(serialized).not.toContain('aggregateRating');
      expect(serialized).not.toContain('correctOption');
      const parsed = JSON.parse(serialized) as Record<string, unknown>;
      expect(parsed['@context']).toBe('https://schema.org');
    }
  });

  it('escapes hostile script-closing payloads inside JSON-LD safely (P17)', () => {
    const hostile = techArticleSchema({
      headline: '</script><script>window.__xss=1</script> & <b>tag</b>',
      description: 'Safe test',
      pathname: '/docs/test/',
      site,
    });
    const out = scriptJson(hostile);
    expect(out).not.toContain('<');
    expect(out).not.toContain('>');
    expect(out).not.toContain('&');
    expect(JSON.parse(out).headline).toContain('</script>');
  });
});

describe('generated social preview cards (P18)', () => {
  const publicDir = path.join(SITE_ROOT, 'public');

  it('verifies og-default.png and all tool, topic, reference, practice, and hub cards are 1200x630 PNGs', () => {
    const expectedPaths = [
      'og-default.png',
      'og/tools.png',
      'og/labs.png',
      'og/docs.png',
      'og/paths.png',
      'og/explorer.png',
      'og/topics.png',
      'og/references.png',
      'og/practice.png',
      'og/practice-ccna.png',
      'og/practice-ccst.png',
      'og/practice-network-plus.png',
      'og/practice-courses.png',
      'og/practice-topics.png',
      'og/practice-skills.png',
      'og/practice-troubleshooting.png',
      ...IMPLEMENTED_TOOLS.map((t) => `og/tool-${t.slug}.png`),
      ...TOPIC_HUBS.map((h) => `og/topic-${h.slug}.png`),
      ...REFERENCE_SHEETS.map((r) => `og/ref-${r.slug}.png`),
    ];

    for (const rel of expectedPaths) {
      const full = path.join(publicDir, rel);
      expect(fs.existsSync(full), `missing OG image ${rel}`).toBe(true);
      const dims = readPngDimensions(full);
      expect(dims, rel).toEqual({ width: 1200, height: 630 });
    }
  });
});
