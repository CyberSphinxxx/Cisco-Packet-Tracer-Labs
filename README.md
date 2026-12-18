<picture>
  <source media="(prefers-color-scheme: dark)" srcset="site/public/brand/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="site/public/brand/logo-light.svg" />
  <img alt="NetWaypoint" src="site/public/brand/logo-light.svg" height="44" />
</picture>

# NetWaypoint

**Your path to networking mastery.** Live platform: <https://netwaypoint.com> *(formerly `itnetworking`)*

[![Validate Repository](https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs/actions/workflows/validate.yml/badge.svg)](https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs/actions/workflows/validate.yml)
[![Live Site](https://img.shields.io/badge/Live_Site-netwaypoint.com-16a34a)](https://netwaypoint.com)
[![Content: CC BY-SA 4.0](https://img.shields.io/badge/Content-CC_BY--SA_4.0-lightgrey.svg)](LICENSE)
[![Code: MIT](https://img.shields.io/badge/Code-MIT-blue.svg)](LICENSE)

An open, free platform for learning computer networking through simulator-verified Cisco Packet Tracer labs, 30 interactive browser tools, a 950-item Practice Center, animated packet visualizations, structured learning paths, and technical reference guides — built for Bachelor of Science in Information Technology (BSIT) students, CCNA candidates, and independent networking learners.

[Platform Overview](#platform-at-a-glance) · [Learning Paths](#curated-learning-paths) · [Lab Library](#packet-tracer-lab-library-ptl-0001ptl-0101) · [Browser Tools](#interactive-networking-tools-t01t30) · [Practice Center](#networking-practice-center) · [Network Explorer](#network-explorer) · [Docs & References](#reference-library-topic-hubs--cheat-sheets) · [Architecture & Dev](#architecture--local-development) · [Contributing](#contributing--validation)

---

## Platform at a Glance

| Pillar | What It Includes | Web Route | Repository Source |
|---|---|---|---|
| **Packet Tracer Labs** | **101 labs** (`PTL-0001`–`PTL-0101`), starter/completed `.pkt` files, topology PNGs, device configs, and simulator logs | [netwaypoint.com/labs/](https://netwaypoint.com/labs/) | [`labs/`](labs/) & [`verification/simulator/`](verification/simulator/) |
| **Capstone Projects** | **10 integrated capstone projects** spanning SOHO, USTP IT222, school/hotel LACP, clinic ACL/NAT, branch GRE/EIGRP, dual-stack OSPFv2/v3, and campus HSRPv2 | [netwaypoint.com/projects/](https://netwaypoint.com/projects/) | [`projects/`](projects/) |
| **Learning Paths** | **3 curated sequences** for zero-experience beginners, BSIT degree tracks, and CCNA study | [netwaypoint.com/learning-paths/](https://netwaypoint.com/learning-paths/) | [`learning-paths/`](learning-paths/) |
| **Browser Tools** | **30 client-side tools** (`T01`–`T30`) for IPv4/IPv6 subnetting, Cisco IOS generation, drills, and IP planning | [netwaypoint.com/tools/](https://netwaypoint.com/tools/) | [`site/src/lib/tools/`](site/src/lib/tools/) |
| **Practice Center** | **49 assessment sets / 950 items** across CCNA mocks, course exams, topic drills, skills, and troubleshooting | [netwaypoint.com/practice/](https://netwaypoint.com/practice/) | [`site/src/content/practice/sets/`](site/src/content/practice/sets/) |
| **Network Explorer** | **18 guided packet conversations**, 13 component roles, and 8 logical network scenes | [netwaypoint.com/network-explorer/](https://netwaypoint.com/network-explorer/) | [`site/src/lib/network-explorer.ts`](site/src/lib/network-explorer.ts) |
| **Reference Library** | **17 reference guides**, **12 topic hubs**, and **12 printable cheat sheets** | [netwaypoint.com/docs/](https://netwaypoint.com/docs/) | [`docs/`](docs/) & [`site/src/lib/seo/`](site/src/lib/seo/) |

**Core design commitments:**
- **Privacy-first:** No user accounts, no tracking cookies, no publisher analytics, and no live ads. Browser preferences and Practice Center progress stay locally on your device (`localStorage`, `IndexedDB`, and optional scoped offline cache).
- **100% client-side tools & grading:** Calculators, IOS generators, Pagefind full-text search, and Practice Center scoring run directly in your browser.
- **Accessible by default:** Light and dark themes tested with `axe-core`, keyboard navigation, `prefers-reduced-motion` support, and full written transcripts for animated lessons.
- **Simulator-verified honesty:** All 101 published labs and 10 capstones carry authentic Packet Tracer verification logs; new contributions without simulator traces remain marked `not_tested`.

---

## Curated Learning Paths

Choose a structured sequence tailored to your background and goals (listed in curriculum order):

1. **[Beginner Networking Path](learning-paths/networking-beginner.md)** — [View on web](https://netwaypoint.com/learning-paths/networking-beginner/)
   *For newcomers with zero prior CLI experience.* Progresses step-by-step from workspace setup and cable selection to basic IOS commands, IP interface addressing, subnetting, ARP, VLANs, and default gateway concepts.
2. **[BSIT Networking Degree Track](learning-paths/bsit-networking.md)** — [View on web](https://netwaypoint.com/learning-paths/bsit-networking/)
   *Aligned with university undergraduate networking curricula.* Spans Term 1 (LAN switching, 802.1Q trunks, port security, switch hardening, EtherChannel) and Term 2 (router interfaces, Router-on-a-Stick, static routing, OSPF dynamic routing, DHCP relay, ACLs, and capstone design).
3. **[CCNA-Aligned Topical Study Path](learning-paths/ccna-aligned.md)** — [View on web](https://netwaypoint.com/learning-paths/ccna-aligned/)
   *Organized around certification domains.* Covers Network Fundamentals, Network Access, IP Connectivity, IP Services, and Security Fundamentals.

---

## Packet Tracer Lab Library (`PTL-0001`–`PTL-0101`)

Every lab follows a strict **11-section standard** (*Learning Objectives, Prerequisites, Topology, Addressing Table, Lab Tasks, Configuration Walkthrough, Verification, Troubleshooting, Key Takeaways, References,* and *Files and Validation Status*) and ships with:
- Starter and completed `.pkt` Packet Tracer binaries (`assets/starter.pkt`, `assets/completed.pkt`)
- Topology diagram (`assets/topology.png`)
- Clean-text Cisco IOS device configurations (`configs/*.txt`)
- Dedicated verification checklist (`verification.md`) and authentic Packet Tracer console logs (`verification/simulator/PTL-XXXX-SIMULATOR-RESULTS.md`)

**Library status:** **101 of 101 labs** (`14` Beginner · `62` Intermediate · `25` Advanced) are `documentation: reviewed` and `simulator: tested_pass`.

| Category | Labs | Core Topics Covered | Browse Catalog |
|---|---:|---|---|
| **Network Fundamentals** (`network-fundamentals`) | 5 | IOS CLI navigation & initial config, default gateways, MAC learning & ARP, CDP neighbor discovery & topology audit, Packet Tracer workspace simulation | [`docs/lab-index.md`](docs/lab-index.md#1-network-fundamentals-network-fundamentals) |
| **IP Addressing** (`ip-addressing`) | 5 | Router IPv4/IPv6 interfaces, connected/local routes, IPv4 subnetting & VLSM design/fault investigation, IPv6 SLAAC & Neighbor Discovery | [`docs/lab-index.md`](docs/lab-index.md#2-ip-addressing-ip-addressing) |
| **Switching** (`switching`) | 11 | VLAN segmentation & trunk troubleshooting, RSTP/PortFast/BPDU Guard, PVST+ load balancing, VTP, LACP & L3 EtherChannel, campus VLAN design | [`docs/lab-index.md`](docs/lab-index.md#3-switching-switching) |
| **Routing** (`routing`) | 24 | Dual-stack/floating/GRE static routes, Router-on-a-Stick, Layer 3 SVIs, single/multi-area OSPFv2 & OSPFv3, EIGRP, BGP, HSRP tracking, redistribution | [`docs/lab-index.md`](docs/lab-index.md#4-routing-routing) |
| **Network Services** (`network-services`) | 17 | DHCPv4 server/relay/exhaustion, stateful & stateless DHCPv6, dynamic/static NAT & PAT, DNS/HTTP/MX/FTP services, NTP, Syslog, TFTP | [`docs/lab-index.md`](docs/lab-index.md#5-network-services-network-services) |
| **Network Security** (`network-security`) | 19 | SSHv2 management, port security, switch hardening, STP guards, ACLs (IPv4/IPv6/time/DMZ), DHCP snooping, DAI, IPSec site-to-site, ASA, Zone-Based Firewall | [`docs/lab-index.md`](docs/lab-index.md#6-network-security-network-security) |
| **Wireless & WAN** (`wireless-wan`) | 8 | WPA2-PSK & 802.1X RADIUS wireless, multi-AP channel planning/roaming, WLC-PT & CAPWAP, SOHO wireless router NAT, smart IoT VLANs, GRE tunnels | [`docs/lab-index.md`](docs/lab-index.md#7-wireless-and-wan-technologies-wireless-wan) |
| **Troubleshooting** (`troubleshooting`) | 12 | Extended ping/traceroute, duplex/link diagnostics, EIGRP & IPv6 NDP debugging, helpdesk Tickets 101–108 across L2 trunks, OSPF, NAT, DHCP, and security | [`docs/lab-index.md`](docs/lab-index.md#8-troubleshooting-troubleshooting) |

For the full 101-lab table and CCNA/BSIT curriculum mapping, see **[docs/lab-index.md](docs/lab-index.md)**, **[docs/coverage-matrix.md](docs/coverage-matrix.md)**, or **[netwaypoint.com/labs/](https://netwaypoint.com/labs/)**.

<details>
<summary>Highlighted Foundational Entry-Point Labs (PTL-0001 through PTL-0013)</summary>

- **Network Fundamentals:** [PTL-0008: Cisco IOS Navigation and Initial Device Configuration](labs/network-fundamentals/ios-navigation-and-initial-config/README.md) (`beginner`)
- **IP Addressing:** [PTL-0002: Configuring Cisco Router Interfaces](labs/ip-addressing/router-interface-configuration/README.md) (`beginner`) · [PTL-0005: Verifying Directly Connected Networks](labs/ip-addressing/verify-connected-networks/README.md) (`beginner`)
- **Switching:** [PTL-0009: VLAN Segmentation and Access Port Configuration](labs/switching/vlan-segmentation-and-access-ports/README.md) (`beginner`) · [PTL-0006: Configuring Layer 2 EtherChannel with LACP](labs/switching/etherchannel-lacp/README.md) (`intermediate`)
- **Routing:** [PTL-0001: Dual-Stack IPv4 and IPv6 Static Routing](labs/routing/dual-stack-static-routing/README.md) (`intermediate`) · [PTL-0010: Router-on-a-Stick Inter-VLAN Routing](labs/routing/inter-vlan-routing-router-on-a-stick/README.md) (`intermediate`) · [PTL-0011: Single-Area OSPFv2 Configuration and Verification](labs/routing/single-area-ospfv2/README.md) (`intermediate`)
- **Network Services:** [PTL-0012: Configuring Cisco IOS DHCPv4 Server and Relay Agent](labs/network-services/dhcp-server-and-relay/README.md) (`intermediate`)
- **Network Security:** [PTL-0003: Securing Switch Management with SSH](labs/network-security/secure-switch-ssh/README.md) (`intermediate`) · [PTL-0004: Implementing Switchport Port Security](labs/network-security/port-security/README.md) (`intermediate`) · [PTL-0007: Cisco Switch Security Hardening Best Practices](labs/network-security/switch-hardening/README.md) (`intermediate`) · [PTL-0013: Configuring Standard and Extended IPv4 Access Control Lists](labs/network-security/standard-and-extended-acls/README.md) (`intermediate`)

</details>

### Capstone Integration Projects

- **[Small Office Multi-VLAN Network Design](projects/small-office-network/README.md)** — [View on web](https://netwaypoint.com/projects/small-office-network/)
  Integrates VLANs, 802.1Q trunking, Router-on-a-Stick, OSPFv2, DHCP relay, SSHv2 switch management, port security, and perimeter ACLs into a unified multi-device branch topology with starter/completed `.pkt` files and configs.
- **[USTP IT222 Networking 1 Small Enterprise Network](projects/networking-1-small-network/README.md)** — [View on web](https://netwaypoint.com/projects/networking-1-small-network/)
  Synthesizes three segmented VLANs (Admin, Faculty, Student), native VLAN `99` trunking, IOS DHCP pools, DNS/HTTP portal access, and extended ACL policy isolation.
- **[Secure Home & Small Office Network](projects/secure-home-small-office-network/README.md)** — [View on web](https://netwaypoint.com/projects/secure-home-small-office-network/)
  Combines a `DLC100` SOHO router, bridged WPA2-PSK AES `AP-Home`, static WAN routing, outbound PAT, NAS TCP `:8080 -> :80` port forwarding, and cloud DNS resolution.
- **[School Computer Lab Multi-VLAN Network](projects/school-computer-lab-network/README.md)** — [View on web](https://netwaypoint.com/projects/school-computer-lab-network/)
  Engineers redundant LACP EtherChannel uplinks (`Po1(SU)`), Catalyst 3560 SVI routing, relayed DHCPv4 scopes, and exam portal access.
- **[Business HQ-to-Branch Routed WAN & NAT](projects/business-hq-branch-network/README.md)** — [View on web](https://netwaypoint.com/projects/business-hq-branch-network/)
  Connects HQ and branch LANs across an ISP core using a GRE `Tunnel0` OSPFv2 overlay paired with local PAT egress.
- **[Enterprise Campus & WAN Core Network](projects/enterprise-campus-wan-capstone/README.md)** — [View on web](https://netwaypoint.com/projects/enterprise-campus-wan-capstone/)
  Integrates dual-distribution HSRPv2 failover, tracked WAN uplinks, OSPFv2 Area 0 default-route injection, edge BPDU Guard, and perimeter PAT overload.
- **[Healthcare Clinic Secure Multi-VLAN Network](projects/healthcare-clinic-secure-network/README.md)** — [View on web](https://netwaypoint.com/projects/healthcare-clinic-secure-network/)
  Segments Clinical, Admin, Guest, and Medical IoT VLANs using Router-on-a-Stick subinterfaces, DHCPv4 pools, Extended ACL isolation, SSHv2 hardening, and NAT/PAT internet egress.
- **[Multi-Branch Retail GRE Tunnel & EIGRP Network](projects/multi-branch-retail-gre-eigrp/README.md)** — [View on web](https://netwaypoint.com/projects/multi-branch-retail-gre-eigrp/)
  Connects HQ and two store branches across an ISP core using dual GRE tunnels (`Tunnel0`, `Tunnel1`), EIGRP AS `100`, branch DHCPv4 POS pools, and centralized Syslog/NTP services.
- **[IPv6 Dual-Stack Enterprise Migration (HSRP & OSPFv2/v3)](projects/ipv6-dual-stack-enterprise-migration/README.md)** — [View on web](https://netwaypoint.com/projects/ipv6-dual-stack-enterprise-migration/)
  Deploys parallel IPv4/IPv6 Area 0 OSPFv2 and OSPFv3 routing, HSRP Group 10 gateway failover, and IPv6 SLAAC with Stateless DHCPv6 (`other-config-flag`).
- **[Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network](projects/hospitality-hotel-wifi-vlan-network/README.md)** — [View on web](https://netwaypoint.com/projects/hospitality-hotel-wifi-vlan-network/)
  Combines a Catalyst 3560 multilayer core (`ip routing`), LACP EtherChannel (`Po1(SU)`), non-overlapping floor AP channels (`1` & `11`), relayed DHCP scopes, Guest ACL isolation, and PAT overload.

---

## Interactive Networking Tools (`T01`–`T30`)

Available at **[netwaypoint.com/tools/](https://netwaypoint.com/tools/)**, all **30 browser-based tools** run locally with zero server calls, RFC/Cisco source references, and direct links to related labs:

| Category | Count | Included Tools |
|---|---:|---|
| **IPv4 & Subnetting** | 10 | IPv4 Subnet Calculator (`/31` & `/32` aware), IPv4 Address Converter, Binary to Dotted Decimal, FLSM Calculator, VLSM Calculator, Subnet & Wildcard Mask, IP Route Summarization, IP Range to CIDR, IANA IP Address Classifier, Subnet Overlap Checker |
| **IPv6** | 4 | IPv6 CIDR Calculator (`BigInt` 128-bit exact counts), IPv6 Address Converter (RFC 5952), IPv6 Subnet Calculator, IPv6 Modified EUI-64 Generator |
| **Cisco Configuration** | 7 | Cisco ACL Generator, VLAN Configuration Generator, DHCP Configuration Generator, Static Route Generator, OSPF Cost Calculator, STP Root Bridge Calculator, Router-on-a-Stick Generator |
| **Utilities** | 5 | Web Crypto CSPRNG Password Generator, MAC Address Converter, Binary/Decimal/Hex Converter (`BigInt` up to 256-bit), Bandwidth & Transfer Time Calculator, Searchable TCP/UDP Port Reference |
| **Interactive Drills** | 3 | IPv4 Subnetting Practice, VLSM Design Practice, Binary Conversion Practice (with hints, worked solutions, and optional timer) |
| **Addressing Planner** | 1 | Multi-subnet IP Addressing Planner with VLAN/gateway conflict detection and OWASP CSV-safe / versioned JSON export |

---

## Networking Practice Center

Available at **[netwaypoint.com/practice/](https://netwaypoint.com/practice/)**, the Practice Center ships **49 original assessment sets (950 scored items)** authored from public standards (RFCs, IANA registries, IEEE specs, Cisco documentation):

| Track | Sets | Items | Focus |
|---|---:|---:|---|
| **CCNA 200-301** | 15 | 540 | Full-length v1.1 & v2.0 mock exams plus weighted domain assessments |
| **Course Practice** | 6 | 150 | ITN, SRWE, and ENSA course-aligned module checks |
| **Topic Drills** | 12 | 180 | Focused drills on subnetting, IPv6, VLANs, STP, OSPF, DHCP, NAT, ACLs, and security |
| **Skills Assessments** | 8 | 40 | Structured scenario-based configuration and CLI verification checks |
| **Troubleshooting** | 8 | 40 | Multi-step fault isolation cases from L1 to L7 |

All grading runs in the browser. Attempt history and preferences are stored locally (`localStorage` + `IndexedDB`), support portable JSON backup export/import, and offer an optional scoped offline Service Worker under `/practice/`.

---

## Network Explorer

Available at **[netwaypoint.com/network-explorer/](https://netwaypoint.com/network-explorer/)**, the interactive Network Explorer provides **18 guided packet conversations**, **13 component roles**, and **8 logical network scenes** covering DNS/HTTP, HTTPS/TLS, DHCP & relay, ARP/ping, IPv6 Neighbor Discovery, Wi-Fi, guest isolation, VLAN routing, NAT/PAT, SSH, NTP, syslog, TFTP, and DMZ policy.

- Inspect protocol layers and step-by-step packet trails, check understanding with inline prompts, or link directly to a lesson via `?scenario=<id>`.
- Includes full keyboard stepping (`Space` / arrow keys), `prefers-reduced-motion` static routes, and server-rendered written transcripts that work with JavaScript disabled.

---

## Reference Library, Topic Hubs & Cheat Sheets

All **17 canonical reference guides** under `docs/` are published directly at **[netwaypoint.com/docs/](https://netwaypoint.com/docs/)**, complemented by **12 Topic Hubs** ([netwaypoint.com/topics/](https://netwaypoint.com/topics/)) and **12 Printable Cheat Sheets** ([netwaypoint.com/references/](https://netwaypoint.com/references/)).

<details>
<summary>Complete Catalog of All 17 Canonical Guides in docs/</summary>

| Group | Guide | Purpose |
|---|---|---|
| **Setup & Workflow** | [Getting Started](docs/getting-started.md) | Packet Tracer UI, cabling rules, simulation vs realtime mode |
| | [Software Installation](docs/installation.md) | Official Packet Tracer download & NetAcad access |
| | [Cisco IOS Cheatsheet](docs/cisco-ios-cheatsheet.md) | IOS command modes, shortcuts, and core syntax |
| | [Troubleshooting Guide](docs/troubleshooting.md) | Layered OSI diagnostic workflow & common fixes |
| **Networking Foundations** | [Networking Today](docs/networking-today.md) | Devices, topologies, SOHO vs enterprise architectures |
| | [OSI and TCP/IP Models](docs/osi-tcpip-models.md) | Protocol stacks, layer responsibilities, and comparison |
| | [Physical Layer Media](docs/physical-layer-media.md) | Copper UTP, fiber optics, connectors, and wireless media |
| | [Number Systems](docs/number-systems.md) | Binary, decimal, and hexadecimal conversions |
| | [Encapsulation & PDUs](docs/encapsulation-and-pdus.md) | Segment, packet, frame, and bit encapsulation flow |
| | [Ethernet Frames](docs/ethernet-frames.md) | IEEE 802.3 header fields, 802.1Q tags, and FCS |
| | [MAC & ARP Forwarding](docs/mac-arp-forwarding.md) | MAC learning, flooding, ARP request/reply, and CAM tables |
| | [IPv4 Address Anatomy](docs/ipv4-address-anatomy.md) | Network/host bits, private ranges, and default gateway decisions |
| | [Binary & Subnet Math](docs/binary-subnet-math.md) | Bitwise ANDing, CIDR prefixes, and subnet mask calculation |
| **Index & Governance** | [Master Lab Index](docs/lab-index.md) | Searchable index of all 101 labs (`PTL-0001`–`PTL-0101`) |
| | [Coverage Matrix](docs/coverage-matrix.md) | CCNA/BSIT topic mapping & release validation status |
| | [Migration Map](docs/migration-map.md) | Legacy folder mapping to the modern canonical layout |
| | [Provenance & Licensing](docs/provenance-and-licensing.md) | Content classification, IP boundaries, and QA policy |

</details>

---

## Architecture & Local Development

The website under [`site/`](site/README.md) is a static **Astro + TypeScript** build that ingests canonical Markdown, metadata, `.pkt` binaries, topology PNGs, and config files directly from the repository root — never duplicating lab prose or binaries into `site/`.

```mermaid
flowchart LR
  C["Canonical Root Content (labs, projects, learning-paths, docs)"] --> B["Astro + TypeScript Build (site/)"]
  S["Interactive Modules (tools, practice sets, explorer, hubs)"] --> B
  B --> D["Static Output (site/dist + Pagefind + _headers)"]
  D --> P["Cloudflare Pages (netwaypoint.com)"]
  V["Internal Folders (verification/simulator, maintenance)"] -. "Excluded from dist/" .-> B
```

### Repository Layout

```text
├── labs/<category>/<slug>/   # 101 canonical labs (README.md, metadata.json, configs/, assets/, verification.md)
├── projects/                 # 6 verified capstone integration projects
├── learning-paths/           # 15 curated multi-lab learning sequences
├── docs/                     # Public networking guides & catalog indexes
├── verification/simulator/   # 106 Packet Tracer verification logs (101 labs + 5 batch capstones, excluded from dist/)
├── site/                     # Astro + TypeScript website, 30 browser tools, Practice Center, Network Explorer
├── tools/                    # Python static schema/link validator, repo auditor, and hygiene scanner
├── tests/                    # Python unittest suite for validators and release hygiene
├── templates/                # Authoring templates (lab-README.md, simulator-evidence.md)
└── maintenance/              # Internal deployment, release, SEO, and AdSense ops docs (excluded from dist/)
```

### Run Locally

**Requirements:** Node.js `>= 22.12.0` (see [`site/.nvmrc`](site/.nvmrc)) and Python `3.12+` (standard library only).

```bash
# Install site dependencies and start the Astro dev server (http://localhost:4321)
cd site
npm ci
npm run dev

# Or test the full production build + Pagefind search locally
npm run build
npm run preview
```

For full website engineering documentation — including environment variables, design tokens, Practice Center storage contracts, Network Explorer internals, and Cloudflare Pages deployment — see **[site/README.md](site/README.md)**.

---

## Quality, Simulator Verification & Provenance

- **`documentation: reviewed`**: Syntax, topologies, and diagnostic steps are verified against official Cisco IOS documentation and IETF/IEEE standards.
- **`simulator: tested_pass`**: All 101 active labs (`PTL-0001`–`PTL-0101`) and 6 capstones carry authentic Packet Tracer verification logs and distinct starter/completed `.pkt` binaries.
- **`simulator: not_tested`**: Newly contributed labs without documented simulator execution traces must be marked `not_tested`.
- **Zero Fabrication Guarantee**: We never fabricate `.pkt` binaries, CLI outputs, or pass claims. Simulator verification requires documented execution traces following [`templates/simulator-evidence.md`](templates/simulator-evidence.md).
- **100% Original Content**: All labs, guides, and Practice Center items are original, clean-room educational works. Proprietary Cisco NetAcad `.pka` packages, exam dumps, and copied textbook prose are strictly prohibited. See [`docs/provenance-and-licensing.md`](docs/provenance-and-licensing.md).

---

## Contributing & Validation

Contributions of original labs, technical fixes, Practice Center items, and documentation improvements are welcome:
- Read [CONTRIBUTING.md](CONTRIBUTING.md) for the 11-section lab standard, Practice Center schema rules, and PR checklist.
- Follow our [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and report security or copyright concerns via [SECURITY.md](SECURITY.md).
- Review [CHANGELOG.md](CHANGELOG.md) and [maintenance/README.md](maintenance/README.md) for release history and maintainer workflows.

Run all repository and website validation gates before opening a pull request:

```bash
# From repository root:
python tools/validate_repo.py --root .
python -m unittest discover -s tests -p "test_*.py" -v
python tools/audit_repo.py --root .
python tools/scan_public_release_hygiene.py --root .

# From site/:
npm run validate:practice -- --strict-target
npm run check
npm test
npm run build
npm run verify:dist
npm run seo:audit -- --mode local
npm run adsense:audit -- --mode off
```

---

## Licensing & Trademarks

| Material | License | Notes |
|---|---|---|
| **Educational Content** (`labs/`, `projects/`, `learning-paths/`, `docs/`, topologies, Practice Center items) | **CC BY-SA 4.0** | Creative Commons Attribution-ShareAlike 4.0 International — see [`LICENSE`](LICENSE) |
| **Code & Website** (`site/`, `tools/`, `tests/`, `.github/`) | **MIT License** | Applies strictly to software, build scripts, and validators — see [`LICENSE`](LICENSE) |
| **Self-Hosted Fonts** (`Instrument Sans`, `DM Mono`) | **SIL OFL 1.1** | License texts bundled under `site/src/fonts/` |

**Trademarks:** Cisco, Cisco IOS, Cisco Packet Tracer, Cisco Networking Academy, and CCNA are trademarks or registered trademarks of Cisco Systems, Inc. This project is an independent educational initiative and is not affiliated with, sponsored by, or endorsed by Cisco Systems, Inc.
