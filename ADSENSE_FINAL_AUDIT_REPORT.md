# itnetworking AdSense final audit

**Audit date:** 9 December 2026 (Asia/Manila)  
**Source baseline:** `95ae93a516f2418282f981523771e250d50719ad` on `main`, followed by the local working-tree changes described here  
**Production site:** `https://itnetworking.pages.dev`  
**Owner:** John Lemar Gonzales · [Private contact](mailto:johnlemargonzales@gmail.com)

## Executive summary

The audit corrected public trust disclosures, replaced route-pattern approvals with an explicit content-review inventory, and tightened the existing script-free AdSense ownership flow. It also found assessment defects that the original schema checks did not catch, including out-of-range Cisco blueprint references, questions that accepted the wrong IPv6 spelling, ambiguous subnetting and routing prompts, and a broken vendor reference. The current public site still shows the earlier trust copy. The owner should hold the submission until the deployment, content and rights checks below are resolved.

| Readiness area | Verdict |
| --- | --- |
| Local technical application readiness | Passed for ad-free operation and verification-only output under the tested configurations. |
| Educational content and publisher-policy readiness | Partial. Structural coverage and targeted correction are complete. Full item-level accuracy, source support and independent rights review remain open. |
| Production deployment readiness | Pending owner review and deployment. The sampled live pages were accessible and ad-free. The audited local changes are separate. |
| Actual Google AdSense approval | Unverified. Ownership and review require the owner's account and Google's decision. |
| Future live advertising readiness | Blocked pending approval, regional and age assessment, certified CMP integration and a separately reviewed activation change. |

## Inventory

| Published resource | Count |
| --- | ---: |
| Networking tools | 30 |
| Practice Center sets | 49 |
| Scored Practice Center items | 950 |
| Packet Tracer labs | 55 |
| Capstone projects | 1 |
| Learning paths | 3 |
| Topic hubs | 12 |
| Reference cheat sheets | 12 |
| Additional reference guides | 17 |
| Network Explorer scenarios | 18 |
| Generated HTML pages | 267 |
| Canonical production sitemap entries | 262 |

The 49 sets comprise 15 CCNA sets with 540 items, six course sets with 150, 12 topic drills with 180, eight skills sets with 40 and eight troubleshooting sets with 40. The 540 certification items include 280 for v1.1 and 260 for v2.0.

## Findings and changes

| Severity | Finding | Disposition |
| --- | --- | --- |
| High | Pattern matches approved previously unseen tool, guide and lab routes for mock placement. The earlier report cited an inventory file absent from the baseline. | Replaced positive pattern matches with exact reviewed route, kind, placement and source hashes in `site/src/lib/ads/policy.ts` and the [review inventory](./AI_AGENT_GUIDE/state/ADSENSE_POLICY_INVENTORY.json). Added tests for newly introduced routes and changed or absent sources. |
| High | Verify could accept an overridden origin or missing production deployment evidence. A deployed noncanonical site could enable mock slots. | `config-core.mjs` now checks the fixed canonical root, Cloudflare project deployment URL and main branch. Mock requires a local build with no site/deployment configuration. Tests cover invalid conditions. |
| Medium | Surrounding line breaks in publisher IDs or seller records could be trimmed before validation. An invalid seller-generation setting could be ignored. | Reject malformed inputs and unsupported modes before build. A correctly formatted ID still needs ownership confirmation in AdSense. |
| Medium | Ownership metadata appeared on all indexable routes, and the output audit could accept a malformed verify expectation or an unreviewed mock slot. | Render the ownership tag on the indexable homepage only, as required for the selected proof method. Audit the expected tag, optional root seller record, route inventory, noindex mock output and absence of live script indicators. |
| High | Live Contact and Privacy advertised a pending private channel. Repository instructions suggested a publicly visible issue for confidential reports. | Added the authorized maintainer and mailto links to About, Contact and Privacy. Clarified private and public paths on Contact, Terms and `SECURITY.md`. |
| Medium | Privacy wording omitted query strings, visitor rights and relevant retention details, and treated separate reset actions as one. | Documented current hosting, search, browser storage, offline controls, temporary calculation and clipboard behavior, correspondence, requests and future advertising separately. |
| High | Both CCNA versions had incorrect or nonexistent objective references. For example, v2 mock items referenced topics 1.13 and 4.12, and the v1.1 automation set cited 6.8. The v2 topic link pointed to the v1.1 page. | Compared 540 CCNA stems and their topic tags with the public PDFs. Updated objective references and added identifier validation. Preserved the authors' broader primary-domain buckets and scoring weights. Tagged cross-domain material where appropriate and left supplemental items without a precise tag. |
| Medium | Some questions allowed the original spelling of an IPv6 address as an answer to a compression or expansion task. | Five questions now require the correct spelling using the existing exact-text format. Added engine-backed grading regressions for both accepted and rejected entries. |
| Medium | Prompts could give away the answer, omit constraints or conflict with the key. | Corrected verified examples covering maximum FLSM subnet counts, first-fit VLSM, IPv4 prefix sizing, Router Solicitation, Cisco IOS XE local route codes, EtherChannel hashing, OSPF elections, DHCP exhaustion, PoE, DAI and other reviewed cases. Reused the existing FLSM and VLSM engines in regression tests. |
| Medium | A cited Cisco NAT guide returned HTTP 404. One login protection item cited a TCP RFC instead of the IOS feature guide. | Updated the NAT references to a current Cisco IOS XE chapter and cited the Cisco and IETF references for login protection and OWE. |
| Medium | Two IPv4 guides used misleading broadcast or routing explanations and the subnetting guide showed malformed formula markup. | Corrected limited versus directed broadcasts, next-hop selection, prefix arithmetic and the traditional /30 versus /31 description. |
| Medium | Pagefind treated the standalone query parameter name in the updated Privacy Policy as a prefix match for an unrelated search. | Excluded the literal parameter name from the Pagefind token index while leaving the disclosure visible. Retested with the existing no-results regression. |
| Low | Chrome requested the site's unbundled favicon while the Practice Center was offline. | Included the specific same-origin favicon in saved practice assets and the service worker's subresource scope. Added a cache assertion to the existing offline flow. |
| Low | The guide, lab and assessment pages showed a literal HTML entity in related-resource headings. | Corrected the three title props and added a rendered-heading regression. |
| Medium | The authored correct answer appeared first in 728 of 754 single-choice items at baseline. Some distractors are uncompetitive, and concepts repeat across sets even when wording differs. | Normal testing shuffles choices by default. Editorial improvement for unshuffled study and distractor quality remains open. |
| High | The original report conflated the proprietary Packet Tracer application with downloadable `.pkt` projects and treated repo declarations as independent rights proof. | Existing projects and evidence were checked statically. The historical PTL-0001 reference and image/asset authorship still require owner confirmation. No licensing status was upgraded. |

