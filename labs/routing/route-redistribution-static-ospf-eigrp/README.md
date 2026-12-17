# PTL-0073: Route Redistribution Between Static, OSPF, and EIGRP

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0073 · **Document:** reviewed · **Simulator:** tested pass

Configure two-way redistribution across OSPFv2 Area 0, EIGRP AS 100, and static routes on an Autonomous System Boundary Router (`R2-ASBR`) using OSPF `subnets` and explicit EIGRP 5-tuple seed metrics.

## Learning Objectives
- Redistribute EIGRP AS 100 and static routes into OSPFv2 using the `subnets` keyword (`O E2`)
- Redistribute OSPFv2 and static routes into EIGRP AS 100 with an explicit 5-tuple `metric` (`D EX`)
- Diagnose missing external routes caused by omitted seed metrics during redistribution

## Prerequisites
- Completion of PTL-0011 (Single-Area OSPFv2) and PTL-0070 (EIGRP for IPv4).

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
1. Inspect `starter.pkt`: `R3-EIGRP` learns no OSPF or static routes, causing `PC-OSPF -> 192.168.30.10` to fail on the return path.
2. Add `redistribute static subnets` under `R2-ASBR router ospf 1`.
3. Configure `redistribute ospf 1 metric 100000 10 255 1 1500` and `redistribute static metric 100000 10 255 1 1500` under `R2-ASBR router eigrp 100`.
4. Verify `O E2` and `D EX` prefixes across both routing domains and test end-to-end ICMP echo.

## Configuration Walkthrough
```ios
R2-ASBR(config)# router ospf 1
R2-ASBR(config-router)# redistribute eigrp 100 subnets
R2-ASBR(config-router)# redistribute static subnets

R2-ASBR(config)# router eigrp 100
R2-ASBR(config-router)# redistribute ospf 1 metric 100000 10 255 1 1500
R2-ASBR(config-router)# redistribute static metric 100000 10 255 1 1500
```

## Verification
- `R1-OSPF# show ip route ospf` shows `O E2 192.168.30.0/24` and `O E2 172.31.1.0/24`.
- `R3-EIGRP# show ip route eigrp` shows `D EX 10.10.1.0/24` and `D EX 172.31.1.0/24`.

## Troubleshooting
- EIGRP will not redistribute routes from OSPF unless a non-infinite seed metric (`bandwidth delay reliability load mtu`) is specified or configured under `default-metric`.

## Key Takeaways
- Single-point two-way redistribution provides clean domain translation; multi-point redistribution requires tagging/route-maps to prevent routing loops.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_pi/configuration/xe-16/iri-xe-16-book/iri-redistribution.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-OSPF.txt](configs/R1-OSPF.txt), [R2-ASBR.txt](configs/R2-ASBR.txt), [R3-EIGRP.txt](configs/R3-EIGRP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0073-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0073-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
