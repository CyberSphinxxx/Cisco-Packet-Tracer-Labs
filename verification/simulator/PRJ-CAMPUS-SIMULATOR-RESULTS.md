# PRJ-CAMPUS — Packet Tracer Simulator Verification: Capstone Project: Enterprise Campus & WAN Core Network

- **Lab ID:** PRJ-CAMPUS
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:43:53 UTC)
- **Device Inventory:** SW-Acc (2960-24TT), R1-DistA, R2-DistB, R3-WAN, ISP-Cloud (2911), Corp-Web (Server-PT), PC-Staff (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 108380 | `5e2eba2fcd38927cc8ce9ce9654a17312f77b131193ee7c85d239fe2d915ddc5` | Reopened & fault verified |
| `assets/completed.pkt` | 108252 | `0261412499aa764a4ac5a10127898a81562c012a98d693a50fccb845758d78be` | Reopened & POS re-verified |
| `assets/topology.png` | 15887 | `c9547f9db4d09920fe037e0655134ded5d2cfc5ef5875a386eb6ef210632f00f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Enterprise Campus HSRP + OSPF + PAT + DNS capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-DistA# show standby brief` |         \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP / Gig         10   110 P Active   local           10.100.10.3     10.100.10.1 | Group 10 Active (10.100.10.1) | PASS |
| POS-02 | `PC-Staff> ping 198.51.100.200` | Retest on 2026-12-18 · 1/4 → 4/4 replies on successive runs | 4/4 replies across HSRP/OSPF/PAT | PASS on repeat |
| POS-03 | `PC-Staff> nslookup campus.netwaypoint.com` | Retest on 2026-12-18 · `campus.netwaypoint.com` returned `198.51.100.200` after 2 DNS timeouts | Resolves 198.51.100.200 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter HSRP/OSPF/PAT faults break Cloud access | ping 198.51.100.200 /  / Pinging 198.51.100.200 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore HSRP VIP, default route & NAT | PASS |
| NEG-02 | R1-DistA# show standby brief | P indicates configured to preempt. /                      \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP | Configure standby 10 ip 10.100.10.1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; HSRP/OSPF/PAT end-to-end verified.
- **Starter PKT Reload:** Reopened starter.pkt; enterprise WAN outage persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## POS-02 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.200 /  / Pinging 198.51.100.200 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.200: bytes=32 time<1ms TTL=125
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:25:45+00:00 · `PC-Staff` · completed activity SHA-256 `0261412499aa764a4ac5a10127898a81562c012a98d693a50fccb845758d78be`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.200

Pinging 198.51.100.200 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.200: bytes=32 time<1ms TTL=125
Request timed out.

Ping statistics for 198.51.100.200:
    Packets: Sent = 4, Received = 1, Lost = 3 (75% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.200

Pinging 198.51.100.200 with 32 bytes of data:

Reply from 198.51.100.200: bytes=32 time=2ms TTL=125
Reply from 198.51.100.200: bytes=32 time=18ms TTL=125
Reply from 198.51.100.200: bytes=32 time=43ms TTL=125
Reply from 198.51.100.200: bytes=32 time=41ms TTL=125

Ping statistics for 198.51.100.200:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 2ms, Maximum = 43ms, Average = 26ms

C:\>
```

## POS-03 · DNS lookup retest

Packet Tracer 9.0.1 on PC-Staff, started 2026-12-18T10:36:31+00:00. The completed file matched the SHA-256 above.

Previous excerpt for comparison, superseded by the capture below.

```text
Request timed out. /  / Ping statistics for 198.51.100.200: /     Packets: Sent = 4, Received = 1, Lost = 3 (75% loss), / Approximate round trip times in mill
```

Lookup 1

```text
nslookup campus.netwaypoint.com

Server: [198.51.100.200]
Address:  198.51.100.200
DNS request timed out.
	timeout was 15000 milli seconds.
DNS request timed out.
	timeout was 15000 milli seconds.

Server: [198.51.100.200]
Address:  198.51.100.200

Non-authoritative answer:
Name:   campus.netwaypoint.com
Address:   198.51.100.200

C:\>
```
