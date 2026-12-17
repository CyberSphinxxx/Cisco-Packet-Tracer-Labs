# PTL-0086 — Packet Tracer Simulator Verification: Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ

- **Lab ID:** PTL-0086
- **Category / Difficulty:** `network-security` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 20:16:29 UTC)
- **Device Inventory:** FW1 (ASA 5505), R1-ISP (2911), DMZ-Web (Server-PT), PC-Inside & PC-Ext (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 106186 | `07e0061a7eec2f8a9a79c33a71f245280fe895078be4396271ebe9998f43abf8` | Reopened & fault verified |
| `assets/completed.pkt` | 106207 | `132aa4cde20dab45ed8e41eb06fb00f199749960d80501497680c348b9853d0e` | Reopened & POS re-verified |
| `assets/topology.png` | 33828 | `548fcb8fb3f2d22ada37b432fd6971d3f6205c2bb644ff90f4e64831ada5cd82` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Cisco ASA 5505 3-zone firewall with dynamic PAT, DMZ NAT, and ICMP inspection verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `FW1# show nat` | Auto NAT Policies (Section 2) / 1 (dmz) to (outside) source static DMZ_WEB 203.0.113.10 /     translate_hits = 0, untranslate_hits = 0 / 2 (inside) to (outside) source dynamic  | INSIDE_NET PAT & DMZ_WEB NAT active | PASS |
| POS-02 | `PC-Inside> ping 198.51.100.10` | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Reply from 198.51.100.10: bytes=32 time<1ms TTL=126 / Reply from 198.51.100.10: bytes=32 time=3ms TTL=126  | 4/4 replies via dynamic PAT | PASS |
| POS-03 | `PC-Ext> ping 203.0.113.10` | ping 203.0.113.10 /  / Pinging 203.0.113.10 with 32 bytes of data: /  / Reply from 203.0.113.10: bytes=32 time=1ms TTL=126 / Reply from 203.0.113.10: bytes=32 time<1ms TTL=126 / Re | 4/4 replies to DMZ static NAT | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter missing outside access-group blocks DMZ | ping 203.0.113.10 /  / Pinging 203.0.113.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Bind access-group OUT_TO_DMZ | PASS |
| NEG-02 | Starter missing inside dynamic PAT | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable INSIDE_NET dynamic PAT | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; ASA 3-zone policy & PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; external DMZ access blocked.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
