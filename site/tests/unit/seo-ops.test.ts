import { describe, expect, it, vi } from 'vitest';
import { diffManifests, normalizeHtmlForContentHash } from '../../scripts/seo-manifest.mjs';
import { filterEligibleUrls, submitIndexNowBatch } from '../../scripts/seo-indexnow.mjs';

describe('SEO manifest normalization & diffing', () => {
  it('ignores volatile Vite hashed asset filenames when hashing substantive HTML', () => {
    const h1 = normalizeHtmlForContentHash(
      '<html><head><link rel="stylesheet" href="/_astro/style.AAA111.css"></head><body><h1>Title</h1><script src="/_astro/app.BBB222.js"></script></body></html>',
    );
    const h2 = normalizeHtmlForContentHash(
      '<html><head><link rel="stylesheet" href="/_astro/style.CCC333.css"></head><body><h1>Title</h1><script src="/_astro/app.DDD444.js"></script></body></html>',
    );
    expect(h1).toBe(h2);
  });

  it('detects added, modified, and deleted public canonical URLs (P23)', () => {
    const prev = {
      'https://itnetworking.pages.dev/': 'aaa',
      'https://itnetworking.pages.dev/old-page/': 'bbb',
      'https://itnetworking.pages.dev/tools/ipv4-subnet-calculator/': 'ccc',
    };
    const curr = {
      'https://itnetworking.pages.dev/': 'aaa',
      'https://itnetworking.pages.dev/tools/ipv4-subnet-calculator/': 'ddd',
      'https://itnetworking.pages.dev/topics/subnetting/': 'eee',
    };
    const diff = diffManifests(prev, curr);
    expect(diff.added).toEqual(['https://itnetworking.pages.dev/topics/subnetting/']);
    expect(diff.modified).toEqual(['https://itnetworking.pages.dev/tools/ipv4-subnet-calculator/']);
    expect(diff.deleted).toEqual(['https://itnetworking.pages.dev/old-page/']);
  });
});

describe('IndexNow filtering, dry-run & mocked HTTP submission (P22)', () => {
  it('rejects foreign origins, query URLs, and private/noindex routes', () => {
    const { accepted, rejected } = filterEligibleUrls(
      [
        'https://itnetworking.pages.dev/tools/ipv4-subnet-calculator/',
        'https://evil.example/tools/ipv4-subnet-calculator/',
        'https://itnetworking.pages.dev/search/?q=ospf',
        'https://itnetworking.pages.dev/practice/session/',
        'https://itnetworking.pages.dev/404/',
      ],
      'https://itnetworking.pages.dev',
      '/',
    );
    expect(accepted).toEqual(['https://itnetworking.pages.dev/tools/ipv4-subnet-calculator/']);
    expect(rejected).toHaveLength(4);
  });

  it('performs zero network requests in dry-run mode', async () => {
    const fetchSpy = vi.fn();
    const res = await submitIndexNowBatch({
      host: 'itnetworking.pages.dev',
      urlList: ['https://itnetworking.pages.dev/topics/subnetting/'],
      dryRun: true,
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe('dry-run');
    expect(res.submittedCount).toBe(1);
  });

  it('retries 429/5xx boundedly and refuses retrying 403 auth rejection', async () => {
    const retryFetch = vi
      .fn()
      .mockResolvedValueOnce({ status: 429 })
      .mockResolvedValueOnce({ status: 202 });
    const okRes = await submitIndexNowBatch({
      host: 'itnetworking.pages.dev',
      key: 'abc123456789',
      keyLocation: 'https://itnetworking.pages.dev/abc123456789.txt',
      urlList: ['https://itnetworking.pages.dev/topics/subnetting/'],
      dryRun: false,
      fetchImpl: retryFetch as unknown as typeof fetch,
      baseDelayMs: 1,
    });
    expect(retryFetch).toHaveBeenCalledTimes(2);
    expect(okRes.status).toBe('submitted');

    const authFetch = vi.fn().mockResolvedValue({ status: 403 });
    await expect(
      submitIndexNowBatch({
        host: 'itnetworking.pages.dev',
        key: 'abc123456789',
        keyLocation: 'https://itnetworking.pages.dev/abc123456789.txt',
        urlList: ['https://itnetworking.pages.dev/topics/subnetting/'],
        dryRun: false,
        fetchImpl: authFetch as unknown as typeof fetch,
        baseDelayMs: 1,
      }),
    ).rejects.toThrow(/HTTP 403/);
    expect(authFetch).toHaveBeenCalledTimes(1);
  });
});
