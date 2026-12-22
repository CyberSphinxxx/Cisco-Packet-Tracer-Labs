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
| `labs/<category>/<slug>/sandbox.json` + `src/lib/sandbox/` | `/sandbox/?lab=<lab-id>` and `/sandbox/?lab=free` |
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

### Network Design Studio (`/design-studio/`)

Choose a business brief, then edit each site’s equipment, WAN strategy, subnets, VLANs and guest policy. The scorecard and fault scenarios update locally. The proposal uses the browser’s print dialog for PDF export. **Files** manages versioned submissions, five revisions per brief and a Sandbox project download. **Classroom** imports and exports briefs and compares up to 30 matching submissions locally.

**Open in Sandbox** converts a design into a temporary free-practice project. The example host in each subnet uses the second usable address. The first usable address is its gateway. Test a staff PC and guest PC against the server at HQ. The model collapses switches, redundant equipment and carrier paths. Studio keeps the budget, fault and capacity checks. Changes in Sandbox are separate.

See the [model and audit notes](../maintenance/design-studio.md). Run `npx vitest run tests/unit/design-studio.test.ts` and, after building, `npx playwright test tests/e2e/design-studio.spec.ts`.

### Network Sandbox (`/sandbox/`)

Open a lab or capstone with **Launch in Sandbox**. **Switch lab** searches titles, lab IDs and modes. The default remains PTL-0009. Simulated traffic stays in the browser.

**All 101 labs and ten capstones** open in the same editable workspace. Students can add, move, rename, configure and remove equipment, reconnect cables, use the terminal, send pings, replay packet paths, undo changes and save a project. **New** offers a fresh starter, unwired devices or a blank network. Free practice supports up to 32 devices. It uses the same loop-free Ethernet model as the nine activities below.

| Activity | Starter and verification |
| --- | --- |
| [PTL-0009 · VLAN segmentation](../labs/switching/vlan-segmentation-and-access-ports/sandbox.json) | All ports start on VLAN 1. Check the physical layout, both port ranges, local pings and exact broadcast recipients. |
| [PTL-0008 · Console setup](../labs/network-fundamentals/ios-navigation-and-initial-config/sandbox.json) | The assembly guide calls for separate serial and Ethernet links. Open the serial terminal, configure the switch, save, reload and answer both login prompts. Only the guide's fixed training examples work. The simulator stores flags and shows masking placeholders. This serial-console exercise uses local prompts. Remote SSH sessions are available in expanded activities and free practice. |
| [PTL-0016 · MAC learning and ARP](../labs/network-fundamentals/mac-learning-and-arp/sandbox.json) | Start with empty tables and an unnumbered S1 as specified by the addressing table. The reference switch config includes an optional address. Inspect tables before and after traffic. Clear only the MAC table, repeat a warm ping and compare unknown and known unicast. **Advance 5 min** ages dynamic MAC entries while recent ARP entries remain. |
| [PTL-0014 · Gateway troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/sandbox.json) | PC1 starts without a gateway. Compare a missing route, an unanswered ARP for the wrong gateway and an administratively disabled router port. Router forwarding supports directly connected IPv4 subnets, separate interface MACs, next-hop resolution and TTL changes. Verify both directions. |
| [PTL-0024 · CDP](../labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit/sandbox.json) | Inspect advertisements and remote ports, disable discovery toward the PC, stop S3, advance three 60-second ticks, then restore S3. |
| [PTL-0048 · Branch networks](../labs/routing/multi-site-routing-with-branch-networks/sandbox.json) | Repair the client gateway and default route on the first branch, then install the other branch's route at HQ. Check each pair of sites in both directions. The server acts as an ICMP endpoint. |
| [PTL-0056 · Traceroute](../labs/troubleshooting/icmp-ping-traceroute-ttl-investigation/sandbox.json) | Vary the source address on R1, restore the R3 return route and verify the four-hop path. The simulated PC sends one probe per TTL up to the router count plus one. |
| [PTL-0057 · Link diagnostics](../labs/troubleshooting/physical-interface-duplex-link-diagnostics/sandbox.json) | Inspect a degraded PC link, repair speed and duplex, enable the second routed interface and test both directions. The model simplifies negotiation and timing and omits collision counters. |
| [PTL-0058 · LLDP](../labs/network-fundamentals/lldp-neighbor-discovery-versus-cdp/sandbox.json) | Compare CDP to LLDP on a routed triangle. Check every local and remote port, including per-interface transmit and receive controls. Device details use NetWaypoint model names. |

[Static forwarding](src/lib/sandbox/routes.ts) supports directly reachable IPv4 next hops, default routes, longest prefix selection and administrative distance. Connected routes win ties. The first installed route wins equal-cost ties. The branch exercise adds a third router port. Use `ip route <network> <mask> <via> [distance]`, `show ip route static`, `ping <target> source <address>` and PC `tracert <target>`. The nine original activities retain their original forwarding and scoring rules. The expanded activities and free practice with protocol configuration use the routing engine described below.

**The other 92 labs and ten projects** pair a [network plan](src/lib/sandbox/networks/build.ts) with [protocol exercises](src/lib/sandbox/workshops/catalog.ts). Their browser starters use the guides as references. They may simplify equipment, addresses, links and starting faults. The guide diagram remains available for comparison. Expand **Wiring and addressing plan** to see the expected connections and device configuration for the current protocol choices.

