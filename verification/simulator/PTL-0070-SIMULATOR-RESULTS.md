# PTL-0070 — Packet Tracer Simulator Verification: EIGRP for IPv4 Configuration and Summarization

- **Lab ID:** PTL-0070
- **Category / Difficulty:** `routing` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 18:39:15 UTC)
- **Device Inventory:** R1-HQ, R2-Dist, R3-Branch (2911), PC-Branch (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 65695 | `b677648a5db529bff9c3e7d737061c401e00f83a5104ca5b492f9e1b47b3483f` | Reopened & fault verified |
| `assets/completed.pkt` | 65648 | `63114d8d95f5033258553e4ddea65e39af2b69a174bdee1a2ed3d0a431fd1679` | Reopened & POS re-verified |
| `assets/topology.png` | 31787 | `e8261a20111bbd58a211530193d0f551552e1f366696503b9a94bbf07655ae0a` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

3-router EIGRPv4 AS 100 with manual /22 summary verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R2-Dist# show ip eigrp neighbors` | IP-EIGRP neighbors for process 100 / H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq /                                    (sec)     | Neighbors 10.1.12.1 & 10.1.23.2 active | PASS |
| POS-02 | `R3-Branch# show ip route eigrp` | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / D       10.1.12.0/30 [90/3072] via 10.1.23.1, 00:04:09, GigabitEthernet0/0 /      172.16.0.0/22 is  | D 172.16.0.0/22 summary present | PASS |
| POS-03 | `PC-Branch> ping 172.16.1.1` | ping 172.16.1.1 /  / Pinging 172.16.1.1 with 32 bytes of data: /  / Reply from 172.16.1.1: bytes=32 time<1ms TTL=253 / Reply from 172.16.1.1: bytes=32 time<1ms TTL=253 / Reply from | 4/4 replies to HQ Loopback1 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter AS mismatch (200 vs 100) prevents adjacency | IP-EIGRP neighbors for process 100 / H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq /                                    (sec)     | Reconfigure R3-Branch as EIGRP 100 | PASS |
| NEG-02 | PC-Branch -> 172.16.1.1 unreachable | ping 172.16.1.1 /  / Pinging 172.16.1.1 with 32 bytes of data: /  / Reply from 192.168.30.1: Destination host unreachable. / Reply from 192.168.30.1: Destinatio | Verify AS 100 and summary address | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; R3-Branch retained D 172.16.0.0/22 summary route.
- **Starter PKT Reload:** Reopened starter.pkt; R3-Branch excluded from EIGRP 100 neighbors.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
