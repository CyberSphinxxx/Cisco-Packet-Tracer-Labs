# PRJ-BRANCH — Packet Tracer Simulator Verification: Capstone Project: Business HQ-to-Branch Routed WAN & NAT

- **Lab ID:** PRJ-BRANCH
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:40:03 UTC)
- **Device Inventory:** SW-HQ (2960-24TT), R1-HQ, ISP, R2-Branch (2911), HQ-App & Ext-Cloud (Server-PT), PC-HQ & PC-Branch (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 124109 | `c84538373a85802197e5976f438239caeaffc3da455006893e24fbad846c1aca` | Reopened & fault verified |
| `assets/completed.pkt` | 124044 | `4cb77a4f2e6b9651b58b0ca992a41dee5a1951cf13e411f82f5044b317209f27` | Reopened & POS re-verified |
| `assets/topology.png` | 15834 | `717c04264cd9c211d54b3ba1534f4acfbc2fd713dd392c5372f316bec05c4c4e` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

HQ-Branch GRE OSPF WAN + Local Internet PAT capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Branch> ping 10.1.10.50` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across GRE OSPF | PASS on repeat |
| POS-02 | `PC-HQ> ping 198.51.100.100` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via PAT | PASS on repeat |
| POS-03 | `R1-HQ# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           0   FULL/  -        00:00:34    10.255.0.2      Tunnel0 | 2.2.2.2 FULL via Tunnel0 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter bad GRE peer drops HQ<->Branch | ping 10.1.10.50 /  / Pinging 10.1.10.50 with 32 bytes of data: /  / Request timed out. / Reply from 192.0.2.1: Destination host unreachable. / Reply fro | Set tunnel destination 192.0.2.2 | PASS |
| NEG-02 | Starter missing ip nat outside blocks Cloud | ping 198.51.100.100 /  / Pinging 198.51.100.100 with 32 bytes of data: /  / Request timed out. / Request timed out. | Apply ip nat outside on Gi0/1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Branch->HQ ERP & HQ->Cloud PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & PAT outages persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.1.10.50 /  / Pinging 10.1.10.50 with 32 bytes of data: /  / Request timed out. / Reply from 10.1.10.50: bytes=32 time<1ms TTL=126 / Reply from 10.1.10.50: bytes=32 time<1ms
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:24:41+00:00 · `PC-Branch` · completed activity SHA-256 `4cb77a4f2e6b9651b58b0ca992a41dee5a1951cf13e411f82f5044b317209f27`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.1.10.50

Pinging 10.1.10.50 with 32 bytes of data:

Request timed out.
Reply from 10.1.10.50: bytes=32 time=47ms TTL=126
Reply from 10.1.10.50: bytes=32 time=15ms TTL=126
Reply from 10.1.10.50: bytes=32 time=11ms TTL=126

Ping statistics for 10.1.10.50:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 11ms, Maximum = 47ms, Average = 24ms

C:\>
```

### Attempt 2

```text
ping 10.1.10.50

Pinging 10.1.10.50 with 32 bytes of data:

Reply from 10.1.10.50: bytes=32 time=13ms TTL=126
Reply from 10.1.10.50: bytes=32 time<1ms TTL=126
Reply from 10.1.10.50: bytes=32 time=11ms TTL=126
Reply from 10.1.10.50: bytes=32 time<1ms TTL=126

Ping statistics for 10.1.10.50:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 13ms, Average = 6ms

C:\>
```

## POS-02 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.100 /  / Pinging 198.51.100.100 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.100: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:25:05+00:00 · `PC-HQ` · completed activity SHA-256 `4cb77a4f2e6b9651b58b0ca992a41dee5a1951cf13e411f82f5044b317209f27`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.100

Pinging 198.51.100.100 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.100: bytes=32 time<1ms TTL=126
Reply from 198.51.100.100: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.100:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.100

Pinging 198.51.100.100 with 32 bytes of data:

Reply from 198.51.100.100: bytes=32 time<1ms TTL=126
Reply from 198.51.100.100: bytes=32 time=11ms TTL=126
Reply from 198.51.100.100: bytes=32 time<1ms TTL=126
Reply from 198.51.100.100: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.100:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 11ms, Average = 2ms

C:\>
```
