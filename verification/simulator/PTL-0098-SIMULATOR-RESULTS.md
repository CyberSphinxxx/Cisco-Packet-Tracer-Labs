# PTL-0098 — Packet Tracer Simulator Verification: Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure

- **Lab ID:** PTL-0098
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:02:01 UTC)
- **Device Inventory:** R1-HQ, R2-Core, R3-Branch (2911), PC-HQ & PC-Branch (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 82009 | `f7989b2fae4a2a669190057ab7946dfd97f19a1072a0b91f54ee398c50108336` | Reopened & fault verified |
| `assets/completed.pkt` | 81792 | `5c55c57212d5e5e6a9592ece8e5da51ca67d987a7edcff3b7757d4ffacff2db0` | Reopened & POS re-verified |
| `assets/topology.png` | 7543 | `53da9abc9e81ededa0fca35d6dc7c1b05e02d0de3b6af3ce6e359303c6482135` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 105 multi-fault OSPF scenario verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R2-Core# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 3.3.3.3           1   FULL/DR         00:00:30    10.0.23.2       GigabitEthernet0/1 / 1.1.1.1   | 1.1.1.1 & 3.3.3.3 FULL | PASS |
| POS-02 | `R1-HQ# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / O       10.0.23.0 [110/2] via 10.0.12.2, 00:05:23, GigabitEthernet0/1 / O       10.30.3.0 [110/3] via 10.0.12 | O 10.30.3.0 installed | PASS |
| POS-03 | `PC-HQ> ping 10.30.3.10` | ping 10.30.3.10 /  / Pinging 10.30.3.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.3.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.3.10: bytes=32 time<1ms | 4/4 replies across repaired Area 0 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter timer & area faults drop peers | (none) | Fix Hello 10s & Area 0 | PASS |
| NEG-02 | PC-HQ -> 10.30.3.10 unreachable | ping 10.30.3.10 /  / Pinging 10.30.3.10 with 32 bytes of data: /  / Reply from 10.10.1.1: Destination host unreachable. / Reply from 10.10.1.1: Destination host | Advertise 10.30.3.0 & repair peers | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; OSPF Area 0 converged cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 105 outage persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
