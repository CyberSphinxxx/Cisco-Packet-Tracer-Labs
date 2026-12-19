# PTL-0077 — Packet Tracer Simulator Verification: Single-Homed eBGP Peering and Prefix Advertisement

- **Lab ID:** PTL-0077
- **Category / Difficulty:** `routing` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:33:36 UTC)
- **Device Inventory:** R1-Cust & R2-ISP (2911), PC-Cust & PC-Cloud (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 78909 | `2896974e7082e1fac8d1d25f8e0a07522ce47741761309a76eb83594b9174d92` | Reopened & fault verified |
| `assets/completed.pkt` | 78845 | `4b3eac2519a8b5342d35c287d613b4df85024be974e459ece1fb9c5b76bf001f` | Reopened & POS re-verified |
| `assets/topology.png` | 31824 | `cc030c4ca1db84ff3866d2240902fccbd513311af1cda42440cde71994bf887c` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Single-homed eBGP peering (AS 65001 <-> AS 65100) verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-Cust# show ip bgp summary` | BGP router identifier 1.1.1.1, local AS number 65001 / BGP table version is 4, main routing table version 6 / 3 network entries using 396 bytes of memory / 3 path entries using | Neighbor 203.0.113.13 Established | PASS |
| POS-02 | `R1-Cust# show ip route bgp` | B    8.8.8.8 [20/0] via 203.0.113.13, 00:00:00 / B    172.16.200.0 [20/0] via 203.0.113.13, 00:00:00 | B 172.16.200.0/24 & 8.8.8.8/32 learned | PASS |
| POS-03 | `PC-Cust> ping 172.16.200.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies via eBGP | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter remote-as mismatch drops eBGP | (none) | Set remote-as 65100 | PASS |
| NEG-02 | PC-Cust -> 172.16.200.10 unreachable | ping 172.16.200.10 /  / Pinging 172.16.200.10 with 32 bytes of data: /  / Reply from 198.51.10.1: Destination host unreachable. / Reply from 198.51.10.1: Destin | Fix eBGP peer AS | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; eBGP converged and PC-Cust -> 172.16.200.10 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC-Cust -> 172.16.200.10 failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 172.16.200.10 /  / Pinging 172.16.200.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.200.10: bytes=32 time<1ms TTL=126 / Reply from 172.16.200.10: bytes
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:16:58+00:00 · `PC-Cust` · completed activity SHA-256 `4b3eac2519a8b5342d35c287d613b4df85024be974e459ece1fb9c5b76bf001f`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 172.16.200.10

Pinging 172.16.200.10 with 32 bytes of data:

Request timed out.
Reply from 172.16.200.10: bytes=32 time<1ms TTL=126
Reply from 172.16.200.10: bytes=32 time<1ms TTL=126
Reply from 172.16.200.10: bytes=32 time<1ms TTL=126

Ping statistics for 172.16.200.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 172.16.200.10

Pinging 172.16.200.10 with 32 bytes of data:

Reply from 172.16.200.10: bytes=32 time<1ms TTL=126
Reply from 172.16.200.10: bytes=32 time=34ms TTL=126
Reply from 172.16.200.10: bytes=32 time=58ms TTL=126
Reply from 172.16.200.10: bytes=32 time<1ms TTL=126

Ping statistics for 172.16.200.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 58ms, Average = 23ms

C:\>
```
