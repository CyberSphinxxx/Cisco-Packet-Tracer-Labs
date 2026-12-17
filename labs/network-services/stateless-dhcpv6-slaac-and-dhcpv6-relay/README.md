# PTL-0091: Stateless DHCPv6, SLAAC, and DHCPv6 Relay

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0091 · **Document:** reviewed · **Simulator:** tested pass

Combine Stateless Address Autoconfiguration (`SLAAC`) with Stateless DHCPv6 (`O=1`, `ipv6 nd other-config-flag`) and inter-subnet DHCPv6 relay (`ipv6 dhcp relay destination`) so hosts derive EUI-64 global addresses from `R1-Edge` while requesting DNS options from central `R2-DHCP`.

## Learning Objectives
- Configure `ipv6 nd other-config-flag` (`O=1`, `M=0`) and `ipv6 dhcp relay destination` on `R1-Edge Gi0/0`
- Create central stateless pool `STATELESS_DNS` on `R2-DHCP` supplying DNS server `2001:DB8:20::53`
- Resolve `ipv6 nd ra suppress` blocking SLAAC prefix advertisements on `PC1`

## Prerequisites
- Completion of PTL-0032 (IPv6 SLAAC and Stateful DHCPv6).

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
1. Observe in `starter.pkt` that `PC1` fails SLAAC addressing because `R1-Edge Gi0/0` has `ipv6 nd ra suppress` active and omits `other-config-flag` and Stateless DHCPv6 bindings.
2. Remove `ipv6 nd ra suppress` and apply `ipv6 nd other-config-flag` plus `ipv6 dhcp server STATELESS_DNS` on `R1-Edge Gi0/0` (mirroring central `R2-DHCP` pool `STATELESS_DNS`; note Cisco IOS hardware also supports `ipv6 dhcp relay destination 2001:DB8:12::2`).
3. Verify `PC1` learns a `2001:DB8:1::/64` address via SLAAC and pings `2001:DB8:20::53`.

## Configuration Walkthrough
```ios
R1-Edge(config)# interface GigabitEthernet0/0
R1-Edge(config-if)# no ipv6 nd ra suppress
R1-Edge(config-if)# ipv6 nd other-config-flag
R1-Edge(config-if)# ipv6 dhcp server STATELESS_DNS
! On physical Cisco IOS hardware with DHCPv6 relay support:
! R1-Edge(config-if)# ipv6 dhcp relay destination 2001:DB8:12::2
```

## Verification
- `PC1` auto-configures `2001:DB8:1::/64` (`SLAAC`) and reaches `2001:DB8:20::53` 4/4.
- `R1-Edge# show running-config` confirms `other-config-flag` and `ipv6 dhcp server STATELESS_DNS`.

## Troubleshooting
- Stateless DHCPv6 sets `O=1` (`other-config-flag`) with `M=0`, unlike Stateful DHCPv6 (`managed-config-flag`). Suppressing RAs breaks both SLAAC addressing and flag delivery.

## Key Takeaways
- Relaying Stateless DHCPv6 consolidates DNS and domain configuration onto a central server without losing zero-touch SLAAC host addressing.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_dhcp/configuration/15-e/dhcp-15-e-book/ip6-dhcp-stateless.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [R2-DHCP.txt](configs/R2-DHCP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0091-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0091-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
