# PRJ-SCHOOL — Packet Tracer Simulator Verification: Capstone Project: School Computer Lab Multi-VLAN Network

- **Lab ID:** PRJ-SCHOOL
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:36:31 UTC)
- **Device Inventory:** SW-LabA (2960-24TT), SW-Core (3560-24PS), R1-DHCP (2911), Exam-Srv (Server-PT), 2x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 109507 | `498e9b86957f87b613b3099013f98a4ab9244e8ae4cc2bd16c4c4c496eec14b1` | Reopened & fault verified |
| `assets/completed.pkt` | 109429 | `bfcc9a55548fa8f17e447c7ca5c7bf2d3188abe004a33ad65180373ab54eb6c5` | Reopened & POS re-verified |
| `assets/topology.png` | 15380 | `dad5bb3537e768f1e4e5f4ef93caab9dd5b8e5d0319df289c1a7e8ee42864ba3` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

School computer lab LACP + 3560 SVI + DHCP relay capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-LabA> ping 10.10.30.10` | ping 10.10.30.10 /  / Pinging 10.10.30.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply from 10.10.30.10: bytes=32 time | Lab A (10.10.10.11) reaches Exam-Srv | PASS |
| POS-02 | `PC-LabB> ping 10.10.30.10` | ping 10.10.30.10 /  / Pinging 10.10.30.10 with 32 bytes of data: /  / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply  | Lab B (10.10.20.11) reaches Exam-Srv | PASS |
| POS-03 | `SW-Core# show etherchannel summary` |   Protocol    Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P) | Po1(SU) active LACP trunk | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter Po1 shut & no routing drops DHCP | Got 169.254.230.26 | Enable Po1 & ip routing | PASS |
| NEG-02 | PC-LabA -> 10.10.30.10 fails | ping 10.10.30.10 /  / Pinging 10.10.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore Core SVI forwarding | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; LACP Po1 & inter-lab routing verified.
- **Starter PKT Reload:** Reopened starter.pkt; APIPA fallback persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
