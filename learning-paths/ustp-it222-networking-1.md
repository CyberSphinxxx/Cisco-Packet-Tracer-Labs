# USTP IT222 Networking 1 — Independent Syllabus-Aligned Path

An independent 17-module study sequence mapping foundational lecture concepts, binary math drills, and simulator-verified Cisco Packet Tracer exercises across all four Course Outcomes (**CO1–CO4**) of introductory undergraduate networking (*IT222 — Networking 1*).

> [!IMPORTANT]
> **Independent Study Disclaimer:**  
> This learning path is an independent, original educational resource created for public student practice. **It is not officially affiliated with, endorsed by, or sponsored by the University of Science and Technology of Southern Philippines (USTP) or Cisco Systems, Inc.** No private syllabi or proprietary institutional courseware are redistributed.

- **Who This Serves:** BSIT / Computer Engineering students taking Networking 1 or anyone needing a semester-structured college foundation (`~22–28 hours` total study + lab time).
- **Course Outcome Coverage:** `CO1` (Protocol Models, Media, Ethernet), `CO2` (IPv4/VLSM & IPv6 Addressing), `CO3` (Switch & Router Configuration), `CO4` (Diagnostics & Security Hardening).

---

## Stage 1: Network Models, Media & Number Systems (`Modules 01–06`)

Master architecture fundamentals, cabling standards, binary/hex math, and Ethernet Layer 2 framing before entering the CLI.

1. **[Networking Today: Devices, Topologies & Scale](../docs/networking-today.md)**
   *Module 01 · CO1:* Host roles, intermediary devices, LAN/WAN/PAN boundaries, and fault-tolerance design goals.
2. **[PTL-0008: Cisco IOS Navigation and Initial Device Configuration](../labs/network-fundamentals/ios-navigation-and-initial-config/README.md)**
   *Module 02 · CO3 · Lab:* Terminal modes (`>`, `#`, `(config)#`), `?` help, hostnames, MOTD banners, and saving configs to NVRAM.
3. **[OSI and TCP/IP Protocol Models](../docs/osi-tcpip-models.md)**
   *Module 03 · CO1:* Layer-by-layer mapping comparing the 7-layer OSI model with the 4-layer TCP/IP suite.
4. **[Encapsulation and Protocol Data Units (PDUs)](../docs/encapsulation-and-pdus.md)**
   *Module 03 · CO1:* Data, Segment, Packet, Frame, and Bit wrapping across client-server exchanges.
5. **[Physical Layer Media and Connectors](../docs/physical-layer-media.md)**
   *Module 04 · CO1:* UTP copper pinouts (T568A/B), SMF/MMF fiber optics, encoding, and RF media *(cabling crimping practiced in physical hardware lab)*.
6. **[Binary, Decimal, and Hexadecimal Conversion](../docs/number-systems.md)**
   *Module 05 · CO2:* Positional bit weights, 8-bit octet math, and nibble-based hex translation.
7. **[Ethernet Frame Anatomy and FCS](../docs/ethernet-frames.md)**
   *Module 06 · CO1:* LLC vs. MAC sublayers, IEEE 802.3 header layout, EtherType (`0x0800`, `0x86DD`, `0x0806`), and CRC error checking.

*Stage 1 Checkpoint:* Complete all 5 Knowledge Check questions in each guide above and convert at least 5 decimal IPv4 octets to binary without a calculator.

---

## Stage 2: Ethernet Switching, ARP & Network Layer Addressing (`Modules 07–12`)

Connect hardware MAC tables with IPv4 VLSM subnetting and 128-bit IPv6 configuration.

8. **[MAC Addressing, ARP, and Switch Forwarding](../docs/mac-arp-forwarding.md)**
   *Modules 07 & 09 · CO1/CO4:* EUI-48 structure, unknown unicast flooding, ARP request/reply caching, and CAM table aging.
9. **[PTL-0016: MAC Address Learning and ARP Operation](../labs/network-fundamentals/mac-learning-and-arp/README.md)**
   *Modules 07 & 09 · Lab:* Watch live MAC learning and ARP resolution inside Packet Tracer.
10. **[IPv4 Address Anatomy and Gateway Decisions](../docs/ipv4-address-anatomy.md)**
   *Modules 08 & 11 · CO1/CO2:* Unicast/broadcast/multicast, RFC 1918 private blocks, and same-subnet vs. remote gateway forwarding.
