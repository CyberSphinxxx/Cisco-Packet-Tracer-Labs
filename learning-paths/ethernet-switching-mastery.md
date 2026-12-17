# Ethernet Switching Mastery

Master modern campus Layer 2 and distribution switching from hardware MAC table learning through 802.1Q trunk security, Rapid PVST+ loop prevention, IEEE 802.3ad LACP bundling, multilayer SVI routing, and switch-edge protections (`~18–22 hours` total).

- **Who This Serves:** Network technicians, CCNA candidates, and infrastructure builders designing campus access/distribution fabrics.

---

## Stage 1: Hardware Forwarding, VLANs & 802.1Q Trunks

Understand how switches build CAM tables, separate broadcast domains, and transport multiple tagged VLANs safely.

1. **[Ethernet Frame Anatomy and FCS](../docs/ethernet-frames.md)** and **[MAC Addressing, ARP, and Switch Forwarding](../docs/mac-arp-forwarding.md)**
   *Concepts:* 802.3 frames, OUI/MAC addresses, unknown unicast flooding, and CAM aging.
2. **[PTL-0016: MAC Address Learning and ARP Operation](../labs/network-fundamentals/mac-learning-and-arp/README.md)**
   *Lab:* Inspect live switch CAM tables and host ARP caches.
3. **[VLANs and IEEE 802.1Q Trunking Guide](../docs/vlan-and-8021q-trunking.md)**
   *Concept:* 4-byte 802.1Q tag anatomy, Native VLAN behavior, and ROAS vs. SVIs.
4. **[PTL-0009: VLAN Segmentation and Access Port Configuration](../labs/switching/vlan-segmentation-and-access-ports/README.md)**
   *Lab:* Isolate access ports into named VLANs.
5. **[PTL-0018: DTP and Native VLAN Security](../labs/network-security/dtp-and-native-vlan-security/README.md)**
   *Lab:* Lock trunks down with `switchport nonegotiate` and Native VLAN 999.
6. **[PTL-0044: VLAN Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md)**
   *Lab:* Restore dropped VLANs with `switchport trunk allowed vlan add` fixes.

*Stage 1 Checkpoint:* Inspect `show interfaces trunk` across two Catalyst switches and identify Native VLAN, encapsulation (`802.1q`), and permitted VLANs on sight.

---

## Stage 2: Loop Prevention (`Rapid PVST+`) & Link Aggregation (`LACP`)

Scale switch fabrics with redundant uplinks while preventing broadcast storms and diagnosing suspended port bundles.

7. **[Spanning Tree Protocol (STP & RSTP) Guide](../docs/spanning-tree-protocol-guide.md)**
   *Concept:* Extended System ID math, path cost selection, RSTP port states (`Discarding`/`Learning`/`Forwarding`), and BPDU Guard.
8. **[PTL-0017: Rapid Spanning Tree Protocol, PortFast, and BPDU Guard](../labs/switching/rapid-stp-portfast-bpduguard/README.md)**
   *Lab:* Deploy Rapid PVST+, set deterministic roots, and trip BPDU Guard on rogue edge switches.
9. **[PTL-0045: Spanning Tree Root and Blocked-Port Investigation](../labs/switching/spanning-tree-root-and-blocked-port-investigation/README.md)**
   *Lab:* Cure suboptimal root placement (`4096`/`8192`) so core trunks carry traffic cleanly.
10. **[PTL-0006: Configuring Layer 2 EtherChannel with LACP](../labs/switching/etherchannel-lacp/README.md)**
    *Lab:* Bundle links using `active`/`passive` LACP negotiation.
11. **[PTL-0046: LACP Member Mismatch Diagnosis](../labs/switching/lacp-etherchannel-member-mismatch-diagnosis/README.md)**
    *Lab:* Fix mismatched member speed, duplex, and VLAN trunk parameters.

---

## Stage 3: Multilayer Switching & Switch-Edge Security

Move inter-VLAN traffic onto hardware Catalyst 3560 distribution SVIs and harden access ports against spoofing.

12. **[PTL-0019: Layer 3 Switch SVIs and Routed Ports](../labs/routing/layer-3-switch-svis-and-routed-ports/README.md)**
    *Lab:* Enable `ip routing`, configure `interface Vlan`, and pair `no switchport` routed uplinks.
13. **[PTL-0049: Campus Distribution and Access VLAN Design](../labs/switching/campus-distribution-and-access-vlan-design/README.md)**
    *Lab:* Combine distribution SVIs, trunks, and redundant access switches cleanly.
14. **[PTL-0038: DHCP Snooping](../labs/network-security/dhcp-snooping-and-rogue-dhcp-detection/README.md)**
    *Lab:* Permit DHCP offers strictly on trusted uplinks and drop rogue servers.
15. **[PTL-0039: Dynamic ARP Inspection](../labs/network-security/dynamic-arp-inspection-and-spoofing-defense/README.md)**
    *Lab:* Protect access VLANs against ARP cache poisoning using binding checks.
