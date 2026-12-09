# Deployment & Webmaster Operations

Operational guide for deploying `https://itnetworking.pages.dev` on Cloudflare Pages.

## 1. Cloudflare Pages Projects

| Project | Role | Production Branch | Build Command | Output Dir |
|---|---|---|---|---|
| `itnetworking` | Primary static website | `main` | `cd site && npm ci && npm run build` | `site/dist` |
| `cisco-packet-tracer-labs` | Legacy redirector (301 to `https://itnetworking.pages.dev`) | `main` | `cd site && npm ci && npm run build` | `site/dist` |

- Leave the Cloudflare Pages **Root directory** empty (the repository root) so the Astro build can read `labs/`, `projects/`, `learning-paths/`, and `docs/`.
- Keep the `cisco-packet-tracer-labs` project active so legacy `https://cisco-packet-tracer-labs.pages.dev/<path>` URLs continue returning HTTP 301 to `https://itnetworking.pages.dev/<path>`.

## 2. Environment Variables

### Production (`itnetworking`, `main` branch only)

- `NODE_VERSION` = `22` (minimum `>= 22.12.0`, matching `site/.nvmrc`)
- `PTL_SITE_URL` = `https://itnetworking.pages.dev`
- `PTL_REQUIRE_PRODUCTION_SEO` = `true`
- `PTL_PRODUCTION_BRANCH` = `main`
- `PTL_INDEXING` = *(unset — keeps indexing enabled in production)*
- `PTL_REDIRECT_TO` = *(unset on `itnetworking`; set to `https://itnetworking.pages.dev` on the legacy redirector project)*
- Optional webmaster HTML verification tokens:
  - `PTL_GOOGLE_VERIFICATION` = `<token value only>`
  - `PTL_BING_VERIFICATION` = `<token value only>`
- Advertising variables (keep disabled until owner review; see [adsense.md](adsense.md)):
  - `PTL_AD_MODE` = `off` *(default)*

### Preview Deployments (non-`main` branches)

- Keep `PTL_REQUIRE_PRODUCTION_SEO` **unset**.
- Cloudflare injects `CF_PAGES_BRANCH`; whenever it differs from `PTL_PRODUCTION_BRANCH` (`main`), the build automatically emits `noindex, nofollow`, sets `X-Robots-Tag: noindex, nofollow` in `dist/_headers`, and omits `dist/sitemap.xml`.

## 3. Security Headers & Indexing Controls

`site/scripts/write-headers.mjs` runs at the end of `npm run build` and generates `dist/_headers`:

- Sets strict CSP (`default-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, single SHA-256 hash for `data-csp-allow` inline theme boot script, `worker-src 'self'`), `X-Content-Type-Options: nosniff`, and referrer policy.
- Sets `Content-Disposition: attachment` for `.pkt` downloads and immutable caching for `_astro/` hashed assets, while HTML revalidates on navigation.
- Sets `X-Robots-Tag: noindex` on `/practice/data/*`, `/practice/catalog.json`, and `/search-index.json` in production, and globally across all paths in non-production builds.

## 4. Post-Deploy Verification

Run the read-only HTTP smoke test from `site/` after Cloudflare Pages finishes deploying:

```bash
cd site
npm run seo:smoke
```

Confirm:

- Canonical routes (`/`, `/tools/`, `/tools/ipv4-subnet-calculator/`, `/labs/`, `/practice/`, `/practice/ccna/`, `/topics/subnetting/`, `/references/ipv4-subnet-mask-cheat-sheet/`) return `HTTP 200` with `robots="index, follow"`.
- A missing route returns `HTTP 404` with `robots="noindex, nofollow"`.
- `/sitemap.xml` returns `HTTP 200` with all indexable canonical URLs.
- `/robots.txt` allows crawling and points to `https://itnetworking.pages.dev/sitemap.xml`.
- `https://cisco-packet-tracer-labs.pages.dev/...` returns `301` -> `https://itnetworking.pages.dev/...`.

## 5. Search Console, Bing Webmaster Tools & IndexNow

1. **Google Search Console:** Verify `https://itnetworking.pages.dev/` (e.g., via `PTL_GOOGLE_VERIFICATION` or verified file), submit `https://itnetworking.pages.dev/sitemap.xml`, and inspect key routes via URL Inspection.
2. **Bing Webmaster Tools:** Import from Search Console or verify via `PTL_BING_VERIFICATION`, then submit `https://itnetworking.pages.dev/sitemap.xml`.
3. **Optional IndexNow:**
   - Generate a local manifest from a canonical production build (stored in gitignored `.local-state/seo-manifest.json`):
     ```bash
     cd site
     PTL_SITE_URL=https://itnetworking.pages.dev npm run build
     npm run seo:manifest -- --write
     ```
   - Preview changed URLs with `--dry-run` before any live submission (requires placing the owner's key file at `site/public/<INDEXNOW_KEY>.txt` and exporting `INDEXNOW_KEY`):
     ```bash
     npm run seo:indexnow -- --dry-run
     ```
   - Never run `--live` from automated maintenance or CI without explicit owner intent.

## 6. Post-Launch Monitoring & Emergency Rollback

- **Post-deploy monitoring:** Confirm `sitemap.xml` ingestion with zero fetch/parse errors, verify `/search/`, `/404/`, `/practice/session/`, `/practice/results/`, `/practice/progress/`, and `/practice/data/*` remain excluded (`noindex`), and monitor Search Console / Bing indexing and rich-result reports.
- **Emergency de-indexing:** Set `PTL_INDEXING=false` (and remove `PTL_REQUIRE_PRODUCTION_SEO`) in Cloudflare Pages Production environment variables and trigger a redeploy.
- **Deployment rollback:** Use **Cloudflare Pages -> Deployments -> Rollback to a previous deployment** or revert the commit on `main`.
