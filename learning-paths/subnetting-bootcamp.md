# Subnetting Bootcamp

Go from hesitant decimal-to-binary conversions to designing complex multi-subnet **VLSM** plans, computing **OSPF/ACL wildcard masks**, and spotting subnet overlap bugs in production (`~12–15 hours` total). Pair every lab step below with NetWaypoint's browser calculators and timed drills!

- **Who This Serves:** CCNA/CCST candidates, university students, and engineers tired of relying on guesswork for masks and block sizes.

---

## Stage 1: Binary Foundations & Bitwise Mask Logic

Build mechanical speed with octet bit weights (`128 64 32 16 8 4 2 1`) and prefix boundaries.

1. **[Binary, Decimal, and Hexadecimal Conversion](../docs/number-systems.md)**
   *Concept:* Convert 8-bit octets effortlessly between binary, decimal, and hex.
2. **[Bits, Prefixes, and Subnet Masks](../docs/binary-subnet-math.md)**
   *Concept:* Understand contiguous `1`s vs. `0`s, bitwise `AND` network identification, and `/31` vs. `/30` efficiency.
3. **[IPv4 Address Anatomy and Gateway Decisions](../docs/ipv4-address-anatomy.md)**
   *Concept:* Separate host, network, and broadcast addresses cleanly and see why wrong subnet masks break local vs. gateway forwarding.

*Stage 1 Checkpoint:* Calculate network ID, first usable host, last usable host, and broadcast address for `172.16.45.200/27` by hand (`172.16.45.192`, `.193–.222`, `.223`).

---

## Stage 2: Router Addressing, FLSM & VLSM Allocation

Apply fixed-length (FLSM) and largest-first Variable-Length Subnet Masking (VLSM) inside real router topologies.

4. **[PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md)**
   *Lab:* Assign CIDR subnets cleanly onto router Ethernet ports.
5. **[PTL-0005: Verifying Directly Connected Networks](../labs/ip-addressing/verify-connected-networks/README.md)**
   *Lab:* Inspect connected prefixes (`C`) and `/32` interface host routes (`L`) in `show ip route`.
6. **[PTL-0015: IPv4 Subnetting and VLSM Network Design](../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md)**
   *Lab:* Allocate largest-first LAN and point-to-point `/30` blocks across multiple routers without collisions.
7. **[PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md)**
   *Lab:* Experience firsthand how a single mismatched subnet mask strands a workstation.

*Stage 2 Checkpoint:* Solve three randomized allocations using NetWaypoint's VLSM Practice tool (`topic-flsm-vlsm`) with zero overlaps.

---

## Stage 3: Enterprise Auditing, Wildcard Masks & Fault Investigation

Hone speed on ACL/OSPF inverse masks, route summarization, and real-world subnet design bugs.

8. **[PTL-0047: VLSM Address Plan Fault Investigation](../labs/ip-addressing/vlsm-address-plan-fault-investigation/README.md)**
   *Lab:* Track down a broadcast IP assigned to a host, an undersized LAN block causing exhaustion, and a `/30` WAN prefix mismatch.
9. **[PTL-0048: Multi-Site Routing with Branch Networks](../labs/routing/multi-site-routing-with-branch-networks/README.md)**
   *Lab:* Summarize contiguous branch prefixes cleanly across a hub-and-spoke WAN.
10. **[PTL-0011: Single-Area OSPFv2 Configuration](../labs/routing/single-area-ospfv2/README.md)**
   *Lab:* Convert CIDR masks (`255.255.255.192`) into exact wildcard masks (`0.0.0.63`) for OSPF `network` commands.
11. **[PTL-0041: IPv4 ACL Troubleshooting with Traffic Matrix](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md)**
   *Lab:* Catch and repair inverted wildcard masks (`0.0.0.63` vs. `255.255.255.192`) breaking traffic policies.
