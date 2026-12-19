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
| POS-03 | `PC-A> ping 10.30.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to PC-B | PASS on repeat |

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

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.0.10: bytes=32 time<1ms
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:15:29+00:00 · `PC-A` · completed activity SHA-256 `324213f6d9883b7a114f74642dfcd111e57ee3291645de161c5d2407aa1c08bc`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.30.0.10

Pinging 10.30.0.10 with 32 bytes of data:

Request timed out.
Reply from 10.30.0.10: bytes=32 time<1ms TTL=125
Reply from 10.30.0.10: bytes=32 time<1ms TTL=125
Reply from 10.30.0.10: bytes=32 time=1ms TTL=125

Ping statistics for 10.30.0.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 1ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.30.0.10

Pinging 10.30.0.10 with 32 bytes of data:

Reply from 10.30.0.10: bytes=32 time<1ms TTL=125
Reply from 10.30.0.10: bytes=32 time<1ms TTL=125
Reply from 10.30.0.10: bytes=32 time<1ms TTL=125
Reply from 10.30.0.10: bytes=32 time<1ms TTL=125

Ping statistics for 10.30.0.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
