# itnetworking Owner Release & Webmaster Setup Checklist

Complete these steps when ready to commit, deploy, and connect external webmaster tools for `https://itnetworking.pages.dev`.

For ownership verification and submission to Google AdSense, use the [AdSense owner checklist](./ADSENSE_OWNER_CHECKLIST.md).

---

## 1. Pre-Commit Local Verification (Optional Quick Check)

From repository root:

```powershell
git status --short
python tools/validate_repo.py --root .
cd site
npm run validate:practice -- --strict-target
npm run check
npm test
```

> **Note:** Leave `AI_AGENT_GUIDE/state/*` generated state files untracked/ignored (`.gitignore` already ignores them unless explicitly tracked) and ensure `SEO_IMPLEMENTATION_REPORT.md` / `OWNER_RELEASE_CHECKLIST.md` are never copied into `site/dist` (already guarded by `npm run verify:dist`).

---

## 2. Cloudflare Pages Environment Variables

In **Cloudflare Dashboard -> Workers & Pages -> `itnetworking` -> Settings -> Environment variables**:

### Production (`main` branch)
- `PTL_SITE_URL` = `https://itnetworking.pages.dev`
- `PTL_REQUIRE_PRODUCTION_SEO` = `true`
- `PTL_PRODUCTION_BRANCH` = `main`
- `PTL_INDEXING` = *(unset — leaves indexing enabled in production)*
- `PTL_REDIRECT_TO` = *(unset unless redirecting an alternate Pages domain)*
- Optional verification tokens (set only if using HTML `<meta>` tag verification):
  - `PTL_GOOGLE_VERIFICATION` = `<token value only, without quotes or meta tag>`
  - `PTL_BING_VERIFICATION` = `<token value only>`

### Preview deployments (all non-`main` branches)
- Keep `PTL_REQUIRE_PRODUCTION_SEO` **unset**.
- `CF_PAGES_BRANCH` is injected automatically by Cloudflare Pages; when it is not `main` (`PTL_PRODUCTION_BRANCH`), the build automatically emits `noindex, nofollow` and `X-Robots-Tag: noindex, nofollow` and omits `/sitemap.xml`.

---

## 3. Git Commit, Push & Deploy

```powershell
git add README.md CONTRIBUTING.md .github/workflows/validate.yml site/ PRACTICE_CENTER_IMPLEMENTATION_REPORT.md SEO_IMPLEMENTATION_REPORT.md OWNER_RELEASE_CHECKLIST.md
git status
git commit -m "Add Practice Center and complete SEO & Discoverability Overhaul"
git push origin main
```

Wait for both the GitHub Actions CI run (`.github/workflows/validate.yml`) and Cloudflare Pages production deployment to turn green.

---

## 4. Post-Deploy Live HTTP Verification

Run the read-only smoke test from `site/` immediately after Cloudflare Pages finishes deploying:

```powershell
cd site
npm run seo:smoke
```

Confirm all checks pass (`EXIT:0`):
- `https://itnetworking.pages.dev/`, `/tools/`, `/tools/ipv4-subnet-calculator/`, `/labs/`, `/practice/`, `/practice/ccna/`, `/topics/subnetting/`, `/references/ipv4-subnet-mask-cheat-sheet/` return `HTTP 200` with `robots="index, follow"`.
- `https://itnetworking.pages.dev/nonexistent-seo-smoke-404/` returns `HTTP 404` with `robots="noindex, nofollow"`.
- `https://itnetworking.pages.dev/sitemap.xml` returns `HTTP 200` with 259 canonical URLs.
- `https://itnetworking.pages.dev/robots.txt` allows crawling and points to `Sitemap: https://itnetworking.pages.dev/sitemap.xml`.
- `https://cisco-packet-tracer-labs.pages.dev/...` continues returning `301` -> `https://itnetworking.pages.dev/...`.

---

## 5. Google Search Console Setup

1. Open **Google Search Console** -> **Add property** -> choose **URL prefix** -> `https://itnetworking.pages.dev/`.
2. Verify ownership using **HTML tag verification** (set `PTL_GOOGLE_VERIFICATION` in Cloudflare Pages Production env vars and redeploy, or upload Google's HTML verification file under `site/public/`).
3. Go to **Sitemaps** and submit:
   `https://itnetworking.pages.dev/sitemap.xml`
4. Use **URL Inspection -> Test Live URL** on key representative routes:
   - `https://itnetworking.pages.dev/`
   - `https://itnetworking.pages.dev/tools/ipv4-subnet-calculator/`
   - `https://itnetworking.pages.dev/practice/`
   - `https://itnetworking.pages.dev/practice/ccna/v1-1/`
   - `https://itnetworking.pages.dev/topics/subnetting/`
   - `https://itnetworking.pages.dev/references/ipv4-subnet-mask-cheat-sheet/`

---

## 6. Bing Webmaster Tools & Optional IndexNow Setup

1. Open **Bing Webmaster Tools**, add `https://itnetworking.pages.dev/`, and either **Import from Google Search Console** or verify via `PTL_BING_VERIFICATION`.
2. Submit sitemap: `https://itnetworking.pages.dev/sitemap.xml`.
3. **(Optional) Enable automated IndexNow notifications on content updates:**
   - Generate a 32-character hexadecimal IndexNow key and place the plain-text verification file at `site/public/<INDEXNOW_KEY>.txt` containing `<INDEXNOW_KEY>`.
   - Commit and deploy so `https://itnetworking.pages.dev/<INDEXNOW_KEY>.txt` returns `200` with exact key text.
   - Generate the updated production manifest from a production build:
     ```powershell
     cd site
     $env:PTL_SITE_URL="https://itnetworking.pages.dev"
     npm run build
     npm run seo:manifest -- --write
     ```
   - On subsequent content releases, dry-run first and submit only changed URLs:
     ```powershell
     $env:INDEXNOW_KEY="<your-key>"
     npm run seo:indexnow -- --dry-run
     npm run seo:indexnow -- --submit
     ```

---

## 7. 28-Day Post-Launch Monitoring & Rollback

### 28-Day Monitoring Cadence
- **Day 3–7**: Confirm `sitemap.xml` discovery in GSC/Bing with 0 parse/fetch errors and check that `/search/`, `/404/`, `/practice/session/`, `/practice/results/`, `/practice/progress/`, and `/practice/data/*` stay excluded (`noindex`).
- **Day 14**: Review GSC **Page indexing** (watch for "Duplicate without user-selected canonical" or "Soft 404") and **Enhancements** / rich-result validation for JSON-LD items.
- **Day 28**: Review top queries and CTR across `/tools/`, `/practice/`, `/topics/`, `/references/`, and `/labs/` in GSC Performance & Bing Search Performance, and address any weak titles/descriptions based on real impression/CTR data.

### Emergency Indexing Rollback
If an unexpected production issue requires immediately de-indexing or pausing search engine indexing without reverting features:
1. Set `PTL_INDEXING=false` (and remove `PTL_REQUIRE_PRODUCTION_SEO`) in Cloudflare Pages Production environment variables and trigger a redeploy — this emits site-wide `noindex, nofollow` and removes `/sitemap.xml`.
2. Or revert the deployment inside **Cloudflare Pages -> Deployments -> Rollback to a previous deployment**.
