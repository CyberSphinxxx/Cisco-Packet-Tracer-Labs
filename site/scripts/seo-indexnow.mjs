#!/usr/bin/env node
/**
 * Safe IndexNow submission utility.
 * Defaults strictly to --dry-run (zero network requests).
 * Only submits genuinely added/modified/deleted public canonical URLs on the
 * verified canonical host when --live is passed with an owner-supplied key.
 *
 * Usage:
 *   node scripts/seo-indexnow.mjs [--dry-run] [--live] [--dist dist] [--origin https://itnetworking.pages.dev] [--prev ../AI_AGENT_GUIDE/state/seo-manifest.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildManifestFromDist, diffManifests } from './seo-manifest.mjs';

export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const INDEXNOW_MAX_BATCH = 10_000;

export function filterEligibleUrls(urls, allowedOrigin, base = '/') {
  const origin = new URL(allowedOrigin).origin;
  const normBase = base.endsWith('/') ? base : `${base}/`;
  const rejected = [];
  const accepted = [];

  for (const raw of urls) {
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      rejected.push({ url: raw, reason: 'invalid URL' });
      continue;
    }
    if (parsed.origin !== origin) {
      rejected.push({ url: raw, reason: `foreign origin (${parsed.origin})` });
      continue;
    }
    if (!parsed.pathname.startsWith(normBase)) {
      rejected.push({ url: raw, reason: `outside base ${normBase}` });
      continue;
    }
    if (parsed.search || parsed.hash) {
      rejected.push({ url: raw, reason: 'contains query or hash' });
      continue;
    }
    if (/\/(404|search|practice\/(session|results|progress))\//.test(parsed.pathname)) {
      rejected.push({ url: raw, reason: 'private or noindex route' });
      continue;
    }
    accepted.push(parsed.toString());
  }

  return { accepted: [...new Set(accepted)].sort(), rejected };
}

/**
 * @param {object} options
 * @param {string} options.host
 * @param {string} [options.key]
 * @param {string} [options.keyLocation]
 * @param {string[]} options.urlList
 * @param {string} [options.endpoint]
 * @param {boolean} [options.dryRun]
 * @param {typeof globalThis.fetch} [options.fetchImpl]
 * @param {number} [options.maxRetries]
 * @param {number} [options.baseDelayMs]
 */
export async function submitIndexNowBatch({
  host,
  key,
  keyLocation,
  urlList,
  endpoint = INDEXNOW_ENDPOINT,
  dryRun = true,
  fetchImpl = globalThis.fetch,
  maxRetries = 2,
  baseDelayMs = 250,
}) {
  if (urlList.length === 0) {
    return { status: 'skipped', reason: 'no changed URLs', submittedCount: 0, batches: 0 };
  }
  if (urlList.length > INDEXNOW_MAX_BATCH) {
    throw new Error(`Batch exceeds IndexNow max (${INDEXNOW_MAX_BATCH}): ${urlList.length}`);
  }
  if (dryRun) {
    return {
      status: 'dry-run',
      endpoint,
      host,
      keyLocation: keyLocation ?? '(not required in dry-run)',
      submittedCount: urlList.length,
      batches: 1,
      urlSample: urlList.slice(0, 10),
    };
  }
  if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key)) {
    throw new Error('INDEXNOW_KEY is missing or invalid (expected 8-128 hex/alphanumeric/hyphen chars)');
  }
  if (!keyLocation || !keyLocation.startsWith(`https://${host}/`)) {
    throw new Error(`keyLocation must reside on https://${host}/`);
  }

  const body = JSON.stringify({ host, key, keyLocation, urlList });
  let attempt = 0;
  while (true) {
    attempt += 1;
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body,
    });
    if (res.status === 200 || res.status === 202) {
      return { status: 'submitted', httpStatus: res.status, submittedCount: urlList.length, attempts: attempt };
    }
    if (res.status >= 400 && res.status < 500 && res.status !== 429) {
      throw new Error(`IndexNow rejected request with non-retryable HTTP ${res.status}`);
    }
    if (attempt > maxRetries) {
      throw new Error(`IndexNow failed after ${attempt} attempts (HTTP ${res.status})`);
    }
    await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
  }
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2);
  const opt = (name, dflt) => {
    const i = args.indexOf(`--${name}`);
    return i === -1 ? dflt : args[i + 1];
  };
  const live = args.includes('--live');
  const dryRun = !live || args.includes('--dry-run');
  const siteRoot = fileURLToPath(new URL('..', import.meta.url));
  const distDir = path.resolve(siteRoot, opt('dist', 'dist'));
  const origin = opt('origin', process.env.PTL_SITE_URL || 'https://itnetworking.pages.dev');
  const base = (opt('base', process.env.PTL_BASE ?? '/') || '/').replace(/\/?$/, '/');
  const prevPath = path.resolve(siteRoot, opt('prev', '../AI_AGENT_GUIDE/state/seo-manifest.json'));

  const prev = fs.existsSync(prevPath) ? JSON.parse(fs.readFileSync(prevPath, 'utf8')).entries ?? {} : {};
  const curr = buildManifestFromDist(distDir, origin);
  const diff = diffManifests(prev, curr);
  const { accepted, rejected } = filterEligibleUrls(diff.changed, origin, base);

  if (rejected.length > 0) {
    console.error(`seo-indexnow: rejected ${rejected.length} ineligible URL(s)`);
    process.exit(1);
  }

  const parsedOrigin = new URL(origin);
  const key = process.env.INDEXNOW_KEY?.trim();
  const keyLocation = process.env.INDEXNOW_KEY_LOCATION?.trim() || (key ? `${parsedOrigin.origin}/${key}.txt` : undefined);

  const result = await submitIndexNowBatch({
    host: parsedOrigin.host,
    key,
    keyLocation,
    urlList: accepted.slice(0, INDEXNOW_MAX_BATCH),
    dryRun,
  });

  console.log(JSON.stringify({ dryRun, added: diff.added.length, modified: diff.modified.length, deleted: diff.deleted.length, result }, null, 2));
}
