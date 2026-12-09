# AdSense owner checklist

For `https://itnetworking.pages.dev` · [Independent audit](./ADSENSE_FINAL_AUDIT_REPORT.md)

## Before requesting review

- [ ] Review the local patch and the open content and provenance findings. Confirm the rights to publish the preserved historical `PTL-0001` reference and its supporting records. Review the audience and the privacy policy against the actual Cloudflare settings and mailbox retention.
- [ ] Deploy the reviewed source in `off` mode with `PTL_SITE_URL=https://itnetworking.pages.dev` and `PTL_REQUIRE_PRODUCTION_SEO=true`. Verify the maintainer, mailto links, public GitHub Issues, and revised Privacy Policy on the live pages.
- [ ] Check live HTTPS, canonical URLs, sitemap and robots directives. Confirm that Cloudflare Access, WAF or bot settings allow the verified Google crawlers. Browser user-agent tests cannot establish Google crawler access. [AdSense crawler help](https://support.google.com/adsense/answer/99376)
- [ ] In the owner's AdSense account, add `itnetworking.pages.dev` and follow the ownership prompts. Platform subdomains listed on the Public Suffix List may qualify. Dashboard acceptance is Google's decision. [AdSense Sites rules](https://support.google.com/adsense/answer/12170421)

## Ownership proof and submission

- [ ] Copy the actual publisher ID from AdSense. In the itnetworking Cloudflare Pages **Production** environment, set `PTL_AD_MODE=verify` and `PTL_ADSENSE_CLIENT` to that ID. Keep previews off. The gate checks the canonical HTTPS origin and root path, `main`, and Cloudflare's `CF_PAGES` and `CF_PAGES_URL` values.
- [ ] If using `ads.txt`, set `PTL_ADSENSE_ADS_TXT=true` to generate the record or set `PTL_ADSENSE_ADS_TXT_LINE` to the exact matching single seller record provided by Google. Verify the public root file returns plain text, the homepage carries the correct ownership tag, and neither output initializes ads. [Connect your site](https://support.google.com/adsense/answer/7584263)
- [ ] Request review in AdSense after the live acceptance checks pass. Allow time for Google to assess the site and resolve any dashboard findings. Keep Auto ads disabled.

## After approval, before any ad requests

- [ ] Select and configure a Google-certified CMP through Privacy & messaging or a certified vendor. Verify EU consent and IAB TCF handling for the EEA, UK and Switzerland, U.S. state privacy choices and applicable GPP and Global Privacy Control handling. Record the vendor list, disclosures, retention, regional defaults and proof of consent. [Certified CMP requirements](https://support.google.com/adsense/answer/13554116) · [U.S. state messages](https://support.google.com/adsense/answer/10961479) · [Google EU user consent policy](https://www.google.com/about/company/user-consent-policy/)
- [ ] Assess child-directed and teen eligibility, age uncertainty, and Google’s current Tag for Age Treatment (TFAT) support for the selected integration. Suppress requests where age or permission cannot safely be determined. Review the privacy notice with the selected vendors, purposes, and usable opt-out and withdrawal controls. [Google age treatment](https://support.google.com/adsense/answer/9007197) · [NPC child-oriented transparency](https://privacy.gov.ph/wp-content/uploads/2024/12/Advisory-2024.12.17-Guidelines-on-Child-Oriented-Transparency-w-SGD.pdf)
- [ ] Review a separate activation patch. Gate scripts and requests by route, consent, age and browser state. Test rejection, grant, withdrawal and regional opt-outs, unavailable CMP, offline use, prerender, back/forward navigation, and request suppression on protected routes. Non-personalized ads may still use local storage and require permission. Keep learning data and search or tool inputs outside the ad integration. Review the minimum CSP changes against real, documented endpoints.
- [ ] Confirm clear labeling, suitable placement, no request or layout regressions, and a quick rollback to `off` before deciding whether to activate.