- Use **Settings** or the CLI for ordinary interface changes. Use the task controls or the NetWaypoint commands `show lab`, `lab set <key> <value>` and `lab test` for scenario settings. For example, in PTL-0059, `lab set excluded 10` reserves the first ten addresses. The baseline compares protocol settings. Undo and Redo cover the whole network while preserving journal entries.
- **Check results** verifies named equipment, cables and ports, host and interface settings, VLANs and live paths alongside the protocol probes. Live probes use the current network and require return connectivity. A policy denial requires a working forward path to the policy. The score applies only to the displayed checks.
- **Protocols** shows computed IPv4 and IPv6 routes and peers, STP roles, LACP groups, gateway ownership, neighbor and lease tables, NAT mappings, firewall sessions and events. Test traffic in this panel or use the CLI. A TCP or UDP path check reports whether traffic can traverse the network in both directions. Choose an application check to test the listener and its settings.
- The [routing engine](src/lib/sandbox/protocols/routing.ts) builds connected routes from live interfaces. It evaluates static next hops, OSPF and EIGRP adjacencies, exact-prefix BGP origination, selected redistribution and tunnel configurations. Change an interface, a network statement or an advertised prefix and inspect `show ip route`, `show ip ospf neighbor` or `show ip bgp summary`. Protocol controls supply lab defaults. Device-specific CLI overrides take precedence.
- [Switching](src/lib/sandbox/protocols/fabric.ts) determines per-VLAN forwarding ports and suspends incompatible channel members. The [forwarding model](src/lib/sandbox/networks/forward.ts) follows installed routes, enforces packet filters, tracks translations and checks the reverse path. Advance simulation time to observe expiry. The [DHCP client](src/lib/sandbox/protocols/dhcp.ts) supports `ipconfig /release`, `ipconfig /renew` and `ipconfig /renew6`. In PTL-0025, use `copy running-config tftp://192.168.1.250/r1.cfg` followed by `copy tftp://192.168.1.250/r1.cfg running-config` or `copy tftp://192.168.1.250/r1.cfg startup-config`. The destination is a virtual file within the local project. Try `nslookup www.corp.local` and `http www.corp.local` in PTL-0022 or `mail bob@corp.local Hello` followed by `pop3` on Bob's PC in PTL-0060.
- [Live checks](src/lib/sandbox/protocols/verification.ts) combine the guide's configuration requirements with network state, sample traffic, service transactions and selected withdrawal or failover tests. They run on disposable copies. A passing result covers those checks only. The [unit tests](tests/unit/sandbox-protocols.test.ts) include a free-practice topology with no lab profile.
- Choose **Start timers** in **Protocols** for stepped convergence. Use **Next event** or `simulation advance 5` to move the clock. Try `simulation pause ospf` and `simulation resume ospf` on a neighbor. Timed saves retain neighbor states and lease deadlines. Immediate convergence remains the default.
- **Wireless** configures an access point on a switch or a client profile on an end device. The client can stay pinned to an AP or roam with Auto. **Services** controls listeners, DNS, web pages, mailboxes and IPv4 pools. Try `wifi scan`, `netstat`, `ipconfig /displaydns` or `ssh -l admin 192.168.1.2` on a configured network. Use fictional labels and identities only.
- See the [protocol coverage and reproducible tests](../maintenance/sandbox/protocol-coverage.md) for the supported IOS commands and behavior. This educational model uses one best path, approximate signal levels, simulated authentication and virtual services. It includes lab-specific rules and a subset of IOS. Use Packet Tracer for device-specific validation or a required `.pkt` submission.

- The [exercise catalog](src/lib/sandbox/workshops/catalog.ts) indexes simulations by lab ID or project slug. Use the [scenario interface](src/lib/sandbox/workshops/core.ts) and add an equipment plan to [foundations](src/lib/sandbox/networks/plans.ts), [advanced labs](src/lib/sandbox/networks/advanced.ts) or [projects](src/lib/sandbox/networks/capstones.ts). The first option supplies the starting value. Probes run on the current settings and stop at the first failed condition in each path. Add reference cases and negative controls to the tests.
- [The model](src/lib/sandbox/model.ts) defines the editable activity, device and versioned project formats. The [CLI](src/lib/sandbox/cli.ts) and settings panel edit the same device state. [Forwarding](src/lib/sandbox/ethernet.ts) and [activity checks](src/lib/sandbox/activities.ts) run on snapshots in a [worker](src/scripts/sandbox/engine.worker.ts). Check runs use fresh caches on a copy. Student actions and observations are recorded separately and travel with a project for self-assessment. They are editable local data and unsuitable for trusted exam grading.
- Each lab and free practice has its own browser draft in IndexedDB `netwaypoint-sandbox` v1, store `drafts`. Use `&temporary=1` to skip persistent storage. **Save copy** exports a version 1 `.nwp` project including device state. The console's `copy running-config startup-config` saves the simulated switch settings for **Reload switch**. The separate Packet Tracer starter download always points to the original file.
- **Download setup notes** exports wiring, addresses, commands and any protocol settings, baseline, probe traces and journal entries. Open a `.nwp` file from any lab. The 102 expanded activities keep their existing `exercise:<id>` draft keys. Older focused saves import into a new topology with their settings, baseline and notes intact. The next save includes the full network. Older version 1 projects receive empty console connections and observations.
- To add a lab, create a sibling `sandbox.json` matching the lab ID and a supported activity schema. The repository loader validates it and adds the launch link. Add a test using its own reference configuration and a broken variant. For new kinds of labs, extend the device model, forwarding, commands, instructions and checks as needed before enabling launch. Keep lab IDs and answers out of the forwarding engine.
- Run `npx vitest run tests/unit/sandbox` and, after building, `npx playwright test tests/e2e/sandbox` from this directory. Browser tests and Packet Tracer verification are separate. Only actual Packet Tracer runs belong under `verification/simulator/`.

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
