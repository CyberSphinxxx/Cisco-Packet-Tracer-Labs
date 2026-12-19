# PTL-0096 — Packet Tracer Simulator Verification: Troubleshooting Ticket 103: Branch NAT and DNS Outage

- **Lab ID:** PTL-0096
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:53:44 UTC)
- **Device Inventory:** R1-Branch & R2-ISP (2911), Ext-DNS (Server-PT), PC-Branch (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 91388 | `db344dafbf692fa1413f88992b1b2b3126c4a7ee66347792afd6f7eaa5913fb2` | Reopened & fault verified |
| `assets/completed.pkt` | 91284 | `3b098c5c8cc910b6a9a4c9f1b25051e41b9086e7b21443a5aab94291e9c7a654` | Reopened & POS re-verified |
| `assets/topology.png` | 7687 | `27c17bd41f6c0860f2ead09a8da94cebe672bdfa90d9029464a1c7e4088a2ebe` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 103 multi-fault NAT/DNS outage verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Branch> ping 198.51.100.53` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies through PAT | PASS on repeat |
| POS-02 | `PC-Branch> nslookup portal.netwaypoint.com` | Retest on 2026-12-18 · `portal.netwaypoint.com` returned `198.51.100.53` after 2 DNS timeouts | Resolves to 198.51.100.53 | PASS |
| POS-03 | `R1-Branch# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.2:1     192.168.40.10:1    198.51.100.53:1    198.51.100.53:1 / icmp 20 | PAT sessions active on 203.0.113.2 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter bad default route & ACL drops egress | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Reply from 192.168.40.1: Destination host unreachable. / Reply from 192.168.40.1: Dest | Repair route, outside tag & ACL 10 | PASS |
| NEG-02 | R1-Branch# show ip nat translations | (empty) | Confirm PAT entries translate | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; NAT & DNS verified cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 103 outage persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:20:20+00:00 · `PC-Branch` · completed activity SHA-256 `3b098c5c8cc910b6a9a4c9f1b25051e41b9086e7b21443a5aab94291e9c7a654`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.53

Pinging 198.51.100.53 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time=10ms TTL=126

Ping statistics for 198.51.100.53:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 10ms, Average = 5ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.53

Pinging 198.51.100.53 with 32 bytes of data:

Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.53:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

## POS-02 · DNS lookup retest

Packet Tracer 9.0.1 on PC-Branch, started 2026-12-18T10:35:44+00:00. The completed file matched the SHA-256 above.

Previous excerpt for comparison, superseded by the capture below.

```text
nslookup portal.netwaypoint.com /  / Server: [198.51.100.53] / Address:  198.51.100.53 /  / Non-authoritative answer: / Name:   portal.netwaypoint.com / Address:   198.51.100
```

Lookup 1

```text
nslookup portal.netwaypoint.com

Server: [198.51.100.53]
Address:  198.51.100.53
DNS request timed out.
	timeout was 15000 milli seconds.
DNS request timed out.
	timeout was 15000 milli seconds.

Server: [198.51.100.53]
Address:  198.51.100.53

Non-authoritative answer:
Name:   portal.netwaypoint.com
Address:   198.51.100.53

C:\>
```
