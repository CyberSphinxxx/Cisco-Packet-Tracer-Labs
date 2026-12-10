import { appUrl } from './ui-shared';

const CACHE_NAME = 'ptl-practice-offline-v1';
const OFFLINE_LEDGER_KEY = 'ptl-practice:offline-sets:v1';

interface OfflineSetMeta {
  slug: string;
  title: string;
  dataUrl: string;
  cachedAt: number;
  assetCount: number;
}

function readLedger(): Record<string, OfflineSetMeta> {
  try {
    const raw = localStorage.getItem(OFFLINE_LEDGER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, OfflineSetMeta>) : {};
  } catch {
    return {};
  }
}

function writeLedger(ledger: Record<string, OfflineSetMeta>): void {
  try {
    localStorage.setItem(OFFLINE_LEDGER_KEY, JSON.stringify(ledger));
  } catch {
    // Ignore quota errors on ledger metadata
  }
}

function collectAssetUrlsFromText(text: string, sourceUrl: string): string[] {
  const found = new Set<string>();
  const astroPrefix = appUrl('/_astro/');
  const fontsPrefix = appUrl('/fonts/');
  const brandPrefix = appUrl('/brand/');
  const originUrl = new URL(sourceUrl, location.origin);

  // Absolute or base-prefixed _astro/, fonts/, and brand/ URLs in HTML, JS, or CSS
  for (const m of text.matchAll(/(?:href|src)=["']([^"']+)["']|url\(["']?([^"')]+)["']?\)/g)) {
    const raw = (m[1] ?? m[2] ?? '').split('#')[0].split('?')[0];
    if (!raw || raw.startsWith('data:')) continue;
    try {
      const resolved = new URL(raw, originUrl).pathname;
      if (resolved.startsWith(astroPrefix) || resolved.startsWith(fontsPrefix) || resolved.startsWith(brandPrefix) || resolved === appUrl('/favicon.svg')) {
        found.add(resolved);
      }
    } catch {
      // ignore malformed match
    }
  }

  // Relative ES module chunk imports inside Rollup-bundled /_astro/*.js files
  if (sourceUrl.endsWith('.js')) {
    for (const m of text.matchAll(/["'](\.{1,2}\/[^"'\s]+\.(?:js|css|woff2?))["']/g)) {
      try {
        const resolved = new URL(m[1], originUrl).pathname;
        if (resolved.startsWith(astroPrefix) || resolved.startsWith(fontsPrefix)) {
          found.add(resolved);
        }
      } catch {
        // ignore malformed relative literal
      }
    }
  }
  return [...found];
}

