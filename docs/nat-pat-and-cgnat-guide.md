# NAT, PAT Overload, Static Publishing, and CGNAT Explained

Because **RFC 1918** private IPv4 ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are not globally routable across the public Internet, edge routers use **Network Address Translation (NAT, RFC 3022)** to rewrite private source/destination addresses into registered public IPv4 addresses—and **Port Address Translation (PAT)** to multiplex thousands of internal endpoints behind a single WAN IP.

---

## 1. The Four Cisco NAT Terminology Addresses

Mastering Cisco NAT (`show ip nat translations`) hinges on separating **Inside vs. Outside** (location relative to the enterprise) and **Local vs. Global** (how the packet looks *inside* the LAN vs. *outside* on the Internet):

| Term | Exact Meaning | Example |
|---|---|---|
| **Inside Local** | Real private IP of your internal host | `192.168.10.25` |
| **Inside Global** | Public IP representing your internal host to the Internet | `203.0.113.10` |
| **Outside Global** | Real public IP of a remote external server | `198.51.100.80` |
| **Outside Local** | IP of the external server as viewed from inside (almost always equals Outside Global) | `198.51.100.80` |

---

## 2. Static NAT vs. Dynamic NAT Pool vs. PAT (Overload)

| Mode | Address Mapping | Scale & Use Case | Key IOS Command Pattern |
|---|---|---|---|
| **Static NAT (1:1)** | Fixed one private IP ↔ one public IP | Publishing an internal server (web/mail) reachable from the Internet | `ip nat inside source static 192.168.50.10 203.0.113.20` |
| **Static PAT (Port Forward)** | One public IP:port ↔ specific private IP:port | Publishing HTTP (`:80`) on Web-01 and SSH (`:2222 -> :22`) using one public IP | `ip nat inside source static tcp 192.168.50.10 80 203.0.113.1 80` |
| **Dynamic NAT Pool** | Dynamic `1:1` lease from a public pool | Legacy pool sharing; stalls once pool is exhausted! | `ip nat inside source list 1 pool PUB_POOL` |
| **PAT (`overload`)** | **Many-to-One** using unique Layer 4 TCP/UDP source ports | Standard enterprise & SOHO edge allowing thousands of clients over 1 WAN IP | `ip nat inside source list NAT_ACL interface Gi0/1 overload` |

---

## 3. Mandatory `ip nat inside` / `outside` Boundaries & Order of Operations

Even if your NAT rule and ACL are syntactically perfect, **zero translations occur** unless the edge router interfaces carry explicit role markers:
- LAN-facing interface(s) or ROAS subinterfaces: `ip nat inside`
- ISP/WAN-facing interface: `ip nat outside`

**Inside -> Outside Order of Operations:** Packet arrives on `inside` interface -> Routing lookup occurs **FIRST** -> NAT translates Source IP/Port (**PAT**). If there is no route out `outside`, NAT never runs!  
**Outside -> Inside Order of Operations:** Packet arrives on `outside` interface -> NAT translates Destination IP/Port **FIRST** -> Routing lookup occurs afterward to reach the internal server.

---

## 4. Carrier-Grade NAT (CGNAT) and Why IPv6 Eliminates NAT

When ISPs ran out of IPv4 `/32` addresses for residential broadband, **RFC 6598** reserved `100.64.0.0/10` for **Carrier-Grade NAT (CGNAT / NAT444)**—placing a second layer of ISP PAT in front of customer routers. Double NAT breaks inbound port forwarding and complicates peer-to-peer protocols, which is why modern deployments prioritize dual-stack **IPv6** where hosts receive end-to-end globally unique addresses with firewall policy instead of address rewriting.

---

## 5. Hands-on Exploration in Packet Tracer

