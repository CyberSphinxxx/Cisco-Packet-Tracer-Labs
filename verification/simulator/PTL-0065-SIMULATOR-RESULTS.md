# PTL-0065 — Packet Tracer Simulator Verification: IP Phone and Voice VLAN Deployment

- **Lab ID:** PTL-0065
- **Category / Difficulty:** `switching` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:55:57 UTC)
- **Device Inventory:** R1-CME (2811), SW-Voice (3560-24PS), IP-Phone1 (7960), Data-PC1 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 58360 | `94084ece28b38e42428b1d5c6c6d85fc92707490b52a4a5c98eb9e9179301d90` | Reopened & fault verified |
| `assets/completed.pkt` | 58255 | `470f09692d98f9f628e49f8d2268de4ac9c2c49e6d6cb43d9896ae3213cd05b6` | Reopened & POS re-verified |
| `assets/topology.png` | 34692 | `09230df77c5f2313d8a293334d07904d8c97cc119e2696a748483e7876ffc53f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Cisco 2811 CME + 3560-24PS PoE Voice VLAN topology verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Data-PC1> ipconfig /renew` | ipconfig /renew /  /    IP Address......................: 192.168.10.11 /    Subnet Mask.....................: 255.255.255.0 /    Default Gateway............. | Leases 192.168.10.x in Data VLAN 10 | PASS |
| POS-02 | `R1-CME# show ip dhcp binding` | IP address       Client-ID/              Lease expiration        Type /                  Hardware address / 192.168.10.11    0040.0B8E.A0DB           --   | Both 192.168.10.x & 192.168.20.x leased | PASS |
| POS-03 | `R1-CME# show ephone` | ephone-1 Mac:0007.ECA7.9932 TCP socket:[1] activeLine:0 REGISTERED in SCCP ver 12 and Server in ver 8 / mediaActive:0 offhook:0 ringing:0 reset:0 reset_ | 7960 REGISTERED in SCCP (DN 1001) | PASS |
| POS-04 | `SW-Voice# show int Fa0/1 switchport` | Voice VLAN: 20 | Auxiliary Voice VLAN active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW-Voice Fa0/1 missing voice vlan | Voice VLAN: none | Add switchport voice vlan 20 | PASS |
| NEG-02 | Starter VOICE_POOL missing DHCP Option 150 | option 150 absent | Add option 150 ip 192.168.20.1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; 7960 registered in SCCP on VLAN 20.
- **Starter PKT Reload:** Reopened starter.pkt; Fa0/1 Voice VLAN remained none.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
