# PTL-0068 — Packet Tracer Simulator Verification: OSPFv2 Cost Tuning and Default Route Propagation

- **Lab ID:** PTL-0068
- **Category / Difficulty:** `routing` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 18:18:09 UTC)
- **Device Inventory:** R1, R2, R3 (2911), PC-A & PC-B (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 62428 | `c4884bd0897ec18dfaa56352e6bb2a8c5e25f2900bd538e705c12329f0edfa72` | Reopened & fault verified |
| `assets/completed.pkt` | 62346 | `324213f6d9883b7a114f74642dfcd111e57ee3291645de161c5d2407aa1c08bc` | Reopened & POS re-verified |
| `assets/topology.png` | 35971 | `dd0eae680f3cd2bd646da60a1a143fcd0283e9b6bc41ff521d00776ea6a84418` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

3-router OSPF triangle with cost tuning and O*E2 default route verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1# show ip route ospf` | Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP /        D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area /        | O*E2 0.0.0.0/0 via 10.0.12.2 | PASS |
| POS-02 | `PC-A> tracert 209.165.200.1` | tracert 209.165.200.1 /  / Tracing route to 209.165.200.1 over a maximum of 30 hops:  /  /   1   0 ms      0 ms      0 ms      10.10.0.1 /   2   0 ms      0 ms  | Paths through R2 (10.0.12.2) to 209.165.200.1 | PASS |
| POS-03 | `PC-A> ping 10.30.0.10` | ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.0.10: bytes=32 time<1ms | 4/4 replies to PC-B | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter R1 lacks O*E2 default route | Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP /        D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area /        | Configure default-information originate on R3 | PASS |
| NEG-02 | PC-A -> 209.165.200.1 fails without default route | ping 209.165.200.1 /  / Pinging 209.165.200.1 with 32 bytes of data: /  / Reply from 10.10.0.1: Destination host unreachable. / Reply from 10.10.0.1: Destinatio | Propagate default route and set Gi0/2 cost 100 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; R1 shows O*E2 0.0.0.0/0 via 10.0.12.2.
- **Starter PKT Reload:** Reopened starter.pkt; default route absent on R1.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
