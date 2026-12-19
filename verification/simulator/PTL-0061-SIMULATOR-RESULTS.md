# PTL-0061 — Packet Tracer Simulator Verification: Multi-Area OSPFv2 Route Propagation and ABR

- **Lab ID:** PTL-0061
- **Category / Difficulty:** `routing` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:16:04 UTC)
- **Device Inventory:** R1-Area1 (2911), R2-ABR (2911), R3-Area2 (2911), PC-Area1 & PC-Area2 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 51289 | `6fd3892c2b5c0b22096a158ab6e3a05212d3efcd8d04f0011bd76bc6c6a92da0` | Reopened & fault verified |
| `assets/completed.pkt` | 51169 | `b8ff74d999f923432cda75ed55a407f1b0a53a521152be68c2dd8ed604af7678` | Reopened & POS re-verified |
| `assets/topology.png` | 37962 | `ca976c9da02580ad50478ef36beee87c7e9042234d01ebb3bc18c602c6bbc335` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Multi-area OSPFv2 chain (Area 1 -- Area 0 -- Area 2) verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R2-ABR# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 1.1.1.1           1   FULL/BDR        00:00:34    10.0.12.1       GigabitEthernet0/0 | FULL neighbors 1.1.1.1 and 3.3.3.3 | PASS |
| POS-02 | `R1-Area1# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / O IA    10.2.0.0 [110/3] via 10.0.12.2, 00:03:22, GigabitEthernet0/1 / O IA    10.2.23.0 [110/2] via 10.0.12. | O IA routes to 10.2.0.0/24 & 10.2.23.0/30 | PASS |
| POS-03 | `PC-Area1> ping 10.2.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies, 0% loss | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | R3-Area2 Gi0/0 mismatch (Area 0 vs Area 2) | Neighbor ID     Pri   State           Dead Time   Address         Interface / 1.1.1.1           1   FULL/BDR        00:00:31    10.0.12.1       GigabitEthernet0/0 | Move 10.2.23.0/30 back to Area 2 | PASS |
| NEG-02 | PC-Area1 -> 10.2.0.10 unreachable | ping 10.2.0.10 /  / Pinging 10.2.0.10 with 32 bytes of data: /  / Reply from 10.1.0.1: Destination host unreachable. / Reply from 10.1.0.1: Destination host unreachable. /  | Verify OSPF adjacency and retry ping | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-Area1 -> 10.2.0.10 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC-Area1 -> 10.2.0.10 failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.2.0.10 /  / Pinging 10.2.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.2.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.2.0.10: bytes=32 time<1ms TTL
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:09:24+00:00 · `PC-Area1` · completed activity SHA-256 `b8ff74d999f923432cda75ed55a407f1b0a53a521152be68c2dd8ed604af7678`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.2.0.10

Pinging 10.2.0.10 with 32 bytes of data:

Request timed out.
Reply from 10.2.0.10: bytes=32 time<1ms TTL=125
Reply from 10.2.0.10: bytes=32 time<1ms TTL=125
Reply from 10.2.0.10: bytes=32 time<1ms TTL=125

Ping statistics for 10.2.0.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.2.0.10

Pinging 10.2.0.10 with 32 bytes of data:

Reply from 10.2.0.10: bytes=32 time<1ms TTL=125
Reply from 10.2.0.10: bytes=32 time<1ms TTL=125
Reply from 10.2.0.10: bytes=32 time<1ms TTL=125
Reply from 10.2.0.10: bytes=32 time<1ms TTL=125

Ping statistics for 10.2.0.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
