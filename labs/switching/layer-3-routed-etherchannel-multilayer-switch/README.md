# PTL-0078: Layer 3 Routed EtherChannel on Multilayer Switches

> **Category:** switching · **Difficulty:** intermediate · **Lab ID:** PTL-0078 · **Document:** reviewed · **Simulator:** tested pass

Bundle parallel Catalyst 3560-24PS uplinks (`Fa0/1`–`Fa0/2`) into an LACP Layer 3 `Port-channel1` (`Po1(RU)`) using `no switchport` and `ip routing`, then advertise user VLANs via OSPFv2.

## Learning Objectives
- Convert member interfaces and `Port-channel1` to routed ports (`no switchport`) before assigning `10.0.12.0/30`
- Verify LACP bundle operational state `Po1(RU)` with active `(P)` members via `show etherchannel summary`
- Establish OSPFv2 adjacency across `Port-channel1` between `SW1-MLS` and `SW2-MLS`

## Prerequisites

- [PTL-0006 · Configuring Layer 2 EtherChannel with LACP](../etherchannel-lacp/README.md)
- [PTL-0019 · Layer 3 Switch SVIs and Routed Ports](../../routing/layer-3-switch-svis-and-routed-ports/README.md)

## Topology
![Layer 3 Routed EtherChannel on Multilayer Switches Topology](assets/topology.png)

```text
[PC1] 10.10.10.10/24 --- Fa0/3 [SW1-MLS (Vlan10: .1)] ====(Po1 L3 10.0.12.0/30 Fa0/1-2)==== [SW2-MLS (Vlan20: .1)] Fa0/3 --- [PC2] 10.20.20.10/24
```

Both Catalyst 3560 switches run `ip routing` and bundle `Fa0/1`–`Fa0/2` into routed `Port-channel1` (`RU`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC1** | `Fa0` | `10.10.10.10` | `255.255.255.0` | VLAN 10 Host |
| **SW1-MLS** | `Vlan10` | `10.10.10.1` | `255.255.255.0` | Gateway A |
| **SW1-MLS** | `Port-channel1` | `10.0.12.1` | `255.255.255.252` | L3 Uplink |
| **SW2-MLS** | `Port-channel1` | `10.0.12.2` | `255.255.255.252` | L3 Uplink |
| **SW2-MLS** | `Vlan20` | `10.20.20.1` | `255.255.255.0` | Gateway B |
| **PC2** | `Fa0` | `10.20.20.10` | `255.255.255.0` | VLAN 20 Host |

## Lab Tasks

**Distinguish the bundle from its members.** Inventory the two physical members and the logical interface. Decide where the routed address belongs. A working cable can carry link pulses while still being ineligible for a routed aggregate because its interface mode differs.

1. Observe in `starter.pkt` that `SW1-MLS Fa0/1–2` are left in Layer 2 `switchport` mode and `Port-channel1` is shut down.
2. Convert `Fa0/1–2` to `no switchport`, assign `channel-group 1 mode active`, and `no shutdown` `Port-channel1`.
3. Verify `Po1(RU)` in `show etherchannel summary`, `O 10.20.20.0/24` in `show ip route ospf`, and `PC1 -> 10.20.20.10`.

## Configuration Walkthrough

Keep the physical ports consistent and make the logical interface available. In the summary, R describes a Layer 3 bundle, U means in use and P identifies each bundled member. Verify all three observations before investigating OSPF.

```ios
SW1-MLS(config)# interface Port-channel1
SW1-MLS(config-if)# no shutdown
SW1-MLS(config-if)# interface range FastEthernet0/1 - 2
SW1-MLS(config-if-range)# no switchport
SW1-MLS(config-if-range)# channel-group 1 mode active
```

Compare each physical member's mode with the logical bundle. A routed channel has its IP address on the logical interface. Fix inconsistent switchport settings before waiting for LACP or OSPF. A routing change cannot enroll an incompatible member.

## Verification

**Targets for your run**

- `SW1-MLS# show etherchannel summary` displays `1 Po1(RU) LACP Fa0/1(P) Fa0/2(P)`.
- `PC1> ping 10.20.20.10` succeeds 4/4.

Decode the flags before the ping. R identifies a routed interface, U means in use and P marks a bundled member. Compare that with SU on a switched channel. If only one P appears, identify which member is carrying the successful test.

## Troubleshooting

If one member stays independent, compare its mode and negotiation settings to the working member. If both join but the route is missing, examine the port-channel address, subnet and OSPF participation. Verify reachability from PC1 after the route returns.

## Key Takeaways
- Layer 3 EtherChannels eliminate Spanning Tree blocking on distribution/core switch links while providing ECMP-free bandwidth aggregation.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst3560/software/release/12-2_55_se/configuration/guide/3560_scg/swethchl.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [SW1-MLS.txt](configs/SW1-MLS.txt), [SW2-MLS.txt](configs/SW2-MLS.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0078-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0078-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
