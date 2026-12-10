# Google AdSense Readiness & Owner Controls

Operational reference consolidating the repository's AdSense compliance architecture, ownership verification workflow, and remaining owner-controlled steps for `https://netwaypoint.com`.

> **Current Status:** Live advertising is **hard-disabled** (`LIVE_ADS_HARD_DISABLED = true` in `site/src/lib/ads/consent.ts`). Google AdSense site approval has **not** been obtained or verified, and no ad network scripts are emitted in any mode.

## 1. Advertising Configuration Modes

Controlled by `PTL_AD_MODE` and validated fail-closed in `site/src/lib/ads/config-core.mjs`:

| Mode | Behavior | Safeguards |
|---|---|---|
| `off` *(default)* | Ad-free across all pages. Zero ad slots, ad scripts, verification tags, or `ads.txt`. | Safe default for local development, CI, and production until ownership verification. |
| `mock` | Emits inert, labeled preview slots (`Advertisement preview (no live ads)`) only on reviewed routes in [policies/advertising-inventory.json](policies/advertising-inventory.json). | Requires a local `noindex` build with no `PTL_SITE_URL` and no `CF_PAGES*` environment variables. |
| `verify` | Emits `<meta name="google-adsense-account">` on the indexable canonical homepage only, plus optional root `ads.txt`. | Requires canonical `https://netwaypoint.com`, root `PTL_BASE=/`, `main` branch, Cloudflare Pages `itnetworking` project env vars (`CF_PAGES_URL` may still expose `*.itnetworking.pages.dev` or `https://netwaypoint.com`), and a valid `PTL_ADSENSE_CLIENT` (`ca-pub-` + 16 non-zero digits). |
| Any other value | Fails the build immediately (`Ad configuration gate failed`). | Prevents accidental activation (e.g., `live`, `on`, `true`, newlines). Legacy `PTL_ADS` is ignored. |

## 2. Placement Policy & Review Inventory

`site/src/lib/ads/policy.ts` enforces a **default-deny** allowlist backed by [policies/advertising-inventory.json](policies/advertising-inventory.json):

- **Protected / Excluded Routes:** Legal and trust pages (`/about/`, `/privacy/`, `/terms/`, `/contact/`, `/help/`), `/search/`, `/404/`, `/network-explorer/`, all `/practice/*` pages (catalogs, sets, runner, results, progress), `/topics/*`, `/references/*`, `/learning-paths/*`, `/projects/*`, lab/project `/verification/` pages, `/tools/password-generator/`, `/tools/cisco-acl-generator/`, and all `/labs/network-security/*` routes.
- **Source-Hash Pinning:** Every reviewed route in `advertising-inventory.json` pins the SHA-256 hash (UTF-8, LF-normalized) of its reviewed source files (currently `/docs/binary-subnet-math/` -> `docs/binary-subnet-math.md`). Editing a reviewed file invalidates eligibility until re-reviewed and re-pinned.

### Reviewing a New Placement

1. Audit the rendered route's educational value, assets, provenance, and interaction states against [Google Publisher Policies](https://support.google.com/adsense/answer/10502938) and [Publisher Restrictions](https://support.google.com/adsense/answer/10437795). Ensure placement sits after substantive educational content and away from downloads or controls.
2. Add the exact canonical pathname, `routeKind`, `placementId`, review notes, and LF-normalized UTF-8 SHA-256 source hashes to [policies/advertising-inventory.json](policies/advertising-inventory.json).
3. Run `npm test` (including `tests/unit/adsense.test.ts`), build in `PTL_AD_MODE=mock`, run `npm run adsense:audit -- --mode mock`, and inspect the desktop and mobile layouts.
4. Any change to shared layout templates or placement geometry also requires owner re-review even if the source Markdown hash is unchanged.

## 3. Ownership Verification & Submission Checklist

Owner-controlled steps before and during AdSense site review:

- [ ] **Resolve remaining owner content, privacy & placement checks:** Confirm provenance for the `PTL-0001` `topology.png` image asset if not separately established and reconcile or document the `PTL-0001` root `.pkt` file-size note (`64,145` B on disk vs `65,846` B in `PTL-0001-SIMULATOR-RESULTS.md`; note that owner confirmation of `.pkt` ownership and CC BY-SA 4.0 redistribution was recorded on `2026-12-10`); confirm Cloudflare request logging, mailbox retention, and younger-audience applicability match `site/src/pages/privacy.astro`; and record owner visual/placement re-review sign-off for `/docs/binary-subnet-math/` following shared-layout updates (including the redesigned multi-column footer, NetWaypoint header/footer brand updates, and `95ae93a516f2418282f981523771e250d50719ad` baseline). The 950-item independent Practice Center technical/originality review and single-choice option-position rebalancing (`189/188/189/188` across positions `0–3`) are complete.
- [ ] **Deploy reviewed ad-free baseline (`off` mode):** Deploy with `PTL_SITE_URL=https://netwaypoint.com` and `PTL_REQUIRE_PRODUCTION_SEO=true`. Verify live maintainer contact links (`John Lemar Gonzales`, `johnlemargonzales@gmail.com`), GitHub Issue links, Privacy Policy, HTTPS, sitemap, robots, and Cloudflare bot/WAF settings allowing Google crawlers.
- [ ] **Register site in AdSense:** Add `netwaypoint.com` in the owner's AdSense dashboard after connecting the custom domain and verifying HTTPS.
- [ ] **Enable verification-only build:** In Cloudflare Pages **Production** (`itnetworking` project, `main` branch only), set:
  - `PTL_AD_MODE=verify`
  - `PTL_ADSENSE_CLIENT=<owner ca-pub-################>`
  - Optionally `PTL_ADSENSE_ADS_TXT=true` (or `PTL_ADSENSE_ADS_TXT_LINE=<exact Google seller record>`).
  Keep Auto ads disabled and verify `dist/` via `npm run adsense:audit -- --mode verify`.
