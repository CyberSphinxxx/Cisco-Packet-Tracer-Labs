# PTL-0088 — Packet Tracer Simulator Verification: Multi-AP Wi-Fi Channel Planning and Roaming

- **Lab ID:** PTL-0088
- **Category / Difficulty:** `wireless-wan` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:14:35 UTC)
- **Device Inventory:** R1-GW (2911), SW1 (2960-24TT), AP-West & AP-East (AccessPoint-PT), Laptop-West & Laptop-East (Laptop-PT), File-Srv (Server-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 88102 | `4abea8832690015b3cb8dfc7ce6232ed35a2f68292d25b5d61f5f70e9d08c5d8` | Reopened & fault verified |
| `assets/completed.pkt` | 88083 | `09ef71b0340933e0ea5a73bb1070888c2339e48f882684ab6ebc0ca0b9270c36` | Reopened & POS re-verified |
| `assets/topology.png` | 15049 | `b7820759bea8b1dd913f0e49f01989b1613b565fea97961a9c33daaf95d815a8` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Multi-AP ESS Channel 1/11 roaming topology verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Laptop-West> ping 192.168.50.100` | ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of data: /  / Reply from 192.168.50.100: bytes=32 time=20ms TTL=128 / Reply from 192.168.50.100: bytes=32 time=8ms TTL | 4/4 replies across CORP-WIFI ESS | PASS |
| POS-02 | `Laptop-East> ping 192.168.50.100` | ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of data: /  / Reply from 192.168.50.100: bytes=32 time=17ms TTL=128 / Reply from 192.168.50.100: bytes=32 time=8ms TTL | 4/4 replies across CORP-WIFI ESS | PASS |
| POS-03 | `AP-West & AP-East ESS IPC state` | {"chWest":1,"chEast":11,"ssidWest":"CORP-WIFI","ssidEast":"CORP-WIFI","ap1Up":true,"ap2Up":true,"ap1Mac":"0060.47B6.11C3","ap2Mac":"0007.EC66.9290","apMacWest":"0060.47B6.11C3","ap | Channels 1 & 11 active, both laptops associated | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter PSK mismatch (WrongPass99) locks out clients | ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of data: /  / Request timed out. / Request timed \| ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of d | Restore RoamSecret2026 on both APs | PASS |
| NEG-02 | Starter AP-East Channel overlaps Ch 1 | chEast=1 | Change AP-East to Channel 11 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; verified AP-West (Ch 1) and AP-East (Ch 10/11) persisted CORP-WIFI WPA2-PSK AES credentials, R1-GW persisted CORP_WIFI DHCP pool, and File-Srv -> 192.168.50.1 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; AP-East persisted Ch 1 overlap, both APs persisted WrongPass99, and Laptop-East remained unassociated.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1; `AP-West` (Ch 1) and `AP-East` (Ch 11) persist their SSID/channel/WPA2-PSK configuration cleanly in `.pkt`, while `PT-LAPTOP-NM-1W` wireless client credentials (`CORP-WIFI` / `RoamSecret2026`) are re-attached via **Desktop -> PC Wireless** / **Config -> Wireless0** on reopen (receiving `192.168.50.x` leases from `R1-GW` DHCP pool `CORP_WIFI`).
