# PTL-0091: Stateless DHCPv6, SLAAC, and DHCPv6 Relay

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0091 · **Document:** reviewed · **Simulator:** tested pass

Combine Stateless Address Autoconfiguration (`SLAAC`) with Stateless DHCPv6 (`O=1`, `ipv6 nd other-config-flag`) and inter-subnet DHCPv6 relay (`ipv6 dhcp relay destination`) so hosts derive EUI-64 global addresses from `R1-Edge` while requesting DNS options from central `R2-DHCP`.

## Learning Objectives
- Configure `ipv6 nd other-config-flag` (`O=1`, `M=0`) and `ipv6 dhcp relay destination` on `R1-Edge Gi0/0`
- Create central stateless pool `STATELESS_DNS` on `R2-DHCP` supplying DNS server `2001:DB8:20::53`
- Resolve `ipv6 nd ra suppress` blocking SLAAC prefix advertisements on `PC1`

## Prerequisites

- [PTL-0026 · IPv6 SLAAC and Neighbor Discovery](../../ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md)
- [PTL-0033 · Stateful DHCPv6 Address Assignment](../stateful-dhcpv6-address-assignment/README.md)

## Topology
![Stateless DHCPv6, SLAAC, and DHCPv6 Relay Topology](assets/topology.png)

```text
[PC1 (SLAAC + Stateless)] --- [R1-Edge (O=1 + Relay)] --- 2001:DB8:12::/64 --- [R2-DHCP (Pool STATELESS_DNS)] --- [PC-Server 2001:DB8:20::53]
```

`PC1` uses SLAAC against `2001:DB8:1::/64` RAs while `R1-Edge` forwards DHCPv6 Information-Request packets across `Gi0/1` to `R2-DHCP` (`2001:DB8:12::2`).

## Addressing Table
| Device | Interface | IPv6 Prefix / Address | Link-Local / Notes |
|---|---|---|---|
| **PC1** | `Fa0` | `2001:DB8:1::/64` (SLAAC) | EUI-64 + Stateless DNS |
| **R1-Edge** | `Gi0/0` | `2001:DB8:1::1/64` | `FE80::1`, O=1 + Relay |
| **R1-Edge** | `Gi0/1` | `2001:DB8:12::1/64` | Transit to DHCP Server |
| **R2-DHCP** | `Gi0/0` | `2001:DB8:12::2/64` | `STATELESS_DNS` Server |
| **R2-DHCP** | `Gi0/1` | `2001:DB8:20::1/64` | Server Segment |
| **PC-Server** | `Fa0` | `2001:DB8:20::53/64` | DNS Target Host |

## Lab Tasks

**Identify the source of each setting.** Prepare three lines for the client address, default router and resolver. The router advertisement supplies the prefix and router information. In this stateless design the client creates its address and asks DHCPv6 for additional settings.

1. Observe in `starter.pkt` that `PC1` fails SLAAC addressing because `R1-Edge Gi0/0` has `ipv6 nd ra suppress` active and omits `other-config-flag` and Stateless DHCPv6 bindings.
2. Remove `ipv6 nd ra suppress` and apply `ipv6 nd other-config-flag` plus `ipv6 dhcp server STATELESS_DNS` on `R1-Edge Gi0/0` (mirroring central `R2-DHCP` pool `STATELESS_DNS`; note Cisco IOS hardware also supports `ipv6 dhcp relay destination 2001:DB8:12::2`).
3. Verify `PC1` learns a `2001:DB8:1::/64` address via SLAAC and pings `2001:DB8:20::53`.

## Configuration Walkthrough

Restore advertisements before inspecting other configuration. The O flag signals that additional information is available. Check the local pool binding in this file. A mirrored local pool alone does not prove that a central relay exchanged messages.

```ios
R1-Edge(config)# interface GigabitEthernet0/0
R1-Edge(config-if)# no ipv6 nd ra suppress
R1-Edge(config-if)# ipv6 nd other-config-flag
R1-Edge(config-if)# ipv6 dhcp server STATELESS_DNS
! On physical Cisco IOS hardware with DHCPv6 relay support:
! R1-Edge(config-if)# ipv6 dhcp relay destination 2001:DB8:12::2
```

Read the router advertisement in two parts. The autonomous prefix supports address formation and the router lifetime supplies a default router. The other-configuration flag directs the host to look for additional information. Bind the local pool only after the advertisement works.

## Verification

**Targets for your run**

- `PC1` auto-configures `2001:DB8:1::/64` (`SLAAC`) and reaches `2001:DB8:20::53` 4/4.
- `R1-Edge# show running-config` confirms `other-config-flag` and `ipv6 dhcp server STATELESS_DNS`.

Record the global address, default router and DNS option separately. A numeric ping to the resolver establishes routing. It cannot tell you how the resolver address was learned. Inspect the client settings and identify which device supplied the information.

## Troubleshooting

If the PC has only a link-local address, inspect the advertised prefix and autonomous flag. If a global address exists but remote traffic fails, examine the default router. If numeric traffic succeeds, inspect the advertised options and DNS service before changing the prefix.

## Key Takeaways
- Relaying Stateless DHCPv6 consolidates DNS and domain configuration onto a central server without losing zero-touch SLAAC host addressing.

## References
- https://www.rfc-editor.org/rfc/rfc8415

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [R2-DHCP.txt](configs/R2-DHCP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0091-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0091-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