- [ ] **Submit for Google review:** Request review in AdSense once live homepage verification meta and `/ads.txt` (if enabled) are confirmed.

## 4. Post-Approval Activation Prerequisites (Currently Blocked)

Even after Google approval, **do not enable live ad requests** until a separate, reviewed implementation completes:

1. **Google-certified CMP & Regional Consent:** Integrate a certified CMP (Google Privacy & messaging or certified vendor) supporting EEA/UK/Switzerland IAB TCF, U.S. state privacy / GPP / Global Privacy Control, and bind or replace the single footer `Privacy & Cookie Settings` entry (`[data-privacy-settings-link]` / `[data-privacy-settings-entry]`, currently pointing to `/privacy/#privacy-settings`) so duplicate links never appear. (`site/src/lib/ads/consent.ts` currently provides only an in-memory unit-test double and selector constants.)
2. **Age Treatment & Privacy Notice Update:** Assess child-directed/teen eligibility, Tag for Age Treatment (TFAT), and Philippine NPC Data Privacy Act child-oriented transparency guidance; update `site/src/pages/privacy.astro` with selected vendors, purposes, and withdrawal controls.
3. **Runtime Gating & CSP Review:** Gate requests on route allowlist, granted consent, unresolved age eligibility, offline status, and `document.prerendering`. Keep Practice Center history, search queries, and tool inputs isolated from ad requests. Document and verify the minimal CSP updates required for certified script/frame endpoints and verify clean rollback to `PTL_AD_MODE=off`.

## 5. Audit Status & Remaining Owner Items

- **Practice Center review & option-order rebalancing (Resolved):** Independent item-level technical, distractor, objective, exhibit, grading, and originality review across all 950 items (`714` sound, `236` corrected including `226` substantive edits across technical/grading/exhibit/ambiguity/distractor/objective/reference findings, `0` originality concerns) and deterministic single-choice option-position rebalancing (`728/18/8/0` -> `189/188/189/188`; `v11d2-17` preserved as ascending byte sizes; `47` sets bumped +1 `setVersion`) are complete. All 49 published sets pass `npm run validate:practice -- --strict-target`.
- **UI/Responsive polish (Resolved):** Fixed mobile horizontal overflow (`621px` at `390x844`) on `/privacy/` via `min-width: 0; width: 100%;` on `main` in `site/src/styles/global.css` and added `/privacy/`, `/terms/`, and `/contact/` to `site/tests/e2e/layout.spec.ts`.
- **Mock placement geometry re-review (Owner sign-off pending):** `docs/binary-subnet-math.md` remains SHA-256 identical (`20072b097fb7a27185cb5a159180c61dc31b59cf84b41330ba1193a56277b7d3`). Mock build inspection (`PTL_AD_MODE=mock`) confirmed `doc-after-guide` renders below the first viewport with `0` horizontal overflow on desktop (`1440x900`) and mobile (`390x844`) in both themes; owner visual sign-off is still required in `maintenance/policies/advertising-inventory.json` to supersede the `95ae93a5` baseline revision after subsequent shared-layout updates.
- **Asset provenance (`.pkt` owner confirmation recorded; image/audit items open):** All 55 labs declare `original` source and `tested_pass`, and binaries match recorded SHA-256 hashes. On `2026-12-10`, the owner (`John Lemar Gonzales` / `CyberSphinxxx`) confirmed ownership of the educational `.pkt` project files — including the historical `PTL-0001` `.pkt` project (`labs/routing/dual-stack-static-routing/dual-stack-static-routing.pkt`) and associated `starter.pkt` / `completed.pkt` files — and authorized public redistribution under CC BY-SA 4.0 (recorded in `docs/provenance-and-licensing.md` and `maintenance/content-review.md`). This does not automatically extend to unrelated third-party assets or images whose ownership has not been independently established; `PTL-0001` `topology.png` provenance and the `PTL-0001` root `.pkt` byte-size discrepancy note remain open for owner sign-off.
- **Footer, Help Center & Transparency polish (Resolved):** Redesigned `SiteFooter.astro` into a responsive brand + 4-column layout with bottom copyright/licensing/non-affiliation bar and `#top` anchor; added `/help/` (`help.astro`), `#accessibility` on `/about/`, and `#privacy-settings` on `/privacy/` with CMP-ready single-entry selectors (`[data-privacy-settings-link]`).
