# PTL-0098: Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0098 · **Document:** reviewed · **Simulator:** tested pass

Resolve a 3-router Area 0 OSPF outage (`Ticket 105`) caused by an interface `hello-interval 15` mismatch (`R1-HQ Gi0/1`), an Area ID mismatch (`area 1` vs `area 0` on `R2-Core`), and an omitted branch LAN advertisement (`10.30.3.0/24` on `R3-Branch`).

## Learning Objectives
- Restore default `10`-second Hello intervals (`no ip ospf hello-interval 15`) on `R1-HQ Gi0/1`
- Align `R2-Core` `10.0.23.0/30` transit network into `area 0`
- Advertise `10.30.3.0/24` from `R3-Branch` and verify full end-to-end reachability

## Prerequisites
- Completion of PTL-0011 (Single-Area OSPFv2).

## Topology
![Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure Topology](assets/topology.png)

```text
[PC-HQ 10.10.1.10] --- [R1-HQ] --- 10.0.12.0/30 --- [R2-Core] --- 10.0.23.0/30 --- [R3-Branch] --- [PC-Branch 10.30.3.10]
```

All three routers peer in OSPF Area `0` with default `10s/40s` Hello/Dead timers.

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
1. Run `show ip ospf neighbor` and `show ip ospf interface Gi0/1` across all three routers in `starter.pkt`.
2. Remove `ip ospf hello-interval 15` on `R1-HQ Gi0/1`.
3. Move `10.0.23.0 0.0.0.3` to `area 0` on `R2-Core` and add `network 10.30.3.0 0.0.0.255 area 0` on `R3-Branch`.

## Configuration Walkthrough
```ios
R1-HQ(config)# interface GigabitEthernet0/1
R1-HQ(config-if)# no ip ospf hello-interval

R2-Core(config)# router ospf 1
R2-Core(config-router)# no network 10.0.23.0 0.0.0.3 area 1
R2-Core(config-router)# network 10.0.23.0 0.0.0.3 area 0

R3-Branch(config)# router ospf 1
R3-Branch(config-router)# network 10.30.3.0 0.0.0.255 area 0
```

## Verification
- `R2-Core# show ip ospf neighbor` lists `1.1.1.1` and `3.3.3.3` in `FULL` state.
- `PC-HQ> ping 10.30.3.10` passes 4/4.

## Troubleshooting
- OSPF requires matching Hello/Dead intervals, matching Area IDs, and matching subnet masks across every point-to-point link.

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
