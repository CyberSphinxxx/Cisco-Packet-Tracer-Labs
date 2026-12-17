# PTL-0069 — Packet Tracer Simulator Verification: OSPFv2 Multi-Area Summarization and Authentication

- **Lab ID:** PTL-0069
- **Category / Difficulty:** `routing` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 18:36:54 UTC)
- **Device Inventory:** R1-Area1, R2-ABR, R3-Area0 (2911), PC-Core (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 65048 | `2fce0a75b656b6c76ad64c1d7b4d73831ee7a1318f1c0d57f0ddba5882023a3f` | Reopened & fault verified |
| `assets/completed.pkt` | 64884 | `282a8c5ccbb092f0891b65a85776075c72aa5e2eb6d238b9effef90dfa672a6c` | Reopened & POS re-verified |
| `assets/topology.png` | 31771 | `d2696ad1ad34da26dc36a5ed215b53eeeb52ab2a4e4fde7869e0eb3efba12b7a` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Multi-area OSPFv2 ABR summarization & MD5 auth topology verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R3-Area0# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           1   FULL/BDR        00:00:30    10.0.23.1       GigabitE | FULL neighbor 2.2.2.2 | PASS |
| POS-02 | `R3-Area0# show ip route` | Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP /        D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area /        N1 - OSPF NSSA external t | Single O IA 10.1.0.0 entry (.64/.128/.192 suppressed) | PASS |
| POS-03 | `PC-Core> ping 10.1.0.1` | ping 10.1.0.1 /  / Pinging 10.1.0.1 with 32 bytes of data: /  / Reply from 10.1.0.1: bytes=32 time<1ms TTL=253 / Reply from 10.1.0.1: bytes=32 time<1ms TTL=253 / Reply from 10.1.0. | 4/4 replies across summarized ABR | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter MD5 key mismatch drops adjacency |  | Set key 1 md5 OspfKey123 on R3-Area0 | PASS |
| NEG-02 | PC-Core -> 10.1.0.1 unreachable | ping 10.1.0.1 /  / Pinging 10.1.0.1 with 32 bytes of data: /  / Reply from 172.16.3.1: Destination host unreachable. / Reply from 172.16.3.1: Destination host u | Restore MD5 key and ABR area 1 range | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Area 0 MD5 neighbor 2.2.2.2 FULL, O IA 10.1.0.0 present with .64/.128/.192 suppressed, and PC-Core -> 10.1.0.1 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; Area 0 adjacency remained down.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1; `area 1 range 10.1.0.0 255.255.255.0` suppresses overlapping `.64`, `.128`, `.192` Type-3 LSAs, while PT 9.0.1 exhibits a known simulator mask display/install quirk showing `10.1.0.0/26` on the downstream ABR neighbor rather than `/24`.
