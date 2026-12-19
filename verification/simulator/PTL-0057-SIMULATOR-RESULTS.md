# PTL-0057 — Packet Tracer Simulator Verification: Physical Interface, Duplex and Link Diagnostics

- **Lab ID:** PTL-0057
- **Category / Difficulty:** `troubleshooting` / `beginner`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:03:46 UTC)
- **Device Inventory:** R1 (2911), SW-Access (2960-24TT), SW-Dist (2960-24TT), PC-A (PC-PT), PC-B (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 52514 | `d507c925fae6c9f4ce43436778523639279cd50067c62843a2b60155fd9a8974` | Reopened & fault verified |
| `assets/completed.pkt` | 52355 | `fb430d5b13dce8101d42466e4baa4c4e2b30ad2d473f3dcdf1928b085e8c15f0` | Reopened & POS re-verified |
| `assets/topology.png` | 41062 | `bd7da83c087cf30d946c13fdf736b36685426d95a4888aa3378793e1723e7d5e` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Linear access-router-distribution topology verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `SW-Access# show interfaces Fa0/1` | FastEthernet0/1 is up, line protocol is up (connected) /   Hardware is Lance, address is 0060.70b2.6601 (bia 0060.70b2.6601) /  BW 100000 Kbit, DLY 100 usec, /      r | Full-duplex, 100Mb/s, up/up | PASS |
| POS-02 | `SW-Access# show interfaces status` | Port      Name               Status       Vlan       Duplex  Speed Type / Fa0/1                        connected    1          full    100   10/100BaseTX / Fa0/2    | Fa0/1 & Gi0/1 connected | PASS |
| POS-03 | `PC-A> ping 172.16.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies, 0% loss | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | SW-Access Fa0/1 pinned to speed 10 / duplex half | FastEthernet0/1 is up, line protocol is up (connected) /   Hardware is Lance, address is 0060.70b2.6601 (bia 0060.70b2.6601) /  BW 100000 Kbit, DLY 1000 usec, /       | Configure speed 100 and duplex full | PASS |
| NEG-02 | R1 Gi0/1 administratively shut | Interface              IP-Address      OK? Method Status                Protocol  / GigabitEthernet0/0     172.16.10.1     YES manual up                    up  / Gi | Execute no shutdown on R1 Gi0/1 | PASS |
| NEG-03 | PC-A -> PC-B fails before remediation | ping 172.16.20.10 /  / Pinging 172.16.20.10 with 32 bytes of data: /  / Reply from 172.16.10.1: Destination host unreachable. / Reply from 172.16.10.1: Destination host unreachable | Restore both ports and verify | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-A -> 172.16.20.10 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC-A -> 172.16.20.10 timed out as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 172.16.20.10 /  / Pinging 172.16.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.20.10: bytes=32 time<1ms TTL=127 / Reply from 172.16.20.10: bytes=32
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:18:52+00:00 · `PC-A` · completed activity SHA-256 `fb430d5b13dce8101d42466e4baa4c4e2b30ad2d473f3dcdf1928b085e8c15f0`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 172.16.20.10

Pinging 172.16.20.10 with 32 bytes of data:

Request timed out.
Reply from 172.16.20.10: bytes=32 time<1ms TTL=127
Reply from 172.16.20.10: bytes=32 time<1ms TTL=127
Reply from 172.16.20.10: bytes=32 time<1ms TTL=127

Ping statistics for 172.16.20.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 172.16.20.10

Pinging 172.16.20.10 with 32 bytes of data:

Reply from 172.16.20.10: bytes=32 time<1ms TTL=127
Reply from 172.16.20.10: bytes=32 time<1ms TTL=127
Reply from 172.16.20.10: bytes=32 time<1ms TTL=127
Reply from 172.16.20.10: bytes=32 time<1ms TTL=127

Ping statistics for 172.16.20.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
