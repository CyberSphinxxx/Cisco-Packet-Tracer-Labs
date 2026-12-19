# Navigation & Performance Architecture

Maintainer guide for the navigation, caching, asset delivery, controller lifecycle, and Practice Center storage architecture of **NetWaypoint** (`https://netwaypoint.com`, formerly `itnetworking`). Excluded from `site/dist/`.

## Selected Architecture: Optimized Native Navigation (`PTL_NAV_MODE=native`)

After head-to-head A/B benchmarking and safety verification across Phases 01–06, the site uses **optimized native MPA navigation** (`PTL_NAV_MODE=native`, enforced fail-closed in `site/src/lib/navigation/mode-core.mjs`):

1. **Zero ClientRouter JS in production:** Astro's `ClientRouter` was evaluated in Phase 05 (`PTL_NAV_MODE=router`) and rejected: it added `16,365 B` raw (`4,986 B` br) of cold router JS per eligible page, regressed **41 of 69** measured click-to-interactive comparisons on `desktop-fast` / `mobile-slow` (particularly +101–460 ms on 4× CPU mobile forward navigations), fell back to error hard-reloads on aborted HTML fetches, and broke Practice offline bundle discovery (`HTTP 404 while staging /_astro/$%7Bt%7D`). Passing `PTL_NAV_MODE=router` or any unknown mode fails fast at config load.
2. **Speculation Rules + Unified Fallback:**
   - `site/scripts/write-headers.mjs` emits `dist/speculation-rules.json` from `site/src/lib/navigation/headers-policy.mjs` and attaches `Speculation-Rules: "${base}speculation-rules.json"` to public HTML directory depth rules.
   - Public read-only pages allow moderate (`hover` / `pointerdown`) **prerender**; heavy directory/practice hubs (`/network-explorer/`, `/labs/`, `/practice/*`) allow **prefetch** only; protected/stateful routes (`/search/*`, `/practice/session/*`, `/practice/results/*`, `/practice/progress/*`, `/practice/sw.js`, `/practice/data/*`, `/practice/catalog.json`, `/tools/password-generator/*`, `/404/*`), downloads, query-string URLs, external links, and `[data-astro-reload]` links are excluded from speculation AND explicitly detached in `_headers` via `! Speculation-Rules`.
   - `site/src/lib/navigation/prefetch.ts` (wired via `enhance.ts`) runs budgeted intent prefetch (`120ms` hover dwell / `focusin` / `pointerdown`, max `6` distinct candidates/page, max `2` in-flight, respecting `saveData`, `2g`/`slow-2g`, offline state, `hidden` visibility, and `document.prerendering`) ONLY when the browser lacks `HTMLScriptElement.supports('speculationrules')` OR did not receive `/speculation-rules.json` (e.g., `astro preview`). Unconditional idle warmup was rejected in Phase 01 after causing mobile bandwidth contention.
