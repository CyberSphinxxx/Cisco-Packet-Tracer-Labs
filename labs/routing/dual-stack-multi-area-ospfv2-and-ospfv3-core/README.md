# PTL-0092: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0092 · **Document:** reviewed · **Simulator:** tested pass

Run multi-area OSPFv2 (`IPv4`) and OSPFv3 (`IPv6`) in parallel across Area `1` and Backbone Area `0` through ABR `R2-ABR`, verifying `O IA` and `OI` inter-area routes alongside dual-stack host pings.

## Learning Objectives
- Configure parallel OSPFv2 (`network ... area`) and OSPFv3 (`ipv6 ospf 1 area`) across `Area 1` and `Area 0`
- Verify `O IA` IPv4 and `OI` IPv6 inter-area prefixes learned on `R3-Area0`
- Repair an ABR Area-ID mismatch on `R2-ABR Gi0/1` blocking Area 0 adjacency across both address families

## Prerequisites
- Completion of PTL-0061 (Multi-Area OSPFv2) and PTL-0034 (OSPFv3 for IPv6).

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
1. Observe in `starter.pkt` that `R2-ABR Gi0/1` is misassigned to Area 1 instead of Area 0 in both OSPFv2 and OSPFv3, dropping adjacency with `R3-Area0`.
2. Reassign `R2-ABR Gi0/1` to `area 0` under both `router ospf 1` and `ipv6 ospf 1`.
3. Verify `O IA` IPv4 and `OI` IPv6 routes on `R3-Area0` and confirm dual-stack pings from `PC-A` to `PC-B`.

## Configuration Walkthrough
```ios
R2-ABR(config)# interface GigabitEthernet0/1
R2-ABR(config-if)# ipv6 ospf 1 area 0
R2-ABR(config-if)# exit
R2-ABR(config)# router ospf 1
R2-ABR(config-router)# no network 10.0.23.0 0.0.0.3 area 1
R2-ABR(config-router)# network 10.0.23.0 0.0.0.3 area 0
```

## Verification
- `R3-Area0# show ip route ospf` shows `O IA 10.10.1.0`.
- `R3-Area0# show ipv6 route` shows `OI 2001:DB8:1::/64`.
- `PC-A` reaches both `10.10.3.10` and `2001:DB8:3::10` cleanly.

## Troubleshooting
- Every OSPF neighbor pair must match Area ID identically in Hello headers (`Area 0` vs `Area 1` drops Hello exchanges silently).

## Key Takeaways
- Maintaining aligned router IDs and area boundaries across OSPFv2 and OSPFv3 simplifies dual-stack troubleshooting and traffic symmetry.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_ospf/configuration/xe-16/iro-xe-16-book/ip6-route-ospfv3.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Area1.txt](configs/R1-Area1.txt), [R2-ABR.txt](configs/R2-ABR.txt), [R3-Area0.txt](configs/R3-Area0.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0092-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0092-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
