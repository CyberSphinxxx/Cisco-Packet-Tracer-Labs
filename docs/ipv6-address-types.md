# IPv6 Address Types, Compression Rules, and Neighbor Discovery

Internet Protocol version 6 (**IPv6**) replaces 32-bit IPv4 addresses with a **128-bit** address space engineered to eliminate public address exhaustion, simplify hierarchical aggregation, remove legacy NAT bottlenecks, and automate host configuration through **Neighbor Discovery Protocol (NDP)**. This guide aligns with **USTP IT222 Module 12** and **CCNA 200-301 Domain 1.0**.

---

## 1. 128-Bit Structure and RFC 5952 Text Representation

An IPv6 address is written as **eight 16-bit hexadecimal groups (hextets)** separated by colons (`:`), totaling `8 × 16 = 128` bits. Because full expansion is verbose (`2001:0db8:0000:0000:0001:0000:0000:0001`), **RFC 5952** standardizes two compression rules:

1. **Omit Leading Zeros Within Each Hextet:** Drop any leading `0` characters inside each 4-hex-digit block while leaving at least one digit (`0db8` -> `db8`, `0000` -> `0`). Never drop trailing zeros (`0a00` stays `a00`, not `a`).
2. **Compress One Contiguous All-Zero Run with `::`:** Replace the **longest** run of **two or more** consecutive all-zero hextets with a double colon (`::`).
   - Because `::` only appears **once** per address, you must never compress two separate runs.
   - If two zero runs tie in length, compress the **leftmost** run (`2001:0db8:0000:0000:0001:0000:0000:0001` becomes `2001:db8::1:0:0:1`).
   - Never use `::` to shorten a single `:0:` hextet.
3. **Lowercase Hexadecimal:** RFC 5952 recommends lowercase letters (`a`–`f`) for canonical text output.

| Uncompressed Form | Intermediate (Rule 1) | Canonical RFC 5952 Form |
|---|---|---|
| `2001:0DB8:0000:0010:0000:0000:0000:0001` | `2001:db8:0:10:0:0:0:1` | `2001:db8:0:10::1` |
| `fe80:0000:0000:0000:021a:2bff:fe3c:4d5e` | `fe80:0:0:0:21a:2bff:fe3c:4d5e` | `fe80::21a:2bff:fe3c:4d5e` |
| `0000:0000:0000:0000:0000:0000:0000:0001` | `0:0:0:0:0:0:0:1` | `::1` |

---

## 2. Core IPv6 Address Types (No Broadcast in IPv6)

Unlike IPv4, **IPv6 does not use broadcast addresses**. Any one-to-all local exchange uses targeted **multicast** groups instead.

| Address Type | Prefix | Routing Scope | Primary Purpose |
|---|---|---|---|
| **Global Unicast (GUA)** | `2000::/3` (e.g., `2001:db8::/32` for docs) | Globally routable | Equivalent to IPv4 public unicast addresses; assigned to hosts and routers by RIRs/ISPs. |
| **Unique Local (ULA)** | `fc00::/7` (typically `fd00::/8`) | Organization-local only | Non-Internet-routable internal site addressing (RFC 4193); generated with a random 40-bit global ID to prevent merge collisions. |
| **Link-Local Unicast (LLA)** | `fe80::/10` (`fe80::/64` in practice) | Single Layer 2 link | Automatically assigned on every IPv6-enabled interface; routers use LLAs as next hops and default gateways without consuming global space. |
| **Unspecified / Loopback** | `::/128` / `::1/128` | Non-routed / Host-local | `::` indicates absence of an address during DAD/DHCPv6; `::1` tests the local TCP/IP stack. |
| **Multicast** | `ff00::/8` | Link-local (`ff02::/16`) or wider | One-to-many delivery (`ff02::1` All-Nodes, `ff02::2` All-Routers, `ff02::5`/`6` OSPFv3, `ff02::1:ff00:0/104` Solicited-Node). |
| **Anycast** | Drawn from Unicast (`2000::/3`) | Nearest topological node | Configured identically on multiple routers/servers; routing delivers packets to the closest instance. |

### GUA `/64` Subnet Layout and Modified EUI-64
Standard IPv6 LANs use a **`/64` boundary**: `48` bits of Global Routing Prefix + `16` bits of Subnet ID (`65,536` `/64` subnets per `/48` site) + `64` bits of Interface ID.

Devices can form a 64-bit Interface ID either randomly (**RFC 8064 / RFC 8981** privacy/opaque IDs, standard on modern desktop OSes) or via **Modified EUI-64** (classic Cisco IOS default with `slaac`/EUI-64):
1. Split the 48-bit MAC address in half (after the first 3 bytes).
2. Insert `FF:FE` in the middle to reach 64 bits.
3. Flip the **Universal/Local (U/L) bit** (bit 6 from the left, `XOR 0x02` on the first byte): e.g., `00:1a:2b:3c:4d:5e` -> `021a:2bff:fe3c:4d5e`.

---

## 3. Neighbor Discovery Protocol (NDP) and SLAAC

IPv6 replaces IPv4 ARP with **ICMPv6 Neighbor Discovery Protocol (NDP, RFC 4861)** using five core message types:

