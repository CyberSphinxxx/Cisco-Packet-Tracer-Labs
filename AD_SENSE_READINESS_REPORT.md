# itnetworking — Google AdSense Compliance & Application Readiness Report

**Repository:** `https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs`  
**Canonical Production Origin:** `https://itnetworking.pages.dev` (retained; no custom domain registered or assumed)  
**Git Base Commit:** `0d1ca37adbd066ae62673e82dc8a5684fe3dd9a7` (`main`, with completed Practice Center, SEO Overhaul, and AdSense Readiness working-tree changes)  
**Assessment Date:** `2026-12-09`  
**Advertising Status:** **DISABLED (`PTL_AD_MODE=off`, `allowLiveAds: false`, `LIVE_ADS_HARD_DISABLED = true`)**

> **Scope & Verification Boundary:** This report documents **locally verified technical and content readiness**. It is **not** a Google AdSense approval certificate, legal opinion, or guarantee of acceptance. Deployed live-origin verification, Google account onboarding, site review, `Ready` status, certified CMP configuration in Google Privacy & messaging, and future activation remain external owner-controlled steps in [`ADSENSE_OWNER_CHECKLIST.md`](./ADSENSE_OWNER_CHECKLIST.md).

---

## 1. Executive Summary

All eight phases (`00`–`07`) of the AdSense compliance and readiness specification were implemented and verified on the Astro + TypeScript static site (`site/`) without altering the production domain, header navigation, free access, local-first architecture, `.pkt` checksums (`43` baseline entries), Practice Center offline/IndexedDB schemas, or strict Content Security Policy (`1` inline SHA-256 hash).

| Readiness Dimension | Baseline | Final State | Verification |
|---|---:|---:|---|
| Built HTML routes (`site/dist`) | 264 | 267 | +3 trust/legal routes (`/privacy/`, `/terms/`, `/contact/`) |
| Indexable HTML pages (prod `off`) | 259 | 262 | 1:1 parity with `sitemap.xml` (`262` URLs), `0` orphans |
| Explicit `noindex` HTML routes | 5 | 5 | `/404/`, `/search/`, `/practice/session/`, `/practice/results/`, `/practice/progress/` |
| Machine-readable policy inventory | 0 | 267 routes | `AI_AGENT_GUIDE/state/ADSENSE_POLICY_INVENTORY.json` (`0` unknown, `84` allowlisted, `183` denied incl. `41` security-flagged) |
| Live ad scripts / third-party ad requests | 0 | 0 | Hard-disabled across all modes; verified by `adsense:audit` & Playwright |
| Build matrix negative fail-closed checks | 0 | 9 / 9 PASS | `mock` on prod, missing/zero/bad ID, preview/sub-base/wrong-origin/redirect `verify`, `live` mode all fail build |
| Trust & legal pages WCAG 2.2 AA (light/dark) | — | 0 violations | `@axe-core/playwright` across desktop & mobile, JS-off readable, `0 px` overflow (`320`–`1440`px) |

---

## 2. Implemented Changes & Architecture

### Trust, Transparency & Privacy (Phase 02)
- Added `'legal'` to `RouteKind` and `ROUTE_POLICIES` in `site/src/lib/seo.ts`.
- Created:
  - `site/src/pages/privacy.astro`: Mode-aware Privacy Policy grounded in the actual browser storage and hosting inventory (`ptl-theme`, `ptl-practice:prefs:v1`, `ptl-practice:offline-sets:v1`, IndexedDB `ptl-practice`, scoped Cache Storage `ptl-practice-offline-v1` via `/practice/sw.js`, in-memory Web Crypto password generator, Cloudflare Pages hosting), local export/reset links (`/practice/progress/`), future Google AdSense & certified CMP disclosures (`partner-sites`, `myadcenter.google.com`), protected ad-free route commitments, and age-restricted/regional review notices.
  - `site/src/pages/terms.astro`: Educational purpose, Cisco non-affiliation, CC BY-SA 4.0 / MIT license boundaries (without superseding CC BY-SA 4.0 rights), authorized-environment lab responsibility, automated grading limits, and corrections path.
  - `site/src/pages/contact.astro`: Verified public GitHub issue templates, `CONTRIBUTING.md`, and `SECURITY.md` channels; explicit warning not to post personal information publicly; truthful note that a private privacy/legal email is pending owner setup (no fabricated email, address, entity, or form).