export function initOfflineBox(
  root: HTMLElement,
  meta: { slug: string; title: string; dataUrl: string },
): void {
  const host = root.querySelector<HTMLElement>('[data-offline-download-box]');
  if (!host) return;

  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    const p = document.createElement('p');
    p.className = 'muted-line';
    p.style.fontSize = 'var(--fs-xs)';
    p.textContent = 'Offline set downloads are unavailable in this browser context.';
    host.replaceChildren(p);
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'offline-box';
  wrap.style.border = '1px solid var(--line)';
  wrap.style.borderRadius = 'var(--radius-sm)';
  wrap.style.padding = 'var(--sp-3)';
  wrap.style.background = 'var(--surface)';

  const statusLine = document.createElement('p');
  statusLine.style.margin = '0 0 var(--sp-2)';
  statusLine.style.fontSize = 'var(--fs-sm)';
  statusLine.setAttribute('data-offline-status', '');

  const actions = document.createElement('div');
  actions.style.display = 'flex';
  actions.style.flexWrap = 'wrap';
  actions.style.gap = 'var(--sp-2)';

  const dlBtn = document.createElement('button');
  dlBtn.type = 'button';
  dlBtn.className = 'btn';
  dlBtn.setAttribute('data-offline-save', '');

  const rmBtn = document.createElement('button');
  rmBtn.type = 'button';
  rmBtn.className = 'btn';
  rmBtn.setAttribute('data-offline-remove', '');
  rmBtn.textContent = 'Remove offline copy';
  rmBtn.hidden = true;

  actions.append(dlBtn, rmBtn);
  wrap.append(statusLine, actions);
  host.replaceChildren(wrap);

  const syncState = async (preserveStatusMessage = false) => {
    const ledger = readLedger();
    const rec = ledger[meta.slug];
    let verified = false;
    if (rec) {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(meta.dataUrl, { ignoreSearch: true });
      verified = Boolean(hit);
      if (!verified) {
        delete ledger[meta.slug];
        writeLedger(ledger);
      }
    }
    if (verified && rec) {
      if (!preserveStatusMessage) {
        statusLine.textContent = `Available offline (${rec.assetCount} scoped /practice/ files cached). Works when disconnected.`;
      }
      dlBtn.textContent = 'Refresh offline copy';
      rmBtn.hidden = false;
    } else {
      if (!preserveStatusMessage) {
        statusLine.textContent = 'Save this set and Practice runner locally for offline study (/practice/ scope only).';
      }
      dlBtn.textContent = 'Save for offline practice';
      rmBtn.hidden = true;
    }
  };

  dlBtn.addEventListener('click', async () => {
    dlBtn.disabled = true;
    rmBtn.disabled = true;
    statusLine.textContent = 'Registering scoped Practice Service Worker and staging assets…';

    let failed = false;
    try {
      await navigator.serviceWorker.register(appUrl('/practice/sw.js'), { scope: appUrl('/practice/') });
      await navigator.serviceWorker.ready;

      const shellRoutes = [
        appUrl('/practice/'),
        appUrl('/practice/session/'),
        appUrl('/practice/results/'),
        appUrl('/practice/progress/'),
        appUrl(`/practice/sets/${meta.slug}/`),
      ];
      const dataUrls = [appUrl('/practice/catalog.json'), meta.dataUrl];

      const staged = new Map<string, Response>();
      const assetQueue: string[] = [...dataUrls];
      const enqueued = new Set<string>(assetQueue);
      const enqueue = (u: string) => {
        if (!enqueued.has(u)) {
          enqueued.add(u);
          assetQueue.push(u);
        }
      };

      for (const route of shellRoutes) {
        const resp = await fetch(route, { credentials: 'same-origin' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status} while staging ${route}`);
        const clone = resp.clone();
        const html = await resp.text();
        for (const a of collectAssetUrlsFromText(html, route)) enqueue(a);
        staged.set(route, clone);
      }

      while (assetQueue.length > 0) {
        const u = assetQueue.shift()!;
        if (staged.has(u)) continue;
        const resp = await fetch(u, { credentials: 'same-origin' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status} while staging ${u}`);
        if (u.endsWith('.js') || u.endsWith('.css')) {
          const clone = resp.clone();
          const text = await resp.text();
          for (const nested of collectAssetUrlsFromText(text, u)) enqueue(nested);
          staged.set(u, clone);
        } else {
          staged.set(u, resp);
        }
      }

      const cache = await caches.open(CACHE_NAME);
      const written: string[] = [];
      try {
        for (const [u, res] of staged.entries()) {
          await cache.put(u, res);
          written.push(u);
        }
      } catch (commitErr) {
        await Promise.all(written.map((u) => cache.delete(u)));
        throw commitErr;
      }

      const ledger = readLedger();
      ledger[meta.slug] = {
        slug: meta.slug,
        title: meta.title,
        dataUrl: meta.dataUrl,
        cachedAt: Date.now(),
        assetCount: staged.size,
      };
      writeLedger(ledger);
    } catch (err) {
      failed = true;
      statusLine.textContent = `Offline download rolled back: ${(err as Error).message}`;
    } finally {
      dlBtn.disabled = false;
      rmBtn.disabled = false;
      await syncState(failed);
    }
  });

  rmBtn.addEventListener('click', async () => {
    rmBtn.disabled = true;
    dlBtn.disabled = true;
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.delete(meta.dataUrl, { ignoreSearch: true });
      await cache.delete(appUrl(`/practice/sets/${meta.slug}/`), { ignoreSearch: true });
      const ledger = readLedger();
      delete ledger[meta.slug];
      writeLedger(ledger);
      if (Object.keys(ledger).length === 0) {
        await caches.delete(CACHE_NAME);
      }
    } finally {
      rmBtn.disabled = false;
      dlBtn.disabled = false;
      await syncState();
    }
  });

  void syncState();
}
