# Google AdSense Readiness & Owner Controls

Operational reference consolidating the repository's AdSense compliance architecture, ownership verification workflow, and remaining owner-controlled steps for `https://itnetworking.pages.dev`.

> **Current Status:** Live advertising is **hard-disabled** (`LIVE_ADS_HARD_DISABLED = true` in `site/src/lib/ads/consent.ts`). Google AdSense site approval has **not** been obtained or verified, and no ad network scripts are emitted in any mode.

## 1. Advertising Configuration Modes

Controlled by `PTL_AD_MODE` and validated fail-closed in `site/src/lib/ads/config-core.mjs`:

| Mode | Behavior | Safeguards |
|---|---|---|
| `off` *(default)* | Ad-free across all pages. Zero ad slots, ad scripts, verification tags, or `ads.txt`. | Safe default for local development, CI, and production until ownership verification. |
| `mock` | Emits inert, labeled preview slots (`Advertisement preview (no live ads)`) only on reviewed routes in [policies/advertising-inventory.json](policies/advertising-inventory.json). | Requires a local `noindex` build with no `PTL_SITE_URL` and no `CF_PAGES*` environment variables. |
| `verify` | Emits `<meta name="google-adsense-account">` on the indexable canonical homepage only, plus optional root `ads.txt`. | Requires canonical `https://itnetworking.pages.dev`, root `PTL_BASE=/`, `main` branch, Cloudflare Pages `itnetworking` project env vars, and a valid `PTL_ADSENSE_CLIENT` (`ca-pub-` + 16 non-zero digits). |
| Any other value | Fails the build immediately (`Ad configuration gate failed`). | Prevents accidental activation (e.g., `live`, `on`, `true`, newlines). Legacy `PTL_ADS` is ignored. |

## 2. Placement Policy & Review Inventory

`site/src/lib/ads/policy.ts` enforces a **default-deny** allowlist backed by [policies/advertising-inventory.json](policies/advertising-inventory.json):

- **Protected / Excluded Routes:** Legal and trust pages (`/about/`, `/privacy/`, `/terms/`, `/contact/`), `/search/`, `/404/`, `/network-explorer/`, all `/practice/*` pages (catalogs, sets, runner, results, progress), `/topics/*`, `/references/*`, `/learning-paths/*`, `/projects/*`, lab/project `/verification/` pages, `/tools/password-generator/`, `/tools/cisco-acl-generator/`, and all `/labs/network-security/*` routes.
- **Source-Hash Pinning:** Every reviewed route in `advertising-inventory.json` pins the SHA-256 hash (UTF-8, LF-normalized) of its reviewed source files (currently `/docs/binary-subnet-math/` -> `docs/binary-subnet-math.md`). Editing a reviewed file invalidates eligibility until re-reviewed and re-pinned.

### Reviewing a New Placement

1. Audit the rendered route's educational value, assets, provenance, and interaction states against [Google Publisher Policies](https://support.google.com/adsense/answer/10502938) and [Publisher Restrictions](https://support.google.com/adsense/answer/10437795). Ensure placement sits after substantive educational content and away from downloads or controls.
2. Add the exact canonical pathname, `routeKind`, `placementId`, review notes, and LF-normalized UTF-8 SHA-256 source hashes to [policies/advertising-inventory.json](policies/advertising-inventory.json).
3. Run `npm test` (including `tests/unit/adsense.test.ts`), build in `PTL_AD_MODE=mock`, run `npm run adsense:audit -- --mode mock`, and inspect the desktop and mobile layouts.
4. Any change to shared layout templates or placement geometry also requires owner re-review even if the source Markdown hash is unchanged.

## 3. Ownership Verification & Submission Checklist

Owner-controlled steps before and during AdSense site review:

- [ ] **Resolve open content & privacy checks:** Confirm contributor/source rights for the preserved historical `PTL-0001` `.pkt` and topology image assets; complete independent item-level review of the 950 Practice Center items; confirm Cloudflare request logging, mailbox retention, and younger-audience applicability match `site/src/pages/privacy.astro`.
- [ ] **Deploy reviewed ad-free baseline (`off` mode):** Deploy with `PTL_SITE_URL=https://itnetworking.pages.dev` and `PTL_REQUIRE_PRODUCTION_SEO=true`. Verify live maintainer contact links (`John Lemar Gonzales`, `johnlemargonzales@gmail.com`), GitHub Issue links, Privacy Policy, HTTPS, sitemap, robots, and Cloudflare bot/WAF settings allowing Google crawlers.
- [ ] **Register site in AdSense:** Add `itnetworking.pages.dev` in the owner's AdSense dashboard (Cloudflare `pages.dev` is on the Public Suffix List).
- [ ] **Enable verification-only build:** In Cloudflare Pages **Production** (`itnetworking` project, `main` branch only), set:
  - `PTL_AD_MODE=verify`
  - `PTL_ADSENSE_CLIENT=<owner ca-pub-################>`
  - Optionally `PTL_ADSENSE_ADS_TXT=true` (or `PTL_ADSENSE_ADS_TXT_LINE=<exact Google seller record>`).
  Keep Auto ads disabled and verify `dist/` via `npm run adsense:audit -- --mode verify`.
- [ ] **Submit for Google review:** Request review in AdSense once live homepage verification meta and `/ads.txt` (if enabled) are confirmed.

## 4. Post-Approval Activation Prerequisites (Currently Blocked)

Even after Google approval, **do not enable live ad requests** until a separate, reviewed implementation completes:

1. **Google-certified CMP & Regional Consent:** Integrate a certified CMP (Google Privacy & messaging or certified vendor) supporting EEA/UK/Switzerland IAB TCF, U.S. state privacy / GPP / Global Privacy Control, and a persistent privacy settings link. (`site/src/lib/ads/consent.ts` currently provides only an in-memory unit-test double.)
2. **Age Treatment & Privacy Notice Update:** Assess child-directed/teen eligibility, Tag for Age Treatment (TFAT), and Philippine NPC Data Privacy Act child-oriented transparency guidance; update `site/src/pages/privacy.astro` with selected vendors, purposes, and withdrawal controls.
3. **Runtime Gating & CSP Review:** Gate requests on route allowlist, granted consent, unresolved age eligibility, offline status, and `document.prerendering`. Keep Practice Center history, search queries, and tool inputs isolated from ad requests. Document and verify the minimal CSP updates required for certified script/frame endpoints and verify clean rollback to `PTL_AD_MODE=off`.

## 5. Known Open Audit Items

- **Assessment originality & option-order bias:** All 950 items pass schema, objective-code, mechanical grading, and duplicate-stem checks, and normal testing shuffles choices by default; however, the authored correct choice appears first in 728 of 754 single-choice items at baseline, and full independent answer/distractor/originality review across all 950 items remains open.
- **Asset provenance:** All 55 labs declare `original` source and `tested_pass`, and binaries match recorded SHA-256 hashes; independent owner confirmation of historical `PTL-0001` reference and image authorship records remains open.
