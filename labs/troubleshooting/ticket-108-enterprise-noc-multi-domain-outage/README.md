# PTL-0101: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage

> **Category:** troubleshooting · **Difficulty:** advanced · **Lab ID:** PTL-0101 · **Document:** reviewed · **Simulator:** tested pass

Triage and restore full external partner connectivity (`Ticket 108`) across four protocol layers: a pruned trunk missing `VLAN 10` on `SW-HQ Gi0/1`, `passive-interface Gi0/1` dropping `R1-HQ <-> R2-Edge` OSPF adjacency, and missing `ip nat outside` breaking PAT egress on `R2-Edge`.

## Learning Objectives
- Restore `VLAN 10` (`switchport trunk allowed vlan 10,99`) on `SW-HQ Gi0/1`
- Remove `passive-interface Gi0/1` on `R1-HQ` to re-establish OSPF `FULL` adjacency and `O*E2` default route
- Re-apply `ip nat outside` on `R2-Edge Gi0/1` and verify `nslookup partner.netwaypoint.org`

## Prerequisites
- Completion of PTL-0094 through PTL-0100 (Tickets 101–107).

## Topology
![Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage Topology](assets/topology.png)

```text
[PC-HQ 10.80.10.10] --- [SW-HQ (Trunk)] --- [R1-HQ] --- 10.80.12.0/30 --- [R2-Edge (PAT)] --- 203.0.113.0/30 --- [R3-ISP] --- [Partner-DNS 198.51.100.80]
```

Full end-to-end reachability requires L2 VLAN `10` trunking, OSPF Area `0` + `O*E2` default propagation, PAT overload (`203.0.113.2`), and external DNS resolution.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Domain |
|---|---|---|---|---|
| **PC-HQ** | `Fa0` | `10.80.10.10` | `255.255.255.0` | DNS `198.51.100.80` |
| **R1-HQ** | `Gi0/0.10` | `10.80.10.1` | `255.255.255.0` | HQ Gateway |
| **R1-HQ** | `Gi0/1` | `10.80.12.1` | `255.255.255.252` | OSPF Core |
| **R2-Edge** | `Gi0/0` | `10.80.12.2` | `255.255.255.252` | `ip nat inside` |
| **R2-Edge** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` |
| **R3-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP WAN |
| **R3-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Partner LAN |
| **Partner-DNS** | `Fa0` | `198.51.100.80` | `255.255.255.0` | Public DNS |

## Lab Tasks
1. Isolate faults layer-by-layer from `PC-HQ` outward: gateway `10.80.10.1`, OSPF neighbor `1.1.1.1 <-> 2.2.2.2`, NAT translations, and DNS resolution.
2. Allow `VLAN 10,99` on `SW-HQ Gi0/1`, remove `passive-interface Gi0/1` on `R1-HQ`, and enable `ip nat outside` on `R2-Edge Gi0/1`.
3. Verify `PC-HQ` pings `198.51.100.80` and resolves `partner.netwaypoint.org`.

## Configuration Walkthrough
```ios
SW-HQ(config)# interface GigabitEthernet0/1
SW-HQ(config-if)# switchport trunk allowed vlan 10,99

R1-HQ(config)# router ospf 1
R1-HQ(config-router)# no passive-interface GigabitEthernet0/1

R2-Edge(config)# interface GigabitEthernet0/1
R2-Edge(config-if)# ip nat outside
```

## Verification
- `R2-Edge# show ip nat translations` maps `10.80.10.10 -> 203.0.113.2`.
- `PC-HQ> nslookup partner.netwaypoint.org` resolves `198.51.100.80` cleanly.

## Troubleshooting
- In multi-domain NOC incidents, verifying one layer at a time (L2 access/trunk -> IGP -> NAT/ACL -> DNS) prevents overlooking secondary edge faults hidden behind an upstream trunk outage.

## Key Takeaways
- Bottom-up isolation turns compound enterprise outages into independent, rapidly solvable tickets.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/13699-29.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-HQ.txt](configs/R1-HQ.txt), [R2-Edge.txt](configs/R2-Edge.txt), [R3-ISP.txt](configs/R3-ISP.txt), [SW-HQ.txt](configs/SW-HQ.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0101-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0101-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
