# Google AdSense application readiness

The [independent audit](./ADSENSE_FINAL_AUDIT_REPORT.md) supersedes the earlier readiness assessment. It reviews `main` at `95ae93a516f2418282f981523771e250d50719ad` and records the local changes and deployed observations separately. Use the [owner checklist](./ADSENSE_OWNER_CHECKLIST.md) before requesting site review.

## Advertising modes

| Mode | Build behavior |
| --- | --- |
| `off` (default) | Ad-free. Zero ad slots, ad network scripts, ownership tags or `ads.txt`. |
| `mock` | Inert previews in local, noindex builds without a configured site origin or Cloudflare deployment settings. Only current reviews in the [policy inventory](./AI_AGENT_GUIDE/state/ADSENSE_POLICY_INVENTORY.json) qualify. |
| `verify` | Ownership proof on the indexable canonical homepage and optional root `ads.txt`. Requires the main branch of the itnetworking Cloudflare Pages project and a syntactically valid owner-supplied publisher ID. |
| Any other value | Build configuration error. |

The implementation uses the existing Astro config, `AdSlot` component, verification tag and header writer. The test-only consent controller runs in memory. Live ads require a separate activation review and implementation.

## Reviewing a new placement

1. Review the exact route's rendered content, assets, learning value, provenance and interaction states against Google Publisher Policies and Restrictions. Check that the slot appears after the substantive educational content, away from downloads, controls and protected material.
2. Add an explicit completed review for the canonical pathname, route kind and placement ID in the inventory. List the source files whose contents were reviewed and record each SHA-256 hash of the UTF-8 text after normalizing CRLF to LF. Include decisions about rights, safety and quality in the review notes.
3. Run the placement unit tests, create a local `mock` build, run the AdSense audit and inspect the actual placement on desktop and mobile. Retest any pages or sources the slot shares. An absent record, mismatched placement, unavailable file or changed source removes eligibility until a new review.
4. Preserve the policy exclusions. Active exams, personal results and history, credential tools, simulations, search, errors, trust pages and security material are excluded. Changing a shared template or the intended placement also requires owner review, even if a content file's hash stays the same.

The allowlist is a placement decision. Site-wide publisher-policy review must also cover pages that will stay ad-free. [Google Publisher Policies](https://support.google.com/adsense/answer/10502938) · [Google Publisher Restrictions](https://support.google.com/adsense/answer/10437795)