1. **Router Solicitation (RS, Type 133):** Sent by a booting host to `ff02::2` asking local routers for prefix information.
2. **Router Advertisement (RA, Type 134):** Sent periodically or on-demand by routers (`ipv6 unicast-routing` required on IOS) to `ff02::1`, carrying the `/64` network prefix, default gateway LLA, and **M/O flags**:
   - **`M=0, O=0` (Pure SLAAC):** Host auto-generates its own GUA from the RA prefix and needs no DHCPv6 server.
   - **`M=0, O=1` (Stateless DHCPv6):** Host uses SLAAC for its IPv6 address and queries a DHCPv6 server only for options such as DNS servers.
   - **`M=1` (Stateful DHCPv6):** Host requests both its IPv6 address and options from a DHCPv6 server (configured on IOS via `ipv6 nd managed-config-flag`).
3. **Neighbor Solicitation (NS, Type 135) & Neighbor Advertisement (NA, Type 136):** Perform Layer 3-to-MAC resolution using the **Solicited-Node Multicast** address (`ff02::1:ffXX:XXXX`, matching the target's last 24 bits) instead of flooding every node with broadcast ARP. Also power **Duplicate Address Detection (DAD)**.
4. **Redirect (Type 137):** Advises a host of a better first-hop router on the same link.

---

## 4. Hands-on Exploration in Packet Tracer

Practice configuring and troubleshooting IPv6 addressing in the repository:
- Derive SLAAC addresses and inspect NDP neighbor tables in [PTL-0026: IPv6 SLAAC and Neighbor Discovery](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md).
- Configure managed DHCPv6 address assignment in [PTL-0033: Stateful DHCPv6 Address Assignment](../labs/network-services/stateful-dhcpv6-address-assignment/README.md).
- Troubleshoot dual-stack static and default routes in [PTL-0027: IPv6 Static and Default Route Troubleshooting](../labs/routing/ipv6-static-and-default-routing-troubleshooting/README.md) and [PTL-0054: Dual-Stack IPv4 and IPv6 Branch Network](../labs/routing/dual-stack-ipv4-and-ipv6-branch-network/README.md).

---

## 5. Knowledge Check

### Question 1
According to RFC 5952, what is the canonical compressed form of `2001:0db8:0000:0000:0042:0000:0000:0001`?
- A) `2001:db8::42::1`
- B) `2001:db8::42:0:0:1`
- C) `2001:db8:0:0:42::1`
- D) `2001:db8::0042::1`

**Answer:** B  
**Explanation:** A double colon (`::`) may only appear once in an IPv6 address. When two all-zero runs have the same length (two hextets each), RFC 5952 specifies compressing the leftmost run and representing the second run with single zeros (`:0:0:`).

### Question 2
Which IPv6 address prefix is automatically generated on every IPv6-enabled interface, serves as the local next-hop gateway address in Router Advertisements, and is never forwarded off its Layer 2 link?
- A) `fc00::/7` (Unique Local)
- B) `2000::/3` (Global Unicast)
- C) `fe80::/10` (Link-Local)
- D) `ff02::/16` (Link-Local Multicast)

**Answer:** C  
**Explanation:** Link-Local Unicast addresses (`fe80::/10`) are mandatory on every IPv6 interface and are confined to a single Layer 2 segment. Hosts use the router's link-local address as their default gateway.

### Question 3
Which Cisco IOS global configuration command must be enabled on a router before it will forward IPv6 packets or transmit ICMPv6 Router Advertisements (RAs) for SLAAC?
- A) `ipv6 enable`
- B) `ipv6 unicast-routing`
- C) `ipv6 nd autoconfig default`
- D) `ip routing`

**Answer:** B  
**Explanation:** By default, Cisco IOS routers do not route IPv6 traffic or originate Router Advertisements until `ipv6 unicast-routing` is configured globally.

### Question 4
A router interface sends Router Advertisements with `M=1` and `O=1` (`ipv6 nd managed-config-flag`). How should an IPv6 client host acquire its Global Unicast Address?
- A) Derive the address via Modified EUI-64 without contacting any server
- B) Request a managed address lease and configuration options from a Stateful DHCPv6 server
- C) Self-assign a `169.254.0.0/16` APIPA fallback address
- D) Query ARP at `FF:FF:FF:FF:FF:FF` for the gateway address

**Answer:** B  
**Explanation:** When the `M` (Managed Address Configuration) flag is set to `1` in an RA, hosts contact a stateful DHCPv6 server to obtain both an IPv6 address and additional parameters such as DNS server addresses.

### Question 5
What solicited-node multicast address corresponds to the unicast address `2001:db8:10::ab:1234` during Neighbor Discovery address resolution?
- A) `ff02::1`
- B) `ff02::2`
- C) `ff02::1:ffab:1234`
- D) `fe80::1:ffab:1234`

**Answer:** C  
**Explanation:** Solicited-node multicast addresses combine the fixed `ff02::1:ff00:0/104` prefix with the last 24 bits (`ab:1234`) of the target unicast or anycast address.

---

## 6. References
- [RFC 4291 — IP Version 6 Addressing Architecture](https://www.rfc-editor.org/info/rfc4291/)
- [RFC 5952 — A Recommendation for IPv6 Address Text Representation](https://www.rfc-editor.org/info/rfc5952/)
- [RFC 4861 — Neighbor Discovery for IP version 6 (IPv6)](https://www.rfc-editor.org/info/rfc4861/)
- [RFC 4862 — IPv6 Stateless Address Autoconfiguration (SLAAC)](https://www.rfc-editor.org/info/rfc4862/)
- [RFC 4193 — Unique Local IPv6 Unicast Addresses](https://www.rfc-editor.org/info/rfc4193/)
