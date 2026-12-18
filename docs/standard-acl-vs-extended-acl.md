# Standard ACL vs. Extended ACL: Placement and Filtering Guide

Cisco IOS IPv4 **Access Control Lists (ACLs)** filter packets top-down against explicit Access Control Entries (ACEs) using inverse wildcard masks (`0` = check bit, `1` = ignore bit) before dropping unmatched packets via the invisible **implicit deny**. Choosing **Standard** vs. **Extended** dictates both what fields can be inspected and where on the topology the ACL belongs.

---

## Standard vs. Extended ACL Comparison

| Dimension | Standard ACL (`1–99`, `1300–1999`, named standard) | Extended ACL (`100–199`, `2000–2699`, named extended) |
| --- | --- | --- |
| **Match Criteria** | **Source IPv4 address only** | Source IP, Destination IP, Protocol (`tcp`, `udp`, `icmp`, `ip`), Ports (`eq 80`, `443`), `established` |
| **Recommended Placement** | **Close to the destination** | **Close to the source** |
| **Why Placement Matters** | Filtering source near user blocks *all* traffic from that source indiscriminately | Drops unauthorized traffic at first gateway before wasting WAN/core bandwidth |
| **Typical Non-Filtering Uses** | Matching internal subnets for **NAT Overload** and **VTY `access-class`** | Selecting encrypted traffic for **IPsec VPN crypto maps** and granular **QoS** |

---

## Verification & Common Pitfalls

- **Always Put Specific Statements Above General Ones:** Placing `permit ip any any` at sequence `10` renders a subsequent `deny` at sequence `20` unreachable dead code.
- **Avoid Forgetting Return Traffic:** Filtering outbound vs inbound interfaces flips source/destination roles cleanly—verify direction (`ip access-group ... in` vs `out`) against packet traversal.
- **Remember IPv6 Implicit Permit:** An IPv6 ACL still ends in `deny ipv6 any any`, plus implicit `permit icmp any any nd-ns / nd-na` (unless explicitly overridden cleanly!). Always explicitly allow Neighbor Discovery before broad `deny ipv6` statements.

Practice in [PTL-0013 Standard & Extended ACLs](../labs/network-security/standard-and-extended-acls/README.md), [PTL-0041 IPv4 ACL Traffic Matrix](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md), and [PTL-0062 IPv6 ACL Policy Matrix](../labs/network-security/ipv6-acl-policy-and-diagnostic-matrix/README.md).
