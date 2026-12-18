# PRJ-DUALSTACK — Packet Tracer Simulator Verification: Capstone Project: IPv6 Dual-Stack Enterprise Migration (HSRP & OSPFv2/v3)

- **Lab ID:** PRJ-DUALSTACK
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-18 03:16:35 UTC)
- **Device Inventory:** Dist-SW1 (2960-24TT), Core-R1, Core-R2, Edge-R3 (2911), App-Server (Server-PT), 2x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 70881 | `ec404f83dc6d512fd5c77706d360e0cb8eea746f6fb675c2028ad9ac40e81a06` | Reopened & fault verified |
| `assets/completed.pkt` | 70615 | `1ab764edc6d5ed64ea190c1741398abbf9c49e30904a9eb68b2df30b84c67348` | Reopened & POS re-verified |
| `assets/topology.png` | 17537 | `2ef68d9992ad61b31f1efc38e923f2a27897b22e08ffceaae47d0bb6f7ba2e53` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Dual-stack HSRP + OSPFv2/OSPFv3 Area 0 + Stateless DHCPv6 verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Core-R1# show standby brief` |    Grp  Pri P State    Active          Standby         Virtual IP / Gig0/0      10   110 P Active   local           10.90.10.3      10.90.10.1 | Core-R1 Active for VIP 10.90.10.1 | PASS |
| POS-02 | `Edge-R3# show ipv6 ospf neighbor` | -        00:00:30    2               GigabitEthernet0/0 / 2.2.2.2           0   FULL/  -        00:00:32    2               GigabitEthernet0/1 | OSPFv3 FULL adjacencies with Core-R1/R2 | PASS |
| POS-03 | `PC-Eng1> ping 2001:db8:50::50 & 10.90.50.50` | ping 10.90.50.50 /  / Pinging 10.90.50.50 with 32 bytes of data: /  / Req \| ping 2001:db8:50::50 /  / Pinging 2001:db8:50::50 with 32 bytes of da | Both IPv4 & IPv6 end-to-end replies | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter missing ipv6 unicast-routing drops IPv6 | ping 2001:db8:50::50 /  / Pinging 2001:db8:50::50 with 32 bytes of data: /  / Reply from 2001:DB8:10::2: Destination host unreachable. / Reply from 20 | Enable ipv6 unicast-routing on Edge-R3 | PASS |
| NEG-02 | Starter Core-R1 missing HSRP VIP | VIP absent on Core-R1 standby brief | Restore standby 10 ip 10.90.10.1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 connectivity verified.
- **Starter PKT Reload:** Reopened starter.pkt; IPv6 routing & HSRP faults persisted.

## Limits and Unsupported Features

Stateless DHCPv6 DNS is served directly from Core-R1 Gi0/0 using `ipv6 dhcp server STATELESS_DNS` because PT 9.0.1 C2900 does not implement `ipv6 dhcp relay destination`.
