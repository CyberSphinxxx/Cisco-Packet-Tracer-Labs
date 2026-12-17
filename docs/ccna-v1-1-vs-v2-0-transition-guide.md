# CCNA 200-301 v1.1 vs. v2.0 Transition Guide (2026–2027)

Cisco announced a major revision to its foundational networking certification: **CCNA 200-301 v1.1** remains active for testing through **February 2, 2027**, and **CCNA 200-301 v2.0** launches on **February 3, 2027**. Because core Ethernet switching, IPv4/IPv6 subnetting, OSPF, and security fundamentals carry over seamlessly, candidates studying across the transition window simply need a clear map of **what stayed consistent**, **what expanded**, and **where to practice on NetWaypoint**.

> [!IMPORTANT]
> **Independent Educational Resource Disclaimer:**  
> NetWaypoint is an independent educational library and is **not affiliated with, sponsored by, or endorsed by Cisco Systems, Inc.** Always verify official exam dates, prerequisites, and exact blueprints directly on the [Cisco Learning Network](https://learningnetwork.cisco.com/).

---

## 1. Key Dates and Domain Weight Changes at a Glance

| Blueprint | Active Exam Window | Domain Structure & Weights |
|---|---|---|
| **CCNA 200-301 v1.1** | Through **February 2, 2027** | 6 Domains: `1.0` Network Fundamentals (`20%`), `2.0` Network Access (`20%`), `3.0` IP Connectivity (`25%`), `4.0` IP Services (`10%`), `5.0` Security Fundamentals (`15%`), `6.0` Automation & Programmability (`10%`). |
| **CCNA 200-301 v2.0** | Starting **February 3, 2027** | 5 Consolidated Domains: `1.0` Network Infrastructure & Connectivity (`25%`), `2.0` Switching & Network Access (`25%`), `3.0` IP Routing (`20%`), `4.0` Network Services & Security (`20%`), `5.0` AI and Network Operations & Management (`10%`). |

---

## 2. What Changed Substantively in v2.0?

1. **AI & Modern Network Operations Promoted to Domain 5 (`10%`):**
   - Replaces legacy Automation-only framing with **Agentic AI / LLM workflows in NetOps**, **prompt hygiene & sensitive data classification**, **human-in-the-loop change verification**, alongside **REST APIs, JSON, YAML, Ansible**, **SNMP**, and **Syslog** monitoring.
   - *Study here:* [AI in Network Operations](ai-in-network-operations.md), [Network Automation, JSON, YAML & Ansible](network-automation-apis-and-ansible.md), and [SNMP, Syslog & NTP Guide](network-management-snmp-syslog-ntp.md).
2. **Deeper Troubleshooting & Operational Verification Across Domains 1–4:**
   - v2.0 puts heavier practical weight on **speed/duplex/media troubleshooting**, **client OS IP/DHCP troubleshooting**, **OSPFv3 for IPv6 alongside OSPFv2**, **HSRP/VRRP first-hop checks**, **SCP/SFTP**, **IPsec VPN concepts**, **DHCP Snooping / DAI / Storm Control / IPv6 RA Guard**, and **Layer 2 edge port attachments (PoE, IP Phone Voice VLANs, Virtual Hosts)**.
3. **Stronger Switching Weight (`20% -> 25%`):**
   - Core VLANs, 802.1Q trunks, LACP EtherChannel, Rapid PVST+, Layer 3 SVIs, and CDP/LLDP neighbor verification carry maximum exam priority.

---

## 3. Domain-by-Domain NetWaypoint Study Map

| v2.0 Domain | Essential NetWaypoint Guides | Essential Packet Tracer Labs & Practice Sets |
|---|---|---|
| **1.0 Infrastructure & Connectivity (`25%`)** | [Physical Layer Media](physical-layer-media.md), [Binary & Subnet Math](binary-subnet-math.md), [IPv6 Types & NDP](ipv6-address-types.md), [TCP/UDP Transport](tcp-handshake.md) | [PTL-0014](../labs/network-fundamentals/default-gateway-troubleshooting/README.md), [PTL-0015](../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md), [PTL-0026](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md), [PTL-0035](../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md) · Practice: `ccna-v2-0-domain-1` |
| **2.0 Switching & Network Access (`25%`)** | [VLANs & 802.1Q Trunks](vlan-and-8021q-trunking.md), [Spanning Tree Protocol](spanning-tree-protocol-guide.md), [Wireless RF & WLC](wireless-rf-and-80211-guide.md) | [PTL-0006](../labs/switching/etherchannel-lacp/README.md), [PTL-0017](../labs/switching/rapid-stp-portfast-bpduguard/README.md), [PTL-0019](../labs/routing/layer-3-switch-svis-and-routed-ports/README.md), [PTL-0049](../labs/switching/campus-distribution-and-access-vlan-design/README.md) · Practice: `ccna-v2-0-domain-2` |
| **3.0 IP Routing (`20%`)** | [Routing & LPM](routing-fundamentals-and-lpm.md), [OSPF Deep Dive](ospf-deep-dive.md) | [PTL-0001](../labs/routing/dual-stack-static-routing/README.md), [PTL-0011](../labs/routing/single-area-ospfv2/README.md), [PTL-0031](../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md), [PTL-0032](../labs/routing/hsrp-first-hop-gateway-failover/README.md), [PTL-0034](../labs/routing/single-area-ospfv3-for-ipv6/README.md) · Practice: `ccna-v2-0-domain-3` |
| **4.0 Network Services & Security (`20%`)** | [NAT/PAT Guide](nat-pat-and-cgnat-guide.md), [VPN, GRE & IPsec](vpn-gre-and-ipsec-architecture.md), [Security Fundamentals](security-fundamentals.md) | [PTL-0012](../labs/network-services/dhcp-server-and-relay/README.md), [PTL-0020](../labs/network-services/ipv4-dynamic-pat-at-the-edge/README.md), [PTL-0038](../labs/network-security/dhcp-snooping-and-rogue-dhcp-detection/README.md), [PTL-0039](../labs/network-security/dynamic-arp-inspection-and-spoofing-defense/README.md), [PTL-0041](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md) · Practice: `ccna-v2-0-domain-4` |
| **5.0 AI & NetOps / Management (`10%`)** | [AI in NetOps](ai-in-network-operations.md), [Automation & Ansible](network-automation-apis-and-ansible.md), [SNMP, Syslog & NTP](network-management-snmp-syslog-ntp.md) | [PTL-0023](../labs/network-services/ntp-and-syslog-network-monitoring/README.md), [PTL-0053](../labs/network-security/secure-management-network-design/README.md) · Practice: `ccna-v2-0-domain-5` |

---

## 4. Should You Take v1.1 Before Feb 2, 2027 or Wait for v2.0?

- **Already 70%+ ready on core labs & mocks?** Target **v1.1** prior to February 2, 2027 using NetWaypoint's [CCNA v1.1 Practice Sets](https://netwaypoint.com/practice/ccna/v1-1/).
- **Testing on or after February 3, 2027 (or starting fresh now)?** Study directly with the [CCNA v2.0 Learning Path](../learning-paths/ccna-200-301-v2.md) and [CCNA v2.0 Practice Assessments](https://netwaypoint.com/practice/ccna/v2-0/)—nearly 85% of your switching, IPv4/IPv6, OSPF, NAT, DHCP, and security lab muscle memory transfers identically across both versions!

---

## 5. Knowledge Check

### Question 1
On what date does Cisco retire testing for **CCNA 200-301 v1.1** and switch examination delivery to **v2.0**?
- A) January 1, 2026
- B) Last day for v1.1 is **February 2, 2027**; v2.0 begins **February 3, 2027**
- C) December 31, 2028
- D) June 1, 2026