## Assessment review and originality

- Validated every published question file with the existing schema and the stricter objective-code gate. The repository has no draft sets. An independent pass through the existing grader confirmed that all 950 published keys received their expected points, totaling 1,014. This checks mechanical grading agreement. The duplicate detector found zero exact or near-duplicate stems at its configured threshold. This does not establish whether questions share the same concept or resemble an external source.
- Compared the official v1.1 and v2.0 exam topic identifiers, domain weights and transition dates. Cisco lists 2 February 2027 as the last v1.1 test date and 3 February 2027 as the first v2.0 test date. Reviewed question-to-blueprint topic mapping for the 540 CCNA stems. Supplemental questions remain in their educational scoring buckets and do not carry a claimed exact objective match. [Cisco CCNA](https://www.cisco.com/web/go/ccna/) · [v1.1 PDF](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301-CCNA-v1.1.pdf) · [v2.0 PDF](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- Scanned all 950 items for structure, keys, citations, duplicates, option-order bias and numerical candidates. A deterministic Python scan recalculated 35 selected answers with zero remaining mismatches, covering IPv4 masks, boundaries, host and subnet counts, IPv6 expansion and compression, bridge priorities, OSPF costs and binary conversion. Additional regression vectors exercised the existing FLSM, VLSM, IPv6 and grading engines. Review also covered structured IPv4/IPv6 examples and selected IOS, routing, switching, VLAN, ACL, DHCP and NAT items. Full independent answer, distractor and explanation review of all 950 items remains open.
- Checked the HTTP status of all 43 distinct baseline assessment source URLs. Forty-two returned 200 and one obsolete Cisco NAT URL returned 404. A reachable reference can still be too broad to support an individual claim. Some items cite a whole standards catalog or vendor guide and need more specific references.
- Preserved all set and item IDs, item order, points and primary scoring domains. Bumped 20 changed sets to version 2. The diff updates 364 objective-reference records, 33 prompts, 10 explanations, five response format keys, three sets of options and two item citation lists. The existing version/hash snapshots continue to represent saved attempts. Old review records can be shown as archived by the existing version rules. Future attempts use revised content. No stored scores were regraded and no database schema changed.
- Reviewed in-repository provenance declarations, item structure and wording patterns. Used public standards and exam blueprints only. External originality remains unverified because the review did not compare against proprietary exam banks or all published questions.

## Packet Tracer, trademarks and publisher policy

All 55 lab metadata records declare original source and `tested_pass` status. That records prior repository evidence. This audit performed no Packet Tracer execution. Byte comparison against the final production-like build passed for all 112 primary and capstone `.pkt` files, 56 corresponding topology images and one separate preserved historical `.pkt`. No tracked `.pka` assessment packages were found. The historical file is distinct from the newer PTL-0001 starter and completed artifacts.

Original text, topologies and diagrams use CC BY-SA 4.0 under the repository's LICENSE. Code uses MIT and the locally served fonts have SIL OFL notices. Category and keyword review, with deeper inspection of representative defensive labs and security-related assessments, found exercises focused on configuration, access controls, diagnosis and isolated simulation. Security terms alone do not establish a publisher-policy violation. The review found no verified reason to take a defensive lab offline. Every security route remains outside the reviewed placement inventory. Asset-by-asset authorship and redistribution evidence, including the preserved historical download and images, remain owner checks. Cisco product names describe the subject and the site identifies itself as independent. [Repository provenance](./docs/provenance-and-licensing.md) · [Cisco copyright policy](https://www.cisco.com/c/en/us/about/brand-center/copyright-use.html)

Google restricts advertising on low-value or navigational screens and prohibits content facilitating unauthorized access or other dishonest behavior. Guides, worked calculations and exercises add educational content. Utility and personal screens, simulations, trust pages, sensitive material and unreviewed routes do not get a placement. This gate cannot substitute for review of all published material. [Publisher Policies](https://support.google.com/adsense/answer/10502938) · [Publisher Restrictions](https://support.google.com/adsense/answer/10437795)

## Privacy and future consent

The updated notice separates actual Cloudflare HTTPS processing from local calculations and grading. It explains the search query parameter, offline service worker, Cache Storage, IndexedDB, local and session storage, backups, private email and Philippine privacy requests. The owner must confirm applicable logging and mailbox retention in the real services. Future disclosures must reflect the selected vendors and actual data flow at activation.

The existing CMP controller is an in-memory unit-test double. It provides no production consent banner, IAB API or vendor integration. Live ad code remains hard-disabled, with the existing same-origin CSP. Before any future live requests, implement and test a certified CMP and regional controls, present a persistent privacy settings link, and validate age treatment, applicable opt-outs and withdrawal. Suppress requests for protected routes, offline and prerendered documents, ambiguous or denied consent and unresolved age eligibility. Non-personalized ads still need applicable storage and privacy permissions. Keep educational history, query inputs and credentials outside any ad interface. See the [owner checklist](./ADSENSE_OWNER_CHECKLIST.md) for integration and activation gates.

## Production verification

Public HTTPS was tested on 20 content and utility routes, a deliberate missing route, and the crawler and ads files. The homepage, trust pages, tools directory and sampled tools, Practice Center and both CCNA version landings, labs, Network Explorer, search and personal routes returned HTTP 200. The deliberate missing route and `/ads.txt` returned 404. HTTP redirected to the HTTPS origin. The live robots file allowed crawling and named the sitemap. The 262 sitemap URLs matched the public route categories. Sample indexable pages used the expected canonical URL. Search and personal pages emitted noindex and were absent from the sitemap. Sampled responses showed no ownership tags, ad scripts, mock slots or Cloudflare challenge headers.

Chrome rendered the live homepage, Contact, Privacy, IPv4 calculator and a CCNA set at 390 px dark and 1280 px light. All 10 observations showed zero page overflow, page errors and observed advertising/third-party requests. Local About, Contact, Privacy and Terms rendered in the same two combinations with the new identity and contact text. A live user-agent spot check of the homepage, Privacy, robots and sitemap showed HTTP 200 for each of `Mediapartners-Google` and `Google-Display-Ads-Bot`. These requests came from this audit environment. Requests from verified Google infrastructure, geographic variations, Cloudflare dashboard settings and the production deployment SHA were outside the evidence available.

## Automated gate results

| Check | Observed result |
| --- | --- |
| `python tools/validate_repo.py --root .` and Python unittest discovery | Passed with 0 validator errors or notices and 29 unit tests. |
| `npm run validate:practice -- --strict-target` | Passed for all 49 published sets and 950 items. |
| `npm run check` | Passed across 202 Astro and TypeScript files with 0 errors or warnings and one existing Network Explorer compatibility hint. |
| Vitest | Passed all 200 tests in 25 files using two workers. The first run had five timeouts and one shared Astro prerender cache collision while two builds were active. A focused rerun after the final config refinement passed all 24 AdSense and grading tests. |
| Production-like `off` build, distribution checks, SEO audit and AdSense audit | Passed. The build generated 267 HTML pages and indexed 167 in Pagefind. Distribution checks covered 18,170 internal links, 5,775 fragments, 165 lab assets and 43 baseline checksums. The sitemap matched 262 indexable pages with zero orphans. Zero ad slots, verification tags or `ads.txt` files were present. |
| Invalid ad configurations | All 17 fail-closed configuration probes passed, covering unsupported mode, malformed or missing identifiers and seller values, incorrect project/origin, preview branch and other ineligible deployments. |
| `mock`, `verify` and preview output | Passed. Mock emitted exactly one inert slot on the reviewed guide, 267 noindex pages, zero ownership tags and no `ads.txt`. Verify emitted one canonical homepage ownership tag and one matching root `ads.txt`, with zero slots or live script indicators. Preview emitted 267 noindex pages with no sitemap, inventory, or verification output. A local Windows permission retry resolved the initial Pagefind error. The verify mode rejected an empty production branch override, then passed with `main` configured. |
| Whole Playwright suite | First run reached 384 passes, 27 conditional skips and 13 failures. It exposed a real search regression and an offline favicon defect. Other failures were timeouts or start-up delays in the overloaded run. |
| Playwright retest on the repaired canonical build | Passed with 145 tests and 23 conditional skips. Included all 13 previously failing cases, desktop/mobile trust and Practice Center axe scans, searchable content, offline and backup flows, CSP, and all 30 tools. |
| Mode-specific Playwright checks | Mock passed 19 tests with five conditional skips, including the inert slot and protected-route exclusions. Verify passed both viewport network-isolation tests. |
| Final canonical rebuild and heading regression | Build, distribution, SEO and AdSense audits passed again. Four final browser tests passed for the contact links and related-resource headings at desktop and phone widths. |
| Public `seo:smoke` | Passed, including the legacy Cloudflare Pages domain's HTTP 301 redirect to the current canonical path. |
| `git diff --check` | Passed. |

The browser runs used installed Chrome, with desktop and phone-sized viewports. The retest raised the local per-test ceiling and used three workers to accommodate this Windows host. It retained the original assertions. Browser automation and static audits do not measure actual Google crawler behavior or field Core Web Vitals.

Evidence is in the local, ignored `scratch/` directory. See the `adsense-final-*.log`, `adsense-release-*.log` and `adsense-*-browser.log` logs, the `adsense-e2e-retest.log` retest, and the `adsense-live-ui`, `adsense-local-ui` and `adsense-verified-mock` screenshots.

## Owner actions and unresolved risks

1. Verify the historical download and topology provenance with the contributor/source records. Complete the outstanding assessment answer, originality and rights review.
2. Confirm privacy retention and younger-audience applicability. Review and deploy the ad-free changes. Verify the real deployment and Google crawler accessibility.
3. Use the AdSense dashboard to confirm site eligibility, provide the real publisher ID, publish proof and request review. The production domain stays `itnetworking.pages.dev`. The current Public Suffix List includes `pages.dev`.
4. Keep ads off after approval until the certified consent and activation gates pass.

## Official references verified 9 December 2026

- Google [Publisher Policies](https://support.google.com/adsense/answer/10502938), [Publisher Restrictions](https://support.google.com/adsense/answer/10437795), [program policies](https://support.google.com/adsense/answer/48182) and [required privacy content](https://support.google.com/adsense/answer/1348695).
- Google [site ownership proof](https://support.google.com/adsense/answer/7584263), [site management](https://support.google.com/adsense/answer/12170421) and the [Public Suffix List](https://publicsuffix.org/list/public_suffix_list.dat).
- Google [partner data usage](https://policies.google.com/technologies/partner-sites), [advertising privacy](https://policies.google.com/technologies/ads), [privacy policy](https://policies.google.com/privacy), [EU consent policy](https://www.google.com/about/company/user-consent-policy/), [certified CMP requirements](https://support.google.com/adsense/answer/13554116), [U.S. state messages](https://support.google.com/adsense/answer/10961479) and [age treatment](https://support.google.com/adsense/answer/9007197).
- Philippine National Privacy Commission [Data Privacy Act](https://privacy.gov.ph/data-privacy-act-/), [data subject rights](https://privacy.gov.ph/data-subject-rights/), [complaint process](https://privacy.gov.ph/filing-a-complaint/) and [child-oriented transparency](https://privacy.gov.ph/wp-content/uploads/2024/12/Advisory-2024.12.17-Guidelines-on-Child-Oriented-Transparency-w-SGD.pdf).
- Cloudflare [Pages build variables](https://developers.cloudflare.com/pages/configuration/build-configuration/) and [hosting provider privacy policy](https://www.cloudflare.com/privacypolicy/).
