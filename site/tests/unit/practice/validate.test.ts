import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { loadPracticeRepository } from '../../../src/lib/practice/loader';
import type { QuizSet } from '../../../src/lib/practice/types';
import { detectDuplicateStems, hasErrors, validateSet } from '../../../src/lib/practice/validate';

const FIXTURES_DIR = fileURLToPath(new URL('../../fixtures/practice/', import.meta.url));
const exampleMixed = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'example-mixed.json'), 'utf8')) as QuizSet;
const exampleSkills = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'example-skills.json'), 'utf8')) as QuizSet;

const tmpDirs: string[] = [];
afterAll(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});

function makeTempDir(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ptl-practice-val-'));
  tmpDirs.push(d);
  return d;
}

describe('practice set validator', () => {
  it('validates the two pack fixtures without errors', () => {
    expect(validateSet(exampleMixed).filter((i) => i.level === 'error')).toEqual([]);
    expect(validateSet(exampleSkills).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('rejects invalid IDs, duplicate choices, bad selectCount, unsafe URLs, and HTML injection', () => {
    const bad = structuredClone(exampleMixed);
    bad.id = 'Invalid ID!';
    bad.sources.cidr.url = 'http://example.com/insecure';
    bad.items[0].prompt = 'Click <script>alert(1)</script> here';
    bad.items[0].options!.push({ id: 'e', text: bad.items[0].options![0].text });
    (bad.items[1] as { selectCount: number }).selectCount = 4; // >= options.length

    const issues = validateSet(bad);
    expect(hasErrors(issues)).toBe(true);
    expect(issues.some((i) => i.path === 'id')).toBe(true);
    expect(issues.some((i) => i.path === 'sources.cidr.url')).toBe(true);
    expect(issues.some((i) => i.path.includes('prompt'))).toBe(true);
    expect(issues.some((i) => i.message.includes('Duplicate option text'))).toBe(true);
    expect(issues.some((i) => i.path.includes('selectCount'))).toBe(true);
  });

  it('rejects mismatched structured field points and unknown topology endpoints', () => {
    const badSkills = structuredClone(exampleSkills);
    badSkills.items[0].points = 10; // fields sum to 4
    badSkills.items[0].exhibit!.links!.push({ from: 'pc', to: 'missing-node', label: 'bad' });

    const issues = validateSet(badSkills);
    expect(hasErrors(issues)).toBe(true);
    expect(issues.some((i) => i.message.includes('Sum of field points'))).toBe(true);
    expect(issues.some((i) => i.message.includes('Unknown node "missing-node"'))).toBe(true);
  });

  it('rejects CCNA mocks with wrong total count or domain weights', () => {
    const mock = structuredClone(exampleMixed);
    mock.track = 'ccna';
    mock.kind = 'mock';
    mock.blueprint = 'ccna-v1.1';
    mock.estimatedMinutes = 120;
    mock.items.forEach((it) => {
      it.primaryDomain = '1';
    });

    const issues = validateSet(mock);
    expect(hasErrors(issues)).toBe(true);
    expect(issues.some((i) => i.message.includes('requires 80 items'))).toBe(true);
    expect(issues.some((i) => i.message.includes('domain 3'))).toBe(true);
  });

  it('requires each objective to exist in the cited Cisco blueprint version', () => {
    const set = structuredClone(exampleMixed);
    set.items[0].objectiveRefs = [
      { blueprint: 'ccna-v2.0', objective: '4.7.d' },
      { blueprint: 'ccna-v2.0', objective: '4.12' },
      { blueprint: 'ccna-v1.1', objective: '6.8' },
      { blueprint: 'ccna-v1.1', objective: '1.3.c' },
    ];
    expect(validateSet(set).filter((issue) => issue.path.includes('objectiveRefs')).map((issue) => issue.path)).toEqual([
      'items[0].objectiveRefs[1].objective',
      'items[0].objectiveRefs[2].objective',
      'items[0].objectiveRefs[3].objective',
    ]);
  });

  it('rejects unknown lab IDs or tool slugs when provided', () => {
    const s = structuredClone(exampleMixed);
    s.items[0].relatedLabIds = ['PTL-9999'];
    s.items[0].relatedToolSlugs = ['nonexistent-tool'];

    const issues = validateSet(s, {
      knownLabIds: new Set(['PTL-0001']),
      knownToolSlugs: new Set(['ipv4-subnet-calculator']),
    });
    expect(hasErrors(issues)).toBe(true);
    expect(issues.some((i) => i.message.includes('PTL-9999'))).toBe(true);
    expect(issues.some((i) => i.message.includes('nonexistent-tool'))).toBe(true);
  });

  it('excludes draft sets from published catalog and throws on invalid published sets', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'fixture-mixed.json'), JSON.stringify(exampleMixed));
    const pubValid = structuredClone(exampleSkills);
    pubValid.status = 'published';
    pubValid.id = 'valid-pub';
    pubValid.slug = 'valid-pub';
    fs.writeFileSync(path.join(dir, 'valid-pub.json'), JSON.stringify(pubValid));

    const repo = loadPracticeRepository(dir);
    expect(repo.drafts).toHaveLength(1);
    expect(repo.published).toHaveLength(1);
    expect(repo.catalog.sets.map((s) => s.slug)).toEqual(['valid-pub']);

    // Ensure catalog entries never leak question bodies or answers
    const catalogJson = JSON.stringify(repo.catalog);
    expect(catalogJson).not.toContain('192.0.2.34/27');
    expect(catalogJson).not.toContain('192.0.2.63');

    const badPub = structuredClone(pubValid);
    badPub.id = 'bad-pub';
    badPub.slug = 'bad-pub';
    badPub.items[0].points = 99;
    fs.writeFileSync(path.join(dir, 'bad-pub.json'), JSON.stringify(badPub));
    expect(() => loadPracticeRepository(dir)).toThrow(/failed validation/);
  });

  it('detects exact and near duplicate stems across sets', () => {
    const s1 = structuredClone(exampleMixed);
    const s2 = structuredClone(exampleMixed);
    s2.id = 'clone-set';
    s2.slug = 'clone-set';
    s2.items[0].prompt = 'A lab router receives a packet for 192.0.2.130. Its installed routes are shown. Which prefix matches most precisely?';
    const findings = detectDuplicateStems([s1, s2]);
    expect(findings.some((f) => f.kind === 'exact')).toBe(true);
    expect(findings.some((f) => f.kind === 'near')).toBe(true);
  });
});
