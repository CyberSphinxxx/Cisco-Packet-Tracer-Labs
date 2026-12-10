# Deployment & Webmaster Operations

Operational guide for deploying **NetWaypoint** (`https://netwaypoint.com`, formerly `itnetworking`) on Cloudflare Pages.

## 1. Cloudflare Pages Projects

| Project | Role | Production Branch | Build Command | Output Dir |
|---|---|---|---|---|
| `itnetworking` | Primary static website (`https://netwaypoint.com`) | `main` | `cd site && npm ci && npm run build` | `site/dist` |
| `cisco-packet-tracer-labs` | Legacy redirector (301 to `https://netwaypoint.com`) | `main` | `cd site && npm ci && npm run build` | `site/dist` |

- Leave the Cloudflare Pages **Root directory** empty (the repository root) so the Astro build can read `labs/`, `projects/`, `learning-paths/`, and `docs/`.
- **Do not** set `PTL_REDIRECT_TO` on the `itnetworking` project while it serves `netwaypoint.com` — `_redirects` rules apply to every hostname routed to a Pages project, so setting `PTL_REDIRECT_TO=https://netwaypoint.com` on that project would create a self-redirect loop.

## 2. Environment Variables

### Production (`itnetworking`, `main` branch only)

- `NODE_VERSION` = `22` (minimum `>= 22.12.0`, matching `site/.nvmrc`)
- `PTL_SITE_URL` = `https://netwaypoint.com`
- `PTL_REQUIRE_PRODUCTION_SEO` = `true`
- `PTL_PRODUCTION_BRANCH` = `main`
- `PTL_INDEXING` = *(unset — keeps indexing enabled in production)*
- `PTL_REDIRECT_TO` = *(must remain **unset** on the primary `itnetworking` project)*
- Optional webmaster HTML verification tokens:
  - `PTL_GOOGLE_VERIFICATION` = `<token value only>`
  - `PTL_BING_VERIFICATION` = `<token value only>`
- Advertising variables (keep disabled until owner review; see [adsense.md](adsense.md)):
  - `PTL_AD_MODE` = `off` *(default)*

### Legacy Redirector (`cisco-packet-tracer-labs`, `main` branch only)

- `NODE_VERSION` = `22`
- `PTL_SITE_URL` = *(unset)*
- `PTL_REQUIRE_PRODUCTION_SEO` = *(unset)*
- `PTL_REDIRECT_TO` = `https://netwaypoint.com`
- `PTL_AD_MODE` = `off`

### Preview Deployments (non-`main` branches)

- Keep `PTL_REQUIRE_PRODUCTION_SEO` **unset**.
- Cloudflare injects `CF_PAGES_BRANCH`; whenever it differs from `PTL_PRODUCTION_BRANCH` (`main`), the build automatically emits `noindex, nofollow`, sets `X-Robots-Tag: noindex, nofollow` in `dist/_headers`, and omits `dist/sitemap.xml`.

## 3. Custom Domain & Hostname-Specific Legacy Redirect Setup

Do **not** activate legacy redirects from `itnetworking.pages.dev` until `https://netwaypoint.com/` is connected, SSL/TLS is active, its production deployment has been verified, and the user-data export window (Section 4) is complete.

### Step A: Connect `netwaypoint.com` to Cloudflare & Pages

1. **Add zone to Cloudflare (Free plan):** Add `netwaypoint.com` in the Cloudflare dashboard. If registered elsewhere, update the registrar's nameservers to the two Cloudflare nameservers assigned to the zone and wait for Active status.
2. **Attach custom domains to `itnetworking` Pages project:**
   - Open **Workers & Pages -> `itnetworking` -> Custom domains -> Set up a custom domain**.
   - Add `netwaypoint.com` (Cloudflare creates the proxied apex CNAME to `itnetworking.pages.dev` and provisions an edge SSL certificate).
   - Optionally add `www.netwaypoint.com` as a second custom domain so HTTPS terminates cleanly before redirecting `www` to apex.
3. **Configure `www.netwaypoint.com` -> `netwaypoint.com` redirect:**
   - In the `netwaypoint.com` Cloudflare zone, go to **Rules -> Redirect Rules -> Create rule**.
   - Match: **Custom filter expression** -> `Hostname equals www.netwaypoint.com`.
   - Action: **Dynamic** redirect -> `concat("https://netwaypoint.com", http.request.uri.path)` with **Status code `301`** and **Preserve query string** enabled.
