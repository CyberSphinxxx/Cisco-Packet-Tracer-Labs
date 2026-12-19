# CCST Networking (100-150) — Independent Study Path

A structured study guide aligned to the six domains of Cisco's entry-level **Cisco Certified Support Technician (CCST) Networking (`100-150`)** credential—ideal for help desk technicians, junior network specialists, and students validating foundational troubleshooting skills (`~16–20 hours` total).

> [!IMPORTANT]
> **Independent Study Disclaimer:**  
> This guide is an original, independent educational sequence created by NetWaypoint. **It is not affiliated with, endorsed by, or sponsored by Cisco Systems, Inc.** Always confirm current official exam objectives directly at [Cisco CCST Networking Exam Topics](https://learningnetwork.cisco.com/s/ccst-networking-exam-topics).

---

## Domain 1: Standards and Concepts

Core network models, protocol behaviors, TCP/UDP transports, and common cloud/application terminology.

1. **[Networking Today: Devices, Topologies & Scale](../docs/networking-today.md)**
   *Objective 1.1, 1.3:* End/intermediary devices, LAN/WAN topologies, and peer-to-peer vs. client-server roles.
2. **[OSI and TCP/IP Protocol Models](../docs/osi-tcpip-models.md)**
   *Objective 1.1:* Comparing OSI layers with TCP/IP architecture cleanly.
3. **[Encapsulation and Protocol Data Units](../docs/encapsulation-and-pdus.md)**
   *Objective 1.1:* PDU transitions (`Segment -> Packet -> Frame -> Bits`) across links.
4. **[TCP Three-Way Handshake and Reliability](../docs/tcp-handshake.md)**
   *Objective 1.5:* Connection-oriented reliability vs. streaming trade-offs.
5. **[UDP Ports and Transport Comparisons](../docs/udp-port-numbers.md)**
   *Objective 1.5:* Common TCP/UDP ports (`20/21`, `22`, `53`, `67/68`, `69`, `80`, `443`).
6. **[Application Layer Protocols: DNS, HTTP, DHCP & Email](../docs/application-protocols.md)**
   *Objective 1.5:* DNS records, HTTP/HTTPS, DHCP DORA, and email protocols.
7. **[Cloud Networking Fundamentals](../docs/cloud-networking-fundamentals.md)**
   *Objective 1.4:* Conceptual public vs. private subnets, virtual gateways, and hybrid VPN links *(conceptual study; not simulated in Packet Tracer)*.

*Domain 1 Checkpoint:* Identify TCP vs. UDP and exact port numbers for SSH, DNS, DHCP, TFTP, HTTP, and HTTPS without notes.

**Throughput exercise (1.2).** A 100 MB file takes 16 seconds to arrive over a 100 Mb/s link. In decimal units, the file carries 800 megabits, so the measured rate is 50 Mb/s. Explain why the nominal link rate alone does not predict transfer time.

---

## Domain 2: Addressing and Subnet Formats

IPv4 decimal/binary subnetting, private vs. public spaces, and IPv6 prefix classification.

8. **[Binary, Decimal, and Hexadecimal Conversion](../docs/number-systems.md)**
   *Objective 2.2:* Number conversions between Base-2, Base-10, and Base-16.
9. **[Bits, Prefixes, and Subnet Masks](../docs/binary-subnet-math.md)**
   *Objective 2.2:* Bitwise AND subnet boundary detection and slash notation (`/24`–`/30`).
10. **[IPv4 Address Anatomy and Gateway Decisions](../docs/ipv4-address-anatomy.md)**
   *Objective 2.1–2.2:* RFC 1918 private blocks, APIPA (`169.254.0.0/16`), public vs. private routing.
11. **[PTL-0015: IPv4 Subnetting and VLSM Network Design](../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md)**
   *Lab:* Calculate valid subnets, gateways, and host ranges inside Packet Tracer.
12. **[IPv6 Address Types and Neighbor Discovery](../docs/ipv6-address-types.md)**
   *Objective 2.3:* GUA, ULA, Link-Local (`fe80::/10`), and RFC 5952 compression rules.
13. **[PTL-0026: IPv6 SLAAC and Neighbor Discovery](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md)**
   *Lab:* Configure stateless IPv6 host autoconfiguration and inspect neighbor tables.

---

## Domain 3: Endpoints and Media Types

Copper, fiber, wireless media properties, and physical interface validation *(remember physical cable crimping requires physical hand tools beyond Packet Tracer).*

14. **[Physical Layer Media and Connectors](../docs/physical-layer-media.md)**
   *Objective 3.1:* Cat5e/6 UTP, T568A/T568B straight-through vs. crossover, single-mode vs. multimode fiber, and wireless standards.
15. **[Wireless RF and 802.11 Guide](../docs/wireless-rf-and-80211-guide.md)**
   *Objective 3.2:* 2.4 vs. 5 GHz bands, channels `1/6/11`, and WPA2 vs. WPA3 security.
16. **[PTL-0024: CDP Neighbor Discovery and Topology Audit](../labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit/README.md)**
   *Lab:* Verify directly attached cables and neighbor hardware ports via `show cdp neighbors detail`.

**Endpoint check (3.3–3.4).** Compare a laptop on Ethernet with a phone on Wi-Fi. Find the active adapter, its address, prefix, default gateway and resolver in each device’s network settings. Predict which values should match if both clients use the same LAN. Check this before changing either device.

---

## Domain 4: Infrastructure

Switch forwarding, VLANs, basic routing, wireless access points, and essential security hygiene.

17. **[PTL-0008: Cisco IOS Navigation and Initial Device Configuration](../labs/network-fundamentals/ios-navigation-and-initial-config/README.md)**
   *Lab:* Device baselines, banners, passwords, and NVRAM persistence.
18. **[PTL-0009: VLAN Segmentation and Access Port Configuration](../labs/switching/vlan-segmentation-and-access-ports/README.md)**
   *Lab:* Isolate switchports into separate VLAN broadcast domains.
19. **[PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md)**
   *Lab:* Dual-stack gateway configuration and interface activation.
**Port check (4.1–4.3).** Use the topology in the router lab to identify the console, LAN and uplink ports. Match each endpoint to its cable, then compare both link lights with the interface state. A lit link alone cannot establish that the gateway is correct.

---

## Domain 5: Diagnosing Problems

Structured troubleshooting methodology, `ping`/`traceroute`/`ipconfig`/`nslookup`, and evidence-based isolation.

20. **[Structured Network Troubleshooting Method](../docs/network-troubleshooting-method.md)**
   *Objective 5.1:* 6-step diagnostic process and OSI isolation workflow.
21. **[ICMP Ping, Traceroute, and TTL Explained](../docs/icmp-diagnostics.md)**
   *Objective 5.3:* Reading `ping`, `tracert`, and TTL expiry messages.
22. **[PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md)**
   *Lab:* Diagnose host subnet mask and missing gateway failures.
23. **[PTL-0037: DNS Resolution Failure Troubleshooting](../labs/network-services/dns-resolution-failure-troubleshooting/README.md)**
   *Lab:* Isolate client DNS resolver errors from Layer 3 routing faults using `nslookup`.
**Capture checkpoint (5.2).** This path does not supply a live packet capture. On your own isolated practice network, start Wireshark on the lab adapter, send a single ping to the lab gateway, stop the capture and save it locally as a pcapng file. Reopen it and use the display filter `icmp`. Match the request and reply by sequence number. Compare their source and destination addresses. Do not upload captures or record traffic on shared networks.

**Device evidence (5.4–5.5).** Compare the local console with an authenticated SSH session. Record just the interface name, status and protocol from `show ip interface brief`. Compare the port with the neighbor table before proposing a cabling change.

---

## Domain 6: Security

Compare a firewall decision, the identity check on a management session and the admission policy for a wireless client. The fifth practice set combines these topics with diagnosis.

24. **[PTL-0035: WPA2 Wireless LAN Fundamentals](../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md)**
   *Lab:* Configure an autonomous AP with WPA2-PSK and DHCP client connectivity.
25. **[Security Fundamentals and Defensive Controls](../docs/security-fundamentals.md)**
   *Concept:* CIA triad, SSHv2 management, Port Security, and basic firewall/ACL concepts.
26. **[PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md)**
   *Lab:* Replace insecure Telnet access with encrypted SSHv2.
27. **[Capstone Project: Secure Home & Small Office Network](../projects/secure-home-small-office-network/README.md)**
   *Final SOHO Capstone:* Configure static WAN routing, WPA2-PSK wireless, NAS `:8080 -> :80` port forwarding, and cloud DNS resolution end-to-end.
