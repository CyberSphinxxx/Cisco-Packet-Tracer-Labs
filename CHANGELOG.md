# Changelog

All notable repository milestones for **NetWaypoint** (formerly `itnetworking`; repository `Cisco-Packet-Tracer-Labs`).

## Unreleased — Repository Maintenance & Structural Cleanup

- Migrated all 55 Packet Tracer simulator verification logs (`PTL-0001`–`PTL-0055`) from `AI_AGENT_GUIDE/state/` to `verification/simulator/` and updated all lab metadata, documentation, build scripts, and unit/E2E tests.
- Migrated the AdSense placement review inventory to `maintenance/policies/advertising-inventory.json`.
- Consolidated operational, deployment, release, AdSense, and content-review procedures from root implementation reports into `maintenance/` (archived full historical reports externally).
- Retired the completed `AUTONOMOUS_LAB_FACTORY/` kit and superseded legacy migration scripts under `tools/` (archived externally), retaining `templates/simulator-evidence.md`.
- Modernized `tools/audit_repo.py`, `tools/inspect_labs.py`, `tools/validate_repo.py`, and `tools/scan_public_release_hygiene.py`, plus added Python unit test coverage.
- Scoped root `.gitignore` Python build patterns (`/lib/`, `/dist/`, `/build/`, etc.) so website source paths under `site/src/lib/` are never matched, and standardized `.local-state/` for local generated SEO manifests and audit diagnostics.
- Updated `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `site/README.md`, and `docs/` cross-references to match the current repository layout.

## Recent Milestones (from Git History)

- **AdSense compliance audit (`eb3acd1`):** Corrected public trust disclosures (About, Contact, Privacy, Terms, `SECURITY.md`), replaced route-pattern ad matching with explicit SHA-256-pinned route review inventory, tightened `verify`/`mock`/`off` build gates, and fixed Practice Center CCNA objective references, IPv6/math item accuracy, and offline favicon caching.
- **SEO & discoverability overhaul (`1f065d2`, `95ae93a`):** Added centralized indexing policies, canonical/robots/sitemap generation, 12 topic hubs (`/topics/`), 12 printable cheat sheets (`/references/`), JSON-LD structured data, deterministic OG PNG cards, and automated `seo:audit`, `adsense:audit`, `seo:smoke`, `seo:manifest`, and `seo:indexnow` tooling.
- **Networking Practice Center (`19c67c9`):** Added 49 original assessment sets (950 scored items) across CCNA 200-301 v1.1/v2.0, course, topic, skills, and troubleshooting tracks with client-side grading, IndexedDB history/backups, and scoped offline Service Worker caching.
- **Interactive Networking Tools Suite (`0d1ca37`):** Added 30 client-side networking calculators, converters, Cisco IOS configuration generators, port reference, IP planner, and practice generators (`T01`–`T30`).
- **Curriculum Expansion & Static Website:** Expanded canonical library to 55 simulator-verified Packet Tracer labs (`PTL-0001`–`PTL-0055`), 1 capstone project, 3 learning paths, 17 reference guides, and the Astro static site (`site/`) with Network Explorer and Pagefind search.
