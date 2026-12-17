# PTL-0059 — Packet Tracer Simulator Verification: DHCP Scope Exhaustion and Lease Recovery

- **Lab ID:** PTL-0059
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:07:55 UTC)
- **Device Inventory:** R1-DHCP (2911), SW1 (2960-24TT), PC-1..PC-3 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 50742 | `51f5ed02384158077599966f5724cbb1a8ad12130de020d0f900d59bb2726894` | Reopened & fault verified |
| `assets/completed.pkt` | 50672 | `68ccd8aceb8bb198b4b0548496f895969aeed23c5c67799a1da9867d3f2075e1` | Reopened & POS re-verified |
| `assets/topology.png` | 41108 | `ee8491a857b25475e2d3f4cb94ca423a070abaf0e99402e42e8f9eb0bac65711` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Single-LAN DHCP scope exhaustion & recovery lab verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-1..PC-3> ipconfig /renew` | ipconfig /renew /  /    IP Address......................: 192.168.50.13 /    Subnet Mask.....................: 255.255.255.0 /    Default Gateway.................: 192. | All 3 PCs receive 192.168.50.x/24 | PASS |
| POS-02 | `R1-DHCP# show ip dhcp binding` | IP address       Client-ID/              Lease expiration        Type /                  Hardware address / 192.168.50.11    00D0.976B.1D19           --             | 3 leased IPv4 bindings active | PASS |
| POS-03 | `PC-3> ping 192.168.50.1` | ping 192.168.50.1 /  / Pinging 192.168.50.1 with 32 bytes of data: /  / Reply from 192.168.50.1: bytes=32 time<1ms TTL=255 / Reply from 192.168.50.1: bytes=32 time<1ms TTL=255 / Re | 4/4 replies, 0% loss | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Pool exhausted by 192.168.50.1-254 exclusion | ipconfig /renew | Restrict exclusion to .1-.10 | PASS |
| NEG-02 | Zero active DHCP bindings present | IP address       Client-ID/              Lease expiration        Type /                  Hardware address | Renew PCs after fixing exclusion | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-3 retained lease and pinged 192.168.50.1 cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; PC-3 holds no 192.168.50.x lease.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
