# PTL-0056 — Packet Tracer Simulator Verification: ICMP, Extended Ping, Traceroute and TTL Fault Investigation

- **Lab ID:** PTL-0056
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:01:25 UTC)
- **Device Inventory:** R1 (Cisco 2911), R2 (Cisco 2911), R3 (Cisco 2911), PC-Src (PC-PT), PC-Dst (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 48342 | `d3345b607c79ce1eed06cb70e0cd6a0848827745ded4650a323f06a327d6639f` | Reopened & fault verified |
| `assets/completed.pkt` | 48315 | `99102e129044d488b789f9331416c4a8584a7e9b0b94af0661dba812455b75cf` | Reopened & POS re-verified |
| `assets/topology.png` | 37658 | `cbe880789fddcd37fc30df795833535be8112a338858f112c29568b599e0d130` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

3-router chain R1--R2--R3 linking 192.168.10.0/24 to 192.168.30.0/24 over 10.1.12.0/30 and 10.1.23.0/30.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Src> ping 192.168.30.10` | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Reply from 192.168.30.10: bytes=32 time<1ms TTL=125 / Reply from 192.168.30.10: bytes=32 time<1ms TTL=125  | 4/4 replies, 0% loss | PASS |
| POS-02 | `PC-Src> tracert 192.168.30.10` | tracert 192.168.30.10 /  / Tracing route to 192.168.30.10 over a maximum of 30 hops:  /  /   1   0 ms      0 ms      0 ms      192.168.10.1 /   2   0 ms      0 ms      0 ms      10 | All 4 hops (192.168.10.1, 10.1.12.2, 10.1.23.2, 192.168.30.10) | PASS |
| POS-03 | `R1# ping 192.168.30.10` | Type escape sequence to abort. / Sending 5, 100-byte ICMP Echos to 192.168.30.10, timeout is 2 seconds: / !!!!! / Success rate is 100 percent (5/5), round-trip min/avg/max = 0/0/1  | 100 percent (5/5) success | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | R3 missing return route to 192.168.10.0/24 | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Add ip route 192.168.10.0 255.255.255.0 10.1.23.1 on R3 | PASS |
| NEG-02 | Partial tracert visibility stopped before R3 | Cisco Packet Tracer PC Command Line 1.0 / C:\> / C:\>ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Request tim | Restore symmetric return route on R3 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt from clean canvas; PC-Src -> 192.168.30.10 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt from clean canvas; PC-Src -> 192.168.30.10 timed out as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
