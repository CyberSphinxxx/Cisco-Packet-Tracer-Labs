# UDP Architecture, Transport Comparison, and Port Number Ranges

While TCP guarantees ordered delivery at the cost of handshake latency and retransmission delays, the **User Datagram Protocol (UDP, RFC 768)** offers minimal-overhead, connectionless **best-effort** datagram transport. Understanding when applications choose UDP versus TCP—and how port numbers multiplex simultaneous sessions—is foundational for troubleshooting, server security, and Cisco IOS ACL design. This guide aligns with **USTP IT222 Module 14** and **CCNA 200-301 Domain 1.0**.

---

## 1. The Lean 8-Byte UDP Header

Whereas TCP requires a 20-byte header with sequence numbers, ACKs, flags, and window sizes, UDP uses a fixed **8-byte (64-bit)** header:

```text
 0                   15 16                  31
+----------------------+----------------------+
|     Source Port      |   Destination Port   |  (Bytes 0–3)
+----------------------+----------------------+
|      UDP Length      |     UDP Checksum     |  (Bytes 4–7)
+----------------------+----------------------+
|            Application Payload ...          |
```

Because UDP performs **no handshake**, **no retransmissions**, and **no packet reordering**, applications avoid head-of-line blocking—making UDP ideal for short query/reply exchanges (DNS, DHCP, SNMP, NTP) and real-time voice/video streams where late data is useless.

---

## 2. TCP vs. UDP Side-by-Side Comparison

| Characteristic | TCP (RFC 9293) | UDP (RFC 768) |
|---|---|---|
| **Connection Model** | Connection-oriented (`SYN` / `SYN-ACK` / `ACK`) | Connectionless ("fire and forget") |
| **Header Overhead** | 20 bytes minimum (up to 60 with options) | 8 bytes fixed |
| **Delivery Guarantee** | Reliable (ACKs + retransmissions) | Best-effort (unreliable at L4; app handles retries if needed) |
| **Ordering** | Strictly ordered byte stream | No ordering guarantees |
| **Flow & Congestion Control** | Built-in (`Window` + `cwnd`) | None at Layer 4 |
| **Typical Applications** | HTTP/HTTPS, SSH, FTP, SMTP, Telnet, BGP | DNS lookups, DHCP, TFTP, NTP, SNMP, VoIP (RTP), QUIC (HTTP/3) |

---

## 3. Port Number Ranges (RFC 6335 / IANA)

Both TCP and UDP use 16-bit port numbers (`0` through `65,535`) to direct traffic to the exact software process on a host. IANA partitions this space into three ranges:

| Port Range | Category | Usage |
|---|---|---|
| **0 – 1023** | **Well-Known (System) Ports** | Reserved for core standardized network services (`22` SSH, `53` DNS, `67/68` DHCP, `80` HTTP, `443` HTTPS). |
| **1024 – 49151** | **Registered (User) Ports** | Assigned upon request to specific vendor applications or services (`1812/1813` RADIUS, `3389` RDP). |
| **49152 – 65535** | **Dynamic / Private (Ephemeral) Ports** | Assigned temporarily by client operating systems as source ports for outbound sessions. *(Note: some OSes/NAT implementations may draw ephemeral ports starting near `1024`–`32768`, but `49152–65535` is the IANA standard).* |

### Critical Exam Distinction: Protocols Using **Both** TCP and UDP
- **DNS (Port 53):** Uses **UDP 53** for fast standard queries and **TCP 53** for zone transfers (`AXFR`) or large DNS responses (`>512` bytes without EDNS0 / truncated replies).
- **Syslog vs. SNMP vs. DHCP:** Know your standard transports accurately—standard DHCP uses **UDP 67 (server) / UDP 68 (client)**, TFTP uses **UDP 69**, NTP uses **UDP 123**, SNMP uses **UDP 161 (agent) / UDP 162 (traps)**, while SSH uses **TCP 22** and HTTP/HTTPS rely primarily on **TCP 80 / TCP 443** (plus UDP 443 for HTTP/3 QUIC).

