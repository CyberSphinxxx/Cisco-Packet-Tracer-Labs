# Networking from Zero

Starting with zero technical background? This gentle, concept-first path builds your mental model of how home and enterprise networks move data—combining plain-language lessons, your first Cisco Packet Tracer canvas, and beginner-friendly labs (`~10–12 hours` total).

- **Who This Serves:** Absolute beginners, career switchers, and first-year IT students preparing for deeper labs.
- **Prerequisites:** None—just follow each step in order.

---

## Stage 1: How Networks Work (No CLI Required)

Understand devices, cables, protocol layers, and Ethernet frames before configuring any hardware.

1. **[Networking Today: Devices, Topologies & Scale](../docs/networking-today.md)**
   *Concept:* Learn what switches, routers, firewalls, and servers do—and how LANs differ from WANs.
2. **[OSI and TCP/IP Protocol Models](../docs/osi-tcpip-models.md)**
   *Concept:* See how the 7 OSI layers organize network responsibilities cleanly.
3. **[Encapsulation and Protocol Data Units](../docs/encapsulation-and-pdus.md)**
   *Concept:* Watch application messages get wrapped inside TCP segments, IP packets, Ethernet frames, and physical bits.
4. **[Physical Layer Media and Connectors](../docs/physical-layer-media.md)**
   *Concept:* Distinguish copper Ethernet cables from optical fiber and Wi-Fi signals.
5. **[Binary, Decimal, and Hexadecimal Conversion](../docs/number-systems.md)**
   *Math Skill:* Read the binary and hex numbers computers and routers use under the hood.

*Stage 1 Checkpoint:* Draw the 5 PDUs from Application down to Physical from memory and explain why straight-through vs. crossover Ethernet cables differ.

---

## Stage 2: Your First Packet Tracer Workspace & CLI

Install Cisco Packet Tracer safely and build muscle memory inside the Cisco IOS command prompt.

6. **[Installing Cisco Packet Tracer](../docs/installation.md)**
   *Setup:* Download Packet Tracer officially through Cisco Skills for All / NetAcad.
7. **[Getting Started Guide](../docs/getting-started.md)**
   *Workflow:* Navigate Logical vs. Simulation mode, pick cables, and save `.pkt` files cleanly.
8. **[PTL-0008: Cisco IOS Navigation and Initial Device Configuration](../labs/network-fundamentals/ios-navigation-and-initial-config/README.md)**
   *First Lab:* Configure your first switch hostname, login banner, encrypted secret password, and `write memory`.
9. **[MAC Addressing, ARP, and Switch Forwarding](../docs/mac-arp-forwarding.md)**
   *Concept:* Understand how switches learn MAC addresses dynamically without static config.
10. **[PTL-0016: MAC Address Learning and ARP Operation](../labs/network-fundamentals/mac-learning-and-arp/README.md)**
   *Lab:* Verify live `show mac address-table` and `arp -a` entries between two PCs.

*Stage 2 Checkpoint:* Enter Privileged EXEC (`#`) and Global Configuration (`(config)#`) modes cleanly and interpret `show mac address-table`.

---

## Stage 3: IP Addresses, Subnets & Talking Across Routers

Connect separate networks together using IPv4 addressing, subnet masks, and default gateways.

11. **[IPv4 Address Anatomy and Gateway Decisions](../docs/ipv4-address-anatomy.md)**
   *Concept:* Distinguish RFC 1918 private IPs (`192.168.x.x`, `10.x.x.x`) from public space and see how a PC uses its default gateway.
12. **[PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md)**
   *Lab:* Configure your first router interfaces (`Gi0/0`, `Gi0/1`) and ping across a router!
13. **[PTL-0005: Verifying Directly Connected Networks](../labs/ip-addressing/verify-connected-networks/README.md)**
   *Lab:* Read `show ip route` to inspect connected (`C`) and local host (`L`) networks.
14. **[PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md)**
   *Lab:* Spot and fix broken PC default gateways when local pings work but remote pings fail.
15. **[PTL-0022: DNS Records and HTTP Web Services](../labs/network-services/dns-records-and-http-web-services/README.md)**
   *Lab:* Configure a DNS name and load a corporate web page inside the Packet Tracer browser!

*Next Step:* Continue to **[CCST Networking 100-150](ccst-networking-100-150.md)** or **[Subnetting Bootcamp](subnetting-bootcamp.md)**!
