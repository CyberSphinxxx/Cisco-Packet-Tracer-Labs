# PTL-0079: PVST+ Per-VLAN Root Bridge Load Balancing

> **Category:** switching · **Difficulty:** intermediate · **Lab ID:** PTL-0079 · **Document:** reviewed · **Simulator:** tested pass

Split Spanning Tree root bridge responsibilities across two distribution switches using `spanning-tree vlan <id> root primary` and `root secondary`, balancing VLAN 10 and VLAN 20 traffic across redundant trunks.

## Learning Objectives
- Elect `SW-Dist1` as PVST+ Root for VLAN 10 and `SW-Dist2` as Root for VLAN 20
- Verify deterministic forwarding/blocking uplink states per VLAN on `SW-Acc1`
- Reclaim root bridge ownership when an access switch carries an aggressive priority (`4096`)

## Prerequisites

- [PTL-0017 · Rapid Spanning Tree Protocol, PortFast, and BPDU Guard](../rapid-stp-portfast-bpduguard/README.md)

## Topology
![PVST+ Per-VLAN Root Bridge Load Balancing Topology](assets/topology.png)

```text
[PC-V10-B] 192.168.10.20 --- [SW-Dist1 (Root V10)] ===== [SW-Dist2 (Root V20)] --- [PC-V20-B] 192.168.20.20
                                       \                   /
                                         \--- [SW-Acc1] ---/
                                             /         \
                                    [PC-V10-A]         [PC-V20-A]
                                  192.168.10.10      192.168.20.10
```

`SW-Dist1` holds primary root priority (`24576` vs `4096` fault cleanup) for VLAN 10 and secondary for VLAN 20; `SW-Dist2` mirrors the opposite.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | VLAN |
|---|---|---|---|---|
| **PC-V10-A** | `Fa0` | `192.168.10.10` | `255.255.255.0` | VLAN 10 |
| **PC-V10-B** | `Fa0` | `192.168.10.20` | `255.255.255.0` | VLAN 10 |
| **PC-V20-A** | `Fa0` | `192.168.20.10` | `255.255.255.0` | VLAN 20 |
| **PC-V20-B** | `Fa0` | `192.168.20.20` | `255.255.255.0` | VLAN 20 |

## Lab Tasks

**Draw separate trees.** Make two copies of the topology, one per VLAN. Underline each switch's bridge ID and circle the lowest in each copy. Compare the root ID with the local bridge ID before interpreting uplink roles. The same physical cable can have different roles in different trees.

1. Run `show spanning-tree vlan 10` and `show spanning-tree vlan 20` on `SW-Acc1` in `starter.pkt` (`SW-Acc1` erroneously won Root via `priority 4096`).
2. Remove `spanning-tree vlan 10,20 priority 4096` on `SW-Acc1`.
3. Verify `SW-Dist1` owns VLAN 10 Root and `SW-Dist2` owns VLAN 20 Root, then ping across both VLANs.

## Configuration Walkthrough

Remove the unintended access-layer preference and allow both trees to settle. The distribution switches have different priorities per VLAN. Compare the path from the access layer to each newly elected root.

```ios
SW-Acc1(config)# no spanning-tree vlan 10 priority 4096
SW-Acc1(config)# no spanning-tree vlan 20 priority 4096
```

Copy the root ID and the local bridge ID for each VLAN on the same access switch. Compare priority before using the MAC tie breaker. Correct the unintended election for VLAN 10 independently of the intended primary on VLAN 20.

## Verification

**Targets for your run**

- `SW-Dist1# show spanning-tree vlan 10` prints `This bridge is the root`.
- `SW-Dist2# show spanning-tree vlan 20` prints `This bridge is the root`.

On an access switch, predict the root port for each VLAN and verify it with the per-VLAN table. Different root locations can distribute traffic across the topology. They do not guarantee that a single conversation uses both uplinks.

## Troubleshooting

If one root is still unexpected, compare the complete bridge IDs for that VLAN, including the MAC tie breaker. If the election is correct but traffic fails, check whether the intended VLAN is actually allowed on the forwarding trunk.

## Key Takeaways
- Per-VLAN STP (`PVST+`) uses both redundant distribution uplinks simultaneously by placing alternate blocked ports on opposing links per VLAN.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/12-2_55_se/configuration/guide/scg_2960/swstp.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [SW-Acc1.txt](configs/SW-Acc1.txt), [SW-Dist1.txt](configs/SW-Dist1.txt), [SW-Dist2.txt](configs/SW-Dist2.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0079-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0079-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
