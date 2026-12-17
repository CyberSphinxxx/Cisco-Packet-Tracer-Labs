# PTL-0077: Single-Homed eBGP Peering and Prefix Advertisement

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0077 · **Document:** reviewed · **Simulator:** tested pass

Establish an External BGP (`eBGP`) peering between Customer AS `65001` and ISP AS `65100`, advertise exact prefix-mask pairs via `network ... mask ...`, and inspect `show ip bgp summary` and `B` RIB entries.

## Learning Objectives
- Establish an eBGP TCP/179 session between `R1-Cust` (AS `65001`) and `R2-ISP` (AS `65100`)
- Advertise exact CIDR prefixes via `network <prefix> mask <mask>` matching connected RIB entries
- Diagnose eBGP peering stuck out of Established state due to an incorrect `remote-as` number

## Prerequisites
- Completion of PTL-0011 (Single-Area OSPFv2).

## Topology
![Single-Homed eBGP Peering and Prefix Advertisement Topology](assets/topology.png)

```text
[PC-Cust] 198.51.10.10/24 --- [R1-Cust (AS 65001)] --- 203.0.113.12/30 --- [R2-ISP (AS 65100)] --- [PC-Cloud] 172.16.200.10/24
                                                                              (Lo0: 8.8.8.8/32)
```

`R1-Cust` peers across directly connected `203.0.113.12/30` to exchange prefixes with `R2-ISP` via eBGP (Administrative Distance `20`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | AS / Role |
|---|---|---|---|---|
| **PC-Cust** | `Fa0` | `198.51.10.10` | `255.255.255.0` | AS 65001 Host |
| **R1-Cust** | `Gi0/0` | `198.51.10.1` | `255.255.255.0` | Advertised LAN |
| **R1-Cust** | `Gi0/1` | `203.0.113.14` | `255.255.255.252` | eBGP Peer |
| **R2-ISP** | `Gi0/0` | `203.0.113.13` | `255.255.255.252` | eBGP Peer |
| **R2-ISP** | `Gi0/1` | `172.16.200.1` | `255.255.255.0` | ISP Cloud LAN |
| **R2-ISP** | `Loopback0` | `8.8.8.8` | `255.255.255.255` | ISP Loopback |
| **PC-Cloud** | `Fa0` | `172.16.200.10` | `255.255.255.0` | ISP Host |

## Lab Tasks
1. Inspect `R1-Cust# show ip bgp summary` in `starter.pkt` (`203.0.113.13` fails to establish because `remote-as` is `65999`).
2. Fix `neighbor 203.0.113.13 remote-as 65100` under `R1-Cust router bgp 65001`.
3. Verify `B 172.16.200.0/24` and `B 8.8.8.8/32` appear in `show ip route bgp` and ping `172.16.200.10` from `PC-Cust`.

## Configuration Walkthrough
```ios
R1-Cust(config)# router bgp 65001
R1-Cust(config-router)# no neighbor 203.0.113.13 remote-as 65999
R1-Cust(config-router)# neighbor 203.0.113.13 remote-as 65100
```

## Verification
- `R1-Cust# show ip bgp summary` lists neighbor `203.0.113.13` (AS `65100`) receiving prefixes.
- `R1-Cust# show ip route bgp` installs `B 172.16.200.0/24 [20/0]`.

## Troubleshooting
- BGP requires an exact prefix and subnet mask match in the local IP routing table before `network` advertises the NLRI to peers.

## Key Takeaways
- Single-homed eBGP replaces static ISP routing when advertising provider-independent or customer-owned prefixes to an upstream AS.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_bgp/configuration/xe-16/irg-xe-16-book/irg-basic-bgp.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Cust.txt](configs/R1-Cust.txt), [R2-ISP.txt](configs/R2-ISP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0077-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0077-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
