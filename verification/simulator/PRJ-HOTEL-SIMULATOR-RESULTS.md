# PRJ-HOTEL — Packet Tracer Simulator Verification: Capstone Project: Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network

- **Lab ID:** PRJ-HOTEL
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-18 03:33:12 UTC)
- **Device Inventory:** Core-MLS (3560-24PS), Floor1-SW & Floor2-SW (2960-24TT), GW-Router & ISP-Edge (2911), AP-Floor1 & AP-Floor2 (AccessPoint-PT), PMS-Server & Public-DNS (Server-PT), 2x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 99289 | `763983a166ddf8b8dc6f52239e89eb9dcfe84a5eb30a5b8f1acaa3bc28186f8b` | Reopened & fault verified |
| `assets/completed.pkt` | 99195 | `c734146fa4c6b488eb30fb162d59c810376d0e34b43f8c7ff9c8626d9a7dd51d` | Reopened & POS re-verified |
| `assets/topology.png` | 24485 | `1dea4329aadb6e5e05a0ea7c6979ff6132976676b8cbc264ed65e90864a97e18` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Hospitality LACP, 3560 SVI routing, DHCP helper relay, Guest ACL isolation, and multi-channel APs verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Core-MLS# show etherchannel summary` |     Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P) | Po1(SU) LACP bundled Fa0/1(P) Fa0/2(P) | PASS |
| POS-02 | `FrontDesk-PC> ping 172.16.20.50` | ping 172.16.20.50 /  / Pinging 172.16.20.50 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.20.50: bytes=32 time<1ms TTL=127 / Reply from 172.16.20.50: bytes=32  | FrontDesk (172.16.10.11) reaches PMS | PASS |
| POS-03 | `Guest-Wired-PC> ping 198.51.100.53 (& blocked 172.16.20.50)` | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  \| ping 172.16.20.50 /  / Pinging 172.16.20.50 with 32 bytes of data: /  / R | Guest internet passes, PMS blocked | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter missing Vlan30 helper drops Guest DHCP | Got 169.254.62.94 | Add ip helper-address 172.16.255.2 | PASS |
| NEG-02 | Starter Port-channel1 shutdown drops Po1 |     Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(SD)           LACP   Fa0/1(D) Fa0/2(D) | Run no shutdown on Core-MLS interface Port-channel1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; LACP Po1, Staff->PMS, Guest->Cloud PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; Guest APIPA and Po1(SD) faults persisted.

## Limits and Unsupported Features

Simulated in PT 9.0.1; AP-Floor1/AP-Floor2 broadcast Hotel-Guest on channels 1 and 11 while Guest-Wired-PC validates persistent VLAN 30 relay/ACL/PAT across reload.
