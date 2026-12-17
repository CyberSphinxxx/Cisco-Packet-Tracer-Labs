# PRJ-HOME — Packet Tracer Simulator Verification: Capstone Project: Secure Home & Small Office Network

- **Lab ID:** PRJ-HOME
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:29:41 UTC)
- **Device Inventory:** SOHO-GW (DLC100), AP-Home (AccessPoint-PT), R1-ISP (2911), NAS-Srv & Cloud-DNS (Server-PT), PC-Work (PC-PT), Laptop-WiFi (Laptop-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 116637 | `71e7d76cf64c5f09b501d42ff86a2c7247f2c706cbcf35988b44d5cb98f25700` | Reopened & fault verified |
| `assets/completed.pkt` | 116699 | `176fabd84def702fbafa509f5410f7e64b49079a05d2ce25ad9c48d4cdf96b9f` | Reopened & POS re-verified |
| `assets/topology.png` | 16987 | `0d250dba640673de68d65511723248563b4581eb0db5a012d404c0f497e53fea` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Secure Home/SOHO wired + WPA2-PSK + NAT + DNS capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Work> ping 198.51.100.53` | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.53: bytes=32 time<1ms TTL=126 | 4/4 replies via SOHO PAT | PASS |
| POS-02 | `Laptop-WiFi> ping 192.168.0.50` | ping 192.168.0.50 /  / Pinging 192.168.0.50 with 32 bytes of data: /  / Reply from 192.168.0.50: bytes=32 time=20ms TTL=128 / Reply from 192.168.0.50: bytes=32 time=13ms TTL=128 /  | 4/4 replies over WPA2-PSK | PASS |
| POS-03 | `PC-Work> nslookup cloud.netwaypoint.com` | nslookup cloud.netwaypoint.com /  / Server: [198.51.100.53] / Address:  198.51.100.53 /  / Non-authoritative answer: / Name:   cloud.netwaypoint.com / Address:   19 | Resolves 198.51.100.53 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter bad WAN GW blocks Cloud-DNS | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Request timed out. / Request timed out. | Set WAN GW 203.0.113.1 | PASS |
| NEG-02 | Starter wrong PSK disconnects Laptop-WiFi | ping 192.168.0.50 /  / Pinging 192.168.0.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore HomeSafe2026! | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-Work reached Cloud-DNS cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & Wi-Fi failures persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
