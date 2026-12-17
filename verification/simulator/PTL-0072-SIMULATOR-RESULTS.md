# PTL-0072 — Packet Tracer Simulator Verification: EIGRP Neighbor and Metric Troubleshooting

- **Lab ID:** PTL-0072
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 18:46:00 UTC)
- **Device Inventory:** R1, R2, R3 (2911), PC-A & PC-B (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 69465 | `1c174d60d6aac04ebaad0114d96da1056096c5df351294ee6c75beef3f3520e7` | Reopened & fault verified |
| `assets/completed.pkt` | 69298 | `9478f1a1c516d218419cc5955090474d7473fcc1e8f06e56e1d90c9a1fc27f47` | Reopened & POS re-verified |
| `assets/topology.png` | 31785 | `f843cdb792d27354127474e448c5ecffaa02339747de576ebf77d6474764d20d` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

3-router EIGRP troubleshooting lab verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R2# show ip eigrp neighbors` | IP-EIGRP neighbors for process 50 / H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq /                                    (sec)      | Peers 10.0.12.1 and 10.0.23.2 active | PASS |
| POS-02 | `R1# show ip route eigrp` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / D       10.0.23.0/30 [90/3072] via 10.0.12.2, 00:04:15, GigabitEthernet0/1 / D       10.30.0.0/24 [ | D 10.30.0.0/24 learned | PASS |
| POS-03 | `PC-A> ping 10.30.0.10` | ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.0.10: bytes=32 time<1ms | 4/4 replies to PC-B | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter 3 faults block both R2 neighbors | IP-EIGRP neighbors for process 50 | Fix passive link, K-weights, and AS | PASS |
| NEG-02 | PC-A -> 10.30.0.10 unreachable | ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Reply from 10.10.0.1: Destination host unreachable. / Reply from 10.10.0.1: Destination host | Restore EIGRP 50 end-to-end | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-A pinged 10.30.0.10 cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; R2 had zero EIGRP neighbors.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
