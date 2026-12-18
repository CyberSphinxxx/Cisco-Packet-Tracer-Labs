# OSPF vs. EIGRP vs. Static Routing: Protocol Comparison and Design Guide

Choosing between **static routing**, **OSPF**, and **EIGRP** is one of the highest-impact design decisions in enterprise networks and Packet Tracer topologies. Each mechanism solves path selection differently with distinct trade-offs in failover speed, CPU/memory overhead, multi-vendor compatibility, and operational simplicity.

---

## Side-by-Side Architecture Comparison

| Dimension | Static Routing | OSPFv2 / OSPFv3 | EIGRP (IPv4 / IPv6) |
| --- | --- | --- | --- |
| **Algorithm Type** | Manual admin entry | Link-State (Dijkstra SPF) | Advanced Distance Vector (DUAL) |
| **Standardization** | Universal (RFC 1812) | Open IETF (RFC 2328 / 5340) | Informational RFC 7868 (Cisco-originated) |
| **Default AD** | `1` (configurable for floating backup) | `110` | `90` (internal) / `170` (external) |
| **Metric Basis** | None (single configured hop) | Cumulative Interface Cost (`ref_bw / bw`) | Bandwidth + Cumulative Delay (composite) |
| **Convergence** | Manual or SLA/track failover | Fast (`SPF` + sub-second LSA flooding) | Very fast via precomputed Feasible Successors |
| **Equal-Cost LB** | Yes | Yes | Yes (plus Unequal-Cost via `variance`) |
| **Topology Scale** | Small stub / edge defaults | Multi-area hierarchical core (`Area 0`) | Flexible enterprise & hub-and-spoke branches |

---

## When to Pick Each Routing Option

1. **Choose Static & Floating Static Routing** for stub branch networks with a single uplink (`0.0.0.0/0`), out-of-band management planes, or deterministic failover pairs where dynamic neighbor overhead adds zero benefit. Practice in [PTL-0001 Dual-Stack Static Routing](../labs/routing/dual-stack-static-routing/README.md) and [PTL-0028 Floating Static Routes & AD](../labs/routing/floating-static-routes-and-administrative-distance/README.md).
2. **Choose OSPF** for multi-vendor cores, predictable Area 0 hierarchy, and dual-stack OSPFv3 environments. Practice in [PTL-0011 Single-Area OSPFv2](../labs/routing/single-area-ospfv2/README.md) and [PTL-0061 Multi-Area OSPFv2](../labs/routing/multi-area-ospfv2-route-propagation-and-abr/README.md).
3. **Choose EIGRP** on Cisco-uniform branch topologies that benefit from per-interface manual summarization (`ip summary-address eigrp`), Feasible Successor hitless failover, and unequal-cost load sharing. Practice in [PTL-0070 EIGRPv4 & Summarization](../labs/routing/eigrp-for-ipv4-configuration-and-summarization/README.md) and [PTL-0073 Route Redistribution](../labs/routing/route-redistribution-static-ospf-eigrp/README.md).

---

## Cisco IOS Configuration Comparison

```ios
! 1. Floating Static Backup
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 5

! 2. Single-Area OSPFv2 with 10 Gbps Reference Bandwidth
router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 10000
 passive-interface default
 no passive-interface GigabitEthernet0/1
 network 10.0.0.0 0.0.255.255 area 0

! 3. EIGRP AS 100 with Manual Summarization
router eigrp 100
 eigrp router-id 1.1.1.1
 no auto-summary
 passive-interface GigabitEthernet0/0
 network 10.0.0.0 0.0.255.255
```

See also: [Routing Fundamentals and LPM](./routing-fundamentals-and-lpm.md) and [OSPF Deep Dive](./ospf-deep-dive.md).
