# Website (`site/`)

Static [Astro](https://astro.build/) + TypeScript website for **NetWaypoint** (`https://netwaypoint.com`, formerly `itnetworking`). Site identity (`SITE_NAME`, `SHORT_NAME`, `TAGLINE`, maintainer contact) lives in [`src/lib/site.ts`](src/lib/site.ts).

## Source-to-Route Architecture

Every curriculum page is generated at build time from the canonical repository roots alongside site-native interactive applications:

| Source (edit these) | Generated Route(s) |
|---|---|
| `labs/<category>/<slug>/README.md` + `metadata.json` (+ `verification.md`, `configs/*.txt`, `assets/*`) | `/labs/<category>/<slug>/` (+ `/verification/`) |
| `projects/<slug>/README.md` (+ `verification.md`, `configs/`, `assets/`) | `/projects/<slug>/` (+ `/verification/`) |
| `learning-paths/<slug>.md` | `/learning-paths/<slug>/` |
| `docs/<slug>.md` | `/docs/<slug>/` |
| `src/lib/tools/registry.ts` + tool modules (`src/lib/tools/*.ts`) | `/tools/` & `/tools/<slug>/` (`T01`–`T75`) |
| `src/content/practice/sets/*.json` + `src/lib/practice/` | `/practice/` (+ `/ccna/`, `/courses/`, `/topics/`, `/skills/`, `/troubleshooting/`, `/sets/<slug>/`, `/session/`, `/results/`, `/progress/`, `catalog.json`, `data/<slug>.json`, `sw.js`) |
| `src/lib/network-explorer.ts` + `src/lib/network-conversations.ts` | `/network-explorer/` |
| `src/lib/seo/topics-data.ts` & `src/lib/seo/references-data.ts` | `/topics/<slug>/` (12 hubs) & `/references/<slug>/` (12 cheat sheets) |
| `src/pages/{about,contact,help,privacy,terms,search,404}.astro` | `/about/`, `/contact/`, `/help/`, `/privacy/`, `/terms/`, `/search/`, `/404.html` |

Do not copy lab Markdown or `.pkt` binaries into `site/`. To add a lab, add a valid lab folder at the repository root; the catalog, category page, search index, and routes pick it up on the next build with no site code changes. The build fails, naming the source file, on invalid metadata, duplicate IDs or slugs, missing or empty declared `.pkt` files, broken relative links or `#fragments`, unsafe URL schemes, path traversal, and links into non-public folders.

`.pkt`, topology, and config files are copied into `dist/` **byte-for-byte** at the same path they have in the repository. `verification/simulator/` and `maintenance/` are never published into `dist/`; simulator evidence links point at GitHub.

## Requirements

- **Node.js 22 LTS** (`>= 22.12.0`). `.nvmrc` pins the major version.
- No internet access is needed at build time after `npm ci` (no GitHub API calls).

## Commands

Run from `site/`. Commands are identical in PowerShell, Command Prompt, and bash.

### Core Development, Build & Test

| Command | Purpose |
|---|---|
| `npm ci` | Install exact versions from `package-lock.json` |
| `npm run dev` | Live development server (no Pagefind index in dev mode) |
| `npm run check` | Astro + TypeScript type check |
| `npm test` | Unit and content integration tests (Vitest), including a real build of a temporary lab |
| `npm run build` | `astro build` → Pagefind index → `node scripts/write-headers.mjs` (`dist/_headers` & `speculation-rules.json`) |
| `npm run verify:dist` | Audit `dist/`: every source has a page, links/fragments resolve, downloads are byte-identical, no private files |
| `npm run preview` | Serve `dist/` at `http://localhost:4321` (Pagefind search works here) |
| `npm run test:e2e` | Playwright browser + `axe-core` tests against `dist/` (run `npx playwright install chromium` once) |

### Practice, SEO, AdSense & Performance Gates

| Command | Purpose |
|---|---|
| `npm run validate:practice -- --strict-target` | Validate Practice Center JSON schema, domains, objectives, duplicate stems, and target counts |
| `npm run make:og` | Regenerate deterministic social/OpenGraph PNG cards under `public/og/` |
| `npm run seo:audit -- --mode local` | Audit `dist/` SEO policies (`local`, `preview`, or `production --origin https://netwaypoint.com`) |
| `npm run adsense:audit -- --mode off` | Audit AdSense gates, trust links, and fail-closed controls (`off`, `mock`, or `verify`) |
| `npm run seo:smoke` | Post-deploy live SEO smoke check against production endpoints |
| `npm run seo:manifest` | Generate URL manifest into `.local-state/` for indexing diagnostics |
| `npm run seo:indexnow` | Submit IndexNow updates (explicit maintainer release step only) |
| `npm run perf:assets` | Inspect built asset weights and bundle budgets |
| `npm run perf:nav` | Benchmark navigation & prefetch behavior |

Repository-wide Python checks still run from the repository root:

```sh
python tools/validate_repo.py --root .
python -m unittest discover -s tests -p "test_*.py" -v
python tools/audit_repo.py --root .
python tools/scan_public_release_hygiene.py --root .
```

## Configuration (Environment Variables)

| Variable | Default | Effect |
|---|---|---|
| `PTL_SITE_URL` | unset | Production origin (`https://netwaypoint.com`). **Unset means no canonical URLs, no sitemap, `noindex` on every page, and `Disallow: /` in `robots.txt`.** Set only for real production builds. |
| `PTL_REQUIRE_PRODUCTION_SEO` | unset | Set to `true` to fail the build if `PTL_SITE_URL` is missing or indexing is disabled. |
| `PTL_PRODUCTION_BRANCH` | `main` | On Cloudflare Pages, any other branch (`CF_PAGES_BRANCH`) is built `noindex`. |
| `PTL_INDEXING` | unset | Set to `false` to force `noindex` even on production builds. |
| `PTL_BASE` | `/` | Serve the site under a sub-path. |
| `PTL_REPO_URL` | `https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs` | Used for "view source" and simulator evidence links. |
| `PTL_SOURCE_REF` | `CF_PAGES_COMMIT_SHA`, then `GITHUB_SHA`, then `main` | Git ref in GitHub links so preview builds link to the exact commit they were built from. |
| `PTL_REPO_ROOT` | parent of `site/` | Content root (tests point it at fixtures). |
| `PTL_REDIRECT_TO` | unset | Redirect target origin (e.g. `https://netwaypoint.com`). When set, writes `dist/_redirects` (`/* <origin>/:splat 301`) and fails on invalid origins. Keep unset on the primary deployment. |
| `PTL_NAV_MODE` | `native` | Navigation mode (fail-closed to `native`; see [`maintenance/performance.md`](../maintenance/performance.md)). |
| `PTL_AD_MODE` | `off` | `off` disables ads. `mock` renders reviewed inert slots in local `noindex` builds. `verify` emits ownership proof only on canonical production builds. |
| `PTL_ADSENSE_CLIENT` | unset | Required when `PTL_AD_MODE=verify` (`ca-pub-<16 digits>`, non-zero). |
| `PTL_ADSENSE_ADS_TXT` | unset | Set to `true` in `verify` mode to emit `ads.txt` from `PTL_ADSENSE_CLIENT`. |
| `PTL_ADSENSE_ADS_TXT_LINE` | unset | Explicit validated `ads.txt` line matching `PTL_ADSENSE_CLIENT` in `verify` mode. |
| `PTL_GOOGLE_VERIFICATION` | unset | Optional Google Search Console verification meta token (indexable builds only). |
| `PTL_BING_VERIFICATION` | unset | Optional Bing Webmaster verification meta token (indexable builds only). |

## Website Subsystems

### Content Graph & Instant Search

- [`src/lib/content/repository.ts`](src/lib/content/repository.ts) discovers labs, projects, learning paths, and docs read-only, validates `metadata.json` with Zod (`schema.ts`), resolves relative links and fragments (`resolver.ts`), and determines curated learning order from the order learning paths appear in the root [`README.md`](../README.md).
- [`src/pages/search-index.json.ts`](src/pages/search-index.json.ts) compiles a unified client search index across labs, 10 capstone projects, learning paths, guides, Network Explorer, 75 tools, 67 Practice Center sets, 24 topic hubs and 24 printable cheat sheets, paired with full-text Pagefind search at `/search/`.

### Interactive Networking Tools Suite (`T01`–`T75`)

- Defined in [`src/lib/tools/registry.ts`](src/lib/tools/registry.ts) across 9 categories: **IPv4 & subnetting** (12), **IPv6** (4), **Cisco configuration** (17), **Utilities** (10), **Practice** (7), **Planning** (10), **Routing** (7), **Traffic** (4) and **Operations** (4).
- All calculations run locally in the browser: `BigInt` 128-bit IPv6 arithmetic and 256-bit base conversion, RFC 5952 compression, RFC 3021 `/31` handling, `crypto.getRandomValues()` unbiased CSPRNG password generation (never persisted), and OWASP CSV-injection-safe export / schema-checked JSON import in the IP Addressing Planner.

T52–T75 use the [engineering models](src/lib/tools/engineering/) and a [shared accessible controller](src/scripts/tools/engineering.ts). See the [research and verification guide](../maintenance/engineering-tools.md) for supported formats, assumptions and release checks.

### Networking Practice Center (`/practice/`)

- **67 assessment sets / 1,480 original items** in `src/content/practice/sets/` cover seven tracks. The catalog includes CCNA (17 sets, 700 items), course (6, 150), topic (14, 210), skills (9, 45), troubleshooting (9, 45), CCST (6, 150) and Network+ (6, 180).
- Client-side grading (`src/lib/practice/grade.ts`), attempt history, review queues, bookmarks, and preferences persist locally using `localStorage` (`ptl-practice:prefs:v1`, `ptl-practice:offline-sets:v1`) and `IndexedDB` (`ptl-practice` v1), with portable JSON backup export/import (including legacy `itnetworking` backup migration support).
- [`src/pages/practice/sw.js.ts`](src/pages/practice/sw.js.ts) serves a scoped offline Service Worker restricted strictly to `/practice/` and required static assets (`ptl-practice-offline-v1`).

### Network Explorer (`/network-explorer/`)

`/network-explorer/` offers **18 guided conversations**, **13 component roles**, and **8 logical network scenes**. A searchable lesson library covers DNS/HTTP, HTTPS/TLS, DHCP and relay, ARP/ping, IPv6 Neighbor Discovery, Wi-Fi, guest isolation, VLAN routing, NAT/PAT, SSH, NTP, syslog, TFTP, and DMZ policy. Inspect packet layers and the conversation trail, retry a knowledge check, or share a lesson with `?scenario=<id>`. The page is reachable from the header, footer, homepage, and search. These are original teaching illustrations, not live captures or Packet Tracer test results.

- Model, initial conversations, and scene geometry live in `src/lib/network-explorer.ts`; expanded conversations in `src/lib/network-conversations.ts`; original device art in `src/components/NetworkDeviceIcon.astro`; controller in `src/scripts/network-explorer.ts`; loader in `src/scripts/network-explorer-loader.ts`.
- Playback starts only on request, pauses when hidden or off-screen, and gives reduced-motion users manual stepping with static routes. Focus the player for `Space` and arrow-key shortcuts. Server-rendered transcripts and component references work without JavaScript, with zero external asset requests.
- Verified by `tests/unit/network-explorer.test.ts` and `tests/e2e/network-explorer.spec.ts` (playback, device selection, seeking, broadcasts/denial, reduced motion, no-JS reading, keyboard focus, reflow, both themes, and generated CSP).

### Topic Hubs, Printable Cheat Sheets & Trust Pages

- **12 Topic Hubs** (`/topics/<slug>/`, `src/lib/seo/topics-data.ts`) and **12 Printable Reference Cheat Sheets** (`/references/<slug>/`, `src/lib/seo/references-data.ts`) connect concepts, tools, practice sets, and Packet Tracer labs with JSON-LD structured data and deterministic OG cards (`public/og/`).
- **Trust & Help Pages:** `/about/`, `/contact/`, `/help/` (FAQ, accessibility statement, and local privacy/storage controls), `/privacy/`, and `/terms/` keep publisher disclosures, licensing, and local storage management transparent.

## Design System & Accessibility

"Study hub, search first": a warm paper page, white cards, near-black ink for text and primary buttons, and one green accent used only for decoration. Tokens live in `src/styles/tokens.css` (light, dark, and the `data-theme` toggle stored in `ptl-theme` use the same names); base type, buttons, tags, chips, cards, and prose live in `src/styles/global.css`.

- **Typography:** **Instrument Sans** (variable, weight 400–700, width 75–100%) for UI and headings, with headlines at `font-stretch: 92%`; **DM Mono** (400, 500) for lab IDs, prompts, commands, and tags. Only the Instrument Sans Latin file is preloaded, with metric-matched local fallbacks (`size-adjust`, `ascent-override`).
- **Contrast & Semantics:** `--faint` (~3.2:1) is reserved for decoration and large text; small text uses `--muted`; `--accent` green is never text on light backgrounds. Tags color-code content kinds: green for labs, blue for paths/tools, orange for guides/capstone/practice. Every page is checked with `axe-core` in both themes.
- **Navigation & Shell (`SiteHeader.astro`, `SiteFooter.astro`):** Header provides logo, primary nav, instant search (`/` or `Ctrl`/`Cmd+K`), theme toggle, GitHub link, and "Start with lab 1" (collapsing into a menu drawer below `64rem`). Responsive multi-column footer includes a `#top` anchor and links to trust, reference, and capstone pages.
- **Homepage (`index.astro`), `BeginnerPath.astro` & `HeroBackdrop.astro`:** Counts and lists derive from the content graph. `HeroSearch.astro` connects to instant search and Pagefind (`/search/?q=`). `BeginnerPath.astro` previews actual lab objectives along a responsive route with a session-persistent pause control shared with `HeroBackdrop.astro`, honoring `prefers-reduced-motion`, `forced-colors`, and offscreen/hidden tab pausing.
- **Console Blocks & Controls:** `markPrompts` (`src/lib/content/markdown.ts`) highlights Cisco IOS prompts in `--tag-green`, mutes `!` comments, surfaces section prompts in the TOC, and copies commands without prompts. `styles/ui-controls.css` themes native controls while keeping keyboard semantics and high-contrast support.
- **Ad Compliance Gate:** `AdSlot.astro` stays disabled in production (`PTL_AD_MODE=off`, `LIVE_ADS_HARD_DISABLED = true`) and renders inert mock previews only on SHA-256-verified routes in local `mock` builds. See [`maintenance/adsense.md`](../maintenance/adsense.md).

## Cloudflare Pages Deployment

The site lives at **<https://netwaypoint.com>** via the Cloudflare Pages project `itnetworking` connected to this repository:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Root directory | *(repository root, leave empty)* — the build reads `labs/`, `projects/`, `learning-paths/`, and `docs/` next to `site/` |
| Build command | `cd site && npm ci && npm run build` |
| Build output directory | `site/dist` |
| Environment variables | `NODE_VERSION=22`, `PTL_SITE_URL=https://netwaypoint.com`, `PTL_REQUIRE_PRODUCTION_SEO=true`, `PTL_PRODUCTION_BRANCH=main`, and `PTL_AD_MODE=off` for **Production only** |

`dist/_headers` enforces a strict hash-allowlisted Content-Security-Policy (`script-src 'self' 'wasm-unsafe-eval'` plus `data-csp-allow` hashes), `nosniff`, `Referrer-Policy`, `attachment` headers for `.pkt` downloads, HTML revalidation, and immutable caching for hashed assets. Preview deployments automatically build `noindex`.

### Legacy Addresses

A `*.pages.dev` name cannot be renamed, so the legacy redirect project `cisco-packet-tracer-labs` builds the same commit with `PTL_REDIRECT_TO=https://netwaypoint.com` (Production) and no `PTL_SITE_URL`, issuing 301 redirects from `https://cisco-packet-tracer-labs.pages.dev/<path>` to `https://netwaypoint.com/<path>`. Never set `PTL_REDIRECT_TO` on the primary `itnetworking` project; see [`maintenance/deployment.md`](../maintenance/deployment.md) for hostname redirect rules on `itnetworking.pages.dev`.

## Licensing

Website source code in `site/` is **MIT** (see [`LICENSE`](../LICENSE), section 2). Canonical educational content (`labs/`, `projects/`, `learning-paths/`, `docs/`) stays under **CC BY-SA 4.0**. Self-hosted **Instrument Sans** and **DM Mono** fonts are under **SIL Open Font License 1.1** (texts in `src/fonts/`). Third-party packages retain their licenses (`package-lock.json`).
