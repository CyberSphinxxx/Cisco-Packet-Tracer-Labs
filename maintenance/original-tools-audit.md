# NetWaypoint audit of the original 51 tools

## Scope

The review covers T01 through T51. It combines numerical tests, worked-example review, browser interaction, automated accessibility checks and a local production-style SEO build. The inventory below identifies one or more checkpoints per tool. Some examples describe what to look for in the source or an existing suite. The two dedicated suites add boundary tests and an edited browser scenario for every original tool.

## Recorded results

| Area | Local result |
| --- | --- |
| Calculation and application suites | 846 Vitest tests and 45 Python tests passed across the repository. |
| Tool interactions | 51 tools exercised on each of four browser profiles, covering 204 scenarios. |
| Search | The exact name of each original tool returned its own page first in site search. |
| Distribution | 49,194 internal link checks and 333 download checks passed. |
| Production SEO | 558 indexable pages, six noindex pages and 558 sitemap URLs. All 51 original tool pages passed the metadata review. |
| Preview and advertising | All 564 preview pages retained noindex. The advertising audit found zero active slots. |

These figures reflect the local checkout during review. They can change as other site work lands.

## Checks by tool

| ID | Tool | Check or correction |
| --- | --- | --- |
| T01 | IPv4 subnet calculator | 192.168.1.130/30 resolves to 192.168.1.128/30. Conflicting masks fail validation. All 33 IPv4 prefix lengths have exact counts. |
| T02 | IPv4 address converter | 0.0.0.255 produces three zero octets and eight one bits. |
| T03 | Binary to dotted decimal | 00001010 in the first position converts to decimal 10. Leading zeros preserve the octet boundary. |
| T04 | FLSM calculator | Eight equal children of 192.168.1.0/24 end with 192.168.1.224/27. Large plans use paginated results. |
| T05 | VLSM calculator | Check allocation order, capacity, point-to-point /31s and updated names in the output. |
| T06 | Subnet & wildcard mask | A /22 yields wildcard 0.0.3.255. The converter checks contiguous masks. |
| T07 | IP route summarization | Adjacent halves of a /24 merge. The single covering prefix can include gaps and is displayed separately from the exact union. |
| T08 | IP range to CIDR | 128 deterministic intervals check alignment, maximality, inclusive endpoints and absence of gaps or duplicate addresses. |
| T09 | IP address classifier | Use the most specific IANA range, including 192.0.0.9/32, 3fff::/20 and 5f00::/16. Classification cannot establish actual reachability. |
| T10 | Subnet overlap checker | Move a contained network outside its parent and confirm that adjacent /25s remain disjoint. |
| T11 | IPv6 CIDR calculator | All 129 prefix lengths use exact integer counts. The /128 loopback case contains one address. |
| T12 | IPv6 address converter | Equal-length zero runs use the leftmost one. The normalized example is 2001:db8::1:0:0:2. |
| T13 | IPv6 subnet calculator | The fourth /50 under 2001:db8::/48 starts with 2001:db8:0:c000::. Check pagination at /0 to /128. |
| T14 | IPv6 modified EUI-64 | 00:11:22:33:44:55 yields interface ID 0211:22ff:fe33:4455, including the inverted U/L bit. |
| T15 | Cisco ACL generator | Rename a policy and verify the generated extended ACL. Test unsupported port/protocol combinations. |
| T16 | VLAN configuration generator | Change a VLAN name and check the resulting command. Reject reserved VLANs and malformed list segments. |
| T17 | DHCP configuration generator | Verify pool name, exclusion bounds and gateway availability. The /24 example excluding .1 through .10 leaves 244 leases. |
| T18 | Static route generator | Confirm the selected administrative distance in the route. IOS distance 255 prevents installation. |
| T19 | OSPF cost calculator | Check minimum cost 1, integer truncation and maximum 65,535 per hop. Sum after per-hop bounds. |
| T20 | STP root bridge calculator | Base priority 24,576 plus VLAN 17 gives 24,593. Reject invalid bridge MAC addresses. |
| T21 | Router-on-a-stick generator | Verify parent and subinterface names. Keep switch trunk instructions separate from router interface commands. |
| T22 | Password generator | Verify a single requested result and the length range 8–128. Count strings satisfying character group requirements by inclusion-exclusion. |
| T23 | MAC address converter | Convert 02-12-34-56-78-90 to 0212.3456.7890 and check individual/group and local bits. |
| T24 | Binary, decimal & hex converter | Decimal 165 becomes 10100101. Integer tests cover 256-bit limits and padding. |
| T25 | Bandwidth & transfer time | Two decimal GB at 100 Mbps takes 160 seconds at full efficiency. Check seconds-to-minutes carry, very small intervals and arithmetic overflow. |
| T26 | TCP/UDP port reference | Filter 443 by transport. The local reference distinguishes TCP HTTPS from UDP QUIC. |
| T27 | IPv4 subnetting practice | Reveal a worked solution, then check the scoring and hint workflow. Validate student answer syntax. |
| T28 | VLSM practice | Reveal a canonical allocation and check alignment and containment. Alternative valid placements depend on the canonical-order option. |
| T29 | Binary conversion practice | Check answer conversion, binary grouping and the explanation shown on reveal. |
| T30 | IP addressing planner | Edit a row and inspect the result. Accept link-local IPv6 gateways on the interface and reject unrelated global addresses. Show row issues separately from conflict pairs. |
| T31 | OSPFv2 / OSPFv3 generator | Change the process ID. Check area values and repeated interface assignments. |
| T32 | NAT / PAT generator | Check interface overload syntax. Pool boundaries require a contiguous mask and addresses in the same usable subnet. |
| T33 | ACL packet evaluator | An explicit deny-all stops at rule 1. Reject incomplete and unsupported syntax instead of evaluating a broader rule. |
| T34 | Routing table LPM simulator | A destination outside the specific entries matches the default. Check longest prefix before administrative distance and metric. |
| T35 | EtherChannel mismatch checker | Change the group number. Compare expanded VLAN sets so 10-12 and 12,10,11 agree. |
| T36 | HSRP / VRRP generator | HSRPv2 group 42 gives 0000.0c9f.f02a. VRRP group 42 gives 0000.5e00.012a. Check tracking, non-owner priorities and whether the peer can preempt. |
| T37 | MTU & TCP MSS calculator | Independently pack 128 ESP combinations. Check the largest fitting packet and the next byte, with and without PPPoE and NAT traversal. |
| T38 | Packet header bit explorer | Verify a 64-byte minimum untagged Ethernet frame including FCS. Check the field bits against IPv4, IPv6, TCP and UDP header lengths. |
| T39 | Wi-Fi channel planner | Check overlapping 2.4 GHz channels, shared bonded 5 GHz blocks, DFS membership and invalid 6 GHz primaries. |
| T40 | JSON / YAML inspector | Round-trip quoted numbers, hashes, IPv6 addresses, empty collections and nested values. Reject aliases, duplicate YAML keys and unsafe integers. |
| T41 | Syslog, NTP & SNMPv3 generator | An NTP authentication key is associated with the server. Check the inclusive syslog severity threshold. |
| T42 | IPv6 ACL generator | Verify the named IPv6 traffic filter under its interface. Reject blank endpoints and ports on incompatible protocols. |
| T43 | IOS sanitizer & diff tool | Check redaction in both input configurations and diffs. Limit each document to 25,000 characters and 2,000 lines. Review free text and unfamiliar commands manually. |
| T44 | Switch hardening & SSHv2 generator | Verify the hostname, management network, gateway and VLAN preparation. Reject intersecting access and unused port ranges. |
| T45 | Wildcard & ACL practice | Submit a wrong wildcard, check the score once and move to a fresh question. |
| T46 | IPv6 & EUI-64 practice | Grade canonical compression when requested. Check a wrong answer and restore scoring on a new prompt. |
| T47 | Route lookup & AD practice | Select a route, check the score and clear disabled choices on a new table. The explanation reflects longest-prefix selection. |
| T48 | Cisco IOS CLI command practice | Check an incorrect command once. Revealing the answer disables scoring for that question. |
| T49 | STP topology simulator | For equal cost and upstream bridge ID, compare sending port before local port. Gi0/2 precedes Gi0/10 in either link order. Reject duplicate endpoints, invalid VLANs and disconnected graphs. |
| T50 | Cisco IOS config fault linter | Run a local sample and verify no share control exposes configuration text. The faulty example has four errors and five warnings. A mask-shaped ACL wildcard merits review. |
| T51 | Visual subnet tree splitter | Split 10.88.0.0/25 into two /26s at .0 and .64. Join them and verify a single parent again. |

