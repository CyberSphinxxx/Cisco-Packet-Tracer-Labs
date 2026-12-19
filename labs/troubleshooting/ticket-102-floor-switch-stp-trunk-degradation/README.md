# PTL-0095: Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0095 · **Document:** reviewed · **Simulator:** tested pass

A floor workstation cannot reliably reach 10.20.20.10 after an uplink change. Identify which VLANs cross the floor boundary and which switch controls the forwarding tree.

## Learning Objectives
- Compare floor and distribution uplinks
- Identify the forwarding path for each VLAN
- Confirm the intended root and cross-floor connectivity

## Prerequisites

- [PTL-0017 · Rapid Spanning Tree Protocol, PortFast, and BPDU Guard](../../switching/rapid-stp-portfast-bpduguard/README.md)
- [PTL-0019 · Layer 3 Switch SVIs and Routed Ports](../../routing/layer-3-switch-svis-and-routed-ports/README.md)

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

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Compare floor and distribution uplinks.
2. Identify the forwarding path for each VLAN.
3. Confirm the intended root and cross-floor connectivity.

**First hint.** Compare the two trunk reports side by side. Separate the permitted tagged VLANs from the VLAN receiving untagged frames. Then compare the root and local bridge IDs for VLAN 10 before selecting a repair.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Inspect `SW-Floor1# show interfaces trunk` and `SW-Dist# show spanning-tree vlan 10` in `starter.pkt`.
2. Restore `switchport trunk allowed vlan 10,20` and `no switchport trunk native vlan 99` on `SW-Floor1 Fa0/1`.
3. Remove `spanning-tree vlan 10 priority 4096` from `SW-Floor1` and verify `PC-Floor1 -> 10.20.20.10`.

```ios
SW-Floor1(config)# no spanning-tree vlan 10 priority 4096
SW-Floor1(config)# interface FastEthernet0/1
SW-Floor1(config-if)# no switchport trunk native vlan 99
SW-Floor1(config-if)# switchport trunk allowed vlan 10,20
```

Compare the two sides of the trunk in three columns for allowed, active and forwarding VLANs. Fix the agreement between peers before inspecting the election. An allowed VLAN can still be missing from the forwarding list while the tree converges.

## Verification

**Targets for your run**

- `SW-Floor1# show interfaces trunk` forwards VLANs `10,20` on native VLAN `1`.
- `SW-Dist` is Root for VLAN `10` and `PC-Floor1 -> 10.20.20.10` passes 4/4.

Use one endpoint from each floor as a control. Record the root ID seen from both switches and compare the port roles per VLAN. Explain why restoring one floor's traffic cannot establish that the intended distribution switch won.

## Troubleshooting

If one VLAN is absent from the allowed list, preserve the working entries when restoring it. If both VLANs are present but the paths are unexpected, inspect the root election after convergence. Use a known peer in each segment so one successful ping cannot hide another outage.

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