- Updated:
  - `site/src/pages/about.astro`: Updated `#privacy` and `#contribute` sections to reflect actual local storage, Cloudflare Pages hosting, and links to `/privacy/`, `/terms/`, `/contact/`.
  - `site/src/pages/tools/index.astro`: Scoped intro copy accurately (`"no accounts or ad tracking; all calculations run locally"` instead of `"no external servers"`).
  - `site/src/components/SiteFooter.astro`: Added discreet grouped trust links (`About`, `Privacy`, `Terms`, `Contact`) with zero top-level header navigation changes (`#site-nav ul a` remains 6 items).

### Centralized Ad Configuration & Ownership Verification (Phase 03)
- Created `site/src/lib/ads/config-core.mjs` and typed wrapper `site/src/lib/ads/config.ts`:
  - Strict `PTL_AD_MODE` (`off | mock | verify`, default `off`); any unknown value (including `live`, `on`, `true`) fails closed and fails build via `assertAdConfig()`.
  - Legacy `PTL_ADS=true` is ignored and cannot activate live or mock ads.
  - Strict `PTL_ADSENSE_CLIENT` validation (`^ca-pub-[0-9]{16}$`, rejecting all-zero `ca-pub-0000000000000000`, newlines, whitespace, URLs, HTML chars).
  - Canonical production gate enforces `https://itnetworking.pages.dev`, production branch (`main`), `PTL_INDEXING !== 'false'`, root base `/`, and no `PTL_REDIRECT_TO`.
  - `verify` mode emits `<meta name="google-adsense-account" content="ca-pub-...">` on indexable HTML pages only (omitted on `noindex`/protected routes) in `site/src/layouts/BaseLayout.astro`, and optionally writes `dist/ads.txt` (`google.com, pub-<16 digits>, DIRECT, f08c47fec0942fa0`) with `Content-Type: text/plain; charset=utf-8` in `site/scripts/write-headers.mjs`.
  - `astro.config.mjs` enforces `assertAdConfig()` before build output is emitted.

### Deny-by-Default Placement Policy, `AdSlot.astro` & Security (Phase 04)
- Created `site/src/lib/ads/policy.ts` with typed `AdPlacementId` and strict deny-by-default `evaluateAdPlacement()`.
  - Allowlist (local `mock` preview only; max 1 slot per page, placed strictly below primary content/workspace): homepage (`/`), tools hub (`/tools/`), 28 non-sensitive tool pages, 42 non-security-flagged lab guides, 11 substantive reference docs, and Practice Center landing hub (`/practice/`) — `84` routes total.
  - Permanently denied (`183` routes): `/practice/session/`, `/practice/results/`, `/practice/progress/`, all 49 `/practice/sets/*`, practice track collections, `/tools/password-generator/`, `/tools/cisco-acl-generator/`, all 13 `labs/network-security/*`, all verification pages, `/network-explorer/`, `/about/`, `/privacy/`, `/terms/`, `/contact/`, `/search/`, `/404/`, `/topics/*`, `/references/*`, meta/index/installation docs, and any unknown or flagged route.
- Upgraded `site/src/components/AdSlot.astro`: renders nothing (zero DOM, zero height, zero CLS) in `off` and `verify` modes; renders a clearly labeled (`Advertisement preview (no live ads)`), inert (`pointer-events: none`), responsive fixture in `mock` mode.
- Preserved strict CSP in `site/scripts/write-headers.mjs` (`default-src 'self'`, `1` SHA-256 inline script hash, `connect-src 'self'`, `frame-ancestors 'none'`), `speculation-rules.json` exclusions, and same-origin scoping in `site/src/pages/practice/sw.js.ts`.
- Extended `site/scripts/check-dist.mjs` to expect the 4 trust pages and forbid AdSense packs/reports/inventory files from entering `dist/`.

### Fail-Closed Consent Readiness (Phase 05)
- Created `site/src/lib/ads/consent.ts`:
  - `LIVE_ADS_HARD_DISABLED = true` unconditionally blocks live ad initialization.
  - `evaluateConsentGate()` fails closed for `unknown`, `denied`, `error`, `withdrawn`, `offline`, `prerendering`, `protectedRoute`, `ageRestrictedOrUncertain`, and `cmpConfigured: false`.
  - Provides isolated `createMockCmpController()` for unit testing and `handleConsentWithdrawal()` preserving `localStorage` and `IndexedDB` study records. No homemade cookie banner or fake `__tcfapi`/`__gpp` globals were added.

---

## 3. Content & Policy Audit Summary (Phase 01)

