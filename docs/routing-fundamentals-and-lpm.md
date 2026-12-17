# Routing Fundamentals: Longest-Prefix Match, Administrative Distance, and Forwarding Logic

Every Layer 3 router maintains a **Routing Information Base (RIB)** (`show ip route` / `show ipv6 route`) populated from directly connected interfaces, manually entered static routes, and dynamic routing protocols (such as OSPF or EIGRP). When an IP packet arrives, a router applies two deterministic rules—**Longest-Prefix Match** to select the winning destination path at forwarding time, and **Administrative Distance + Metric** to decide which candidate routes earn a seat in the table.

---

## 1. Installing Routes: Administrative Distance (AD) vs. Metric

When two **different routing sources** learn a path to the **exact same prefix** (e.g., both a static route and OSPF know `10.20.0.0/24`), the router installs only the source with the **lowest Administrative Distance (AD)**:

| Route Source | Default Cisco AD | Notes |
|---|---|---|
| **Connected (`C`) / Local (`L`)** | `0` | Directly configured active interface (`up/up`) |
| **Static Route (`S`)** | `1` | Manually configured; raising AD (e.g., `5` or `200`) creates a **Floating Static Route** |
| **External BGP (`B`)** | `20` | Inter-AS BGP routes |
| **Internal EIGRP (`D`)** | `90` | Cisco EIGRP internal prefixes (`170` for external `D EX`) |
| **OSPF (`O`)** | `110` | Single-area (`O`), Inter-area (`O IA`), or External (`O E1`/`O E2`) |
| **RIP (`R`)** | `120` | Legacy hop-count distance vector |
| **Internal BGP (`B`)** | `200` | Intra-AS BGP routes |
| **Unknown / Unusable** | `255` | Never installed in the routing table |

When **one single protocol** learns multiple paths to the exact same prefix (for instance, two OSPF paths to `172.16.10.0/24`), the router compares that protocol's **Metric** (lowest cumulative OSPF cost wins; exact ties install multiple routes for Equal-Cost Multipath load balancing).

---

## 2. Forwarding Time Decision: Longest-Prefix Match (LPM) Wins Everything

**Crucial Exam Rule:** Administrative Distance and Metric **never** compete between prefixes of *different* lengths! Once routes are installed in `show ip route`, a router forwarding a packet to destination `D` **always selects the route with the longest matching bit prefix (most specific subnet mask)**—even if a shorter summary route has a lower AD.

### Worked LPM Example: Packet Destined to `192.168.10.55`
Suppose `R1`'s routing table holds four routes:
1. `S* 0.0.0.0/0` via `203.0.113.1` (AD `1`, matches `0` leading bits)
2. `O  192.168.0.0/16` via `10.1.12.2` (AD `110`, matches `16` leading bits)
3. `D  192.168.10.0/24` via `10.1.13.2` (AD `90`, matches `24` leading bits)
4. `O  192.168.10.32/27` via `10.1.14.2` (AD `110`, covers `.32–.63`, matches `27` leading bits)

Because **`/27 > /24 > /16 > /0`**, `R1` forwards `192.168.10.55` out toward `10.1.14.2` (`O 192.168.10.32/27`)—even though static `0.0.0.0/0` has AD `1` and EIGRP `/24` has AD `90`!

---

## 3. Symmetric Return Paths and Next-Hop Recursion

- **Two-Way Routing Contract:** Forwarding a packet to a server succeeds only if **every router along the return path** also holds a route back to the client's source subnet. Missing return routes are the `#1` hidden cause of silent `ping` timeouts.
- **Recursive vs. Fully Specified Static Routes:** On multi-access Ethernet segments, specifying only an exit interface (`ip route 10.5.0.0 255.255.0.0 Gi0/0`) can trigger excessive Proxy ARP lookups; prefer `next-hop IP` (or both exit interface + next-hop IP, **mandatory when pointing an IPv6 route to a link-local `fe80::` next hop**).
- **Gateway of Last Resort (`0.0.0.0/0` / `::/0`):** Stub branch routers frequently point a single default route toward HQ/ISP while HQ holds specific summary/branch routes back.

---

## 4. Hands-on Exploration in Packet Tracer

