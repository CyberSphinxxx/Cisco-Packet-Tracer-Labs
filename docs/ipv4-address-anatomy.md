# IPv4 Address Anatomy, Classes, and Default Gateway Decisions

This lesson explores the structure of **IPv4 Addresses**, historical **Classful Addressing**, **Private vs. Public Address Spaces (RFC 1918)**, and the decision logic hosts use to forward traffic to a **Default Gateway**. This lesson aligns with **USTP IT222 Modules 08 & 11** and **CCNA 200-301 Domain 1.0**.

---

## 1. 32-Bit IPv4 Address Anatomy

An IPv4 address consists of 32 binary bits divided into four 8-bit octets separated by decimal dots:

```
Decimal:       192     .     168     .      10     .       1
Binary:     11000000   .  10101000   .   00001010  .   00000001
```

### The Three IP Communication Types
- **Unicast:** One-to-one delivery from a single source host to a specific destination host interface.
- **Broadcast:** One-to-all delivery on an IPv4 subnet. The limited broadcast `255.255.255.255` stays on the local link. A subnet-directed broadcast such as `192.168.10.255` for `192.168.10.0/24` is different. Routers disable forwarding of directed broadcasts by default (RFC 2644).
- **Multicast:** One-to-many delivery from a source host to a dynamically subscribed group of endpoints (IPv4 range `224.0.0.0` to `239.255.255.255`).

---

## 2. Legacy Classful vs. Modern Classless (CIDR) Addressing

Historically (RFC 790 in 1981), IPv4 was partitioned into rigid address classes based on the leading bits of the first octet:

| Class | Leading Bits | 1st Octet Range | Default Mask | Total Networks | Hosts per Network | Historical Use |
|---|---|---|---|---|---|---|
| **Class A** | `0...` | `1` to `126` | `/8` (`255.0.0.0`) | 126 | 16,777,214 | Massive multinational corporations |
| **Class B** | `10...` | `128` to `191` | `/16` (`255.255.0.0`) | 16,384 | 65,534 | Universities, large regional organizations |
| **Class C** | `110...` | `192` to `223` | `/24` (`255.255.255.0`) | 2,097,152 | 254 | Small businesses, individual offices |
| **Class D** | `1110...` | `224` to `239` | N/A | N/A | N/A | Multicast groups (OSPF, RIP, video streams) |
| **Class E** | `1111...` | `240` to `255` | N/A | N/A | N/A | Experimental and research reservations |

*Note:* `127.0.0.0/8` is reserved for internal loopback testing (e.g., `127.0.0.1` refers to localhost).

Classful addressing caused massive depletion of IPv4 addresses because organizations requiring 300 hosts were forced to take an entire Class B block (65,534 addresses), wasting over 65,000 addresses. In 1993, **Classless Inter-Domain Routing (CIDR)** abolished fixed classes, allowing subnet masks to be placed on arbitrary bit boundaries.

---

## 3. Public vs. Private IPv4 Spaces (RFC 1918)

To prolong IPv4 availability, RFC 1918 designated three private address blocks that are **not routable** across the public Internet:

| Private Address Block | CIDR Prefix | Total Addresses | Typical Application |
|---|---|---|---|
| `10.0.0.0` – `10.255.255.255` | `10.0.0.0/8` | 16,777,216 | Large enterprise corporate campuses |
| `172.16.0.0` – `172.31.255.255` | `172.16.0.0/12` | 1,048,576 | Medium-sized enterprises and datacenters |
| `192.168.0.0` – `192.168.255.255`| `192.168.0.0/16` | 65,536 | Small office / home office (SOHO) networks |

### Other Reserved IPv4 Ranges
- **APIPA (Automatic Private IP Addressing):** `169.254.0.0/16` (RFC 3927). When a client fails to obtain an IP from a DHCP server, the OS self-assigns an address in this range, allowing local peer communication but zero routing.
- **CGNAT (Carrier-Grade NAT):** `100.64.0.0/10` (RFC 6598), used by ISPs to share public addresses across residential customers.

---

## 4. How End Devices Make Gateway Forwarding Decisions

The host uses its routing table to choose a next hop. In this example, it has one directly connected subnet and one default route:

```text
Does the destination match the directly connected prefix?
        YES                                      NO
Resolve destination MAC via ARP           Resolve default gateway MAC via ARP
Send Ethernet frame to destination       Send Ethernet frame to default gateway
```

