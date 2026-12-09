# Google AdSense Owner Application, Verification & Activation Checklist

**Target Property:** `https://itnetworking.pages.dev`  
**Repository:** `https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs`  
**Current Build State:** Advertising hard-disabled (`PTL_AD_MODE=off` by default; zero live ad scripts, zero third-party ad requests).

All external account actions, legal reviews, Google AdSense dashboard operations, Cloudflare environment updates, and future ad activation decisions remain strictly owner-controlled.

---

## Stage 1 — Pre-Application Review & Clean Deployment

1. **Review local audit artifacts**
   - Inspect `AD_SENSE_READINESS_REPORT.md` and `AI_AGENT_GUIDE/state/ADSENSE_POLICY_INVENTORY.json`.
   - Review the `41` routes flagged for security/defensive networking scope (`labs/network-security/*`, `tools/password-generator`, `tools/cisco-acl-generator`, security-related practice sets/topics/references) — all are currently denied from advertising (`site/src/lib/ads/policy.ts`).
2. **Audience & legal compliance review**
   - Evaluate intended audience age applicability (networking/BSIT/CCNA students may include minors) and Google's age-restricted ad treatment rules before enabling ads.
   - Review `site/src/pages/privacy.astro`, `site/src/pages/terms.astro`, and `site/src/pages/contact.astro` against applicable regional privacy laws (including Philippines Data Privacy Act and international regulations).
   - **Optional but recommended:** Add a dedicated private privacy/legal contact email address to `site/src/pages/contact.astro` and `site/src/pages/privacy.astro` (currently only verified public GitHub issue/advisory channels are listed; no placeholder email was fabricated).
3. **Commit & deploy ad-free canonical site**
   - Review `git status` and commit your approved changes manually on `main`.
   - Deploy to Cloudflare Pages (`main` branch) with production SEO variables set:
     - `PTL_SITE_URL=https://itnetworking.pages.dev`
     - `PTL_REQUIRE_PRODUCTION_SEO=true`
     - `PTL_AD_MODE=off` (or unset; defaults to `off`)
4. **Verify live deployment before applying**
   - Confirm HTTP `200` on `/`, `/robots.txt`, `/sitemap.xml`, `/about/`, `/privacy/`, `/terms/`, `/contact/`, `/tools/`, `/labs/`, `/practice/`.
   - Confirm `/ads.txt` is absent (`404` while `off`), no Cloudflare bot/WAF challenge blocks `Mediapartners-Google` or `Google-Display-Ads-Bot` on public pages, and browser DevTools Network tab shows zero third-party ad requests.
   - *(Optional)* Verify domain ownership in Google Search Console using `PTL_GOOGLE_VERIFICATION` if desired.

---

## Stage 2 — AdSense Account Onboarding & Ownership Proof (`verify` mode)

1. **Sign in / create an eligible AdSense account**
   - Visit `https://adsense.google.com/start/` using an eligible Google account (never create duplicate accounts; follow actual country, identity, payment, and tax verification prompts).
2. **Add the site in AdSense**
   - Under **Sites**, add `itnetworking.pages.dev`.
   - Note: `pages.dev` is listed on the Public Suffix List (`https://publicsuffix.org/list/public_suffix_list.dat`), which Google's platform-subdomain documentation supports, though actual dashboard acceptance is decided by Google at submission time. Do not purchase a custom domain unless Google explicitly rejects the subdomain and you decide to migrate.
3. **Copy your real publisher details from the AdSense dashboard**
   - Copy your real publisher client ID (`ca-pub-<16 digits>`) and, if offered/desired, the exact `ads.txt` seller record (`google.com, pub-<16 digits>, DIRECT, f08c47fec0942fa0`).
4. **Enable verification-only build in Cloudflare Pages production (`main` only)**
   - In Cloudflare Pages **Production** environment variables (keep **Preview** deployments `off` or unset):
     - `PTL_SITE_URL=https://itnetworking.pages.dev`
     - `PTL_REQUIRE_PRODUCTION_SEO=true`
     - `PTL_AD_MODE=verify`
     - `PTL_ADSENSE_CLIENT=ca-pub-<your-16-digits>`
     - `PTL_ADSENSE_ADS_TXT=true` *(or `PTL_ADSENSE_ADS_TXT_LINE` with the exact dashboard line)*
   - Trigger a production rebuild/deployment.
