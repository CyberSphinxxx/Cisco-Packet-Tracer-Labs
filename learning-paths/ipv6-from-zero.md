# IPv6 from Zero

Leave NAT workarounds behind and master 128-bit IPv6 from scratch: canonical hex compression, Link-Local vs. Global Unicast scopes, Neighbor Discovery, SLAAC, DHCPv6, dual-stack static routes, and **OSPFv3** (`~12–16 hours` total).

- **Who This Serves:** Learners who understand basic IPv4 and want complete confidence designing and troubleshooting IPv6 topologies.

---

## Stage 1: Address Anatomy, Compression & Scope Types

Learn why IPv6 eliminates broadcast traffic and how interfaces obtain addresses automatically.

1. **[IPv6 Address Types, Compression Rules, and NDP](../docs/ipv6-address-types.md)**
   *Concept:* Apply RFC 5952 compression rules, compare `2000::/3` (GUA), `fc00::/7` (ULA), `fe80::/10` (Link-Local), and trace `RS`/`RA`/`NS`/`NA` exchanges.
2. **[PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md)**
   *Lab:* Configure your first dual-stack IPv4 + IPv6 router interfaces (`2001:db8:...` + `fe80::1 link-local`).
3. **[PTL-0026: IPv6 SLAAC and Neighbor Discovery](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md)**
   *Lab:* Enable `ipv6 unicast-routing`, watch Router Advertisements populate `/64` GUA hosts automatically, and inspect `show ipv6 neighbors`.

*Stage 1 Checkpoint:* Compress five expanded 128-bit addresses by hand and derive an EUI-64 Interface ID from a 48-bit MAC address.

---

## Stage 2: Stateful DHCPv6, Static Routing & Link-Local Next Hops

Deploy managed IPv6 address pools and route dual-stack subnets reliably across WAN links.

4. **[PTL-0033: Stateful DHCPv6 Address Assignment](../labs/network-services/stateful-dhcpv6-address-assignment/README.md)**
   *Lab:* Toggle `ipv6 nd managed-config-flag` (`M=1`), lease addresses and DNS via Cisco IOS DHCPv6 pools, and verify client DUID bindings.
5. **[PTL-0001: Dual-Stack IPv4 and IPv6 Static Routing](../labs/routing/dual-stack-static-routing/README.md)**
   *Lab:* Build parallel IPv4 + IPv6 static routes across multiple routers.
6. **[PTL-0027: IPv6 Static and Default Route Troubleshooting](../labs/routing/ipv6-static-and-default-routing-troubleshooting/README.md)**
   *Lab:* Fix missing `ipv6 unicast-routing`, missing exit interfaces on `fe80::` next-hop routes, and asymmetric `::/0` return paths.

*Stage 2 Checkpoint:* Pass NetWaypoint Practice Center drill `topic-ipv6-addressing` and `skills-dual-stack` without hints.

---

## Stage 3: Enterprise Dual-Stack Branches & OSPFv3

Scale IPv6 to dynamic link-state routing and enterprise branch operations.

7. **[PTL-0034: Single-Area OSPFv3 for IPv6](../labs/routing/single-area-ospfv3-for-ipv6/README.md)**
   *Lab:* Configure `ipv6 router ospf`, dotted-decimal 32-bit Router IDs, and interface-level Area 0 activation (`ipv6 ospf 1 area 0`).
8. **[PTL-0054: Dual-Stack IPv4 and IPv6 Branch Network](../labs/routing/dual-stack-ipv4-and-ipv6-branch-network/README.md)**
   *Lab:* Operate simultaneous IPv4 and IPv6 branch transit routing and isolate next-hop faults cleanly.
9. **[PRJ-DUALSTACK: IPv6 Dual-Stack Enterprise Migration Capstone](../projects/ipv6-dual-stack-enterprise-migration/README.md)**
   *Capstone:* Pair OSPFv3 IPv6 routing, SLAAC + Stateless DHCPv6, and parallel IPv4 OSPFv2 + HSRP gateway redundancy.