4. **Update `itnetworking` production env vars & deploy:**
   - Set `PTL_SITE_URL=https://netwaypoint.com`, `PTL_REQUIRE_PRODUCTION_SEO=true`, `PTL_PRODUCTION_BRANCH=main`, `PTL_AD_MODE=off`, and keep `PTL_INDEXING` and `PTL_REDIRECT_TO` unset.
   - Trigger a production deployment on `main` and verify `https://netwaypoint.com/` serves HTTPS `200 OK` with `netwaypoint.com` canonicals and `sitemap.xml`.

### Step B: Hostname-Specific Redirect for `cisco-packet-tracer-labs.pages.dev`

- Update the `cisco-packet-tracer-labs` project's Production env var to `PTL_REDIRECT_TO=https://netwaypoint.com` (with `PTL_SITE_URL` unset) and redeploy `main`.
- Generated `dist/_redirects` (`/* https://netwaypoint.com/:splat 301`) sends every path and query string directly to `https://netwaypoint.com/<path>` in a single 301 hop.

### Step C: Hostname-Specific Redirect for `itnetworking.pages.dev`

Because Cloudflare Pages `_redirects` applies to all hostnames served by a project (and free Cloudflare Zone Redirect Rules only cover custom zones, not `*.pages.dev` hostnames), choose one of these free-tier architectures **after** `netwaypoint.com` is live and the user-data export window has closed:

- **Option A (Recommended — Single Project + Hostname-Gated Pages Function):**
  Add a minimal `site/functions/[[path]].ts` (or `_middleware.ts`) on the `itnetworking` Pages project that inspects `new URL(context.request.url).hostname`:
  - Only when `hostname === 'itnetworking.pages.dev'` (leaving `netwaypoint.com` and `*.itnetworking.pages.dev` preview deployments untouched): return `301` to `https://netwaypoint.com${url.pathname}${url.search}`.
  - For all other hostnames (`netwaypoint.com`, preview URLs): call `context.next()` so static assets and `_headers` serve normally.
- **Option B (Two Dedicated Projects — Zero Runtime Functions):**
  Create a new Cloudflare Pages project named `netwaypoint` connected to `CyberSphinxxx/Cisco-Packet-Tracer-Labs` (`main`, `PTL_SITE_URL=https://netwaypoint.com`, `PTL_REQUIRE_PRODUCTION_SEO=true`, `PTL_AD_MODE=off`), move the `netwaypoint.com` custom domain to `netwaypoint`, verify `https://netwaypoint.com/` thoroughly, and then set `PTL_REDIRECT_TO=https://netwaypoint.com` (and unset `PTL_SITE_URL`) on the old `itnetworking` project. *(Note: if using Option B, update the `CF_PAGES_URL` pattern in `site/src/lib/ads/config-core.mjs` to include `netwaypoint.pages.dev` before enabling `PTL_AD_MODE=verify`.)*

## 4. Browser Learning Data Migration Window

Browser `localStorage` (`ptl-theme`, `ptl-practice:prefs:v1`, `ptl-practice:offline-sets:v1`), `IndexedDB` (`ptl-practice` v1), and `Cache Storage` (`ptl-practice-offline-v1`) are origin-scoped and do not transfer automatically from `itnetworking.pages.dev` to `netwaypoint.com`.

1. Deploy the rebranded site (which includes the migration guide on `/practice/progress/`) to `itnetworking.pages.dev` and `netwaypoint.com` first, **before** enabling the `itnetworking.pages.dev` 301 redirect.
2. Give existing learners a grace period (e.g., 14–30 days) to visit `https://itnetworking.pages.dev/practice/progress/`, click **Export JSON backup**, open `https://netwaypoint.com/practice/progress/`, and import the JSON file (older `itnetworking-practice-backup-*.json` files are 100% compatible).
3. Remind users that theme preference and offline-cached sets are not stored in the JSON backup and can be re-selected/re-downloaded on `netwaypoint.com`.
4. After the export window, activate the hostname-specific 301 redirect from `itnetworking.pages.dev` to `netwaypoint.com`.

## 5. Security Headers & Indexing Controls

`site/scripts/write-headers.mjs` runs at the end of `npm run build` and generates `dist/_headers`:

