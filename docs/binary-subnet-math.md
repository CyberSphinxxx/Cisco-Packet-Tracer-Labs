# Bits, Prefixes, and IPv4 Subnet Masks Explained

This lesson covers the binary mechanics of IPv4 addressing: **Subnet Masks**, **Prefix Lengths (CIDR)**, **Bitwise ANDing**, and **Subnet Calculations**. This lesson aligns with **USTP IT222 Module 05 & 11** and **CCNA 200-301 Domain 1.0**.

---

## 1. Network Portion vs. Host Portion

Every 32-bit IPv4 address consists of two continuous hierarchical components:
1. **Network Portion:** Identifies the specific IP subnet or broadcast domain to which the host belongs. All hosts residing on the same physical or logical local segment must share the identical network prefix.
2. **Host Portion:** Uniquely identifies a specific network interface card (NIC) within that subnet.

An IP address alone (e.g., `192.168.10.55`) is ambiguous because routers cannot determine where the network portion ends and the host portion begins without an accompanying **Subnet Mask**.

---

## 2. The 32-Bit Subnet Mask and Prefix Length (CIDR)

A subnet mask is a 32-bit sequence composed strictly of consecutive binary `1`s followed by consecutive binary `0`s:
- Every `1` bit designates that the corresponding bit in the IPv4 address belongs to the **Network** portion.
- Every `0` bit designates that the corresponding bit belongs to the **Host** portion.

### Classless Inter-Domain Routing (CIDR) Notation
Rather than writing four dotted-decimal octets (e.g., `255.255.255.0`), network engineers use **CIDR prefix notation** (`/n`), where $n$ represents the total count of consecutive binary `1` bits.

| Prefix Length | Binary Representation (4 Octets) | Dotted-Decimal Mask | Total IP Addresses ($2^h$) | Usable Hosts ($2^h - 2$) |
|---|---|---|---|---|
| **/24** | `11111111.11111111.11111111.00000000` | `255.255.255.0` | 256 | 254 |
| **/25** | `11111111.11111111.11111111.10000000` | `255.255.255.128` | 128 | 126 |
| **/26** | `11111111.11111111.11111111.11000000` | `255.255.255.192` | 64 | 62 |
| **/27** | `11111111.11111111.11111111.11100000` | `255.255.255.224` | 32 | 30 |
| **/28** | `11111111.11111111.11111111.11110000` | `255.255.255.240` | 16 | 14 |
| **/29** | `11111111.11111111.11111111.11111000` | `255.255.255.248` | 8 | 6 |
| **/30** | `11111111.11111111.11111111.11111100` | `255.255.255.252` | 4 | 2 (Point-to-Point WAN) |
| **/31** | `11111111.11111111.11111111.11111110` | `255.255.255.254` | 2 | 2 (RFC 3021 Point-to-Point) |
| **/32** | `11111111.11111111.11111111.11111111` | `255.255.255.255` | 1 | 1 (Host Route / Loopback) |

---

## 3. Bitwise ANDing: How Devices Determine Their Subnet

When an operating system prepares to send an IP packet, it must determine whether the destination IP address is **local** (on the same subnet) or **remote** (requiring transmission to a default gateway router). To find the network address, the host executes a bitwise Boolean **AND** operation between its configured IP address and its subnet mask.

### Boolean AND Logic Truth Table
- $1 	ext{ AND } 1 = 1$
- $1 	ext{ AND } 0 = 0$
- $0 	ext{ AND } 1 = 0$
- $0 	ext{ AND } 0 = 0$

### Worked Example
Host IP: `192.168.10.75`  
Subnet Mask: `255.255.255.192` (`/26`)

```
Host IP (Binary):    11000000.10101000.00001010.01001011  (192.168.10.75)
Subnet Mask (Binary):11111111.11111111.11111111.11000000  (255.255.255.192)
-------------------------------------------------------------------------
Network (AND):       11000000.10101000.00001010.01000000  (192.168.10.64)
```