**Answer:** B  
**Explanation:** Official Cisco blueprint scheduling runs v1.1 through February 2, 2027 and transitions to v2.0 on February 3, 2027.

### Question 2
Which topic area is newly elevated alongside traditional management/automation inside **CCNA 200-301 v2.0 Domain 5 (`10%`)**?
- A) Token Ring cabling
- B) AI and Network Operations (agentic workflows, data governance, human verification)
- C) Classful RIPv1 class boundaries
- D) Analog dial-up modems

**Answer:** B  
**Explanation:** Domain 5 of CCNA v2.0 (`AI and network operations and management`) integrates AI operational governance, SNMP/Syslog telemetry, and automation workflows.

### Question 3
Which IPv6 routing protocol skill receives expanded operational emphasis alongside OSPFv2 inside **CCNA v2.0 Domain 3 (IP Routing)**?
- A) OSPFv3 for IPv6 (e.g., [PTL-0034](../labs/routing/single-area-ospfv3-for-ipv6/README.md))
- B) AppleTalk RTMP
- C) IPX RIP
- D) Token Ring Source-Route Bridging

**Answer:** A  
**Explanation:** OSPFv3 for IPv6 (`O` routes via `show ipv6 route`) joins OSPFv2 and IPv4/IPv6 static routing in Domain 3.

### Question 4
If a student spends 4 weeks mastering VLANs, Rapid PVST+, LACP, OSPF, NAT, and ACLs today and ultimately sits the exam in March 2027, how much of that core lab study remains valid for v2.0?
- A) Zero—every switching and routing protocol was removed
- B) Roughly 85%+ transfers directly, needing only targeted review of v2.0 additions like AI operations, OSPFv3/VRRP, and IPv6 RA Guard concepts
- C) Only binary conversion remains valid
- D) Packet Tracer is no longer helpful for v2.0

**Answer:** B  
**Explanation:** The vast majority of switching, IP connectivity, services, and Layer 2/3 security labs carry forward directly into v2.0 Domains 1–4.

### Question 5
Why does NetWaypoint keep `ccna-v1.1` and `ccna-v2.0` assessments separately versioned inside the Practice Center?
- A) So candidates preparing before Feb 2, 2027 and candidates preparing on/after Feb 3, 2027 each get accurate domain weights and objective mappings
- B) To double JavaScript bundle sizes intentionally
- C) Because IPv4 subnetting math changed between v1.1 and v2.0
- D) To block offline caching

**Answer:** A  
**Explanation:** Separate blueprint specs (`ccna-v1.1` 6-domain vs `ccna-v2.0` 5-domain) preserve accurate domain readiness breakdowns for whichever exam version you are sitting.

---

## 6. References
- [Cisco CCNA Official Exam Topics Hub](https://learningnetwork.cisco.com/s/ccna-exam-topics)
- [Cisco CCNA 200-301 v2.0 Blueprint PDF](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
