# PTL-0084 — Packet Tracer Simulator Verification: Static PAT (Port Forwarding) for Internal Services

- **Lab ID:** PTL-0084
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:55:11 UTC)
- **Device Inventory:** SW1 (2960-24TT), R1-Edge & R2-ISP (2911), DMZ-Web & DMZ-Portal (Server-PT), Ext-Client (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 113905 | `8691a87d6373830fccbf672b0f59696b8f7365bbbbe7d87c15b140d3cd62e522` | Reopened & fault verified |
| `assets/completed.pkt` | 113880 | `ca1f09aab77adeb49e507afa5fac8e9ff15548661bf654186314bc6003f93d84` | Reopened & POS re-verified |
| `assets/topology.png` | 36906 | `908646fea5fd43f8d23fd9a2c00079047c0de851b454d4f78ad3a6fb0b6be4bd` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Multi-service Static PAT port forwarding verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-Edge# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / tcp 203.0.113.2:8080   172.16.10.20:80    ---                --- / tcp 203.0.113.2:80     172.16.10.10 | TCP :80 and :8080 mappings active | PASS |
| POS-02 | `Ext-Client> ping 203.0.113.2` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 WAN reachability | PASS on repeat |
| POS-03 | `R2-ISP# show ip route` | 172.16.10.0 absent from ISP RIB | Internal DMZ isolated | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter NAT translations table empty | (empty) | Add static tcp PAT entries | PASS |
| NEG-02 | Starter running-config lacks static tcp | static tcp absent | Configure port forwarding | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; static TCP :80 and :8080 PAT entries remained active.
- **Starter PKT Reload:** Reopened starter.pkt; static PAT entries absent.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-02 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 203.0.113.2 /  / Pinging 203.0.113.2 with 32 bytes of data: /  / Request timed out. / Reply from 203.0.113.2: bytes=32 time<1ms TTL=254 / Reply from 203.0.113.2: bytes=32 time
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:08:56+00:00 · `Ext-Client` · completed activity SHA-256 `ca1f09aab77adeb49e507afa5fac8e9ff15548661bf654186314bc6003f93d84`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 203.0.113.2

Pinging 203.0.113.2 with 32 bytes of data:

Request timed out.
Reply from 203.0.113.2: bytes=32 time<1ms TTL=254
Reply from 203.0.113.2: bytes=32 time<1ms TTL=254
Reply from 203.0.113.2: bytes=32 time<1ms TTL=254

Ping statistics for 203.0.113.2:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 203.0.113.2

Pinging 203.0.113.2 with 32 bytes of data:

Reply from 203.0.113.2: bytes=32 time<1ms TTL=254
Reply from 203.0.113.2: bytes=32 time<1ms TTL=254
Reply from 203.0.113.2: bytes=32 time<1ms TTL=254
Reply from 203.0.113.2: bytes=32 time<1ms TTL=254

Ping statistics for 203.0.113.2:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
