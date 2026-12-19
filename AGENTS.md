# Repository Instructions for Contributors and Coding Agents

This repository hosts **NetWaypoint** (`https://netwaypoint.com`, formerly `itnetworking`), an open educational library of Cisco Packet Tracer laboratories, networking reference guides, interactive browser tools, and the Practice Center.

## Canonical Content & Architecture

- **Educational content roots (source of truth):**
  - `labs/<category>/<slug>/` — 11-section lab guides (`README.md`), `metadata.json`, `configs/*.txt`, optional `verification.md`, and `assets/{starter.pkt,completed.pkt,topology.png}`.
  - `projects/<slug>/` — Integration capstone project(s).
  - `learning-paths/*.md` — Curated multi-lab sequences.
  - `docs/*.md` — Public reference guides rendered directly onto the website (`/docs/<slug>/`). **Never place internal operational notes under `docs/`.**
  - `site/src/content/practice/sets/*.json` — Practice Center assessment sets (67 sets / 1,480 items).
- **Website (`site/`):** Astro + TypeScript static site generated directly from the canonical roots above. Never copy lab Markdown or `.pkt` binaries into `site/`. See [site/README.md](site/README.md).
- **Simulator verification evidence (`verification/simulator/`):** Authentic Packet Tracer execution logs (`PTL-XXXX-SIMULATOR-RESULTS.md`), linked via GitHub `blob` URLs and excluded from `site/dist/`.
- **Maintainer documentation (`maintenance/`):** Internal operational guides ([maintenance/README.md](maintenance/README.md), [deployment](maintenance/deployment.md), [release-checklist](maintenance/release-checklist.md), [adsense](maintenance/adsense.md), [content-review](maintenance/content-review.md)) and AdSense placement inventory ([maintenance/policies/advertising-inventory.json](maintenance/policies/advertising-inventory.json)). Never published into `site/dist/`.

## Content Integrity, Provenance & Boundaries

- **Original content only:** Never commit proprietary NetAcad `.pka` packages, commercial exam dumps, answer keys, or copied textbook prose. Follow [docs/provenance-and-licensing.md](docs/provenance-and-licensing.md) and [CONTRIBUTING.md](CONTRIBUTING.md).
- **Simulator verification honesty:** Never fabricate Packet Tracer runs, console outputs, or `tested_pass` claims. Labs without live Packet Tracer verification logs in `verification/simulator/` must remain `not_tested`. Use [templates/simulator-evidence.md](templates/simulator-evidence.md).
- **Practice Center compatibility:** Preserve existing assessment IDs, question IDs, primary scoring domains, LocalStorage keys (`ptl-theme`, `ptl-practice:prefs:v1`, `ptl-practice:offline-sets:v1`), and IndexedDB schema (`ptl-practice` v1). Increment `setVersion` when editing published items.
- **SEO & AdSense safeguards:** Preserve production canonical URLs (`https://netwaypoint.com`), preview `noindex` safeguards, strict CSP, and fail-closed ad controls (`PTL_AD_MODE=off` default, `LIVE_ADS_HARD_DISABLED = true`, default-deny inventory in [maintenance/policies/advertising-inventory.json](maintenance/policies/advertising-inventory.json)). Never enable live ads or weaken consent gates. Also avoid modifying `docs/binary-subnet-math.md` without re-reviewing its pinned inventory entry.
- **Authorization boundaries:** Never push, force-push, commit, create PRs, deploy to Cloudflare, rewrite Git history, submit live IndexNow requests, or delete external backups without explicit user authorization. Report security or copyright concerns per [SECURITY.md](SECURITY.md).

## Required Validation Commands

From the repository root:

```bash
python tools/validate_repo.py --root .
python -m unittest discover -s tests -p "test_*.py" -v
python tools/audit_repo.py --root .
python tools/scan_public_release_hygiene.py --root .
```

From `site/`:

```bash
npm run validate:practice -- --strict-target
npm run check
npm test
npm run build
npm run verify:dist
npm run seo:audit -- --mode local
npm run adsense:audit -- --mode off
```
