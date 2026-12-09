/**
 * Local headers-aware static server for benchmarking built site/dist output.
 * Parses Cloudflare Pages `_headers` rules (including `:segment` placeholders,
 * `*` splats, and `! Header-Name` detachments), computes weak ETags for 304
 * revalidation, supports br/gzip compression, and records request telemetry
 * (including speculative `Sec-Purpose` / `Purpose` headers).
 *
 * NOTE: Local test harness only. Emulates `_headers` locally; does not claim
 * parity with Cloudflare edge caching or Argo routing.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.pkt': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.pf_meta': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.xml', '.svg', '.txt', '.wasm', '.pf_meta', '.pf_fragment', '.pf_index', '.pagefind']);

/**
 * Compile a Cloudflare Pages `_headers` path pattern into a RegExp.
 * Supports `:placeholder` (matches single non-slash segment) and `*` (matches any chars).
 */
export function compileHeaderPattern(pattern) {
  let regex = '^';
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '*') {
      regex += '.*';
      i += 1;
    } else if (ch === ':') {
      const m = /^:[A-Za-z0-9_]+/.exec(pattern.slice(i));
      if (m) {
        regex += '[^/]+';
        i += m[0].length;
      } else {
        regex += ':';
        i += 1;
      }
    } else {
      regex += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  regex += '$';
  return new RegExp(regex);
}

/**
 * Parse Cloudflare Pages `_headers` content into ordered rule blocks.
 */
export function parseCloudflareHeaders(raw) {
  const rules = [];
  let current = null;
  for (const rawLine of raw.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!/^\s/.test(rawLine)) {
      current = { pattern: trimmed, regex: compileHeaderPattern(trimmed), headers: [] };
      rules.push(current);
    } else if (current) {
      if (trimmed.startsWith('!')) {
        const detachName = trimmed.slice(1).trim().toLowerCase();
        if (detachName) current.headers.push({ detach: true, name: detachName });
      } else {
        const colon = trimmed.indexOf(':');
        if (colon !== -1) {
          const name = trimmed.slice(0, colon).trim();
          const value = trimmed.slice(colon + 1).trim();
          current.headers.push({ detach: false, name, lowerName: name.toLowerCase(), value });
        }
      }
    }
  }
  return rules;
}

/**
 * Evaluate `_headers` rules for a given URL pathname, preserving Cloudflare
 * merge semantics (appending repeated header values with `, `) and `!` detachments.
 */
export function matchHeadersForPath(rules, pathname) {
  const merged = new Map();
  for (const rule of rules) {
    if (!rule.regex.test(pathname)) continue;
    for (const h of rule.headers) {
      if (h.detach) {
        merged.delete(h.name);
        continue;
      }
      const prev = merged.get(h.lowerName);
      if (prev) {
        prev.values.push(h.value);
      } else {
        merged.set(h.lowerName, { name: h.name, values: [h.value] });
      }
    }
  }
  const out = {};
  for (const { name, values } of merged.values()) {
    out[name] = values.join(', ');
  }
  return out;
}

function resolveDistFile(distDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const cleanRel = decoded.replace(/^\/+/, '');
  const candidate = path.resolve(distDir, cleanRel);
  const resolvedDist = path.resolve(distDir);
  if (candidate !== resolvedDist && !candidate.startsWith(resolvedDist + path.sep)) {
    return null;
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return { filePath: candidate, status: 200 };
  }
  const indexCandidate = path.join(candidate, 'index.html');
  if (fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()) {
    return { filePath: indexCandidate, status: 200 };
  }
  const htmlCandidate = candidate + '.html';
  if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
    return { filePath: htmlCandidate, status: 200 };
  }
  const notFound = path.join(resolvedDist, '404', 'index.html');
  if (fs.existsSync(notFound)) {
    return { filePath: notFound, status: 404 };
  }
  return null;
}