1. **Local Traffic:** The destination host resides on the same IP subnet. The sender broadcasts an ARP request for the *destination host's* MAC address and delivers the frame directly across the local switch.
2. **Remote Traffic:** The destination host resides on a different network (e.g., reaching a web server at `8.8.8.8` from `192.168.1.50`). The sender recognizes that it cannot directly communicate with the remote host. It looks up its configured **Default Gateway** IP address (the router interface on the local subnet), resolves the *gateway's* MAC address via ARP, and encapsulates the packet in a frame addressed to the router's physical MAC address.

---

## 5. Hands-on Exploration in Packet Tracer

Observe gateway routing and NAT edge translation in the repository:
- Follow default gateway configuration and misconfiguration diagnosis in [PTL-0014: Default Gateway Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md).
- Practice enterprise RFC 1918 private-to-public address translation in [PTL-0020: IPv4 Dynamic PAT at the Edge](../labs/network-services/ipv4-dynamic-pat-at-the-edge/README.md).

---

## 6. Knowledge Check

### Question 1
Which RFC defines the private IPv4 address ranges reserved for internal enterprise networks and prohibited from being routed across the public Internet?
- A) RFC 791
- B) RFC 1918
- C) RFC 2616
- D) RFC 3021

**Answer:** B  
**Explanation:** RFC 1918 allocates the three private address spaces: `10.0.0.0/8`, `172.16.0.0/12`, and `192.168.0.0/16`. These prefixes can be routed internally. When a host uses NAT to reach the public Internet, packets cross the public network with the translated address.

### Question 2
A Windows client workstation fails to contact a DHCP server and self-assigns the IP address `169.254.12.88`. What type of IPv4 address is this?
- A) Public Unicast Address
- B) Automatic Private IP Addressing (APIPA)
- C) Carrier-Grade NAT (CGNAT)
- D) Loopback Address

**Answer:** B  
**Explanation:** The range `169.254.0.0/16` is designated for APIPA (link-local). When an operating system cannot obtain an IP address via DHCP and has no static configuration, it automatically picks an IP in this range to maintain local peer connectivity.

### Question 3
What is the primary role of a Default Gateway on a local computer network?
- A) To assign dynamic IP addresses to workstations on demand.
- B) To provide a router interface on the local subnet that forwards packets destined for remote networks.
- C) To translate domain names into numerical IP addresses.
- D) To filter broadcast frames out of the local switch fabric.

**Answer:** B  
**Explanation:** The Default Gateway is the Layer 3 router interface on the local network segment. When a host needs to transmit data to any IP address located outside its own subnet, it sends the packets to the Default Gateway for routing.

### Question 4
If a host with IP `192.168.1.100/24` needs to send an IP packet to a web server at `203.0.113.50`, what destination MAC address does the host place in the Layer 2 Ethernet frame?
- A) The MAC address of the web server (`203.0.113.50`)
- B) The Layer 2 broadcast address `FF:FF:FF:FF:FF:FF`
- C) The MAC address of the host's configured Default Gateway
- D) The multicast MAC address `01:00:5E:00:00:01`

**Answer:** C  
**Explanation:** Because `203.0.113.50` is on a remote network, the sending host cannot communicate with it directly at Layer 2. The host encapsulates the packet in a frame addressed to the MAC address of its Default Gateway router.

### Question 5
What is the default subnet mask for a legacy Class B IPv4 network?
- A) `255.0.0.0` (`/8`)
- B) `255.255.0.0` (`/16`)
- C) `255.255.255.0` (`/24`)
- D) `255.255.255.252` (`/30`)

**Answer:** B  
**Explanation:** Legacy Class B networks (first octet `128` through `191`) had a default classful subnet mask of `255.255.0.0` (`/16`), providing 16 network bits and 16 host bits (supporting up to 65,534 hosts per network).

---

## 7. Official References

- IETF RFC 1918: [Address Allocation for Private Internets](https://datatracker.ietf.org/doc/html/rfc1918)
- IETF RFC 2644: [Default behavior for IPv4 directed broadcasts](https://datatracker.ietf.org/doc/html/rfc2644)
- IETF RFC 3927: [Dynamic Configuration of IPv4 Link-Local Addresses](https://datatracker.ietf.org/doc/html/rfc3927)
- Cisco Systems: [Default Gateway Configuration and Troubleshooting Fundamentals](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html)
