# Routing Mastery

Design, verify, and troubleshoot Layer 3 enterprise routing end-to-end—covering Longest-Prefix Match, dual-stack IPv4/IPv6 static & floating static routes, Inter-VLAN routing, single-area OSPFv2/OSPFv3, multi-site hub-and-spoke architectures, and **HSRP gateway failover** (`~20–24 hours` total).

- **Who This Serves:** Students and engineers moving beyond single-LAN labs into resilient multi-router WAN and campus topologies.

---

## Stage 1: Routing Table Mechanics & Inter-VLAN Gateways

Master how routers build RIB entries (`C`, `L`, `S`, `O`) and select winning paths at forwarding time.

1. **[Routing Fundamentals: LPM and Administrative Distance](../docs/routing-fundamentals-and-lpm.md)**
   *Concept:* Longest-Prefix Match forwarding, AD tie-breaking, and symmetric return paths.
2. **[PTL-0005: Verifying Directly Connected Networks](../labs/ip-addressing/verify-connected-networks/README.md)**
   *Lab:* Distinguish `C` subnet entries from `L` `/32` interface host routes.
3. **[PTL-0010: Router-on-a-Stick Inter-VLAN Routing](../labs/routing/inter-vlan-routing-router-on-a-stick/README.md)**
   *Lab:* 802.1Q router subinterface inter-VLAN routing.
4. **[PTL-0019: Layer 3 Switch SVIs and Routed Ports](../labs/routing/layer-3-switch-svis-and-routed-ports/README.md)**
   *Lab:* Compare multilayer CEF SVI switching against subinterfaces.

---

## Stage 2: Static, Default, Dual-Stack & Floating Failover Routing

Engineer deterministic routing across branches and WAN backup links for both IPv4 and IPv6.

5. **[PTL-0001: Dual-Stack IPv4 and IPv6 Static Routing](../labs/routing/dual-stack-static-routing/README.md)**
   *Lab:* Configure symmetric IPv4 and IPv6 static routes cleanly across transit routers.
6. **[PTL-0027: IPv6 Static and Default Route Troubleshooting](../labs/routing/ipv6-static-and-default-routing-troubleshooting/README.md)**
   *Lab:* Fix link-local next hops missing exit interfaces and broken `::/0` defaults.
7. **[PTL-0028: Floating Static Routes and Administrative Distance](../labs/routing/floating-static-routes-and-administrative-distance/README.md)**
   *Lab:* Inject elevated AD (`5`/`20`) backup routes and observe automatic failover & recovery.
8. **[PTL-0048: Multi-Site Routing with Branch Networks](../labs/routing/multi-site-routing-with-branch-networks/README.md)**
   *Lab:* Route hub-and-spoke enterprise branches with summarized HQ return paths.
9. **[PTL-0054: Dual-Stack IPv4 and IPv6 Branch Network](../labs/routing/dual-stack-ipv4-and-ipv6-branch-network/README.md)**
   *Lab:* Deploy dual-stack enterprise branch routing end-to-end.

*Stage 2 Checkpoint:* Trace forward and reverse `show ip route` / `show ipv6 route` entries cleanly across a 3-router WAN path.

---

## Stage 3: Dynamic Link-State Routing (`OSPFv2` & `OSPFv3`) & First-Hop Redundancy

Eliminate manual route maintenance across multi-router topologies and add automatic gateway redundancy.

10. **[OSPF Deep Dive](../docs/ospf-deep-dive.md)**
    *Concept:* Adjacency requirements, `Down -> Full` states, DR/BDR non-preemption, reference bandwidth math, and passive interfaces.
11. **[PTL-0011: Single-Area OSPFv2](../labs/routing/single-area-ospfv2/README.md)**
    *Lab:* Configure Area 0 wildcard statements and OSPF Router IDs.
12. **[PTL-0029: OSPFv2 DR and BDR Elections](../labs/routing/ospfv2-dr-bdr-elections/README.md)**
    *Lab:* Tune broadcast segment OSPF DR/BDR election priorities.
13. **[PTL-0030: OSPFv2 Passive Interfaces and Neighbor Control](../labs/routing/ospfv2-passive-interfaces-and-neighbor-control/README.md)**
    *Lab:* Suppress unnecessary LAN Hellos cleanly without dropping subnet advertisements.
14. **[PTL-0031: OSPFv2 Adjacency Troubleshooting](../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md)**
    *Lab:* Diagnose timer, area, and network-statement mismatches.
15. **[PTL-0034: Single-Area OSPFv3 for IPv6](../labs/routing/single-area-ospfv3-for-ipv6/README.md)**
    *Lab:* Enable dynamic IPv6 Area 0 routing using interface-level OSPFv3 activation.
16. **[PTL-0032: HSRP First-Hop Gateway Failover](../labs/routing/hsrp-first-hop-gateway-failover/README.md)**
    *Lab:* Protect client default gateways using HSRPv2 virtual IP/MAC failover and preemption.
17. **[PRJ-RETAIL: Multi-Branch Retail GRE & EIGRP Capstone](../projects/multi-branch-retail-gre-eigrp/README.md)**
    *Capstone:* Route multi-store POS subnets across ISP transit using GRE tunnels (`Tunnel0`, `Tunnel1`) and EIGRP AS 100.
18. **[PRJ-DUALSTACK: IPv6 Dual-Stack Enterprise Migration Capstone](../projects/ipv6-dual-stack-enterprise-migration/README.md)**
    *Capstone:* Converge dual-stack OSPFv2 + OSPFv3 Area 0 routing behind an Active/Standby HSRP gateway pair.
