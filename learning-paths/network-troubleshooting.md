# Network Troubleshooting Academy

Move past random guesswork and train structured, evidence-based fault isolation—starting from beginner gateway/DNS tickets and progressing through broken trunks, inverted STP roots, failed LACP bundles, stalled OSPF adjacencies, NAT errors, and a 4-domain enterprise branch outage (`~22–26 hours` total).

- **Who This Serves:** NOC analysts, support engineers, CCNA/CCST candidates, and anyone wanting mastery over real failure modes.

---

## Stage 1: Methodology & End-Host Foundations (`Beginner`)

Establish a repeatable diagnostic checklist and master Layer 1–3 client connectivity failures.

1. **[Troubleshooting Quick Checklist](../docs/troubleshooting.md)** and **[Structured Network Troubleshooting Method](../docs/network-troubleshooting-method.md)**
   *Framework:* Learn the 6-step process and Divide-and-Conquer gateway isolation workflow.
2. **[ICMP Ping, Traceroute, and TTL Explained](../docs/icmp-diagnostics.md)**
   *Tooling:* Interpret `!`, `.`, `U`, extended ping sources, and TTL routing loops.
3. **[PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md)**
   *Lab:* Fix missing gateways and wrong subnet masks stranding hosts locally.
4. **[PTL-0037: DNS Resolution Failure Troubleshooting](../labs/network-services/dns-resolution-failure-troubleshooting/README.md)**
   *Lab:* Separate healthy IP routing from broken client resolvers, disabled DNS daemons, and missing `A`/`CNAME` records.
5. **[PTL-0047: VLSM Address Plan Fault Investigation](../labs/ip-addressing/vlsm-address-plan-fault-investigation/README.md)**
   *Lab:* Detect broadcast IPs accidentally assigned to servers and mismatched transit subnet masks.

*Stage 1 Checkpoint:* Resolve a host connectivity fault cleanly using only `ipconfig`, `ping <gateway>`, `tracert`, and `nslookup`.

---

## Stage 2: Layer 2 Switching & Redundancy Faults (`Intermediate`)

Isolate silent VLAN blackholes, suboptimal STP blocked ports, EtherChannel suspensions, and Port Security shutdowns.

6. **[PTL-0044: VLAN Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md)**
   *Lab:* Repair pruned trunk allowed lists with `add` and align Native VLAN mismatches.
7. **[PTL-0045: Spanning Tree Root and Blocked-Port Investigation](../labs/switching/spanning-tree-root-and-blocked-port-investigation/README.md)**
   *Lab:* Cure root bridge inversion and restore blocked core trunks with deterministic bridge priorities.
8. **[PTL-0046: LACP EtherChannel Member Mismatch Diagnosis](../labs/switching/lacp-etherchannel-member-mismatch-diagnosis/README.md)**
   *Lab:* Fix suspended port-channel members caused by mode, trunk, or native VLAN mismatches.
9. **[PTL-0040: Port Security Violation Troubleshooting](../labs/network-security/port-security-violation-troubleshooting/README.md)**
   *Lab:* Clear stale sticky MACs and bounce `err-disabled` access ports securely without lowering security policy.

---

## Stage 3: Layer 3 Routing, Services & Multi-Domain Outages (`Intermediate -> Advanced`)

Debug broken NAT edges, multi-VLAN DHCP relays, stalled OSPF neighbors, shadowed ACLs, and layered cross-domain incidents.

10. **[PTL-0027: IPv6 Static and Default Route Troubleshooting](../labs/routing/ipv6-static-and-default-routing-troubleshooting/README.md)**
    *Lab:* Trace `ipv6 unicast-routing`, link-local next-hop exit interfaces, and asymmetric return paths.
11. **[PTL-0031: OSPFv2 Neighbor Adjacency Troubleshooting](../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md)**
    *Lab:* Fix mismatched Hello/Dead timers, Area IDs, missing `network` statements, and accidental passive transit ports.
12. **[PTL-0052: DHCP Helper-Address Multi-Subnet Troubleshooting](../labs/network-services/dhcp-relay-troubleshooting-across-vlans/README.md)**
    *Lab:* Repair misdirected `ip helper-address` entries and mismatched pool scopes across subinterfaces.
13. **[PTL-0043: NAT and PAT Troubleshooting Challenge](../labs/network-services/nat-and-pat-troubleshooting-challenge/README.md)**
    *Lab:* Correct inverted `ip nat inside`/`outside` roles and faulty translation ACL wildcards.
14. **[PTL-0041: IPv4 ACL Troubleshooting with Traffic Matrix](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md)**
    *Lab:* Fix shadowed rules, bad directional placement (`in` vs `out`), and wrong wildcard masks.
15. **[PTL-0055: Integrated Branch Network Troubleshooting Challenge](../labs/routing/integrated-branch-network-troubleshooting-challenge/README.md)**
    *Capstone Challenge:* Resolve four simultaneous layered faults spanning trunks, DHCP relay, static return routing, and security ACLs.
