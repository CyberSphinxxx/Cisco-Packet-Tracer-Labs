# PTL-0073: Route Redistribution Between Static, OSPF, and EIGRP

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0073 · **Document:** reviewed · **Simulator:** tested pass

Configure two-way redistribution across OSPFv2 Area 0, EIGRP AS 100, and static routes on an Autonomous System Boundary Router (`R2-ASBR`) using OSPF `subnets` and explicit EIGRP 5-tuple seed metrics.

## Learning Objectives
- Redistribute EIGRP AS 100 and static routes into OSPFv2 using the `subnets` keyword (`O E2`)
- Redistribute OSPFv2 and static routes into EIGRP AS 100 with an explicit 5-tuple `metric` (`D EX`)
- Diagnose missing external routes caused by omitted seed metrics during redistribution

## Prerequisites

- [PTL-0011 · Single-Area OSPFv2 Configuration and Verification](../single-area-ospfv2/README.md)
- [PTL-0070 · EIGRP for IPv4 Configuration and Summarization](../eigrp-for-ipv4-configuration-and-summarization/README.md)

## Topology
![Route Redistribution Between Static, OSPF, and EIGRP Topology](assets/topology.png)

```text
[PC-OSPF] 10.10.1.10/24 --- [R1-OSPF] --(OSPF Area 0)-- [R2-ASBR] --(EIGRP AS 100)-- [R3-EIGRP] --- [PC-EIGRP] 192.168.30.10/24
                                                        (Static: 172.31.1.0/24 Null0)
```

`R2-ASBR` bridges OSPF Area 0 (`10.0.12.0/30`), EIGRP AS 100 (`10.0.23.0/30`), and a local static blackhole route (`172.31.1.0/24`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Domain |
|---|---|---|---|---|
| **PC-OSPF** | `Fa0` | `10.10.1.10` | `255.255.255.0` | OSPF LAN |
| **R1-OSPF** | `Gi0/0` | `10.10.1.1` | `255.255.255.0` | OSPF Area 0 |
| **R1-OSPF** | `Gi0/1` | `10.0.12.1` | `255.255.255.252` | OSPF Transit |
| **R2-ASBR** | `Gi0/0` | `10.0.12.2` | `255.255.255.252` | OSPF ASBR |
| **R2-ASBR** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | EIGRP AS 100 |
| **R3-EIGRP** | `Gi0/0` | `10.0.23.2` | `255.255.255.252` | EIGRP Transit |
| **R3-EIGRP** | `Gi0/1` | `192.168.30.1` | `255.255.255.0` | EIGRP LAN |
| **PC-EIGRP** | `Fa0` | `192.168.30.10` | `255.255.255.0` | EIGRP Host |

## Lab Tasks

**Follow a prefix across protocol boundaries.** Choose one LAN from each routing domain and the static destination. For each, note how R2 learned the prefix and how the opposite edge should learn it. A route that exists on the boundary router is not necessarily exported.

1. Inspect `starter.pkt`: `R3-EIGRP` learns no OSPF or static routes, causing `PC-OSPF -> 192.168.30.10` to fail on the return path.
2. Add `redistribute static subnets` under `R2-ASBR router ospf 1`.
3. Configure `redistribute ospf 1 metric 100000 10 255 1 1500` and `redistribute static metric 100000 10 255 1 1500` under `R2-ASBR router eigrp 100`.
4. Verify `O E2` and `D EX` prefixes across both routing domains and test end-to-end ICMP echo.

## Configuration Walkthrough

Read each redistribution statement from the receiving process outward. EIGRP needs a usable initial metric for imported OSPF routes. The five supplied fields describe bandwidth, delay, reliability, load and MTU in that order.

```ios
R2-ASBR(config)# router ospf 1
R2-ASBR(config-router)# redistribute eigrp 100 subnets
R2-ASBR(config-router)# redistribute static subnets

R2-ASBR(config)# router eigrp 100
R2-ASBR(config-router)# redistribute ospf 1 metric 100000 10 255 1 1500
R2-ASBR(config-router)# redistribute static metric 100000 10 255 1 1500
```

List the original owner of each LAN and the static network before editing redistribution. Trace the route to the remote LAN on R1 and the route back to the source LAN on R3. Supply an EIGRP seed metric for imported routes where required.

## Verification

**Targets for your run**

- `R1-OSPF# show ip route ospf` shows `O E2 192.168.30.0/24` and `O E2 172.31.1.0/24`.
- `R3-EIGRP# show ip route eigrp` shows `D EX 10.10.1.0/24` and `D EX 172.31.1.0/24`.

Find 172.31.1.0/24 on both sides and explain the different external codes. Then test from an actual LAN host. If only the router probe works, inspect the destination router's lookup for the source LAN rather than adding a second default.

## Troubleshooting

If only the static destination is absent, verify that the static route is installed on the boundary and exported to the correct process. If outbound traffic succeeds only from R2, inspect the far router lookup for the original workstation LAN. Keep the lab's single redistribution point.

## Key Takeaways
- Single-point two-way redistribution provides clean domain translation; multi-point redistribution requires tagging/route-maps to prevent routing loops.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/8606-redist.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-OSPF.txt](configs/R1-OSPF.txt), [R2-ASBR.txt](configs/R2-ASBR.txt), [R3-EIGRP.txt](configs/R3-EIGRP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0073-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0073-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
