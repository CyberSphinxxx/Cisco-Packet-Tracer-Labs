# PTL-0070: EIGRP for IPv4 Configuration and Summarization

> **Category:** routing · **Difficulty:** intermediate · **Lab ID:** PTL-0070 · **Document:** reviewed · **Simulator:** tested pass

Deploy EIGRP AS 100 with `no auto-summary`, passive LAN interfaces, and manual interface route summarization (`ip summary-address eigrp 100 172.16.0.0 255.255.252.0`).

## Learning Objectives
- Configure multi-router EIGRP AS 100 with `no auto-summary` and router IDs
- Inspect DUAL neighbor adjacencies and topology entries (`show ip eigrp neighbors`)
- Aggregate `172.16.0.0/24`..`172.16.3.0/24` into `172.16.0.0/22` using `ip summary-address eigrp 100`

## Prerequisites

- [PTL-0011 · Single-Area OSPFv2 Configuration and Verification](../single-area-ospfv2/README.md)

## Topology
![EIGRP for IPv4 Configuration and Summarization Topology](assets/topology.png)

```text
(Lo0..Lo3 172.16.0..3.1/24) [R1-HQ] -- 10.1.12.0/30 -- [R2-Dist] -- 10.1.23.0/30 -- [R3-Branch] --- [PC-Branch 192.168.30.10]
```

EIGRP AS 100 interconnects HQ loopbacks (`172.16.0.0/22` summary) to the remote branch LAN `192.168.30.0/24`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **R1-HQ** | `Loopback0` | `172.16.0.1` | `255.255.255.0` | HQ Subnet 0 |
| **R1-HQ** | `Loopback1` | `172.16.1.1` | `255.255.255.0` | HQ Subnet 1 |
| **R1-HQ** | `Loopback2` | `172.16.2.1` | `255.255.255.0` | HQ Subnet 2 |
| **R1-HQ** | `Loopback3` | `172.16.3.1` | `255.255.255.0` | HQ Subnet 3 |
| **R1-HQ** | `Gi0/0` | `10.1.12.1` | `255.255.255.252` | Summarizes `/22` |
| **R2-Dist** | `Gi0/0` | `10.1.12.2` | `255.255.255.252` | Distribution |
| **R2-Dist** | `Gi0/1` | `10.1.23.1` | `255.255.255.252` | Branch Link |
| **R3-Branch** | `Gi0/0` | `10.1.23.2` | `255.255.255.252` | Branch Uplink |
| **R3-Branch** | `Gi0/1` | `192.168.30.1` | `255.255.255.0` | Branch LAN |
| **PC-Branch** | `Fa0` | `192.168.30.10` | `255.255.255.0` | Branch Host |

## Lab Tasks

**Trace the summary toward the branch.** Locate the first router that knows all contributing networks and mark its outgoing interface toward the branch. A /22 starting at 172.16.0.0 covers third octets 0 through 3. Test one destination from each populated component before reducing the advertisement.

1. Diagnose why `R3-Branch` fails to form an EIGRP neighbor with `R2-Dist` (AS `200` vs `100`).
2. Move `R3-Branch` into `router eigrp 100` with `no auto-summary`.
3. Apply `ip summary-address eigrp 100 172.16.0.0 255.255.252.0` on `R1-HQ Gi0/0` and verify `172.16.0.0/22` on `R3-Branch`.

## Configuration Walkthrough

Repair the adjacency first. The autonomous system identifies the participating process. The summary is applied toward the receiving routers, so the originating router can retain its more specific local networks.

```ios
R3-Branch(config)# no router eigrp 200
R3-Branch(config)# router eigrp 100
R3-Branch(config-router)# no auto-summary
R3-Branch(config-router)# network 10.1.23.0 0.0.0.3
R3-Branch(config-router)# network 192.168.30.0 0.0.0.255

R1-HQ(config)# interface GigabitEthernet0/0
R1-HQ(config-if)# ip summary-address eigrp 100 172.16.0.0 255.255.252.0
```

Establish the common process number before testing summarization. On R2-Dist identify the direction toward the branch and apply the summary on that outgoing interface. An advertisement toward the source of the component routes solves a different problem.

## Verification

**Targets for your run**

- `R2-Dist# show ip eigrp neighbors` lists `10.1.12.1` and `10.1.23.2`.
- `R3-Branch# show ip route eigrp` displays `D 172.16.0.0/22`.

Expand 172.16.0.0/22 into four /24s on paper. Check that 172.16.3.255 falls inside and 172.16.4.0 falls outside. If a component is missing at the distributor, inspect the upstream routing table before expanding the aggregate.

## Troubleshooting

If the branch learns nothing, inspect the neighboring AS and participating interfaces. If it learns individual networks, check which interface sends the summary. If only one destination inside the range fails, trace that specific component at HQ before changing the aggregate.

## Key Takeaways
- Interface-level `ip summary-address eigrp` injects a Null0 discard route locally while advertising a single summary route upstream.

## References
- https://www.rfc-editor.org/rfc/rfc7868

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-HQ.txt](configs/R1-HQ.txt), [R2-Dist.txt](configs/R2-Dist.txt), [R3-Branch.txt](configs/R3-Branch.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0070-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0070-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
