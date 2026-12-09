# Release & Verification Checklist

Pre-release verification procedure before committing or deploying changes to `main`.

## 1. Repository & Python Gates (run from repository root)

```bash
git status --short
python tools/validate_repo.py --root .
python -m unittest discover -s tests -p "test_*.py" -v
python tools/audit_repo.py --root .
python tools/scan_public_release_hygiene.py --root .
```

All commands must exit `0` with `0` errors.

## 2. Website Static & Unit Gates (run from `site/`)

```bash
cd site
npm ci --no-audit --no-fund
npm run validate:practice -- --strict-target
npm run check
npm test
```

- `validate:practice -- --strict-target` confirms all 49 published sets / 950 items, zero draft leakage, valid CCNA objective codes, and zero exact/near-duplicate stems.
- `npm run check` verifies Astro and TypeScript across `site/` with zero errors/warnings.
- `npm test` runs all Vitest unit suites and the `build-discovery.test.ts` clean-build integration test.

## 3. Multi-Environment Build, SEO & AdSense Audits (run from `site/`)

Run builds sequentially (do not run concurrent `astro build` commands against the same workspace):

1. **Local noindex build (`off` mode):**
   ```bash
   PTL_SITE_URL="" PTL_AD_MODE="off" npm run build
   npm run verify:dist
   npm run seo:audit -- --mode local
   npm run adsense:audit -- --mode off
   ```
2. **Canonical production build (`off` mode):**
   ```bash
   PTL_SITE_URL="https://itnetworking.pages.dev" PTL_REQUIRE_PRODUCTION_SEO="true" CF_PAGES_BRANCH="main" PTL_AD_MODE="off" npm run build
   npm run verify:dist
   npm run seo:audit -- --mode production --origin https://itnetworking.pages.dev
   npm run adsense:audit -- --mode off
   ```
3. **Preview branch isolation check:**
   ```bash
   PTL_SITE_URL="https://itnetworking.pages.dev" CF_PAGES_BRANCH="preview-check" PTL_AD_MODE="off" npm run build
   npm run seo:audit -- --mode preview --origin https://itnetworking.pages.dev
   npm run adsense:audit -- --mode off
   ```
4. **Non-root base path check:**
   ```bash
   PTL_SITE_URL="https://itnetworking.pages.dev" PTL_BASE="/preview/" PTL_AD_MODE="off" npm run build
   npm run verify:dist -- --base /preview/
   npm run seo:audit -- --mode production --origin https://itnetworking.pages.dev --base /preview/
   npm run adsense:audit -- --mode off
   ```

## 4. Browser E2E, Accessibility & Offline Checks (run from `site/`)

Rebuild the default local distribution, then run Playwright (requires `npx playwright install chromium` once):

```bash
npm run build
npm run verify:dist
npm run test:e2e
```

Playwright verifies desktop (`1280x900`) and mobile (`390x844`) layouts, light/dark themes, `@axe-core/playwright` WCAG 2.2 AA scans, Pagefind search ranking, all 30 networking tools, Practice Center offline caching/storage/backups, Network Explorer, trust pages, CSP isolation, and 404 blocking for internal files.

## 5. Distribution Safeguards

`npm run verify:dist` and `npm run seo:audit` verify that `site/dist/` contains zero internal files (`maintenance/`, `verification/`, `.local-state/`, `AI_AGENT_GUIDE/`, `AUTONOMOUS_LAB_FACTORY/`, `.env*`, `.pka`, raw `metadata.json`, or Markdown source copies), all `.pkt`/topology/config assets are byte-identical to repository sources and `site/tests/fixtures/baseline-checksums.json`, and all internal links and `#fragment` anchors resolve.
