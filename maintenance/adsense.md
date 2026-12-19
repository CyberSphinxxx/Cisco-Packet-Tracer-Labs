# Google AdSense Readiness & Owner Controls

Operational reference consolidating the repository's AdSense compliance architecture, ownership verification workflow, and remaining owner-controlled steps for `https://netwaypoint.com`.

> **Current Status:** Live advertising is **hard-disabled** (`LIVE_ADS_HARD_DISABLED = true` in `site/src/lib/ads/consent.ts`). Google AdSense site approval has **not** been obtained or verified, and no ad network scripts are emitted in any mode.

## Local editorial review · 18 December 2026

The original 950-item review and 55-lab evidence notes below describe the earlier release. The expansion adds 530 items in 18 sets. Each revised set has a new version. The catalog now has a separate worked example per assessment, with uniqueness checks in the site tests. The published lab guides use the corresponding simulator records for per-attempt results. Review [the historical migration table](migration-map.md) here when tracing old folders.

### Evidence review

- The 31 repeated ping checks cover all 29 mismatches from the audit and two additional ASA checks. Each ended with four replies. One required a third attempt. The six DNS captures include the initial timeouts and the eventual answers.
- Where the original verification archive contains only part of a command, the learner guide distinguishes the visible observation from the target. Collect the full output, including totals or final protocol state, when refreshing those records. Keep the initial attempt and compare the activity hash before updating a guide.
- The 421 single-choice questions in the expansion now distribute correct choices across the four positions (106, 105, 105, 105). Answer length and position are useful editing checks. Neither establishes technical correctness. Review a changed question with its exhibit and distractors together.

### Follow-up review on 18 December 2026

- The CCNA v2.0 tracker reads the scoring weights from the practice blueprint. The CCST path and tracker use six groups. Its last topic drill spans diagnosis and security. Keep supplemental items separate from numbered scope claims.
- The 18 expansion sets now cite technical sources by item. In the older sets, the correct text was strictly longest in 473 of 754 single-answer questions. After editing answer choices and distractors, it is strictly longest in 148 and strictly shortest in 149. These are editing diagnostics. New releases still need a technical read of the prompt, scenario, alternatives and explanation together.
- The 46 new labs include diagnostic and follow-up exercises. The starter tables now distinguish 70 partial observations, including 37 identified by the long-output check. The [school project retest](../verification/simulator/PRJ-SCHOOL-SIMULATOR-RESULTS.md) records both workstations’ leases and DNS answers, direct and named HTTP responses, and a control with HTTP disabled. It preserves the unsuccessful first renewal after repair.
- PTL-0055 now distributes the completed activity from `c980698` that matches the original receipt. Check each file against its own record with the content consistency tests. Of 101 lab records, 78 have full activity digests. Another 23 have no full hashes for comparison. Both activities in each of the nine expansion projects have recorded hashes. The PTL-0051 record distinguishes the partial screenshot from its earlier image hash. The PTL-0001 screenshot was subsequently replaced with an original diagram.
- Use [the release checklist](release-checklist.md) for the weekly reference report, clean source build and public revision checks. An offline test cannot establish the response that an external crawler will receive.

### Final local corrections on 19 December 2026

- Compare the [EIGRP annotations](../site/src/lib/seo/commands-data.ts) against their source columns, including repeated numbers. Verify the reference descriptions against the actual examples and tables when updating a review date.
- The PTL-0001 illustration was redrawn from the lab data. Its new digest and the archived screenshot digest have distinct entries in the [simulator record](../verification/simulator/PTL-0001-SIMULATOR-RESULTS.md).
- Use the [release checklist](release-checklist.md) to check long study questions, troubleshooting panels and command output before release. Monitor actual learner feedback and correct recurring problems after release. No local test proves sustained audience interest.

### Before a new review request

1. After an authorized release, verify the production homepage ownership tag, canonical origin, robots rules and sitemap. Use Search Console URL Inspection on the ticket, school project, an assessment and a command guide. Compare the rendered HTML with the working local version. Confirm the public GitHub evidence links resolve to the release revision.
2. Check Cloudflare events for challenges or denials on verified Google crawler requests. Compare paths, status codes and the responsible rule with [Google's site troubleshooting guidance](https://support.google.com/adsense/answer/12176698?hl=en). An isolated HTTP 403 for a generic client does not establish a Google crawler block. Keep security controls in place.
3. Check Search Console performance by landing page and query. Compare equivalent intervals for impressions and clicks and document gaps between the query and the exercise. Use learner feedback to prioritize corrections. These metrics cannot identify returning students or guarantee approval. Do not generate artificial visits or add tracking to meet an invented threshold.
4. Confirm original asset provenance, storage disclosures and any pending owner sign-offs below. Keep live requests disabled. Once the public fixes have been verified, the owner can request a review through AdSense.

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

- [ ] **Confirm privacy and future placements.** Check Cloudflare request logging, mailbox retention and younger-audience applicability against `site/src/pages/privacy.astro`. Record owner visual/placement re-review sign-off for `/docs/binary-subnet-math/` following shared-layout updates (including the redesigned multi-column footer, NetWaypoint header/footer brand updates, and `95ae93a516f2418282f981523771e250d50719ad` baseline). The 950-item independent Practice Center technical/originality review and single-choice option-position rebalancing (`189/188/189/188` across positions `0–3`) are complete.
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
- **Asset provenance.** The earlier 55 labs declare `original` source and `tested_pass`. Byte comparison is possible only for records containing full digests. On `2026-12-10`, the owner (`John Lemar Gonzales` / `CyberSphinxxx`) confirmed ownership of the educational `.pkt` project files — including the historical `PTL-0001` `.pkt` project (`labs/routing/dual-stack-static-routing/dual-stack-static-routing.pkt`) and associated `starter.pkt` / `completed.pkt` files — and authorized public redistribution under CC BY-SA 4.0 (recorded in `docs/provenance-and-licensing.md` and `maintenance/content-review.md`). This does not automatically extend to unrelated third-party assets or images whose ownership has not been independently established. The PTL-0001 image in the current release is a new original schematic, recorded in the [content review](content-review.md). The [legacy file size correction](../verification/simulator/PTL-0001-SIMULATOR-RESULTS.md) was checked against both SHA-256 digests on 18 December 2026.
- **Footer, Help Center & Transparency polish (Resolved):** Redesigned `SiteFooter.astro` into a responsive brand + 4-column layout with bottom copyright/licensing/non-affiliation bar and `#top` anchor; added `/help/` (`help.astro`), `#accessibility` on `/about/`, and `#privacy-settings` on `/privacy/` with CMP-ready single-entry selectors (`[data-privacy-settings-link]`).