## Model boundaries and reference material

- Address classification uses longest-prefix matching against an embedded selection of the [IANA IPv4 special registry](https://www.iana.org/assignments/iana-ipv4-special-registry/) and [IANA IPv6 special registry](https://www.iana.org/assignments/iana-ipv6-special-registry/). The data is a snapshot. Consult IANA for new assignments. [RFC 5952](https://www.rfc-editor.org/rfc/rfc5952.html) establishes preferred IPv6 text representation.
- STP models one connected VLAN with symmetric costs and equal port priorities. It approximates port IDs using numeric interface order. Real hardware port IDs, configured priorities, convergence timers and failures need separate verification. See [Cisco spanning tree documentation](https://www.cisco.com/c/en/us/td/docs/iosxr/cisco8000/l2vpn/78x/b-l2vpn-cg-cisco8000-78x/m-multiple-spanning-tree-protocol.pdf).
- Compare gateway elections with [Cisco HSRP guidance](https://www.cisco.com/c/en/us/support/docs/ip/hot-standby-router-protocol-hsrp/13780-6.html) and [RFC 9568](https://www.rfc-editor.org/rfc/rfc9568.html). The pair generator uses two non-owner VRRP routers. It describes election and tracking outcomes for its supplied inputs. Timers, startup sequence and vendor differences can affect a live network.
- Underlay MTU means an IP packet budget. VLAN tags add Ethernet bytes separately. In the modeled IPv4 ESP tunnel the fixed outer bytes are 20 for IPv4, 8 for ESP, 16 for the IV and 16 for authentication. The encrypted data includes two trailer bytes and is padded to 16-byte blocks. For 1500 bytes with GRE, the inner MTU is `16 × floor((1500 − 60) / 16) − 2 − 24 = 1414`. IPv4 MSS is 1374. With 12 bytes of timestamp options, data capacity is 1362. See [ESP](https://www.rfc-editor.org/rfc/rfc4303.html), [AES-CBC for IPsec](https://www.rfc-editor.org/rfc/rfc3602.html) and [TCP MSS and options](https://www.rfc-editor.org/rfc/rfc6691.html).
- Wi-Fi overlap uses nominal spectral intervals. On 2.4 GHz the 40 MHz input is the center channel. The other bonded plans take a primary channel. Local regulatory permissions, hardware limits and measured interference require separate review. See [Cisco wireless design guidance](https://www.cisco.com/c/en/us/td/docs/wireless/controller/technotes/8-6/b_Cisco_Wireless_LAN_Controller_Configuration_Best_Practices.html).
- Review generated commands against the target software and topology. The IOS linter and sanitizer match known patterns and cannot certify a full configuration. No device or Packet Tracer execution is claimed. Use synthetic examples in browser tests.
- The structured data tool accepts a JSON-compatible subset of [YAML 1.2](https://yaml.org/spec/1.2.2/). The parser loads only for T40. The input limit is 32,000 characters. Use unique keys and quote identifiers where preserving digits matters.

## Search and page quality

All 51 pages had distinct titles, descriptions and FAQ content in the local production build. Each had one production canonical URL, a matching Open Graph URL, a 1200 × 630 preview image, educational WebApplication metadata, a static worked example, references, related tools, a topic link pointing back to the tool and one sitemap entry. All 75 individual tool URLs appeared in the production sitemap. Local previews retained noindex. The audit found no orphan pages, SEO errors or warnings.

Visible questions help readers interpret the output. No invented review scores or promises of rich results are part of this work. See [Google Search guidance on software apps](https://developers.google.com/search/docs/appearance/structured-data/software-app) and the [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide). A local build cannot measure future crawling, rankings or traffic.

## Repeating the checks

Run the repository validation commands in [AGENTS.md](../AGENTS.md). The targeted checks below run from `site/` with Chromium and WebKit installed for Playwright.

```sh
npm test -- tests/unit/tools
npm run build
npm run verify:dist
npm run seo:audit -- --mode local
npm run adsense:audit -- --mode off
npx playwright test --config=playwright.original.config.ts
npx playwright test tests/e2e/tools.spec.ts tests/e2e/search.spec.ts
```

The dedicated browser suite uses desktop Chromium, a touch-enabled Pixel 7 profile, desktop WebKit and a touch-enabled 320 pixel iPhone profile. It covers light and dark modes across those profiles, editing or acting on a result, viewport fit, browser errors, rendered lessons and automated axe checks. The exact-name search check uses the shared static index once. Physical devices, screen reader sessions and exhaustive input permutations remain outside this automated coverage.

For the production SEO check, use an isolated Astro output directory, set `PTL_SITE_URL=https://netwaypoint.com`, `PTL_REQUIRE_PRODUCTION_SEO=true` and `PTL_AD_MODE=off` for that process, write its CSP headers and run `node scripts/seo-audit.mjs --mode production --origin https://netwaypoint.com --dist <directory>`. No deployment or search-engine submission is needed.
