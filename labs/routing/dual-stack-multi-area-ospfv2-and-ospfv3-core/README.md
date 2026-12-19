# PTL-0092: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0092 · **Document:** reviewed · **Simulator:** tested pass

Run multi-area OSPFv2 (`IPv4`) and OSPFv3 (`IPv6`) in parallel across Area `1` and Backbone Area `0` through ABR `R2-ABR`, verifying `O IA` and `OI` inter-area routes alongside dual-stack host pings.

## Learning Objectives
- Configure parallel OSPFv2 (`network ... area`) and OSPFv3 (`ipv6 ospf 1 area`) across `Area 1` and `Area 0`
- Verify `O IA` IPv4 and `OI` IPv6 inter-area prefixes learned on `R3-Area0`
- Repair an ABR Area-ID mismatch on `R2-ABR Gi0/1` blocking Area 0 adjacency across both address families

## Prerequisites

- [PTL-0061 · Multi-Area OSPFv2 Route Propagation and ABR](../multi-area-ospfv2-route-propagation-and-abr/README.md)
- [PTL-0034 · Single-Area OSPFv3 for IPv6](../single-area-ospfv3-for-ipv6/README.md)

## Topology
![Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core Topology](assets/topology.png)

```text
[PC-A Dual-Stack] --- (Area 1) [R1-Area1] --- [R2-ABR] --- (Area 0) [R3-Area0] --- [PC-B Dual-Stack]
 10.10.1.10 / 2001:DB8:1::10                                             10.10.3.10 / 2001:DB8:3::10
```

`R2-ABR` bridges Area 1 (`Gi0/0`) and Backbone Area 0 (`Gi0/1`) in both OSPFv2 and OSPFv3.

## Addressing Table
| Device | Interface | IPv4 Address | IPv6 Address | OSPF Area |
|---|---|---|---|---|
| **PC-A** | `Fa0` | `10.10.1.10/24` (`255.255.255.0`) | `2001:DB8:1::10/64` | Area 1 Host |
| **R1-Area1** | `Gi0/0` | `10.10.1.1/24` (`255.255.255.0`) | `2001:DB8:1::1/64` | Area 1 LAN |
| **R1-Area1** | `Gi0/1` | `10.0.12.1/30` (`255.255.255.252`) | `2001:DB8:12::1/64` | Area 1 Transit |
| **R2-ABR** | `Gi0/0` | `10.0.12.2/30` (`255.255.255.252`) | `2001:DB8:12::2/64` | Area 1 |
| **R2-ABR** | `Gi0/1` | `10.0.23.1/30` (`255.255.255.252`) | `2001:DB8:23::1/64` | Area 0 |
| **R3-Area0** | `Gi0/0` | `10.0.23.2/30` (`255.255.255.252`) | `2001:DB8:23::2/64` | Area 0 Transit |
| **R3-Area0** | `Gi0/1` | `10.10.3.1/24` (`255.255.255.0`) | `2001:DB8:3::1/64` | Area 0 LAN |
| **PC-B** | `Fa0` | `10.10.3.10/24` (`255.255.255.0`) | `2001:DB8:3::10/64` | Area 0 Host |

## Lab Tasks

**Keep two parallel route maps.** For the same physical link, write down its IPv4 process and area, IPv6 process and area, and the two neighbor states. An up interface establishes neither routing relationship. Predict which prefixes each family should learn across the boundary.

1. Observe in `starter.pkt` that `R2-ABR Gi0/1` is misassigned to Area 1 instead of Area 0 in both OSPFv2 and OSPFv3, dropping adjacency with `R3-Area0`.
2. Reassign `R2-ABR Gi0/1` to `area 0` under both `router ospf 1` and `ipv6 ospf 1`.
3. Verify `O IA` IPv4 and `OI` IPv6 routes on `R3-Area0` and confirm dual-stack pings from `PC-A` to `PC-B`.

## Configuration Walkthrough

Align the backbone link in each family separately. Pause after the first repair and observe which neighbor table changed. Use the remote LAN route to test inter-area exchange independently of direct transit reachability.

```ios
R2-ABR(config)# interface GigabitEthernet0/1
R2-ABR(config-if)# ipv6 ospf 1 area 0
R2-ABR(config-if)# exit
R2-ABR(config)# router ospf 1
R2-ABR(config-router)# no network 10.0.23.0 0.0.0.3 area 1
R2-ABR(config-router)# network 10.0.23.0 0.0.0.3 area 0
```

Build two rows for the same transit segment. Record the IPv4 area and the IPv6 interface area at both ends. Repair one family first and check that only its adjacency changes. The two processes can use the same link without sharing area configuration.

## Verification

**Targets for your run**

- `R3-Area0# show ip route ospf` shows `O IA 10.10.1.0`.
- `R3-Area0# show ipv6 route` shows `OI 2001:DB8:1::/64`.
- `PC-A` reaches both `10.10.3.10` and `2001:DB8:3::10` cleanly.

Compare the two inter-area routes learned at R3. Match the remote LAN prefix in each table before testing by address. If only one family works, retain that working result as a control while checking the other family's return route.

## Troubleshooting

If only IPv6 remains broken, inspect link-local addressing and OSPFv3 activation on the transit interface. If both peers form and an end host still fails, check the corresponding LAN advertisement and gateway. Keep the addresses used for each probe in your notes.

## Key Takeaways
- Maintaining aligned router IDs and area boundaries across OSPFv2 and OSPFv3 simplifies dual-stack troubleshooting and traffic symmetry.

## References
- https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/ip-routing/b-ip-routing/m_ip6-route-ospfv3-xe.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Area1.txt](configs/R1-Area1.txt), [R2-ABR.txt](configs/R2-ABR.txt), [R3-Area0.txt](configs/R3-Area0.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0092-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0092-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
