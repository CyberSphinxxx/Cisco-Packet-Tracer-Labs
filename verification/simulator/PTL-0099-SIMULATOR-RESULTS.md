# PTL-0099 — Packet Tracer Simulator Verification: Troubleshooting Ticket 106: Security Policy Lockdown Outage

- **Lab ID:** PTL-0099
- **Category / Difficulty:** `troubleshooting` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:07:31 UTC)
- **Device Inventory:** SW1 (2960-24TT), R1-Sec (2911), App-Srv (Server-PT), PC-Admin (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 97354 | `41f1d493bf037f0f4b56376bda9c593c134adedf7a259ce95eb46f81bb47bb85` | Reopened & fault verified |
| `assets/completed.pkt` | 97232 | `476d691d6043b56dc993c55c9501a7346c5eb90685e1bb5104dde9cbd7e0de8c` | Reopened & POS re-verified |
| `assets/topology.png` | 8956 | `80e573cf5c7376c325b5b63385d092953a36defb961db8f69c3941e959338fd7` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 106 security lockout verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Admin> ping 10.60.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies allowed by ADMIN_POLICY | PASS on repeat |
| POS-02 | `R1-Sec# show ip ssh` | SSH Enabled - version 2.0 / Authentication timeout: 120 secs; Authentication retries: 3 | SSH Enabled version 2.0 | PASS |
| POS-03 | `R1-Sec# show access-lists` | Extended IP access list ADMIN_POLICY /     10 permit ip 10.60.10.0 0.0.0.255 host 10.60.20.10 (4 match(es)) /     20 deny ip any any | permit precedes deny ip any any | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter quarantine VLAN & shadowed ACL drops ping | ping 10.60.20.10 /  / Pinging 10.60.20.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore VLAN 10 & ACL order | PASS |
| NEG-02 | Starter line vty locked out (transport input none) | transport input none | Set transport input ssh | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; security policy permitted Admin -> App-Srv.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 106 lockdown persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.60.20.10 /  / Pinging 10.60.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.60.20.10: bytes=32 time=1ms TTL=127 / Reply from 10.60.20.10: bytes=32 time
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:21:53+00:00 · `PC-Admin` · completed activity SHA-256 `476d691d6043b56dc993c55c9501a7346c5eb90685e1bb5104dde9cbd7e0de8c`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.60.20.10

Pinging 10.60.20.10 with 32 bytes of data:

Request timed out.
Reply from 10.60.20.10: bytes=32 time<1ms TTL=127
Reply from 10.60.20.10: bytes=32 time<1ms TTL=127
Reply from 10.60.20.10: bytes=32 time<1ms TTL=127

Ping statistics for 10.60.20.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.60.20.10

Pinging 10.60.20.10 with 32 bytes of data:

Reply from 10.60.20.10: bytes=32 time<1ms TTL=127
Reply from 10.60.20.10: bytes=32 time<1ms TTL=127
Reply from 10.60.20.10: bytes=32 time<1ms TTL=127
Reply from 10.60.20.10: bytes=32 time<1ms TTL=127

Ping statistics for 10.60.20.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
