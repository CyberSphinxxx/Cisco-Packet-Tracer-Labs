# PTL-0071 — Packet Tracer Simulator Verification: EIGRP for IPv6 Dynamic Routing

- **Lab ID:** PTL-0071
- **Category / Difficulty:** `routing` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 18:43:24 UTC)
- **Device Inventory:** R1, R2, R3 (2911), PC1 & PC2 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 69082 | `ad58eca8875c01e20b161f0f1906bf2b30553b887281b70f0fab869b89463ce6` | Reopened & fault verified |
| `assets/completed.pkt` | 69062 | `045df43cebe25a899bc64936adf226d9c3dfeba04fd434b8d4b61075c8168a39` | Reopened & POS re-verified |
| `assets/topology.png` | 31697 | `944735ea5c0417b79d849ad20f4e148597a700d330eb497b940df55e4f15bfa5` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Dual-hop IPv6 EIGRP AS 100 chain verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R2# show ipv6 eigrp neighbors` | IPv6-EIGRP neighbors for process 100 / H   Address                 Interface     Hold   Uptime   SRTT   RTO  Q  Seq /                                      | FE80::1 & FE80::3 neighbors active | PASS |
| POS-02 | `R1# show ipv6 route` | C   2001:DB8:1::/64 [0/0] / L   2001:DB8:1::1/128 [0/0] / D   2001:DB8:3::/64 [90/28672] / C   2001:DB8:12::/64 [0/0] / L   2001:DB8:12::1/128 [0/0] / D   2001: | 2001:DB8:3::/64 installed | PASS |
| POS-03 | `PC1> ping 2001:DB8:3::10` | ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2001:DB8:3::10: bytes=32 time=11ms TTL=125 / Reply from 2001:DB8:3::10: bytes=32 time<1ms TTL | 4/4 IPv6 echo replies | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter R2 EIGRPv6 left shutdown | IPv6-EIGRP neighbors for process 100 / % EIGRP 100 is in SHUTDOWN | Execute no shutdown under ipv6 router eigrp 100 | PASS |
| NEG-02 | PC1 -> PC2 IPv6 unreachable | ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2001:DB8:1::1: Destination host unreachable. / Reply from 2001:DB8:1::1:  | Confirm neighbor adjacencies and retry | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC1 pinged 2001:DB8:3::10 cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; PC1 -> PC2 timed out as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
