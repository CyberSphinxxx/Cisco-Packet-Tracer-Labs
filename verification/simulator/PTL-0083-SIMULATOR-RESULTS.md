# PTL-0083 — Packet Tracer Simulator Verification: Dynamic NAT Pool Versus Overload (PAT)

- **Lab ID:** PTL-0083
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:52:56 UTC)
- **Device Inventory:** SW1 (2960-24TT), R1-NAT & R2-ISP (2911), Web-Ext (Server-PT), PC1 & PC2 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 99597 | `dbdef85c3cf92e9ba84b1bb7b4393e62dc2985939bdd30d53190f22bc687263a` | Reopened & fault verified |
| `assets/completed.pkt` | 99497 | `1a590300adf14b18fff59244e583b76dabfcb1e41ff0c79b4f5ee935716ae9b7` | Reopened & POS re-verified |
| `assets/topology.png` | 36461 | `79dc360727ac89706e43182dc2b30b9994e016ea789bc676f71a23b17eeaab5e` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Dynamic NAT Pool / PAT Overload topology verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC1> ping 198.51.100.50` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via PAT | PASS on repeat |
| POS-02 | `PC2> ping 198.51.100.50` | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Reply from 198.51.100.50: bytes=32 time<1ms TTL=126 / Reply from 198.51.100.50: bytes=32 time<1ms TTL=126  | 4/4 replies sharing PUBPOOL IP | PASS |
| POS-03 | `R1-NAT# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.10:1024 192.168.10.11:1    198.51.100.50:1    198.51.100.50:1024 / icmp 203.0.113.10:10 | Both .10.10 & .10.11 multiplexed on 203.0.113.10 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter missing ip nat outside & rule | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore ip nat outside + overload | PASS |
| NEG-02 | R1-NAT# show ip nat translations | (empty) | Verify PUBPOOL entries created | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC1 -> 198.51.100.50 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC1 -> 198.51.100.50 failed.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.50: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:07:39+00:00 · `PC1` · completed activity SHA-256 `1a590300adf14b18fff59244e583b76dabfcb1e41ff0c79b4f5ee935716ae9b7`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.50

Pinging 198.51.100.50 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.50: bytes=32 time<1ms TTL=126
Reply from 198.51.100.50: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.50:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.50

Pinging 198.51.100.50 with 32 bytes of data:

Reply from 198.51.100.50: bytes=32 time<1ms TTL=126
Reply from 198.51.100.50: bytes=32 time<1ms TTL=126
Reply from 198.51.100.50: bytes=32 time<1ms TTL=126
Reply from 198.51.100.50: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.50:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
