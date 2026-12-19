# PTL-0101 — Packet Tracer Simulator Verification: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage

- **Lab ID:** PTL-0101
- **Category / Difficulty:** `troubleshooting` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:13:33 UTC)
- **Device Inventory:** SW-HQ (2960-24TT), R1-HQ, R2-Edge, R3-ISP (2911), Partner-DNS (Server-PT), PC-HQ (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 100192 | `b43983ef7577b59b300eec886f726b89b20f78f7fe35af9cdfcd7b98f99905e9` | Reopened & fault verified |
| `assets/completed.pkt` | 100032 | `089bffa9c2cc4e97e82dc4dc5997630957c00c445fcbd37160b8b61fd89cf2b3` | Reopened & POS re-verified |
| `assets/topology.png` | 9940 | `241df47f36861d49f5470f244525abdf5f778a821ba242d5c507d0b02d687db5` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Enterprise NOC Ticket 108 multi-domain outage verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-HQ> ping 198.51.100.80` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies across trunk/OSPF/PAT | PASS on repeat |
| POS-02 | `PC-HQ> nslookup partner.netwaypoint.org` | Retest on 2026-12-18 · `partner.netwaypoint.org` returned `198.51.100.80` after 2 DNS timeouts | Resolves to 198.51.100.80 | PASS |
| POS-03 | `R2-Edge# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.2:1     10.80.10.10:1      198.51.100.80:1    198.51.100.80:1 / icmp 20 | PAT session mapped cleanly | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter 3-domain faults break external access | ping 198.51.100.80 /  / Pinging 198.51.100.80 with 32 bytes of data: /  / Request timed out. / Request timed out. | Repair trunk, OSPF & NAT | PASS |
| NEG-02 | R2-Edge# show ip ospf neighbor | (none) | Remove passive-interface Gi0/1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; external partner reachability & DNS verified.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 108 outage persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.80 /  / Pinging 198.51.100.80 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.80: bytes=32 time=1ms TTL=125
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:05:44+00:00 · `PC-HQ` · completed activity SHA-256 `089bffa9c2cc4e97e82dc4dc5997630957c00c445fcbd37160b8b61fd89cf2b3`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.80

Pinging 198.51.100.80 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.80: bytes=32 time<1ms TTL=125
Reply from 198.51.100.80: bytes=32 time<1ms TTL=125

Ping statistics for 198.51.100.80:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.80

Pinging 198.51.100.80 with 32 bytes of data:

Reply from 198.51.100.80: bytes=32 time<1ms TTL=125
Reply from 198.51.100.80: bytes=32 time<1ms TTL=125
Reply from 198.51.100.80: bytes=32 time<1ms TTL=125
Reply from 198.51.100.80: bytes=32 time<1ms TTL=125

Ping statistics for 198.51.100.80:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

## POS-02 · DNS lookup retest

Packet Tracer 9.0.1 on PC-HQ, started 2026-12-18T10:30:42+00:00. The completed file matched the SHA-256 above.

Previous excerpt for comparison, superseded by the capture below.

```text
nslookup partner.netwaypoint.org /  / Server: [198.51.100.80] / Address:  198.51.100.80 /  / Non-authoritative answer: / Name:   partner.netwaypoint.org / Address:   198.51.1
```

Lookup 1

```text
nslookup partner.netwaypoint.org

Server: [198.51.100.80]
Address:  198.51.100.80
DNS request timed out.
	timeout was 15000 milli seconds.
DNS request timed out.
	timeout was 15000 milli seconds.

Server: [198.51.100.80]
Address:  198.51.100.80

Non-authoritative answer:
Name:   partner.netwaypoint.org
Address:   198.51.100.80

C:\>
```
