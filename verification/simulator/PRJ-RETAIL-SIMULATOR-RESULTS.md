# PRJ-RETAIL — Packet Tracer Simulator Verification: Capstone Project: Multi-Branch Retail WAN over GRE, EIGRP & Syslog/NTP

- **Lab ID:** PRJ-RETAIL
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-18 03:03:45 UTC)
- **Device Inventory:** HQ-SW (2960-24TT), HQ-Router, ISP-Core, Store1-Rtr, Store2-Rtr (2911), ERP-Server & Syslog-NTP-Srv (Server-PT), 2x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 81896 | `6eb4243af1298bdad14db1a22a6ec4e469406e35d10835798c9a01ec06a07027` | Reopened & fault verified |
| `assets/completed.pkt` | 81815 | `79e462d886342ae93a9344967b06dbf6b2facf46f894f8efa48d6da5648b2013` | Reopened & POS re-verified |
| `assets/topology.png` | 19391 | `b16db4688136472a296968b61a4df53391d8593712f31198a5f6da71678e89a6` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Dual-GRE EIGRP AS 100 retail WAN and centralized Syslog/NTP capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `HQ-Router# show ip eigrp neighbors` |   (ms)        Cnt  Num / 0   10.255.1.2      Tun0           11   00:07:27  40     1000  0   7 / 1   10.255.2.2      Tun1           10   00:07:13  40     1000  0   7 | Both 10.255.1.2 & 10.255.2.2 active | PASS |
| POS-02 | `POS-Store1> ping 10.50.10.50` | ping 10.50.10.50 /  / Pinging 10.50.10.50 with 32 bytes of data: /  / Request timed out. / Reply from 10.50.10.50: bytes=32 time<1ms TTL=126 / Reply from 10.50.10.50: bytes=32 time | Store 1 reaches HQ ERP across Tunnel0 | PASS |
| POS-03 | `POS-Store2> ping 10.50.10.50` | ping 10.50.10.50 /  / Pinging 10.50.10.50 with 32 bytes of data: /  / Reply from 10.50.10.50: bytes=32 time<1ms TTL=126 / Reply from 10.50.10.50: bytes=32 time<1ms TTL=126 / Reply  | Store 2 reaches HQ ERP across Tunnel1 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter bad HQ Tunnel0 peer blocks Store 1 | ping 10.50.10.50 /  / Pinging 10.50.10.50 with 32 bytes of data: /  / Reply from 10.50.20.1: Destination host unreachable. / Reply from 10.50.20.1: De | Fix tunnel destination 192.0.2.2 | PASS |
| NEG-02 | Starter Store2 EIGRP AS 200 blocks Store 2 | ping 10.50.10.50 /  / Pinging 10.50.10.50 with 32 bytes of data: /  / Reply from 10.50.30.1: Destination host unreachable. / Reply from 10.50.30.1: De | Align Store2-Rtr to router eigrp 100 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; both retail stores reached HQ ERP cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Store 1 tunnel & Store 2 EIGRP faults persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