export async function startPerfServer({
  distDir,
  port = 0,
  host = '127.0.0.1',
  stripSpeculationHeader = false,
  base = '/',
} = {}) {
  const resolvedDist = path.resolve(distDir);
  const headersPath = path.join(resolvedDist, '_headers');
  const rules = fs.existsSync(headersPath) ? parseCloudflareHeaders(fs.readFileSync(headersPath, 'utf8')) : [];
  const basePrefix = base.endsWith('/') ? base.slice(0, -1) : base;

  const fileCache = new Map();
  const requests = [];

  function loadAsset(filePath) {
    let cached = fileCache.get(filePath);
    if (cached) return cached;
    const raw = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const etag = `W/"${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16)}"`;
    const compressible = COMPRESSIBLE_EXTS.has(ext) && raw.length >= 256;
    const br = compressible ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) : null;
    const gzip = compressible ? zlib.gzipSync(raw, { level: 6 }) : null;
    cached = { raw, ext, etag, br, gzip };
    fileCache.set(filePath, cached);
    return cached;
  }

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${host}`);
    let pathname = reqUrl.pathname;
    if (basePrefix && basePrefix !== '' && pathname.startsWith(basePrefix)) {
      pathname = pathname.slice(basePrefix.length) || '/';
    }
    const resolved = resolveDistFile(resolvedDist, pathname);
    const matchedHeaders = matchHeadersForPath(rules, reqUrl.pathname);

    if (stripSpeculationHeader) {
      for (const k of Object.keys(matchedHeaders)) {
        if (k.toLowerCase() === 'speculation-rules') delete matchedHeaders[k];
      }
    }

    if (!resolved) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      requests.push({
        method: req.method,
        url: req.url,
        pathname: reqUrl.pathname,
        status: 404,
        encodedBytes: 9,
        decodedBytes: 9,
        secPurpose: req.headers['sec-purpose'] ?? null,
        purpose: req.headers['purpose'] ?? null,
        cacheControl: null,
        etagMatch: false,
        timestamp: Date.now(),
      });
      return;
    }

    const asset = loadAsset(resolved.filePath);
    const defaultMime = MIME_TYPES[asset.ext] ?? 'application/octet-stream';
    const headers = { ...matchedHeaders };
    if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
      headers['Content-Type'] = defaultMime;
    }
    headers['ETag'] = asset.etag;
    headers['Vary'] = 'Accept-Encoding';

    const inm = req.headers['if-none-match'];
    if (inm && inm.split(',').map((s) => s.trim()).includes(asset.etag)) {
      res.writeHead(304, headers);
      res.end();
      requests.push({
        method: req.method,
        url: req.url,
        pathname: reqUrl.pathname,
        status: 304,
        encodedBytes: 0,
        decodedBytes: asset.raw.length,
        secPurpose: req.headers['sec-purpose'] ?? null,
        purpose: req.headers['purpose'] ?? null,
        cacheControl: headers['Cache-Control'] ?? headers['cache-control'] ?? null,
        etagMatch: true,
        timestamp: Date.now(),
      });
      return;
    }

    const ae = String(req.headers['accept-encoding'] || '');
    let payload = asset.raw;
    if (asset.br && /\bbr\b/.test(ae)) {
      payload = asset.br;
      headers['Content-Encoding'] = 'br';
    } else if (asset.gzip && /\bgzip\b/.test(ae)) {
      payload = asset.gzip;
      headers['Content-Encoding'] = 'gzip';
    }
    headers['Content-Length'] = String(payload.length);

    res.writeHead(resolved.status, headers);
    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(payload);
    }

    requests.push({
      method: req.method,
      url: req.url,
      pathname: reqUrl.pathname,
      status: resolved.status,
      encodedBytes: req.method === 'HEAD' ? 0 : payload.length,
      decodedBytes: req.method === 'HEAD' ? 0 : asset.raw.length,
      secPurpose: req.headers['sec-purpose'] ?? null,
      purpose: req.headers['purpose'] ?? null,
      cacheControl: headers['Cache-Control'] ?? headers['cache-control'] ?? null,
      etagMatch: false,
      timestamp: Date.now(),
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const origin = `http://${host}:${actualPort}`;

  return {
    origin,
    port: actualPort,
    distDir: resolvedDist,
    rulesCount: rules.length,
    getRequests: () => requests.slice(),
    clearRequests: () => {
      requests.length = 0;
    },
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