- Inspect `C` and `L` connected entries in [PTL-0005: Verifying Directly Connected Networks](../labs/ip-addressing/verify-connected-networks/README.md).
- Configure dual-stack static routes in [PTL-0001: Dual-Stack IPv4 and IPv6 Static Routing](../labs/routing/dual-stack-static-routing/README.md) and multi-site routing in [PTL-0048: Multi-Site Routing with Branch Networks](../labs/routing/multi-site-routing-with-branch-networks/README.md).
- Master AD failover in [PTL-0028: Floating Static Routes and Administrative Distance](../labs/routing/floating-static-routes-and-administrative-distance/README.md).

---

## 5. Knowledge Check

### Question 1
A router's routing table contains `S 10.10.0.0/16 via 172.16.1.2`, `D 10.10.4.0/24 via 172.16.2.2`, `O 10.10.4.128/26 via 172.16.3.2`, and `S* 0.0.0.0/0 via 172.16.9.2`. Which next-hop IP will the router choose for a packet addressed to `10.10.4.140`?
- A) `172.16.1.2` (lowest AD static route `/16`)
- B) `172.16.2.2` (EIGRP `/24`)
- C) `172.16.3.2` (OSPF `/26` Longest-Prefix Match covering `.128–.191`)
- D) `172.16.9.2` (default route)

**Answer:** C  
**Explanation:** Longest-Prefix Match always selects the most specific matching prefix (`/26` over `/24`, `/16`, and `/0`) regardless of Administrative Distance.

### Question 2
`R1` learns the **exact same prefix** `192.168.50.0/24` simultaneously from OSPF (AD `110`, cost `20`), Internal EIGRP (AD `90`, metric `28160`), and a floating static route configured with `ip route 192.168.50.0 255.255.255.0 10.0.0.2 130`. Which route enters `R1`'s routing table?
- A) OSPF (lowest numeric metric `20`)
- B) Internal EIGRP (lowest Administrative Distance `90`)
- C) Floating static route (static always beats dynamic protocols)
- D) All three are installed simultaneously

**Answer:** B  
**Explanation:** Because the prefix length (`/24`) is identical across different routing sources, the router compares Administrative Distance (`90 < 110 < 130`) and installs Internal EIGRP.

### Question 3
In Cisco IOS `show ip route` output, what does a **`/32` route tagged with code `L`** represent?
- A) A learned OSPF external route
- B) The router's own local IP address configured on an active interface
- C) A loopback failure alarm
- D) A legacy classful route summary

**Answer:** B  
**Explanation:** IOS generates `/32` Local (`L`) host routes for IP addresses configured directly on its active interfaces so control-plane traffic addressed to the router itself terminates cleanly.

### Question 4
What Administrative Distance should you append to a backup static route so it stays hidden while OSPF (`AD 110`) is healthy and automatically takes over if OSPF loses the prefix?
- A) `1`
- B) `90`
- C) `115` (any value `> 110` and `< 255`)
- D) `255`

**Answer:** C  
**Explanation:** Setting an AD strictly higher than OSPF (`110`)—such as `115` or `120`—keeps the floating static backup out of the active RIB until OSPF withdraws its route.

### Question 5
When configuring an IPv6 static route whose next hop is a neighbor router's link-local address (`fe80::2`), what extra parameter is mandatory on Cisco IOS?
- A) The outbound **exit interface** (e.g., `ipv6 route 2001:db8:2::/64 GigabitEthernet0/1 fe80::2`)
- B) An IPv4 wildcard mask
- C) A 32-bit OSPF Router ID
- D) Disabled `ipv6 unicast-routing`

**Answer:** A  
**Explanation:** Because `fe80::/10` link-local addresses share the same prefix across every physical link on a router, IOS requires the exit interface to disambiguate which link leads to `fe80::2`.

---

## 6. References
- [RFC 4632 — Classless Inter-domain Routing (Longest-Prefix Match)](https://www.rfc-editor.org/info/rfc4632/)
- [Cisco IOS IP Routing Selection & Administrative Distance Guide](https://www.cisco.com/c/en/us/support/docs/ip/border-gateway-protocol-bgp/15986-admin-distance.html)
