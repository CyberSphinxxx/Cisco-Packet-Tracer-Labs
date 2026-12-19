# PTL-0077: Single-Homed eBGP Peering and Prefix Advertisement

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0077 · **Document:** reviewed · **Simulator:** tested pass

Establish an External BGP (`eBGP`) peering between Customer AS `65001` and ISP AS `65100`, advertise exact prefix-mask pairs via `network ... mask ...`, and inspect `show ip bgp summary` and `B` RIB entries.

## Learning Objectives
- Establish an eBGP TCP/179 session between `R1-Cust` (AS `65001`) and `R2-ISP` (AS `65100`)
- Advertise exact CIDR prefixes via `network <prefix> mask <mask>` matching connected RIB entries
- Diagnose eBGP peering stuck out of Established state due to an incorrect `remote-as` number

## Prerequisites

- [PTL-0011 · Single-Area OSPFv2 Configuration and Verification](../single-area-ospfv2/README.md)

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

**Read the peer state before the prefixes.** Identify the local and remote AS numbers from the two router configurations. Check that the neighbor address belongs to the peer. In a summary display, distinguish a textual state from a numeric received-prefix count. Zero received prefixes and a failed session are different diagnoses.

1. Inspect `R1-Cust# show ip bgp summary` in `starter.pkt` (`203.0.113.13` fails to establish because `remote-as` is `65999`).
2. Fix `neighbor 203.0.113.13 remote-as 65100` under `R1-Cust router bgp 65001`.
3. Verify `B 172.16.200.0/24` and `B 8.8.8.8/32` appear in `show ip route bgp` and ping `172.16.200.10` from `PC-Cust`.

## Configuration Walkthrough

Correct the customer router's description of the remote AS. Allow the session to settle before looking for the advertised /24 and host route. Compare the BGP table against the forwarding table to see which candidates were installed.

```ios
R1-Cust(config)# router bgp 65001
R1-Cust(config-router)# no neighbor 203.0.113.13 remote-as 65999
R1-Cust(config-router)# neighbor 203.0.113.13 remote-as 65100
```

Compare the AS configured for the neighbor with the AS the provider actually runs. Check that the directly connected peer responds before correcting the definition. Read the last column in the BGP summary carefully. A number there is a prefix count, including zero.

## Verification

**Targets for your run**

- `R1-Cust# show ip bgp summary` lists neighbor `203.0.113.13` (AS `65100`) receiving prefixes.
- `R1-Cust# show ip route bgp` installs `B 172.16.200.0/24 [20/0]`.

Find a received prefix in the BGP table and then in the forwarding router's IP routing table. If the session is up with zero prefixes, check that the provider has the exact network and mask it intends to originate.

## Troubleshooting

If the peer remains idle or active, check the adjacent WAN addresses and reciprocal AS entries. If the session is established but the LAN is missing, examine the exact originating route and mask on the advertising side before changing the neighbor.

## Key Takeaways
- Single-homed eBGP replaces static ISP routing when advertising provider-independent or customer-owned prefixes to an upstream AS.

## References
- https://www.rfc-editor.org/rfc/rfc4271

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Cust.txt](configs/R1-Cust.txt), [R2-ISP.txt](configs/R2-ISP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0077-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0077-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