- Configure edge PAT overload in [PTL-0020: IPv4 Dynamic PAT at the Edge](../labs/network-services/ipv4-dynamic-pat-at-the-edge/README.md).
- Publish DMZ/inside servers cleanly in [PTL-0021: Static NAT and Inside Server Publishing](../labs/network-services/static-nat-and-inside-server-publishing/README.md).
- Diagnose inverted inside/outside roles and ACL mismatches in [PTL-0043: NAT and PAT Troubleshooting Challenge](../labs/network-services/nat-and-pat-troubleshooting-challenge/README.md).

---

## 6. Knowledge Check

### Question 1
In `show ip nat translations`, an internal PC (`192.168.10.25`) browses `198.51.100.80` through an edge router whose WAN IP is `203.0.113.5`. What does **`203.0.113.5`** represent in Cisco NAT terminology?
- A) Inside Local
- B) Inside Global
- C) Outside Local
- D) Outside Global

**Answer:** B  
**Explanation:** The public WAN IP representing an internal host on the outside Internet is its **Inside Global** address.

### Question 2
An administrator configures `ip nat inside source list 10 interface Gi0/1` without the **`overload`** keyword when 40 PCs share one WAN IP. What happens after the first PC opens a connection?
- A) All 40 PCs connect simultaneously via random ports
- B) Subsequent PCs fail to translate because omitting `overload` maps 1:1 instead of PAT
- C) IOS automatically switches to Static NAT
- D) DHCP leases expire immediately

**Answer:** B  
**Explanation:** Without `overload`, IOS treats `interface Gi0/1` as a 1-address dynamic pool rather than Port Address Translation, exhausting after the first host.

### Question 3
Which IPv4 prefix did IANA allocate in **RFC 6598** specifically for ISP **Carrier-Grade NAT (CGNAT)** shared address space?
- A) `10.0.0.0/8`
- B) `169.254.0.0/16`
- C) `100.64.0.0/10`
- D) `172.16.0.0/12`

**Answer:** C  
**Explanation:** `100.64.0.0/10` (`100.64.0.0` – `100.127.255.255`) is reserved for ISP CGNAT deployments without colliding with customer RFC 1918 networks.

### Question 4
If an edge router ACL `NAT_LAN` mistakenly states `permit 192.168.1.0 0.0.0.255` instead of covering `192.168.10.0/24`, what appears in `show ip nat translations` when a `192.168.10.50` client pings the ISP?
- A) Static translations appear instead
- B) No dynamic entries are created for `192.168.10.50`, and private source packets leave untranslated (dropped by ISP)
- C) The router switches to IPv6 automatically
- D) `ip nat inside` disables itself

**Answer:** B  
**Explanation:** Only packets matching the NAT ACL qualify for translation; mismatched subnets bypass NAT completely.

### Question 5
When configuring Static NAT to publish an internal HTTP server (`10.0.20.50`) at public IP `203.0.113.50`, which destination IP address must an **inbound ACL (`ip access-group ... in`)** on the router's **outside** interface permit?
- A) `10.0.20.50` (the Inside Local IP, because NAT always translates before inbound ACLs)
- B) `203.0.113.50` (the Inside Global IP, because Cisco IOS evaluates an `outside` input ACL before Outside-to-Inside NAT translation)
- C) `127.0.0.1`
- D) `255.255.255.255`

**Answer:** B  
**Explanation:** Under Cisco IOS NAT order of operations for Outside-to-Inside traffic, the router checks an `outside` interface's inbound ACL **before** translating the destination address, so the ACL sees the public Inside Global IP (`203.0.113.50`). An outbound ACL on the `inside` interface, by contrast, runs *after* translation and sees `10.0.20.50`.

---

## 7. References
- [RFC 3022 — Traditional IP Network Address Translator (Traditional NAT)](https://www.rfc-editor.org/info/rfc3022/)
- [RFC 6598 — IANA-Reserved IPv4 Prefix for Shared Address Space (CGNAT)](https://www.rfc-editor.org/info/rfc6598/)
- [Cisco IOS NAT Order of Operation Reference](https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/6209-5.html)
