# Website (`site/`)

Static [Astro](https://astro.build/) website for **NetWaypoint** (formerly `itnetworking`). The name lives in one place: `SITE_NAME`, `SHORT_NAME` and `TAGLINE` in `src/lib/site.ts`. Every page is generated at build time from the canonical repository content:

| Source (edit these) | Generated page |
|---|---|
| `labs/<category>/<slug>/README.md` + `metadata.json` (+ `verification.md`, `configs/*.txt`, `assets/*`) | `/labs/<category>/<slug>/` (+ `/verification/`) |
| `projects/<slug>/README.md` (+ `verification.md`, `configs/`, `assets/`) | `/projects/<slug>/` |
| `learning-paths/<slug>.md` | `/learning-paths/<slug>/` |
| `docs/<slug>.md` | `/docs/<slug>/` |

Do not copy guide text into `site/`. To add a lab, add a valid lab folder at the repository root; the catalog, category page, search index and routes pick it up on the next build with no site code changes. The build fails, naming the source file, on invalid metadata, duplicate IDs or slugs, missing or empty declared `.pkt` files, broken relative links or `#fragments`, unsafe URL schemes, path traversal, and links into non-public folders.

`.pkt`, topology and config files are copied into the output **byte-for-byte** at the same path they have in the repository. `verification/simulator/` and `maintenance/` are never published into `dist/`; simulator evidence links point at GitHub.

## Requirements

- Node.js 22 LTS (>= 22.12.0). `site/.nvmrc` pins the major version.
- No internet access is needed at build time after `npm ci` (no GitHub API calls).

## Commands

Run from `site/`. The commands are the same in PowerShell, Command Prompt and bash.

```sh
npm ci                # install exact versions from package-lock.json
npm run check         # Astro + TypeScript type check
npm run test          # unit and content integration tests (Vitest), includes a real build of a temporary lab
npm run build         # astro build -> pagefind index -> dist/_headers
npm run verify:dist   # audit dist/: every source has a page, links/fragments resolve, downloads byte-identical, no private files
npm run preview       # serve dist/ at http://localhost:4321 (search works here, not in dev)
npm run test:e2e      # Playwright browser tests against the built site (run `npx playwright install chromium` once)
npm run dev           # live development server (no search index in dev mode)
```

The repository's original checks still run from the repository root:

```sh
python tools/validate_repo.py --root .
python -m unittest discover -s tests -p "test_*.py" -v
python tools/audit_repo.py --root .
python tools/scan_public_release_hygiene.py --root .
```

## Configuration (environment variables)

| Variable | Default | Effect |
|---|---|---|
| `PTL_SITE_URL` | unset | Production origin, `https://netwaypoint.com`. **Unset means no canonical URLs, no sitemap, `noindex` on every page and `Disallow: /` in robots.txt.** Set it only for the real production deployment. |
| `PTL_PRODUCTION_BRANCH` | `main` | On Cloudflare Pages, any other branch (`CF_PAGES_BRANCH`) is built `noindex`. |
| `PTL_INDEXING` | unset | Set to `false` to force `noindex` even in production. |
| `PTL_BASE` | `/` | Serve the site under a sub-path. |
| `PTL_REPO_URL` | `https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs` | Used for "view source" and evidence links. |
| `PTL_SOURCE_REF` | `CF_PAGES_COMMIT_SHA`, then `GITHUB_SHA`, then `main` | Git ref in GitHub links, so preview builds link to the commit they were built from. |
| `PTL_REPO_ROOT` | parent of `site/` | Content root (tests point it at fixtures). |
| `PTL_REDIRECT_TO` | unset | Moved address. When set (e.g. `https://netwaypoint.com`), the build writes `dist/_redirects` containing `/* <origin>/:splat 301`, so every path on this deployment redirects to the same path there. Must be a plain `http(s)` origin; anything else fails the build. Keep unset on the primary project serving `netwaypoint.com`. |
| `PTL_AD_MODE` | `off` | `off` disables ads. `mock` produces reviewed inert slots in a local noindex build. `verify` produces ownership proof on the canonical production build. |

## Design

"Study hub, search first": a warm paper page, white cards, near-black ink for text and the primary button, and one green accent used only for decoration. Tokens live in `src/styles/tokens.css` (light, dark, and the `data-theme` toggle use the same names); base type, buttons, tags, chips, cards and prose in `src/styles/global.css`. The whole site ships one stylesheet.

- Type: **Instrument Sans** (variable, weight 400-700, width 75-100%) for UI and headings, with headlines at `font-stretch: 92%`; **DM Mono** (400, 500) for lab IDs, prompts, commands and tags. Only the Instrument Sans Latin file is preloaded. Metric-matched local fallbacks (`size-adjust`, `ascent-override`) keep text from moving if a font arrives late.
- `--faint` is about 3.2:1 on the page, so it is for decoration and large text only; small text uses `--muted`. `--accent` green is never text on light backgrounds. Every page is checked with axe in both themes.
- Tags code content kinds: green for labs, blue for paths (and tools), orange for guides and the capstone (and practice).
- Header (`src/components/SiteHeader.astro`): logo, nav to pages that exist, search (`/` or Ctrl/Cmd+K), theme toggle, GitHub and "Start with lab 1", which opens the first lab of the beginner learning path. Below 64rem the nav becomes a sheet behind the Menu button.
- Homepage (`src/pages/index.astro`): every count and list comes from the content graph. The hero search (`HeroSearch.astro`) is a real Pagefind search; Enter goes to `/search/?q=`. On the homepage `/` focuses it while it is on screen.
- Shared controls (`styles/ui-controls.css`) theme native select triggers, supported native pickers, checkboxes and scrollbars while retaining keyboard semantics and system high-contrast controls. Articles use wrapping code paths, readable wide-data regions with conditional scroll hints, native text badges for remote Shields status images, and nested TOC disclosures. Guides are grouped by setup/troubleshooting, networking concepts and library references; their content remains canonical.
- Beginner journey (`BeginnerPath.astro`, `scripts/beginner-path.ts`): numbered stations preview actual lab objectives on hover, focus, or selection. Device setup, addressing, and connectivity group the curriculum. The signal follows the rendered route on desktop and the vertical route on phones; selection highlights a preview and does not represent course completion. One session-persistent pause control stops both the signal and hero background. Hidden/offscreen pages pause motion, reduced-motion/forced-color preferences retain static previews, and real lab links work without JavaScript or animation APIs.
- Hero background (`HeroBackdrop.astro`): a dot grid, thin links between node squares at the edges, and a few packets. Packets are HTML elements animated only with `transform` and `opacity`, fitted to a 1440x760 design space with a ResizeObserver and paused off-screen or in a hidden tab. Reduced motion, screens below 48rem and forced colours get the static layer (or none).
- Console blocks highlight Cisco IOS prompts in `--tag-green` and mute `!` comments (`markPrompts` in `src/lib/content/markdown.ts`). Each section's first prompt appears in the table of contents, and Copy copies the commands without prompts.
- `AdSlot.astro` renders inert mock previews only on routes with a current, completed review. See [maintenance/adsense.md](../maintenance/adsense.md) for the placement review process, ownership verification setup, and activation gates.

## Network explorer

`/network-explorer/` offers 18 guided conversations, 13 component roles, and 8 logical network scenes. A searchable lesson library covers DNS/HTTP, HTTPS/TLS, DHCP and relay, ARP/ping, IPv6 Neighbor Discovery, Wi-Fi, guest isolation, VLAN routing, NAT/PAT, SSH, NTP, syslog, TFTP, and DMZ policy. Inspect packet layers and the conversation trail, retry a knowledge check, or share a lesson with `?scenario=<id>`. The page is reachable from the header, footer, homepage, and search. These are original teaching illustrations, not live captures or Packet Tracer test results.

The model, original four conversations, and scene geometry live in `src/lib/network-explorer.ts`; expanded conversations in `src/lib/network-conversations.ts`; original device art in `src/components/NetworkDeviceIcon.astro`; and the controller in `src/scripts/network-explorer.ts`. Scene-specific coordinates are shared by the devices, connections, and packet animation. Playback starts only on request, pauses when hidden or off-screen, and gives reduced-motion users manual stepping with static routes. Focus the player for Space and arrow-key shortcuts. Server-rendered transcripts and component references work without JavaScript. No dependencies or external asset requests were added.

Feature checks: `tests/unit/network-explorer.test.ts` and `tests/e2e/network-explorer.spec.ts`. The browser checks cover playback, device selection, seeking, broadcasts/denial, reduced motion, no-JS reading, keyboard focus, reflow, both themes, and the generated CSP.

The shared site entry loads the explorer through `src/scripts/network-explorer-loader.ts` after the DOM is available and Chrome prerendering activates. Failed script loads show native reload/transcript links; browsers without packet-animation support still get timed route playback and manual controls. HTML revalidates on navigation so cached documents do not retain references to scripts from an older deployment; content-hashed assets remain cached as immutable files.

## Cloudflare Pages

The site lives at **<https://netwaypoint.com>**: the Pages project `itnetworking` (with `netwaypoint.com` attached as its custom domain), connected to this repository with these settings:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Root directory | *(repository root, leave empty)*. The build reads `labs/`, `projects/`, `learning-paths/` and `docs/` next to `site/`. |
| Build command | `cd site && npm ci && npm run build` |
| Build output directory | `site/dist` |
| Environment variables | `NODE_VERSION=22` (the v3 build image default is already 22.x), `PTL_SITE_URL=https://netwaypoint.com`, `PTL_REQUIRE_PRODUCTION_SEO=true`, `PTL_PRODUCTION_BRANCH=main`, and `PTL_AD_MODE=off` for **Production only** |

`dist/_headers` (generated) sets a Content-Security-Policy, `nosniff`, a referrer policy, `attachment` for `.pkt` files and long-lived caching for hashed assets. Preview deployments are `noindex` automatically. Verify on a preview deployment that downloads, search and headers behave as expected before attaching a custom domain.

### Legacy addresses

A `*.pages.dev` name cannot be renamed, so the legacy redirect project `cisco-packet-tracer-labs` stays, only to forward old links. It builds the same commit with `PTL_REDIRECT_TO=https://netwaypoint.com` (Production) and no `PTL_SITE_URL`, so every `https://cisco-packet-tracer-labs.pages.dev/<path>` answers with a 301 to `https://netwaypoint.com/<path>`. Do not set `PTL_REDIRECT_TO` on the primary `itnetworking` project while it serves `netwaypoint.com`; see [maintenance/deployment.md](../maintenance/deployment.md) for the hostname-specific redirect architecture for `itnetworking.pages.dev`.

## Licensing

Website source code in `site/` is MIT (see the repository `LICENSE`, section 2). The educational content it renders stays under CC BY-SA 4.0. The self-hosted Instrument Sans and DM Mono fonts are under the SIL Open Font License 1.1; their licence texts are in `src/fonts/`. Third-party packages keep their own licenses (`package-lock.json`).
