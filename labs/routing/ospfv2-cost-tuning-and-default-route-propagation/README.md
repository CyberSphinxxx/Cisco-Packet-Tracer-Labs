# PTL-0068: OSPFv2 Cost Tuning and Default Route Propagation

> **Category:** routing · **Difficulty:** intermediate · **Lab ID:** PTL-0068 · **Document:** reviewed · **Simulator:** tested pass

Control OSPFv2 path selection over a redundant router triangle using `auto-cost reference-bandwidth 1000` and per-interface `ip ospf cost`, while advertising an external `O*E2` default route via `default-information originate`.

## Learning Objectives
- Standardize OSPF reference bandwidth (`auto-cost reference-bandwidth 1000`) for Gigabit interfaces
- Steer traffic deterministically across `R1 -> R2 -> R3` over the direct `R1-R3` backup link via `ip ospf cost`
- Inject and verify `O*E2 0.0.0.0/0` propagation using `default-information originate`

## Prerequisites
- Completion of PTL-0011 (Single-Area OSPFv2).

## Topology
![OSPFv2 Cost Tuning and Default Route Propagation Topology](assets/topology.png)

```text
                      [R2] (10.0.12.2 / 10.0.23.1)
                     /    \   (Cost 10 + 10 = 20)
[PC-A] 10.10.0.10 -- [R1]======[R3] -- [PC-B] 10.30.0.10
                      10.0.13.0/30 (Backup Cost 100)  [Lo0: 209.165.200.1]
```

All three routers peer in OSPF Area 0. `R3` terminates simulated WAN loopback `209.165.200.1/32` and injects the default route.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | OSPF Cost |
|---|---|---|---|---|
| **PC-A** | `Fa0` | `10.10.0.10` | `255.255.255.0` | N/A |
| **R1** | `Gi0/0` | `10.10.0.1` | `255.255.255.0` | Default |
| **R1** | `Gi0/1` | `10.0.12.1` | `255.255.255.252` | `10` |
| **R1** | `Gi0/2` | `10.0.13.1` | `255.255.255.252` | `100` |
| **R2** | `Gi0/0` | `10.0.12.2` | `255.255.255.252` | `10` |
| **R2** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | `10` |
| **R3** | `Gi0/0` | `10.0.23.2` | `255.255.255.252` | `10` |
| **R3** | `Gi0/1` | `10.30.0.1` | `255.255.255.0` | Default |
| **R3** | `Gi0/2` | `10.0.13.2` | `255.255.255.252` | `100` |
| **R3** | `Loopback0` | `209.165.200.1` | `255.255.255.255` | Edge WAN |
| **PC-B** | `Fa0` | `10.30.0.10` | `255.255.255.0` | N/A |

## Lab Tasks
1. Observe in `starter.pkt` that `R1` has no `O*E2 0.0.0.0/0` default route and `PC-A` cannot ping `209.165.200.1`.
2. Add `default-information originate` under `R3 router ospf 1` and configure `ip ospf cost 100` on `R1 Gi0/2` and `R3 Gi0/2`.
3. Confirm `tracert 209.165.200.1` paths through `R2` (`10.0.12.2`).

## Configuration Walkthrough
```ios
R1(config)# interface GigabitEthernet0/2
R1(config-if)# ip ospf cost 100

R3(config)# router ospf 1
R3(config-router)# default-information originate
```

## Verification
- `R1# show ip route ospf` shows `O*E2 0.0.0.0/0 [110/1] via 10.0.12.2`.
- `PC-A> tracert 209.165.200.1` traverses `10.0.12.2`.

## Troubleshooting
- Without a matching `auto-cost reference-bandwidth 1000`, all FastEthernet and GigabitEthernet links default to cost `1`, hiding high-speed link differences.

## Key Takeaways
- Interface `ip ospf cost` overrides reference-bandwidth calculation directly, enabling deterministic primary/backup traffic engineering.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_ospf/configuration/xe-16/iro-xe-16-book/iro-cfg.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [R2.txt](configs/R2.txt), [R3.txt](configs/R3.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0068-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0068-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
