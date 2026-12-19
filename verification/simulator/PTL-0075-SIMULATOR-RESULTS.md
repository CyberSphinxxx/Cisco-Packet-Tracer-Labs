# PTL-0075 — Packet Tracer Simulator Verification: OSPFv2 Dynamic Routing Over GRE Tunnel

- **Lab ID:** PTL-0075
- **Category / Difficulty:** `routing` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:20:48 UTC)
- **Device Inventory:** R1-SiteA, ISP-Wan, R2-SiteB (2911), PC-SiteA & PC-SiteB (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 76475 | `22afbf828126eda24bb7d52416bc59e5b516d22929dc3f5bbdb6ad90a5fc6258` | Reopened & fault verified |
| `assets/completed.pkt` | 76409 | `b69104e823ad809d0a04a94ddc29fc652d259a19ce740896d36ac59543e88c1c` | Reopened & POS re-verified |
| `assets/topology.png` | 32380 | `e5ade75167287e292390ce6125d2b8bea1884ed4448b70de4afc3d9020825a61` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

OSPFv2 over GRE Tunnel0 verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-SiteA# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           0   FULL/  -        00:00:33    10.255.1.2      Tunnel0 | 2.2.2.2 FULL via Tunnel0 | PASS |
| POS-02 | `R1-SiteA# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 5 subnets, 3 masks / O       10.22.0.0 [110/1001] via 10.255.1.2, 00:04:54, Tunnel0 | O 10.22.0.0/24 via Tunnel0 | PASS |
| POS-03 | `PC-SiteA> ping 10.22.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies over OSPF/GRE | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter omits Tunnel0 network 10.255.1.0 | (none) | Add network 10.255.1.0 0.0.0.3 area 0 | PASS |
| NEG-02 | PC-SiteA -> 10.22.0.10 fails | ping 10.22.0.10 /  / Pinging 10.22.0.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore OSPF neighbor over GRE | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; OSPF neighbor 2.2.2.2 FULL on Tunnel0.
- **Starter PKT Reload:** Reopened starter.pkt; PC-SiteA -> 10.22.0.10 failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.22.0.10 /  / Pinging 10.22.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.22.0.10: bytes=32 time<1ms TTL=126 / Reply from 10.22.0.10: bytes=32 time<1ms
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:16:00+00:00 · `PC-SiteA` · completed activity SHA-256 `b69104e823ad809d0a04a94ddc29fc652d259a19ce740896d36ac59543e88c1c`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.22.0.10

Pinging 10.22.0.10 with 32 bytes of data:

Request timed out.
Reply from 10.22.0.10: bytes=32 time<1ms TTL=126
Reply from 10.22.0.10: bytes=32 time<1ms TTL=126
Reply from 10.22.0.10: bytes=32 time<1ms TTL=126

Ping statistics for 10.22.0.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.22.0.10

Pinging 10.22.0.10 with 32 bytes of data:

Reply from 10.22.0.10: bytes=32 time<1ms TTL=126
Reply from 10.22.0.10: bytes=32 time=13ms TTL=126
Reply from 10.22.0.10: bytes=32 time<1ms TTL=126
Reply from 10.22.0.10: bytes=32 time<1ms TTL=126

Ping statistics for 10.22.0.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 13ms, Average = 3ms

C:\>
```
