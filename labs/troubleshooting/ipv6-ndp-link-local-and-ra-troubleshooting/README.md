# PTL-0093: IPv6 NDP, Link-Local, and RA Troubleshooting

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0093 · **Document:** reviewed · **Simulator:** tested pass

Diagnose and repair broken IPv6 forwarding caused by omitted `ipv6 unicast-routing` (`R2-Right`), suppressed Router Advertisements (`ipv6 nd ra suppress`), and missing link-local static next-hop exit interfaces across `FE80::1`/`FE80::2`.

## Learning Objectives
- Identify missing `ipv6 unicast-routing` blocking IPv6 packet forwarding and Router Advertisements on `R2-Right`
- Specify explicit outgoing exit interfaces (`Gi0/1`, `Gi0/0`) alongside `FE80::` link-local next hops
- Verify Layer 2/Layer 3 resolution via `show ipv6 neighbors` and `show ipv6 interface`

## Prerequisites

- [PTL-0026 · IPv6 SLAAC and Neighbor Discovery](../../ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md)
- [PTL-0027 · IPv6 Static and Default Route Troubleshooting](../../routing/ipv6-static-and-default-routing-troubleshooting/README.md)

## Topology
![IPv6 NDP, Link-Local, and RA Troubleshooting Topology](assets/topology.png)

```text
[PC-Left 2001:DB8:A::10] --- [R1-Left (FE80::1)] --- 2001:DB8:AB::/64 --- [R2-Right (FE80::2)] --- [PC-Right 2001:DB8:B::10]
```

Hosts use explicit `FE80::1` and `FE80::2` link-local default gateways, while routers forward across `FE80::` link-local next hops with explicit egress interfaces.

## Addressing Table
| Device | Interface | IPv6 Global Address | Link-Local Gateway/ID |
|---|---|---|---|
| **PC-Left** | `Fa0` | `2001:DB8:A::10/64` | GW `FE80::1` |
| **R1-Left** | `Gi0/0` | `2001:DB8:A::1/64` | `FE80::1` |
| **R1-Left** | `Gi0/1` | `2001:DB8:AB::1/64` | `FE80::1` |
| **R2-Right** | `Gi0/0` | `2001:DB8:AB::2/64` | `FE80::2` |
| **R2-Right** | `Gi0/1` | `2001:DB8:B::1/64` | `FE80::2` |
| **PC-Right** | `Fa0` | `2001:DB8:B::10/64` | GW `FE80::2` |

## Lab Tasks

**Track three IPv6 decisions.** Ask how PC-Left learns a router, how R1-Left resolves the next hop and whether R2-Right forwards packets. Record the answer at each device before changing the configuration. Neighbor discovery can succeed on one link while forwarding still fails.

1. Inspect `starter.pkt`: `R2-Right` lacks `ipv6 unicast-routing`, and `R1-Left` omits the static route to `2001:DB8:B::/64` while suppressing RAs on `Gi0/0`.
2. Enable `ipv6 unicast-routing` on `R2-Right`.
3. Remove `ipv6 nd ra suppress` and restore `ipv6 route 2001:DB8:B::/64 Gi0/1 FE80::2` on `R1-Left`, then test `PC-Left -> 2001:DB8:B::10`.

## Configuration Walkthrough

The address FE80::2 is meaningful only on the selected link. The static route therefore pairs it with Gi0/1. Verify that the remote router can also send replies toward the left LAN after forwarding is enabled.

```ios
R2-Right(config)# ipv6 unicast-routing

R1-Left(config)# interface GigabitEthernet0/0
R1-Left(config-if)# no ipv6 nd ra suppress
R1-Left(config-if)# exit
R1-Left(config)# ipv6 route 2001:DB8:B::/64 GigabitEthernet0/1 FE80::2
```

Identify which local interface owns each neighbor entry before changing a route. A link-local next hop needs the correct exit link. Enable forwarding on the transit router and verify the remote prefix independently of the LAN's router advertisement.

## Verification

**Targets for your run**

- `R1-Left# show ipv6 neighbors` resolves `FE80::2` and `2001:DB8:A::10`.
- `PC-Left> ping 2001:DB8:B::10` passes 4/4.

Compare a neighbor entry for the adjacent router with the remote workstation destination. Expect the next hop on the transit link. The remote PC's MAC should never be needed there. If the peer resolves but the probe fails, check the reverse route.

## Troubleshooting

With no client gateway, inspect router advertisements on the LAN. With an unresolved next hop, inspect the transit neighbor entry on Gi0/1. With both present, trace a packet at R2-Right and inspect the reverse route to the client.

## Key Takeaways
- IPv6 relies on NDP Neighbor Solicitation/Advertisement (`ICMPv6 135/136`) instead of ARP and uses `ipv6 unicast-routing` to forward across router interfaces.

## References
- https://www.rfc-editor.org/rfc/rfc4861

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Left.txt](configs/R1-Left.txt), [R2-Right.txt](configs/R2-Right.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0093-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0093-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