11. **[Bits, Prefixes, and Subnet Masks (Binary Subnet Math)](../docs/binary-subnet-math.md)**
   *Module 11 · CO2:* Bitwise AND network boundary math, CIDR prefixes, and host capacity formulas.
12. **[PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md)**
   *Module 10 · CO3 · Lab:* Configure IPv4 and IPv6 addresses, descriptions, and `no shutdown` on router Gigabit interfaces.
13. **[PTL-0015: IPv4 Subnetting and VLSM Network Design](../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md)**
   *Module 11 · CO2 · Lab:* Design non-overlapping `/26`, `/28`, and `/30` subnets from a parent block.
14. **[IPv6 Address Types, Compression, and NDP](../docs/ipv6-address-types.md)**
   *Module 12 · CO2:* RFC 5952 compression, GUA/ULA/LLA scopes, solicited-node multicast, and SLAAC RA flags.
15. **[PTL-0026: IPv6 SLAAC and Neighbor Discovery](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md)**
   *Module 12 · Lab:* Verify `ipv6 unicast-routing`, host autoconfiguration, and `show ipv6 neighbors`.

*Stage 2 Checkpoint:* Design a zero-overlap VLSM plan for 60, 28, and 2 hosts on paper and verify bidirectional pings in `PTL-0015` and `PTL-0026`.

---

## Stage 3: Diagnostics, Transport, Applications & Security (`Modules 13–17`)

Verify end-to-end delivery, secure switch/router access, and synthesize everything inside an integrated practical build.

16. **[ICMP Ping, Traceroute, and TTL Explained](../docs/icmp-diagnostics.md)**
   *Module 13 · CO1/CO4:* Echo Request/Reply, Destination Unreachable codes, TTL decrement, and extended ping source testing.
17. **[PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md)**
   *Module 13 · Lab:* Diagnose host-level subnet mask and gateway misconfigurations systematically.
18. **[TCP Three-Way Handshake and Reliability](../docs/tcp-handshake.md)**
   *Module 14 · CO1:* SYN/SYN-ACK/ACK sequence math, sliding windows, and graceful FIN vs. RST teardowns.
19. **[UDP Ports and Transport Comparisons](../docs/udp-port-numbers.md)**
   *Module 14 · CO1:* 8-byte UDP transport trade-offs and IANA well-known, registered, and ephemeral port numbers.
20. **[Application Layer Protocols: DNS, HTTP, DHCP & Email](../docs/application-protocols.md)**
   *Module 15 · CO1:* DNS `A`/`CNAME`/`MX`, HTTP/HTTPS status codes, DHCP DORA, SMTP/IMAP/POP3, and TFTP.
21. **[PTL-0022: DNS Records and HTTP Web Services](../labs/network-services/dns-records-and-http-web-services/README.md)**
   *Module 15 · Lab:* Resolve names to corporate web services in Packet Tracer.
22. **[Network Security Fundamentals and Defensive Controls](../docs/security-fundamentals.md)**
   *Module 16 · CO3/CO4:* CIA triad, SSHv2 hardening, Port Security, and least-privilege ACL design.
23. **[PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md)**
   *Module 16 · Lab:* Generate RSA keys, enable SSHv2, and disable Telnet on Catalyst switches.
24. **[PTL-0004: Implementing Switchport Port Security](../labs/network-security/port-security/README.md)**
   *Module 16 · Lab:* Enforce sticky MAC bindings and violation recovery.
25. **[Structured Network Troubleshooting Method](../docs/network-troubleshooting-method.md)**
   *Module 17 · CO4:* 6-step troubleshooting workflow and divide-and-conquer OSI verification.
26. **[Small Office Multi-VLAN Capstone Project](../projects/small-office-network/README.md)**
   *Module 17 · CO1–CO4 Capstone:* Build and verify a complete multi-subnet secured office network end-to-end.
27. **[USTP IT222 Networking 1 Small Enterprise Capstone](../projects/networking-1-small-network/README.md)**
   *Module 17 · Department Synthesis:* Integrate Admin/Faculty/Student VLANs, native VLAN `99` trunking, IOS DHCP pools, HTTP/DNS portal access, and Student-to-Admin ACL isolation.
