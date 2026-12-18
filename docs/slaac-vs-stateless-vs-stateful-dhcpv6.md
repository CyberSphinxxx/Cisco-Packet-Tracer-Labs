# SLAAC vs. Stateless DHCPv6 vs. Stateful DHCPv6 Comparison

IPv6 removes IPv4 broadcasts entirely, offering three distinct ways to deliver `/64` prefix addresses, default gateways, and DNS resolver information using ICMPv6 **Router Advertisements (RAs)** (`M` and `O` flags) alongside optional **DHCPv6** (UDP `546/547`).

---

## Comparison Matrix

| Mode | RA `M` Flag | RA `O` Flag | Prefix Address Source | DNS & Domain Option Source | Default Gateway Source |
| --- | --- | --- | --- | --- | --- |
| **Pure SLAAC** | `0` | `0` | Router RA `/64` + host IID / EUI-64 | Manual / RA RDNSS (RFC 8106) | Router RA `fe80::` Link-Local |
| **Stateless DHCPv6** | `0` | `1` (`other-config-flag`) | Router RA `/64` + host IID | DHCPv6 Server (`dns-server`) | Router RA `fe80::` Link-Local |
| **Stateful DHCPv6** | `1` (`managed-config-flag`) | `0` or `1` | DHCPv6 Server pool (`address prefix`) | DHCPv6 Server (`dns-server`) | Router RA `fe80::` Link-Local |

---

## Critical Operational Facts (Including Packet Tracer 9.0.1 Behavior)

1. **Default Gateway Always Comes from Router Advertisements:** Unlike DHCPv4 option `3` (`default-router`), DHCPv6 does **not** carry a default gateway option—even in Stateful DHCPv6, clients install their default gateway from the router's `fe80::` RA message.
2. **Global `ipv6 unicast-routing` Is Mandatory:** Routers never send RAs or act as SLAAC gateways unless `ipv6 unicast-routing` is configured globally.
3. **Packet Tracer 9.0.1 Note:** On `C2900` IOS 15.1(4)M5, configure `ipv6 nd other-config-flag` and `ipv6 dhcp server <pool>` directly on the router LAN interface for Stateless DHCPv6 DNS delivery (since `ipv6 dhcp relay destination` is omitted on that IOS image).

Practice all three modes in [PTL-0026 IPv6 SLAAC & Neighbor Discovery](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md), [PTL-0033 Stateful DHCPv6](../labs/network-services/stateful-dhcpv6-address-assignment/README.md), and [PTL-0091 Stateless DHCPv6 & SLAAC](../labs/network-services/stateless-dhcpv6-slaac-and-dhcpv6-relay/README.md).
