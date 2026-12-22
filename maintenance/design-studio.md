# Network Design Studio

## Delivery plan and acceptance criteria

1. Model the brief separately from the student's decisions. Give each office an equipment inventory, carrier contracts, addressing, guest policy and failure dependencies. Use versioned, bounded, strict input schemas. Keep invalid in-progress prefixes editable. Include the small office, branch WAN and 500-person enterprise as reference cases.
2. Compute a bill of materials, monthly spend, growth needs, traffic matrix and availability from the same model as the rubric. Keep required outcomes independent of points. Test feasible designs, alternate solutions, ties, subnet boundaries, partial outages and false passes.
3. Make the topology the entry point to site configuration. Provide equivalent keyboard controls, inline diagnostics, a requirement sheet, fault reports and a proposal suitable for printing. Verify narrow and wide layouts and both themes.
4. Translate the supported subset into an editable, validated free-practice network. Work on an isolated temporary copy. Check representative client traffic in the Sandbox engine, including a broken configuration.
5. Keep drafts and checkpoints local, accept portable submissions, and compare only equivalent briefs. Recompute every score. Keep instructor challenges and rankings file-based to avoid accounts, public student data and server-side writes.
6. Run the repository checks, production build, distribution audits, browser coverage and manual visual review before handoff. No deployment or publishing.

## Model boundaries

Prices and component reliability are fictional training inputs. The service objective covers site edge access to the provider network during peak load. It excludes the LAN, upstream services, convergence delays, maintenance and application uptime. Test one fault at a time. Each site has its own last mile to each purchased provider. For a branch, an encrypted routed overlay reaches the HQ application network. Local breakout reduces traffic concentrated at HQ. A modeled availability estimate is never a measured SLA.

The rubric is for local practice. Instructor review should include the student's assumptions, business priorities and recovery plan. Never trust a displayed or submitted score for certification. Browser simulation is separate from Packet Tracer verification.

## Implementation and audit map

- [Design schema and catalog](../site/src/lib/studio/design.ts) define the eight briefs and the v1 submission. Catalog order determines numeric equipment IDs in saved designs. Append new equipment instead of reordering existing entries. Migrate the schema before changing the meaning of saved selections.
- [Evaluation](../site/src/lib/studio/evaluate.ts) computes all costs, capacity, overlaps, feedback, rating and stress outcomes from validated design data. A target of 99.9% adds carrier loss. At 99.95% require redundant edges and cores. At 99.99% test feed and rack loss as well. Eligibility is checked separately from points. Document any new modeling assumptions next to the requirements.
- [Sandbox conversion](../site/src/lib/studio/sandbox.ts) emits a free-practice network with two access VLANs at every site and a third server VLAN at HQ. Each branch has a direct routed link to HQ if both have a carrier. The 192.0.2.0/24 documentation range keeps these transit links separate from LAN choices. The conversion uses sample clients, distinct access ports and an inbound guest filter. It omits live carrier behavior, redundant devices, encryption, public internet destinations and application services. No Packet Tracer file is created or modified.
- [Studio controller](../site/src/scripts/studio/app.ts) keeps drafts and revisions under `netwaypoint-studio:v1:`. Check for changed values before overwriting another tab's work. A separate `netwaypoint-studio:handoff` session entry allows Sandbox to receive a design without placing student work in URLs. Entering the Studio handoff requires a temporary free-practice session. No saved Sandbox draft is opened or overwritten.
- [Classroom](../site/src/scripts/studio/classroom.ts) compares the normalized brief, reads at most 30 local files of up to 64,000 bytes each and calculates scores anew. Only matching submissions enter the comparison. Untrusted aliases, notes, titles and filenames must be escaped in both page and print views.
- [Unit tests](../site/tests/unit/design-studio.test.ts) cover feasible designs, budget and growth boundaries, invalid and overlapping prefixes, shared dependencies and real forwarding in the browser model. [Browser tests](../site/tests/e2e/design-studio.spec.ts) cover editor state, storage failures and conflicts, mobile and desktop layouts, accessibility, CSP, printing and transfers. Run the Sandbox suite alongside them after changing the transfer.