- **Coverage:** Audited 100% of `267` site routes (`55` canonical labs, `49` Practice Center sets / `950` items, `30` tools, `17` docs, `12` topic hubs, `12` reference cheat sheets, capstone project, learning paths, Network Explorer, trust/legal/utility routes).
- **Rights & Provenance:** All `55` labs are `source.type: "original"` (`0` drafts, `0` `.pka` files); all `49` practice sets (`950` items) are `published` original authored questions (`0` drafts, `0` duplicate stems); Packet Tracer binaries are not redistributed; CC BY-SA 4.0 / MIT / SIL OFL attributions verified.
- **Networking Security Content Review:** All `13` `labs/network-security/*` labs (e.g., DHCP Snooping, DAI, Port Security, Switch Hardening, SSH, ACLs) are purely defensive Packet Tracer simulations using RFC/Cisco IOS best practices, not offensive exploitation guides. Conservatively, all `41` security-related routes across labs, tools, topics, references, and practice sets are flagged `securityFlag: true` and `adEligibility: "denied"` pending owner review.
- **Official Policy Sources Referenced (checked `2026-12-09`):**
  - Google AdSense Eligibility (`support.google.com/adsense/answer/9724`), Site Management / Ready (`12131223`), Add & Verify (`12169212`, `7584263`), Public Suffix List (`12170421`, `publicsuffix.org/list/public_suffix_list.dat` verified `pages.dev` present via HTTP 200 on `2026-12-09`).
  - Google Publisher Policies (`10502938`), Program Policies (`48182`), Enabling Dishonest Behavior (`10436828`), Publisher Restrictions vs. Policies (`10008391`), Placement Policies (`1346295`, `1282097`).
  - Privacy Required Content (`1348695`), Partner Sites (`policies.google.com/technologies/partner-sites`), My Ad Center (`myadcenter.google.com`), Certified CMP Rules (`13554116`, `16918505`), US State Messages (`10961479`, `18821159`), Age-Restricted Treatment (`3248194`, `9007197`), `ads.txt` (`12171612`, `7679060`).
  - Cisco Exam Policies & Philippines National Privacy Commission (`privacy.gov.ph`) noted as owner review references.

---

## 4. Verification Matrix & Automated Test Evidence (Phases 06–07)

### Build Mode Matrix (`site/`)
| Scenario | Configuration | Result | Key Metrics |
|---|---|---|---|
| **Canonical `off` (restored final)** | `PTL_SITE_URL=https://itnetworking.pages.dev`, `PTL_REQUIRE_PRODUCTION_SEO=true`, `PTL_AD_MODE` unset | **PASS** | `267` HTML pages, `262` indexable/sitemap, `0` ad slots, `0` verify metas, `adsTxtExists: false`, `verify:dist` 0 failures, `seo:audit` 0 errors, `adsense:audit` 0 errors |
| **Legacy `PTL_ADS=true`** | `PTL_SITE_URL=https://itnetworking.pages.dev`, `PTL_ADS=true` | **PASS** | Builds as `off`; `adsense:audit --mode off` PASS (`0` ad slots, `0` scripts) |
| **Preview `off`** | `PTL_SITE_URL=https://itnetworking.pages.dev`, `CF_PAGES_BRANCH=preview` | **PASS** | `seo:audit --mode preview` PASS (`0` indexable / `267` noindex); `adsense:audit --mode off` PASS |
| **Local `mock`** | `PTL_AD_MODE=mock`, `PTL_SITE_URL` unset | **PASS** | `adsense:audit --mode mock` PASS (`84` allowlisted pages, `84` slots, `0` on protected routes, `0` errors); Playwright mock suite `17 passed, 0 failed` |
| **Canonical `verify` (test-only fixture)** | `PTL_AD_MODE=verify`, `PTL_ADSENSE_CLIENT=ca-pub-1234567890123456`, `PTL_ADSENSE_ADS_TXT=true`, `PTL_SITE_URL=https://itnetworking.pages.dev` | **PASS** | `verify:dist` PASS, `seo:audit` PASS (`ads.txt` excluded from sitemap), `adsense:audit --mode verify` PASS (`262` verify metas, `0` on protected/noindex routes, `adsTxtExists: true`, `0` errors) |
| **9 Negative fail-closed builds** | `mock-on-prod`, `verify-missing-id`, `verify-zero-id`, `verify-bad-id`, `verify-preview`, `verify-subbase`, `verify-wrong-origin`, `verify-redirect`, `invalid-mode-live` | **9 / 9 PASS** | Every invalid config exited with status `1` before build output |

