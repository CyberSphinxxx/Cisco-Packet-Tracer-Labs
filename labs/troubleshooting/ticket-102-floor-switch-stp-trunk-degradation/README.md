# PTL-0095: Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0095 · **Document:** reviewed · **Simulator:** tested pass

Resolve a switched distribution/access outage (`Ticket 102`) caused by an allowed-VLAN trunk prune (`allowed vlan 20` excluding VLAN `10`), native VLAN mismatch (`99` vs `1`), and an access switch stealing STP root priority (`4096`).

## Learning Objectives
- Diagnose allowed-VLAN pruning (`switchport trunk allowed vlan 20`) dropping `VLAN 10` frames on `SW-Floor1 Fa0/1`
- Resolve the native VLAN `99` vs `1` mismatch and remove rogue `spanning-tree vlan 10 priority 4096`
- Restore distribution root ownership on `SW-Dist` and verify inter-floor VLAN `10 <-> 20` connectivity

## Prerequisites
- Completion of PTL-0016 (STP) and PTL-0019 (Layer 3 Switch SVIs).

## Topology
![Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation Topology](assets/topology.png)

```text
[PC-Floor1 10.20.10.10] --- [SW-Floor1 (Fa0/1)] ===trunk=== [SW-Dist (SVI 10/20)] ===trunk=== [SW-Floor2] --- [PC-Floor2 10.20.20.10]
```

`SW-Dist` terminates VLAN `10` (`10.20.10.1/24`) and VLAN `20` (`10.20.20.1/24`) via `ip routing`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-Floor1** | `Fa0` | `10.20.10.10` | `255.255.255.0` | VLAN 10 Host |
| **SW-Dist** | `Vlan10` | `10.20.10.1` | `255.255.255.0` | VLAN 10 GW |
| **SW-Dist** | `Vlan20` | `10.20.20.1` | `255.255.255.0` | VLAN 20 GW |
| **PC-Floor2** | `Fa0` | `10.20.20.10` | `255.255.255.0` | VLAN 20 Host |

## Lab Tasks
1. Inspect `SW-Floor1# show interfaces trunk` and `SW-Dist# show spanning-tree vlan 10` in `starter.pkt`.
2. Restore `switchport trunk allowed vlan 10,20` and `no switchport trunk native vlan 99` on `SW-Floor1 Fa0/1`.
3. Remove `spanning-tree vlan 10 priority 4096` from `SW-Floor1` and verify `PC-Floor1 -> 10.20.20.10`.

## Configuration Walkthrough
```ios
SW-Floor1(config)# no spanning-tree vlan 10 priority 4096
SW-Floor1(config)# interface FastEthernet0/1
SW-Floor1(config-if)# no switchport trunk native vlan 99
SW-Floor1(config-if)# switchport trunk allowed vlan 10,20
```

## Verification
- `SW-Floor1# show interfaces trunk` forwards VLANs `10,20` on native VLAN `1`.
- `SW-Dist` is Root for VLAN `10` and `PC-Floor1 -> 10.20.20.10` passes 4/4.

## Troubleshooting
- Forgetting `add` in `switchport trunk allowed vlan <id>` overwrites existing VLANs silently and blackholes user segments.

## Key Takeaways
- Trunk allowed-VLAN lists, native VLAN consistency, and distribution-layer STP root election must all align cleanly.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/12-2_55_se/configuration/guide/scg_2960/swvlan.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [SW-Dist.txt](configs/SW-Dist.txt), [SW-Floor1.txt](configs/SW-Floor1.txt), [SW-Floor2.txt](configs/SW-Floor2.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0095-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0095-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