- **Network Address:** `192.168.10.64` (All host bits set to `0`; cannot be assigned to a host).
- **First Usable Host:** `192.168.10.65` (Network address + 1).
- **Broadcast Address:** `192.168.10.127` (All 6 host bits set to `1`: `01111111 = 127`; cannot be assigned to an individual host).
- **Last Usable Host:** `192.168.10.126` (Broadcast address - 1).
- **Usable Host Formula:** $2^h - 2 = 2^6 - 2 = 64 - 2 = \mathbf{62}$ hosts.

---

## 4. Hands-on Exploration in Packet Tracer

Practice subnet mask verification and variable-length subnet calculations:
- Review practical VLSM deployment in [PTL-0015: IPv4 Subnetting and VLSM Network Design](../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md).
- Troubleshoot subnet mask boundary errors in [PTL-0047: VLSM Address Plan Fault Investigation](../labs/ip-addressing/vlsm-address-plan-fault-investigation/README.md).

---

## 5. Knowledge Check

### Question 1
How many total IP addresses and how many usable host addresses are provided by an IPv4 subnet with a `/28` prefix?
- A) 16 total, 14 usable
- B) 32 total, 30 usable
- C) 64 total, 62 usable
- D) 8 total, 6 usable

**Answer:** A  
**Explanation:** A `/28` prefix leaves $32 - 28 = 4$ host bits. Total IP addresses = $2^4 = 16$. Subtracting 2 (one for the network ID and one for the directed broadcast address) yields $16 - 2 = 14$ usable host addresses.

### Question 2
What is the dotted-decimal representation of a `/27` subnet mask?
- A) `255.255.255.192`
- B) `255.255.255.224`
- C) `255.255.255.240`
- D) `255.255.255.248`

**Answer:** B  
**Explanation:** A `/27` mask has 27 consecutive binary `1`s. The fourth octet contains three `1`s followed by five `0`s (`11100000`). In decimal: $128 + 64 + 32 = 224$. Hence, `255.255.255.224`.

### Question 3
An engineer assigns the IP address `10.1.1.127` with a `/25` mask (`255.255.255.128`) to a PC interface, but the operating system rejects it. Why?
- A) `10.1.1.127` is a reserved multicast address.
- B) `10.1.1.127` is the directed broadcast address for the `10.1.1.0/25` subnet.
- C) Class A addresses cannot use `/25` masks.
- D) The address belongs to the public Internet space.

**Answer:** B  
**Explanation:** For subnet `10.1.1.0/25`, the network address is `10.1.1.0`, usable host range is `10.1.1.1` to `10.1.1.126`, and the broadcast address (all 7 host bits set to `1`) is `10.1.1.127`. Operating systems reject broadcast addresses on host interfaces.

### Question 4
What binary Boolean operation do network hosts perform between their IPv4 address and subnet mask to calculate their network ID?
- A) Bitwise OR
- B) Bitwise XOR
- C) Bitwise AND
- D) Bitwise NOT

**Answer:** C  
**Explanation:** Hosts perform a bitwise Boolean AND between their 32-bit IP address and 32-bit subnet mask. Wherever the mask bit is `1`, the IP address bit is preserved; wherever the mask bit is `0`, the result is `0`, isolating the network address.

### Question 5
Which prefix length is traditionally used on point-to-point router WAN links to conserve IPv4 address space by providing exactly 2 usable host addresses?
- A) `/28`
- B) `/29`
- C) `/30`
- D) `/26`

**Answer:** C  
**Explanation:** A `/30` mask ($2^2 = 4$ total addresses, $4 - 2 = 2$ usable hosts) is the standard point-to-point link prefix, allocating exactly two host addresses (one for each router interface) without wasting address space.

---

## 6. Official References

- IETF RFC 1519: [Classless Inter-domain Routing (CIDR): an Address Assignment and Aggregation Strategy](https://datatracker.ietf.org/doc/html/rfc1519)
- IETF RFC 3021: [Using 31-Bit Prefixes on IPv4 Point-to-Point Links](https://datatracker.ietf.org/doc/html/rfc3021)
- Cisco Systems: [IP Addressing and Subnetting for New Users](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html)
