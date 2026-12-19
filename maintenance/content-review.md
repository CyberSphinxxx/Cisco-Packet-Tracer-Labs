# Content Quality, Simulator Verification & Review Standards

Standards governing all educational materials across `labs/`, `projects/`, `learning-paths/`, `docs/`, `site/src/lib/tools/`, and `site/src/content/practice/sets/`.

## 1. Originality, Copyright & Licensing

- **Zero proprietary coursework:** Never commit Cisco Networking Academy `.pka` assessment packages, instructor answer keys, commercial exam dumps, or copied textbook prose.
- **Dual license:** Educational Markdown guides, topologies, and configs use **CC-BY-SA-4.0**; website source code and Python/Node tooling use **MIT**. Self-hosted fonts (`site/src/fonts/`) retain their **SIL OFL 1.1** notices. See [LICENSE](../LICENSE) and [docs/provenance-and-licensing.md](../docs/provenance-and-licensing.md).
- **Trademarks:** Cisco, IOS, Packet Tracer, and CCNA are trademarks of Cisco Systems, Inc. Content must remain clearly identified as independent educational material.

## 2. Packet Tracer Labs (`labs/`) & Capstone (`projects/`)

- **Canonical structure:** Each lab resides in `labs/<category>/<slug>/` with `metadata.json`, `README.md`, `configs/*.txt`, optional `verification.md`, and `assets/{starter.pkt,completed.pkt,topology.png}`.
- **11-section README contract:** Every `reviewed`/`published` lab must use [templates/lab-README.md](../templates/lab-README.md) and implement all 11 H2 headings enforced by `tools/validate_repo.py`.
- **Simulator honesty standard:**
  - Never claim `tested_pass` without genuine Packet Tracer execution traces.
  - Record verification logs in `verification/simulator/PTL-XXXX-SIMULATOR-RESULTS.md` using [templates/simulator-evidence.md](../templates/simulator-evidence.md), and reference that path in `metadata.json` (`status.simulator_evidence`) and `README.md`.
  - `starter.pkt` and `completed.pkt` must be distinct non-empty binaries for `tested_pass` labs, and `topology.png` must be a valid PNG image.
  - Labs authored and checked against Cisco IOS documentation/RFCs without live Packet Tracer execution must remain `simulator: "not_tested"` with `simulator_evidence: null`.
- **Owner `.pkt` provenance confirmation (`2026-12-10`):** Owner `John Lemar Gonzales` (`CyberSphinxxx`) confirmed ownership of the educational Packet Tracer `.pkt` project files — including the historical `PTL-0001` `.pkt` project (`labs/routing/dual-stack-static-routing/dual-stack-static-routing.pkt`) and associated `starter.pkt` / `completed.pkt` files — and authorized public redistribution under **CC BY-SA 4.0**. This confirmation is scoped strictly to those `.pkt` files and does not establish independent copyright verification or extend to unrelated third-party assets or images.

- The PTL-0001 teaching diagram is generated from the cabling and addressing tables. The source is [render-dual-stack.mjs](../site/scripts/render-dual-stack.mjs). The original simulator receipt identifies the archived screenshot separately from the schematic published on 19 December 2026. Future redraws should preserve this separation and verify the port labels and digest.

## 3. Practice Center Assessments (`site/src/content/practice/sets/`)

- The 67 published sets contain 1,480 items. CCNA v1.1 has 8 sets and 280 items, and CCNA v2.0 has 9 sets and 420 items. The remaining 50 sets comprise course (6 sets, 150 items), topic drills (14, 210), skills (9, 45), troubleshooting (9, 45), CCST (6, 150) and Network+ (6, 180).
- **Review requirements:**
  - All stems, distractors, exhibits, and explanations must be original and grounded in public RFCs, IEEE specs, or Cisco documentation with explicit `https://` citations.
  - CCNA items must map to valid objective codes in `site/src/lib/practice/blueprints.ts` (`validate-practice.mjs` rejects out-of-range codes).
  - Preserve existing set IDs, question IDs, primary domains, and LocalStorage/IndexedDB schemas (`ptl-theme`, `ptl-practice:prefs:v1`, `ptl-practice:offline-sets:v1`, `ptl-practice` IDB v1). Increment `setVersion` when editing published item content so saved historical attempts remain accurately versioned.

## 4. Networking Tools & Documentation (`site/src/lib/tools/`, `docs/`)

- Networking calculators and Cisco CLI generators must include deterministic unit vectors (`site/tests/fixtures/tools-test-vectors.json`) and strict CLI/CSV input validation.
- All documents under `docs/` are published directly as public website routes (`/docs/<slug>/`); never place internal maintenance instructions or private operational state inside `docs/`.
- Note: `docs/binary-subnet-math.md` is SHA-256 pinned in [policies/advertising-inventory.json](policies/advertising-inventory.json); any edit requires re-reviewing and updating its inventory entry.
