# Network Security and Hardening

Build defense-in-depth across Cisco switches, access edges, routers, wireless SSIDs, and three-legged DMZ perimeters (`~20–24 hours` total). Emphasizes defensive architecture, least-privilege filtering, and hands-on lab verification.

- **Who This Serves:** Security-minded networking students, sysadmins hardening campus gear, and CCNA Security Domain learners.

---

## Stage 1: Security Principles & Device Management Hardening

Lock down administrative access, disable plaintext protocols, and isolate management planes cleanly.

1. **[Security Fundamentals and Defensive Controls](../docs/security-fundamentals.md)**
   *Concept:* CIA triad, AAA governance, layered threats, and ACL least-privilege rules.
2. **[PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md)**
   *Lab:* Generate RSA crypto keys, enable SSHv2, create local admin users, and block Telnet.
3. **[PTL-0053: Secure Management Network Design](../labs/network-security/secure-management-network-design/README.md)**
   *Lab:* Segregate device management into a dedicated VLAN protected by VTY `access-class` filtering.
4. **[PTL-0007: Cisco Switch Security Hardening Best Practices](../labs/network-security/switch-hardening/README.md)**
   *Lab:* Park unused switchports in `shutdown` + blackhole VLAN and harden edge trunk behavior.

---

## Stage 2: Layer 2 Access & Spoofing Defense

Protect the access layer against MAC flooding, VLAN hopping, rogue DHCP servers, and Man-in-the-Middle ARP spoofing.

5. **[PTL-0004: Port Security](../labs/network-security/port-security/README.md)**
   *Lab:* Restrict learned sticky MACs and distinguish `protect`/`restrict`/`shutdown`.
6. **[PTL-0040: Port Security Violation Troubleshooting](../labs/network-security/port-security-violation-troubleshooting/README.md)**
   *Lab:* Recover `err-disabled` switchports safely after MAC violations.
7. **[PTL-0018: DTP and Native VLAN Security](../labs/network-security/dtp-and-native-vlan-security/README.md)**
   *Lab:* Disable DTP negotiation, enforce dedicated Native VLAN 999, and prune trunk VLAN lists.
8. **[PTL-0038: DHCP Snooping and Rogue DHCP Detection](../labs/network-security/dhcp-snooping-and-rogue-dhcp-detection/README.md)**
   *Lab:* Permit DHCP offers strictly on `trusted` uplinks while rate-limiting untrusted client drops.
9. **[PTL-0039: Dynamic ARP Inspection and Spoofing Defense](../labs/network-security/dynamic-arp-inspection-and-spoofing-defense/README.md)**
   *Lab:* Validate ARP headers against the DHCP snooping binding table to drop spoofed ARP replies.

---

## Stage 3: Layer 3 ACL Policies, Wireless Isolation & Three-Legged DMZ Architecture

Filter traffic surgically between corporate LANs, public servers, and guest wireless cells.

10. **[PTL-0013: Standard and Extended IPv4 ACLs](../labs/network-security/standard-and-extended-acls/README.md)**
    *Lab:* Apply standard vs. extended IPv4 ACL syntax and placement rules.
11. **[PTL-0041: IPv4 ACL Troubleshooting with Traffic Matrix](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md)**
    *Lab:* Audit traffic flows and eliminate shadowed ACEs cleanly.
12. **[PTL-0042: Named Extended IPv4 ACL for Server Access](../labs/network-security/named-extended-ipv4-acl-for-server-access/README.md)**
    *Lab:* Enforce Layer 4 port-level least privilege for DNS/HTTP/HTTPS servers.
13. **[PTL-0050: Guest Network Segmentation with ACLs](../labs/network-security/guest-network-segmentation-with-acls/README.md)**
    *Lab:* Isolate wired guest traffic away from internal corporate subnets.
14. **[PTL-0036: Wireless VLAN Separation and Guest Access](../labs/wireless-wan/wireless-vlan-separation-and-guest-access/README.md)**
    *Lab:* Isolate guest Wi-Fi SSIDs from internal LAN subnets.
15. **[PTL-0051: DMZ Services with Edge ACL Policy](../labs/network-security/dmz-services-with-edge-acl-policy/README.md)**
    *Lab:* Engineer a 3-zone perimeter firewall preventing external or compromised DMZ hosts from pivoting inward.
16. **[VPN, GRE, and IPsec Architecture](../docs/vpn-gre-and-ipsec-architecture.md)**
    *Concept:* Cryptographic IPsec ESP tunnels, IKEv1/IKEv2 phases, and NAT-Traversal.
17. **[PRJ-CLINIC: Healthcare Clinic Secure Multi-VLAN Capstone](../projects/healthcare-clinic-secure-network/README.md)**
    *Capstone:* Combine VLAN segmentation, Extended ACL isolation, SSHv2 management hardening, and perimeter NAT/PAT in one healthcare topology.