### Full Regression Suite (on restored clean `off` build)
- `python tools/validate_repo.py --root .`: **PASS** (`Validation: 0 error(s), 0 notices`)
- `python -m unittest discover -s tests -p "test_*.py" -v`: **PASS** (`Ran 29 tests in 0.407s`, `OK`)
- `cd site && npm run validate:practice -- --strict-target`: **PASS** (`49` published sets, `950` items, `0` drafts, `0` duplicates)
- `cd site && npm run check`: **PASS** (`202` files: `0` errors, `0` warnings, `1` pre-existing hint in `network-explorer.ts:375`)
- `cd site && npm test` (Vitest): **PASS** (`25` test files passed, `191` tests passed, `118.81s`, including `tests/unit/adsense.test.ts` `12/12` and `tests/integration/build-discovery.test.ts`)
- `cd site && npm run verify:dist`: **PASS** (`267` HTML pages, `18,167` internal links, `5,773` fragments, `165` downloads, `43` baseline checksums, `0` failures)
- `cd site && npm run seo:audit`: **PASS** (`262` indexable, `5` noindex, `262` sitemap URLs, `0` orphans, `0` errors, `0` warnings)
- `cd site && npm run adsense:audit -- --mode off`: **PASS** (`0` ad slots, `0` verify metas, `adsTxtExists: false`, `0` errors)
- `cd site && npm run test:e2e` (Playwright desktop + mobile): **PASS** (`395` passed, `27` skipped by expected project/env guards, `0` failed, `9.9m`)
- **Visual inspection:** Inspected captured Chromium screenshots (`mock_home_1440.png`, `mock_tool_320.png`, `off_privacy.png`, `off_contact.png`) stored outside the repository under `<Artifact Directory>/scratch/screenshots/`: confirmed clean typography, zero overflow at 320px, inert labeled mock fixtures, and discreet grouped footer links.

### `fixtures/audit-cases.json` Coverage Mapping (Cases 1–30)
- **Cases 1–13 (config, modes, IDs, `ads.txt`, deployment gates):** Covered by `site/tests/unit/adsense.test.ts`, negative build matrix (`9/9`), and `adsense:audit` (`off`/`mock`/`verify`).
- **Cases 14–18 (protected routes, shared runner, unknown route, content flags, 320px–1440px layout):** Covered by `site/src/lib/ads/policy.ts`, `tests/unit/adsense.test.ts`, `adsense:audit --mode mock`, and `tests/e2e/adsense.spec.ts`.
- **Cases 19–21 (prerender, no-consent fail-closed, offline):** Covered by `site/src/lib/ads/consent.ts`, `tests/unit/adsense.test.ts`, `site/scripts/write-headers.mjs` (`speculation-rules.json`), and `site/src/pages/practice/sw.js.ts`.
- **Cases 22–30 (strict CSP, no data leak, local data persistence, footer/header, mode-accurate privacy notice, SEO preservation, no-JS legal fallback, full regression, clean rollback to `off`):** Covered by `tests/unit/security.test.ts`, `tests/e2e/csp.spec.ts`, `tests/e2e/adsense.spec.ts`, `seo:audit`, `adsense:audit`, and full Playwright regression (`395 passed`).

---

## 5. Remaining Limitations & Owner Blockers

1. **External Google AdSense onboarding & decision:** Publisher account creation, real `ca-pub-...` ID, `itnetworking.pages.dev` site acceptance, review timeline, and approval (`Ready` status) are exclusively controlled by Google and the site owner.
2. **Pre-deploy live state:** Read-only live HTTP check on `2026-12-09` confirmed `https://itnetworking.pages.dev` returns `200` on currently deployed routes (`/`, `/robots.txt`, `/sitemap.xml`, `/about/`, `/labs/`, `/tools/`), while newly built local routes (`/privacy/`, `/terms/`, `/contact/`, Practice Center, Topic hubs, Cheat sheets) will not be live until the owner manually commits and deploys.
3. **Private privacy/legal contact:** No private email address was fabricated; `site/src/pages/contact.astro` uses verified public GitHub channels with an explicit warning not to post personal information publicly. The owner may add a dedicated private contact email before submission.
4. **Audience/age & regional legal review:** Student/minor audience treatment and regional privacy compliance (Philippines DPA, EEA/UK/CH TCF, US state laws) require owner review and real certified CMP setup in AdSense **Privacy & messaging** before any future live activation patch.
