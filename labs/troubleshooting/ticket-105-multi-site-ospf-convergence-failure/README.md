# PTL-0098: Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0098 · **Document:** reviewed · **Simulator:** tested pass

HQ cannot reach the branch host at 10.30.3.10. Build a map of the routing relationships and locate the point where the branch prefix stops appearing.

## Learning Objectives
- Map the expected peers across three sites
- Trace propagation of the branch LAN
- Confirm both directions of workstation traffic

## Prerequisites

- [PTL-0011 · Single-Area OSPFv2 Configuration and Verification](../../routing/single-area-ospfv2/README.md)

## Topology
![Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure Topology](assets/topology.png)

```text
[PC-HQ 10.10.1.10] --- [R1-HQ] --- 10.0.12.0/30 --- [R2-Core] --- 10.0.23.0/30 --- [R3-Branch] --- [PC-Branch 10.30.3.10]
```

In the intended design, all three routers peer in OSPF Area `0` with default `10s/40s` Hello/Dead timers.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-HQ** | `Fa0` | `10.10.1.10` | `255.255.255.0` | HQ Host |
| **R1-HQ** | `Gi0/0` | `10.10.1.1` | `255.255.255.0` | HQ LAN |
| **R1-HQ** | `Gi0/1` | `10.0.12.1` | `255.255.255.252` | OSPF Transit |
| **R2-Core** | `Gi0/0` | `10.0.12.2` | `255.255.255.252` | OSPF Transit |
| **R2-Core** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | OSPF Transit |
| **R3-Branch** | `Gi0/0` | `10.0.23.2` | `255.255.255.252` | OSPF Transit |
| **R3-Branch** | `Gi0/1` | `10.30.3.1` | `255.255.255.0` | Branch LAN |
| **PC-Branch** | `Fa0` | `10.30.3.10` | `255.255.255.0` | Branch Host |

## Lab Tasks

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Map the expected peers across three sites.
2. Trace propagation of the branch LAN.
3. Confirm both directions of workstation traffic.

**First hint.** Use one row per transit link and record both area IDs and both timer pairs. Once the two links have peers, check whether the branch router actually includes the destination LAN. A full neighbor table is only an intermediate milestone.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Run `show ip ospf neighbor` and `show ip ospf interface Gi0/1` across all three routers in `starter.pkt`.
2. Remove `ip ospf hello-interval 15` on `R1-HQ Gi0/1`.
3. Move `10.0.23.0 0.0.0.3` to `area 0` on `R2-Core` and add `network 10.30.3.0 0.0.0.255 area 0` on `R3-Branch`.

```ios
R1-HQ(config)# interface GigabitEthernet0/1
R1-HQ(config-if)# no ip ospf hello-interval

R2-Core(config)# router ospf 1
R2-Core(config-router)# no network 10.0.23.0 0.0.0.3 area 1
R2-Core(config-router)# network 10.0.23.0 0.0.0.3 area 0

R3-Branch(config)# router ospf 1
R3-Branch(config-router)# network 10.30.3.0 0.0.0.255 area 0
```

Keep a two-link neighbor ledger at the core. Compare timers on the first link and area membership on the second independently. Once both peers form, look for the branch LAN in the route table before probing the workstation again.

## Verification

**Targets for your run**

- `R2-Core# show ip ospf neighbor` lists `1.1.1.1` and `3.3.3.3` in `FULL` state.
- `PC-HQ> ping 10.30.3.10` passes 4/4.

Write a handoff explaining how two healthy peer relationships could coexist with a missing destination. Include the learned prefix and the source of its advertisement. Test the path back from the branch to guard against one-way reachability.

## Troubleshooting

A blank peer list calls for comparing the two ends of that particular link. A full peer list with a missing route calls for examining LAN participation at R3-Branch. If the route exists, inspect the reverse path from the branch before changing any timers again.

## Key Takeaways
- Inspect interface-level OSPF timers (`show ip ospf interface`) whenever two directly connected peers on the same subnet never enter `EXSTART`/`FULL`.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/13699-29.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-HQ.txt](configs/R1-HQ.txt), [R2-Core.txt](configs/R2-Core.txt), [R3-Branch.txt](configs/R3-Branch.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0098-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0098-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
