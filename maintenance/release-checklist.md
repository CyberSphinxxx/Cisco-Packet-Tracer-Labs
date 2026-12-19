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

### Source and evidence coverage

Review `git status --short`, including new files. Check the diagram generator, inline code renderer and regression tests as well as the data files. The site imports `site/src/content/practice/study-examples.json`. Include that data, the migration map, all new tests, the reference checker and its workflow in the release. A tracked-only patch can silently omit new files. Rebuild in a fresh checkout of the complete release revision before publishing.

The production GitHub file links should use the exact publicly readable revision that supplies the website. Cloudflare Pages supplies `CF_PAGES_COMMIT_SHA` and Actions supplies `GITHUB_SHA`. For a separate authorized build, set `PTL_SOURCE_REF` to the published source commit for both build and verification. Avoid a stale override. The distribution check validates paths against local files. Before serving the website, publish its matching source through the authorized workflow. Then check actual anonymous GitHub access to a lab guide, simulator receipt and capstone. A local build cannot establish remote availability.

## 2. Website Static & Unit Gates (run from `site/`)

```bash
cd site
npm ci --no-audit --no-fund
npm run validate:practice -- --strict-target
npm run check
npm test
```

- `validate:practice -- --strict-target` confirms all 67 published sets / 1,480 items, zero draft leakage, valid CCNA objective codes, and zero exact/near-duplicate stems.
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
   PTL_SITE_URL="https://netwaypoint.com" PTL_REQUIRE_PRODUCTION_SEO="true" CF_PAGES_BRANCH="main" PTL_AD_MODE="off" npm run build
   npm run verify:dist
   npm run seo:audit -- --mode production --origin https://netwaypoint.com
   npm run adsense:audit -- --mode off
   ```
3. **Preview branch isolation check:**
   ```bash
   PTL_SITE_URL="https://netwaypoint.com" CF_PAGES_BRANCH="preview-check" PTL_AD_MODE="off" npm run build
   npm run seo:audit -- --mode preview --origin https://netwaypoint.com
   npm run adsense:audit -- --mode off
   ```
4. **Non-root base path check:**
   ```bash
   PTL_SITE_URL="https://netwaypoint.com" PTL_BASE="/preview/" PTL_AD_MODE="off" npm run build
   npm run verify:dist -- --base /preview/
   npm run seo:audit -- --mode production --origin https://netwaypoint.com --base /preview/
   npm run adsense:audit -- --mode off --base /preview/
   ```

## 4. Browser E2E, Accessibility & Offline Checks (run from `site/`)

Rebuild the default local distribution, then run Playwright (requires `npx playwright install chromium` once):

```bash
npm run build
npm run verify:dist
npm run test:e2e
```

Playwright verifies desktop (`1280x900`) and mobile (`390x844`) layouts, light/dark themes, `@axe-core/playwright` WCAG 2.2 AA scans, Pagefind search ranking, a sample of the 51 networking tools, Practice Center offline caching/storage/backups, Network Explorer, trust pages, CSP isolation, and 404 blocking for internal files.

### Narrow screen checks

Use the Chromium phone tests in `site/tests/e2e/learner-review.spec.ts`. Compare document width with client width after fonts and tool output load. Exercise short landscape screens and the final link in the menu. Confirm highlighted CLI output stays aligned when scrolled, and check long REST and IPv6 prompts in study mode with shuffle off. Include physical Android and iOS devices in the release review when available.

## 5. Distribution Safeguards

`npm run verify:dist` and `npm run seo:audit` verify that `site/dist/` contains zero internal files (`maintenance/`, `verification/`, `.local-state/`, `AI_AGENT_GUIDE/`, `AUTONOMOUS_LAB_FACTORY/`, `.env*`, `.pka`, raw `metadata.json`, or Markdown source copies), all `.pkt`/topology/config assets are byte-identical to repository sources and `site/tests/fixtures/baseline-checksums.json`, and all internal links and `#fragment` anchors resolve.

## External learner references

After building the site, run these from the repository root. The first command inventories links offline. The second contacts approved HTTPS documentation hosts.

```bash
python tools/audit_references.py
python tools/audit_references.py --check
```

The separate Monday or manually triggered [reference workflow](../.github/workflows/references.yml) saves a JSON report with each destination, affected pages, response status and HTML title where available. The local file is `tmp/references.json`. Check missing pages, retirement notices and generic error titles first. Read the destination to confirm it still supports the linked statement. Treat rate limits, access checks and temporary errors as requests to retry. Inspect unapproved redirect targets before adding a host. PDF responses may have no title. The report excludes GitHub paths, which are checked against the release source by `verify:dist`.
