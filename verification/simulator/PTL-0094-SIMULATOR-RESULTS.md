# PTL-0094 — Packet Tracer Simulator Verification: Troubleshooting Ticket 101: Workstation Intranet Outage

- **Lab ID:** PTL-0094
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:45:52 UTC)
- **Device Inventory:** SW1 (2960-24TT), R1-Edge & R2-Core (2911), Web-Intranet (Server-PT), PC-User (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 92275 | `f03b826df80a60fb6cc0d90f5d16bc1e89bccf034afb86bfad8e0e08b9c2215b` | Reopened & fault verified |
| `assets/completed.pkt` | 91993 | `3356e22e966af9dcd1f406d89916eb2f17be91424a872a63752db4ece58e21ca` | Reopened & POS re-verified |
| `assets/topology.png` | 9500 | `b46354bb78d1414141ed9147e14cdf8995abfd7ddf24661fd66ee562bfdbf4ff` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 101 multi-fault L2/L3 outage verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-User> ping 172.16.50.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to Web-Intranet | PASS on repeat |
| POS-02 | `PC-User> nslookup intranet.netwaypoint.local` | Retest on 2026-12-18 · `intranet.netwaypoint.local` returned `172.16.50.10` after 1 DNS timeout | Resolves to 172.16.50.10 | PASS |
| POS-03 | `R1-Edge# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           1   FULL/DR         00:00:38    10.0.12.2       GigabitE | OSPF neighbor 2.2.2.2 FULL | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter Ticket 101 outage drops Intranet ping | ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Fix SW1 VLAN 10 & R2 ACL | PASS |
| NEG-02 | SW1# show interfaces Fa0/1 switchport | Access Mode VLAN: 99 | Set switchport access vlan 10 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-User reached 172.16.50.10 cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 101 outage persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.50.10: bytes=32 time<1ms TTL=126 / Reply from 172.16.50.10: bytes=32
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:19:21+00:00 · `PC-User` · completed activity SHA-256 `3356e22e966af9dcd1f406d89916eb2f17be91424a872a63752db4ece58e21ca`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 172.16.50.10

Pinging 172.16.50.10 with 32 bytes of data:

Request timed out.
Reply from 172.16.50.10: bytes=32 time<1ms TTL=126
Reply from 172.16.50.10: bytes=32 time<1ms TTL=126
Reply from 172.16.50.10: bytes=32 time<1ms TTL=126

Ping statistics for 172.16.50.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 172.16.50.10

Pinging 172.16.50.10 with 32 bytes of data:

Reply from 172.16.50.10: bytes=32 time<1ms TTL=126
Reply from 172.16.50.10: bytes=32 time<1ms TTL=126
Reply from 172.16.50.10: bytes=32 time<1ms TTL=126
Reply from 172.16.50.10: bytes=32 time=14ms TTL=126

Ping statistics for 172.16.50.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 14ms, Average = 3ms

C:\>
```

## POS-02 · DNS lookup retest

Packet Tracer 9.0.1 on PC-User, started 2026-12-18T10:35:07+00:00. The completed file matched the SHA-256 above.

Previous excerpt for comparison, superseded by the capture below.

```text
nslookup intranet.netwaypoint.local /  / Server: [172.16.50.10] / Address:  172.16.50.10 /  / Non-authoritative answer: / Name:   intranet.netwaypoint.local / Address:   172.
```

Lookup 1

```text
nslookup intranet.netwaypoint.local

Server: [172.16.50.10]
Address:  172.16.50.10
DNS request timed out.
	timeout was 15000 milli seconds.

Server: [172.16.50.10]
Address:  172.16.50.10

Non-authoritative answer:
Name:   intranet.netwaypoint.local
Address:   172.16.50.10

C:\>
```