---

## 4. Multiplexing with Sockets

A **socket** pairs an IP address with a transport port (`192.168.10.25:52310`). Because a browser assigns a unique ephemeral source port to each tab or request, one workstation can communicate with the same web server (`198.51.100.80:443`) across dozens of concurrent streams without collisions.

---

## 5. Hands-on Exploration in Packet Tracer

See UDP and TCP service ports in real configurations across the lab library:
- Filter TCP and UDP port traffic in [PTL-0013: Configuring Standard and Extended IPv4 ACLs](../labs/network-security/standard-and-extended-acls/README.md) and [PTL-0042: Named Extended IPv4 ACL for Server Access](../labs/network-security/named-extended-ipv4-acl-for-server-access/README.md).
- Verify UDP-based DHCP, DNS, NTP/Syslog, and TFTP services in [PTL-0012: DHCP Server and Relay](../labs/network-services/dhcp-server-and-relay/README.md), [PTL-0023: NTP and Syslog Network Monitoring](../labs/network-services/ntp-and-syslog-network-monitoring/README.md), and [PTL-0025: TFTP Configuration Backup and Restore](../labs/network-services/tftp-configuration-backup-and-restore/README.md).

---

## 6. Knowledge Check

### Question 1
What is the fixed size of a standard UDP header before the application payload begins?
- A) 4 bytes
- B) 8 bytes
- C) 20 bytes
- D) 32 bytes

**Answer:** B  
**Explanation:** The UDP header contains only four 16-bit fields (Source Port, Destination Port, Length, and Checksum), totaling 8 bytes.

### Question 2
Which IANA port range is designated for Dynamic / Private (ephemeral) client source ports?
- A) `0 – 1023`
- B) `1024 – 49151`
- C) `49152 – 65535`
- D) `10000 – 20000`

**Answer:** C  
**Explanation:** RFC 6335 defines ports `49152` through `65535` as the Dynamic/Private (ephemeral) range allocated dynamically to client-side outbound sockets.

### Question 3
Which application service listens on **UDP port 69** and relies on the application itself rather than TCP for simple block-level acknowledgments?
- A) FTP Data Transfer
- B) SSH
- C) TFTP
- D) SMTP

**Answer:** C  
**Explanation:** Trivial File Transfer Protocol (TFTP) runs over UDP port 69 with lightweight lock-step block numbering rather than TCP session overhead.

### Question 4
When configuring an extended ACL on a router between client hosts and an authoritative DNS server, which protocol/port pair must be permitted for ordinary client name lookups?
- A) `tcp eq 22`
- B) `udp eq 53` (and `tcp eq 53` for oversized replies/zone transfers)
- C) `udp eq 67`
- D) `tcp eq 69`

**Answer:** B  
**Explanation:** Standard client DNS queries use UDP port 53, while fallback oversized responses and zone transfers use TCP port 53.

### Question 5
Why do real-time VoIP audio streams prefer UDP over TCP?
- A) UDP encrypts every voice frame with AES automatically
- B) UDP avoids handshake delay and retransmission pauses that would cause jitter and late stale audio
- C) UDP guarantees 100% delivery of every packet across congested links
- D) UDP uses sequence numbers to double link bandwidth

**Answer:** B  
**Explanation:** Waiting for a TCP retransmission stalls the audio stream (head-of-line blocking), whereas lost voice packets are simply discarded in real time over UDP.

---

## 7. References
- [RFC 768 — User Datagram Protocol (UDP)](https://www.rfc-editor.org/info/rfc768/)
- [RFC 6335 — IANA Transport Port Number Procedures](https://www.rfc-editor.org/info/rfc6335/)
- [IANA Service Name and Transport Protocol Port Number Registry](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml)