5. **Verify live ownership proof before clicking Request Review**
   - Inspect live source of `https://itnetworking.pages.dev/` for:
     `<meta name="google-adsense-account" content="ca-pub-<your-16-digits>">`
   - Verify no `<script>` tags or requests to `googlesyndication.com` appear anywhere.
   - Verify `https://itnetworking.pages.dev/ads.txt` returns HTTP `200`, `Content-Type: text/plain; charset=utf-8`, and your exact publisher record, and is NOT listed in `/sitemap.xml`.
   - Confirm `noindex` private routes (`/practice/session/`, `/practice/results/`, `/practice/progress/`, `/search/`) do NOT contain the verification meta tag.
6. **Request site review in AdSense**
   - Select the corresponding verification method (AdSense meta tag / `ads.txt`) and click **Request review**.
   - Wait for Google's review outcome. Do not submit repeated blind reviews or generate synthetic traffic. If Google reports **Needs attention**, inspect the exact issue in Policy center and remediate substantively.

---

## Stage 3 — Post-Approval Consent & Future Activation (Not Yet Enabled)

> **CRITICAL:** Even after Google marks `itnetworking.pages.dev` **Ready**, live ads remain **hard-disabled** in `site/src/lib/ads/config-core.mjs` (`allowLiveAds: false`) and `site/src/lib/ads/consent.ts` (`LIVE_ADS_HARD_DISABLED = true`).

Before writing or deploying a separate future activation patch:

1. **Wait for Google `Ready` status** and confirm `ads.txt` shows **Authorized** in AdSense Sites.
2. **Disable Auto ads** in AdSense account/site settings so automated placements never appear on active quizzes, results, progress dashboards, password tools, or legal pages.
3. **Configure a Google-certified CMP** in AdSense **Privacy & messaging**:
   - Create and publish European regulations (EEA, UK, Switzerland TCF) messages.
   - Configure applicable US state privacy regulations / opt-out messages and other regional rules.
   - Configure age-restricted ad treatment if younger learners are in scope.
   - Configure a persistent privacy/consent settings entry link in the footer/Privacy page if required by your CMP setup.
4. **Update `site/src/pages/privacy.astro`** to reflect live ad serving, active vendor/CMP details, and an accurate effective date.
5. **Implement a separate, reviewed activation patch** containing:
   - Official Google AdSense display snippet with real manual ad unit slot IDs (`data-ad-slot` from AdSense) restricted strictly to allowlisted routes in `site/src/lib/ads/policy.ts`.
   - Real certified CMP integration wired into `site/src/lib/ads/consent.ts` (replacing the disabled guard only after verifying `unknown`/`denied`/`error`/`withdrawn` states block requests and withdrawal removes ad containers cleanly).
   - Narrowly scoped CSP updates in `site/scripts/write-headers.mjs` verified against observed authorized staging requests (never blanket wildcards or `'unsafe-eval'`).
   - Full E2E + Core Web Vitals (CLS/LCP) + protected-route isolation verification without clicking live ads.

---

## Stage 4 — Ongoing Monitoring & Immediate Rollback

- **Ongoing monitoring:**
  - Check AdSense **Policy center**, crawler access errors, invalid traffic reports, `ads.txt` status, and Core Web Vitals regularly.
  - Never click your own ads, ask students/users to click ads, or place ads near interactive buttons/downloads/CLI blocks.
  - Consider blocking sensitive or unsuitable ad categories in AdSense **Brand safety / Blocking controls** for an educational networking audience.
  - Keep `AI_AGENT_GUIDE/state/ADSENSE_POLICY_INVENTORY.json` updated whenever new tools, labs, or guides are added.
- **Immediate rollback to ad-free (`off`):**
  1. In Cloudflare Pages environment variables, set `PTL_AD_MODE=off` (or remove `PTL_AD_MODE` and `PTL_ADSENSE_*`) and redeploy `main`.
  2. Optionally disable ad units or remove the site in AdSense if halting serving immediately.
  3. Confirm live HTML contains zero `[data-ad-slot]` elements, zero `adsbygoogle` scripts, zero `ads.txt` (if disabled), and zero third-party ad requests.
  4. **Never wipe user `localStorage` or `IndexedDB`** during rollback—Practice Center study history (`ptl-practice`), preferences (`ptl-practice:prefs:v1`), and theme (`ptl-theme`) remain intact.