3. **Cloudflare Pages `_headers` Caching Policy:**
   - HTML routes use `Cache-Control: public, max-age=0, must-revalidate`. Revalidation prevents stale HTML from referencing superseded hashed chunks. Keep HTML eligible for [edge compression](https://developers.cloudflare.com/speed/optimization/content/compression/) and retain the strict script policy.
   - The [Cloudflare Configuration Rule](https://developers.cloudflare.com/rules/configuration-rules/settings/#disable-real-user-monitoring-rum) named **Disable RUM on netwaypoint.com** matches `http.host eq "netwaypoint.com"` on every path. Keep **Disable Real User Monitoring (RUM)** on. [Pages returns no-store on real 404 responses](https://github.com/cloudflare/workers-sdk/blob/main/packages/pages-shared/asset-server/handler.ts), so testing the direct `/404` asset alone misses errors on unknown paths.
   - Run `npm run seo:smoke` after deployment. Check compression, absence of the beacon and direct contact links on regular pages and genuine 404s. The public contact link and published guide examples use [Cloudflare's email exclusion markers](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/) so readers can see the addresses without JavaScript.
   - `${base}_astro/*`: `Cache-Control: public, max-age=31536000, immutable`.
   - `${base}speculation-rules.json` & `${base}pagefind/*`: `Cache-Control: public, max-age=3600`.
   - `${base}practice/sw.js`: `Content-Type: application/javascript; charset=utf-8` and `Cache-Control: public, max-age=0, must-revalidate`.
   - Protected Practice JSON (`${base}practice/data/*`, `${base}practice/catalog.json`, `${base}search-index.json`): `X-Robots-Tag: noindex` in production.
4. **Asset, Search, Tool & Practice Optimizations Retained:**
   - Shared single CSS bundle (`cssCodeSplit: false` in `site/astro.config.mjs`) — splitting CSS was rejected in Phase 02 because extra render-blocking requests regressed `mobile-slow` section entries by +95 to +211.5 ms.
   - Single variable font preload (`instrument-sans-latin-wdth-normal.woff2`); `dm-mono` and italic load on demand.
   - Layout-stable `[data-tool-workspace]` placeholder (`data-pagefind-ignore` so Pagefind ranking is unaffected) + atomic staging swap with `AbortSignal`/generation guard and Retry UI in `site/src/scripts/tools/loader.ts`. Tool family bundles (`ipv4-tools.ts`, `ipv6-tools.ts`, `cisco-tools.ts`, `utility-tools.ts`, `practice-tools.ts`, `planner-tool.ts`) remain grouped by category; splitting `ipv4-tools.ts` into 3 sub-chunks was rejected due to entry JS bloat and waterfall overhead.
   - Lazy dynamic Pagefind/index loading in `SearchDialog.astro` and `HeroSearch.astro` on hover/focus/open intent.
   - Unified controller lifecycle registry (`site/src/lib/navigation/lifecycle.ts`) providing single-mount guarantees and `AbortController` teardown across chrome (`enhance.ts`), `SearchDialog`, `HeroBackdrop`, `HeroSearch`, `BeginnerPath`, `catalog.ts`, `toc.ts`, `tools/hub.ts`, `tools/loader.ts`, and public `practice/{hub,ccna,set-detail}.ts`.
   - Practice IndexedDB v1 targeted indexed reads (`listAttemptsBySet`, `getActiveAttempt`, `listDueReview` via `dueAt` index, `getSnapshotsByKeys`, `hasBookmark`, `getManualLab`) and parallelized `/practice/catalog.json` + IDB reads on `/practice/progress/`.
   - Scoped Practice SW (`site/src/pages/practice/sw.js.ts`) with `navigationPreload`, cache-first only for explicitly cached hashed `_astro/` assets, and network-first for `/practice/*`.
   - Below-fold `@media screen` `content-visibility: auto; contain-intrinsic-size: auto 185px;` on `.lab-card:nth-child(n + 7)` (`site/src/components/LabCard.astro`), cutting `/labs/` 4× CPU layout time by ~47% with `0` CLS.

## Local Performance Harness

From `site/` (after `npm run build`):

```bash
npm run perf:assets -- --dist dist --out ../.local-state/performance/raw/assets.json
npm run perf:nav -- --mode smoke --dist dist
npm run perf:nav -- --mode full --dist dist --journeys J01,J04,J07,J12 --profiles desktop-fast,mobile-slow --runs 5 --include-practice-seed --out ../.local-state/performance/raw/nav.json
```

Raw measurements, CDP traces, and detailed reports live under gitignored `.local-state/performance/`. Do not run `perf:nav` concurrently with other CPU-heavy tasks.

*Note on local Chromium CDP measurements:* Playwright attaches DevTools (`PrerenderingDisabledByDevTools`), so Chrome downgrades `prefetch;prerender` rules to `PrefetchResponseUsed` and disables native BFCache (`pageshow.persisted = false`). Local `perf:server` TTFB (~1–2 ms) reflects loopback response latency rather than edge WAN RTT.

## Rollback & Post-Deploy Production Verification

- **Code / build rollback:** Every navigation/performance module is additive or gated cleanly (`lifecycle.ts`, `prefetch.ts`, `headers-policy.mjs`, `mode-core.mjs`). If an optimization causes issues on Pages, roll back via Cloudflare Pages "Rollback to this deployment" on the prior verified green deployment, or revert the PR and re-run `maintenance/release-checklist.md`.
- **Owner post-deploy checklist (manual production checks on `https://netwaypoint.com`):**
  1. Verify response headers (`Cache-Control`, `Speculation-Rules`, `Content-Security-Policy` hash-only, `X-Robots-Tag`) on `/`, `/labs/`, `/practice/session/`, `/tools/password-generator/`, `/_astro/*`, `/speculation-rules.json`, and `/practice/sw.js`.
  2. Test real unattached Chrome desktop & Android/mobile browsing (where full Speculation Rules prerender & native BFCache activate outside DevTools) across Home -> Tools -> Calculator, Labs -> Lab detail, Practice Hub -> Session -> Progress, and History Back/Forward.
  3. Confirm Search (`/search/` and header modal `/` shortcut), Practice offline SW save/load, and ad mode (`PTL_AD_MODE=off` default) behave cleanly with zero console/CSP errors.