- Sets strict CSP (`default-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, single SHA-256 hash for `data-csp-allow` inline theme boot script, `worker-src 'self'`), `X-Content-Type-Options: nosniff`, and referrer policy.
- Sets `Content-Disposition: attachment` for `.pkt` downloads and immutable caching for `_astro/` hashed assets, while HTML revalidates on navigation.
- Sets `X-Robots-Tag: noindex` on `/practice/data/*`, `/practice/catalog.json`, and `/search-index.json` in production, and globally across all paths in non-production builds.

## 6. Post-Deploy Verification

Run the read-only HTTP smoke test from `site/` after Cloudflare Pages finishes deploying and legacy redirects are active:

```bash
cd site
npm run seo:smoke
```

Confirm:

- Canonical routes (`/`, `/tools/`, `/tools/ipv4-subnet-calculator/`, `/labs/`, `/practice/`, `/practice/ccna/`, `/topics/subnetting/`, `/references/ipv4-subnet-mask-cheat-sheet/`) return `HTTP 200` with `robots="index, follow"` and `canonical="https://netwaypoint.com/..."`.
- A missing route returns `HTTP 404` with `robots="noindex, nofollow"`.
- `/sitemap.xml` returns `HTTP 200` with all indexable `https://netwaypoint.com/...` URLs.
- `/robots.txt` allows crawling and points to `https://netwaypoint.com/sitemap.xml`.
- `https://www.netwaypoint.com/...` (if configured), `https://itnetworking.pages.dev/...` (once cut over), and `https://cisco-packet-tracer-labs.pages.dev/...` each return a single-hop `301` -> `https://netwaypoint.com/...` preserving path and query string.

## 7. Search Console, Bing Webmaster Tools & IndexNow

1. **Verify `netwaypoint.com` in Google Search Console:**
   - Add a **Domain property** (`netwaypoint.com` via DNS TXT record in Cloudflare) or **URL-prefix property** (`https://netwaypoint.com/` via `PTL_GOOGLE_VERIFICATION`).
   - Submit `https://netwaypoint.com/sitemap.xml` and inspect key URLs via URL Inspection.
2. **Retain legacy properties & use Google's Change of Address tool:**
   - Keep the existing `https://itnetworking.pages.dev/` (and `https://cisco-packet-tracer-labs.pages.dev/`) Search Console properties active — do not delete them.
   - Once the 301 redirects from `itnetworking.pages.dev` to `netwaypoint.com` are live and verified, open the `https://itnetworking.pages.dev/` property in Google Search Console -> **Settings -> Change of address**, select `https://netwaypoint.com/`, and run **Validate & Update**.
3. **Update Bing Webmaster Tools:**
   - Add `https://netwaypoint.com/` (import from GSC or verify via `PTL_BING_VERIFICATION`), submit `https://netwaypoint.com/sitemap.xml`, and use Bing's **Site Move** tool from `itnetworking.pages.dev` to `netwaypoint.com` after 301 redirects are active.
4. **Update external links & GitHub references:**
   - Update the GitHub repository website/homepage field (`CyberSphinxxx/Cisco-Packet-Tracer-Labs`) to `https://netwaypoint.com` without renaming the repository.
5. **Optional IndexNow:**
   - Generate a local manifest from a canonical production build (stored in gitignored `.local-state/seo-manifest.json`):
     ```bash
     cd site
     PTL_SITE_URL=https://netwaypoint.com npm run build
     npm run seo:manifest -- --write
     ```
   - Preview changed URLs with `--dry-run` before any live submission (requires placing the owner's key file at `site/public/<INDEXNOW_KEY>.txt` and exporting `INDEXNOW_KEY`):
     ```bash
     npm run seo:indexnow -- --dry-run
     ```
   - Never run `--live` from automated maintenance or CI without explicit owner intent.

## 8. Post-Launch Monitoring & Emergency Rollback

- **Post-deploy monitoring:** Confirm `sitemap.xml` ingestion with zero fetch/parse errors, monitor Coverage / Page indexing and Redirect errors in Search Console during the transition, and verify `/search/`, `/404/`, `/practice/session/`, `/practice/results/`, `/practice/progress/`, and `/practice/data/*` remain excluded (`noindex`).
- **Emergency de-indexing:** Set `PTL_INDEXING=false` (and remove `PTL_REQUIRE_PRODUCTION_SEO`) in Cloudflare Pages Production environment variables and trigger a redeploy.
- **Deployment / domain rollback:**
  1. If `netwaypoint.com` shows a redirect loop or broken TLS, remove any `itnetworking.pages.dev` redirect rule/function first and verify `PTL_REDIRECT_TO` is unset on the primary project.
  2. Use **Cloudflare Pages -> Deployments -> Rollback to a previous deployment** or revert the migration commit on `main`.
  3. If rolling back the canonical domain temporarily, restore `PTL_SITE_URL=https://itnetworking.pages.dev` on the `itnetworking` project and cancel the Google Search Console Change of Address request if needed.
