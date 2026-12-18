# TCP vs. UDP: Transport Protocol Comparison and Design Guide

At Layer 4 of the OSI and TCP/IP stack, applications select between **Transmission Control Protocol (TCP, RFC 9293)** and **User Datagram Protocol (UDP, RFC 768)**. Neither protocol is universally superior—TCP trades header size and setup latency for ordered guaranteed delivery, whereas UDP minimizes overhead and jitter for real-time or request/reply traffic.

---

## Protocol Mechanics Comparison

| Feature | TCP (Protocol 6) | UDP (Protocol 17) |
| --- | --- | --- |
| **Connection Model** | Connection-oriented (`SYN`, `SYN-ACK`, `ACK`) | Connectionless (single stateless datagram) |
| **Minimum Header Size** | `20` bytes (up to `60` bytes with options) | `8` bytes fixed |
| **Reliability & Ordering** | Sequence numbers, ACKs, selective retransmission | Best-effort; app handles loss or ordering |
| **Flow & Congestion Control** | Sliding Receive Window + Congestion Control | None at Layer 4 |
| **Overhead & Jitter** | Higher setup + retransmit latency | Ultra-low overhead and predictable latency |
| **Common Services / Ports** | HTTP (`80`), HTTPS (`443`), SSH (`22`), FTP (`20/21`), BGP (`179`) | DNS queries (`53`), DHCP (`67/68`), NTP (`123`), SNMP (`161/162`), Syslog (`514`) |

---

## Practical Traffic & Firewall Implications

- **DNS Hybrid Behavior:** Standard hostname lookups use fast **UDP/53** queries (`1` packet out, `1` packet back), falling back to **TCP/53** for zone transfers and responses exceeding traditional UDP limits.
- **Voice, Video, and Tunnels:** Real-time RTP voice/video streams and CAPWAP/VPN tunnels favor **UDP** because retransmitting a lost audio frame `200 ms` late degrades call quality worse than skipping a brief packet drop.
- **ACL & Security Filtering:** Extended Cisco ACLs specify `tcp` or `udp` explicitly before port filters (`permit tcp 192.168.10.0 0.0.0.255 any eq 443`, `permit udp any eq bootps any eq bootpc`).

Review detailed header breakdowns in [TCP Three-Way Handshake](./tcp-handshake.md), [UDP & Well-Known Port Numbers](./udp-port-numbers.md), and [PTL-0041 IPv4 ACL Traffic Matrix](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md).
