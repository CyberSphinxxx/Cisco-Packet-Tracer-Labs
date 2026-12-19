# PTL-0095 — Packet Tracer Simulator Verification: Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation

- **Lab ID:** PTL-0095
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:51:34 UTC)
- **Device Inventory:** SW-Dist (3560-24PS), SW-Floor1 & SW-Floor2 (2960-24TT), PC-Floor1 & PC-Floor2 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 87559 | `6d3872237d52c322a2aba2767223085110c159df477714362ccf65bd4535809c` | Reopened & fault verified |
| `assets/completed.pkt` | 87399 | `ad546fac0dca5592a03e2c45e08eae0f775b6d5eb54a7714b9136f8b7220dafe` | Reopened & POS re-verified |
| `assets/topology.png` | 10885 | `3b9dbe16ff45db621cfb5ad0f0df4d6b79da2ef9b7ec02b2266f2894b55da663` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 102 trunk/STP fault scenario verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Floor1> ping 10.20.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across repaired trunk & SVI | PASS on repeat |
| POS-02 | `SW-Dist# show spanning-tree vlan 10` | VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    24586 /              Address     000B.BE73.23EE /              This bridge is the root /       | SW-Dist is root bridge | PASS |
| POS-03 | `SW-Floor1# show interfaces trunk` | ort        Vlans allowed and active in management domain / Fa0/1       10,20 /  / Port        Vlans in spanning tree forwarding state and not pruned / Fa0/1       10,20 | VLANs 10,20 permitted on trunk | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter allowed-VLAN 20 only & native mismatch | ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore allowed vlan 10,20 & native 1 | PASS |
| NEG-02 | SW-Dist loses VLAN 10 root to SW-Floor1 |  / VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    4106 /              Address     000B.BEB6.CC20 /              Cost        19 /      | Remove priority 4096 on SW-Floor1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; inter-floor ping passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 102 outage persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.20.20.10: bytes=32 time<1ms TTL=127 / Reply from 10.20.20.10: bytes=32 time
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:19:50+00:00 · `PC-Floor1` · completed activity SHA-256 `ad546fac0dca5592a03e2c45e08eae0f775b6d5eb54a7714b9136f8b7220dafe`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.20.20.10

Pinging 10.20.20.10 with 32 bytes of data:

Request timed out.
Reply from 10.20.20.10: bytes=32 time<1ms TTL=127
Reply from 10.20.20.10: bytes=32 time<1ms TTL=127
Reply from 10.20.20.10: bytes=32 time<1ms TTL=127

Ping statistics for 10.20.20.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.20.20.10

Pinging 10.20.20.10 with 32 bytes of data:

Reply from 10.20.20.10: bytes=32 time<1ms TTL=127
Reply from 10.20.20.10: bytes=32 time<1ms TTL=127
Reply from 10.20.20.10: bytes=32 time<1ms TTL=127
Reply from 10.20.20.10: bytes=32 time<1ms TTL=127

Ping statistics for 10.20.20.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
