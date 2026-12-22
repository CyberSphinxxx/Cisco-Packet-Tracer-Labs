# Repository Maintenance Documentation

Internal operational documentation for **NetWaypoint** (`https://netwaypoint.com`, formerly `itnetworking`). These files are tracked for maintainers and contributors, and are excluded from the published website distribution (`site/dist/`).

## Contents

- [Tools catalog audit](tools-catalog-audit.md) — Directory navigation, cross-links and combined tests for all 75 tools.
- [Original tools audit](original-tools-audit.md) — Calculation checks, model limits and examples for T01–T51.
- [Engineering tools](engineering-tools.md) — Primary references, model assumptions, testing and search checks for T52–T75.

- [Sandbox research and build plan](sandbox/README.md) — Browser lab choices, simulator design, Packet Tracer feature coverage and proposed tests for every lab and capstone.
- [deployment.md](deployment.md) — Cloudflare Pages configuration, build variables, preview isolation, Search Console/IndexNow workflows, and rollback procedures.
- [release-checklist.md](release-checklist.md) — Required local, build, SEO, AdSense, and browser verification gates before release.
- [performance.md](performance.md) — Navigation architecture (`PTL_NAV_MODE=native`), Speculation Rules & `_headers` caching policy, local benchmark harness (`perf:assets`, `perf:nav`), rollback, and post-deploy checks.
- [adsense.md](adsense.md) — AdSense compliance architecture, placement allowlist (`policies/advertising-inventory.json`), verification-only mode, consent requirements, and remaining owner actions.
- [content-review.md](content-review.md) — Educational content standards, simulator verification (`../verification/simulator/`), Practice Center integrity, and licensing/provenance policies.
- [policies/advertising-inventory.json](policies/advertising-inventory.json) — Machine-checked allowlist of explicitly reviewed routes and source SHA-256 hashes for local `mock` ad placement previews.

## Related Directories

- `verification/simulator/` — Tracked Packet Tracer simulator verification logs (`PTL-0001`–`PTL-0055`), linked from lab metadata and rendered as GitHub `blob` URLs rather than bundled into `site/dist/`.
- `.local-state/` — Gitignored local generated state (e.g., `.local-state/seo-manifest.json` and audit diagnostics).
