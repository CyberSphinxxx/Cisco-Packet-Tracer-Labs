# PTL-0071: EIGRP for IPv6 Dynamic Routing

> **Category:** routing · **Difficulty:** intermediate · **Lab ID:** PTL-0071 · **Document:** reviewed · **Simulator:** tested pass

Enable EIGRP for IPv6 (`ipv6 router eigrp 100`), configure explicit 32-bit router IDs, activate interfaces with `ipv6 eigrp 100`, and diagnose the classic EIGRPv6 `shutdown` process pitfall.

## Learning Objectives
- Configure `ipv6 unicast-routing`, link-local addresses, and `ipv6 eigrp 100` interface activation
- Verify `show ipv6 eigrp neighbors` exchanges link-local peers (`FE80::1`, `FE80::3`)
- Resolve EIGRPv6 adjacency failure caused by default process `shutdown` state

## Prerequisites

- [PTL-0034 · Single-Area OSPFv3 for IPv6](../single-area-ospfv3-for-ipv6/README.md)

## Topology
![EIGRP for IPv6 Dynamic Routing Topology](assets/topology.png)

```text
[PC1] 2001:DB8:1::10/64 --- [R1] --- 2001:DB8:12::/64 --- [R2] --- 2001:DB8:23::/64 --- [R3] --- [PC2] 2001:DB8:3::10/64
```

EIGRPv6 neighbors form strictly over `FE80::` link-local addresses on `Gi0/0` and `Gi0/1` transit interfaces.

## Addressing Table
| Device | Interface | IPv6 Global / Link-Local | Role |
|---|---|---|---|
| **PC1** | `Fa0` | `2001:DB8:1::10/64` (GW `2001:DB8:1::1`) | Source Host |
| **R1** | `Gi0/0` | `2001:DB8:1::1/64` (`FE80::1`) | LAN 1 |
| **R1** | `Gi0/1` | `2001:DB8:12::1/64` (`FE80::1`) | Transit R1-R2 |
| **R2** | `Gi0/0` | `2001:DB8:12::2/64` (`FE80::2`) | Transit R1-R2 |
| **R2** | `Gi0/1` | `2001:DB8:23::1/64` (`FE80::2`) | Transit R2-R3 |
| **R3** | `Gi0/0` | `2001:DB8:23::2/64` (`FE80::3`) | Transit R2-R3 |
| **R3** | `Gi0/1` | `2001:DB8:3::1/64` (`FE80::3`) | LAN 3 |
| **PC2** | `Fa0` | `2001:DB8:3::10/64` (GW `2001:DB8:3::1`) | Dest Host |

## Lab Tasks

**Read an IPv6 neighbor table.** Pair each transit interface on R2 with its expected peer link-local address. Link-local addresses only identify neighbors on a particular link. Record the interface alongside each address so the table remains meaningful.

1. Inspect `R2# show ipv6 protocols` / `show ipv6 eigrp neighbors` in `starter.pkt`.
2. Enter `ipv6 router eigrp 100` on `R2` and execute `no shutdown`.
3. Verify `FE80::1` and `FE80::3` adjacencies and end-to-end `PC1 -> 2001:DB8:3::10` ping.

## Configuration Walkthrough

Check the router ID, process state and interface participation separately. Enabling the process allows its participating links to exchange updates. A neighbor entry proves the link exchange, while the far LAN route requires an advertisement as well.

```ios
R2(config)# ipv6 router eigrp 100
R2(config-rtr)# eigrp router-id 2.2.2.2
R2(config-rtr)# no shutdown
```

Inspect the middle router's process state as well as its physical ports. Bringing up an interface does not start an administratively disabled IPv6 routing process. Enable the process, then associate each neighbor's link-local address with an interface.

## Verification

**Targets for your run**

- `R2# show ipv6 eigrp neighbors` displays `FE80::1` and `FE80::3`.
- `PC1> ping 2001:DB8:3::10` achieves 4/4.

Hide the global addresses and reconstruct the next hop to the far LAN from the neighbor table. If both neighbors appear but PC2 remains unreachable, check that the far LAN interface participates and that PC2 has a default router.

## Troubleshooting

If both neighbors are absent, inspect process state and IPv6 forwarding on R2. If one is missing, compare the AS on that link and test its directly attached neighbor. When both exist, check the return prefix and each workstation's IPv6 gateway.

## Key Takeaways
- Both `no shutdown` on `ipv6 router eigrp` and a unique 32-bit `eigrp router-id` are mandatory before EIGRPv6 sends Hellos.

## References
- https://www.rfc-editor.org/rfc/rfc7868

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [R2.txt](configs/R2.txt), [R3.txt](configs/R3.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0071-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0071-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
