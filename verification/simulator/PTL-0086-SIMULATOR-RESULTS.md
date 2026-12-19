# PTL-0086 — Packet Tracer Simulator Verification: Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ

- **Lab ID:** PTL-0086
- **Category / Difficulty:** `network-security` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 20:16:29 UTC)
- **Device Inventory:** FW1 (ASA 5505), R1-ISP (2911), DMZ-Web (Server-PT), PC-Inside & PC-Ext (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 106186 | `07e0061a7eec2f8a9a79c33a71f245280fe895078be4396271ebe9998f43abf8` | Reopened & fault verified |
| `assets/completed.pkt` | 106207 | `132aa4cde20dab45ed8e41eb06fb00f199749960d80501497680c348b9853d0e` | Reopened & POS re-verified |
| `assets/topology.png` | 33828 | `548fcb8fb3f2d22ada37b432fd6971d3f6205c2bb644ff90f4e64831ada5cd82` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Cisco ASA 5505 3-zone firewall with dynamic PAT, DMZ NAT, and ICMP inspection verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `FW1# show nat` | Auto NAT Policies (Section 2) / 1 (dmz) to (outside) source static DMZ_WEB 203.0.113.10 /     translate_hits = 0, untranslate_hits = 0 / 2 (inside) to (outside) source dynamic  | INSIDE_NET PAT & DMZ_WEB NAT active | PASS |
| POS-02 | `PC-Inside> ping 198.51.100.10` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via dynamic PAT | PASS on repeat |
| POS-03 | `PC-Ext> ping 203.0.113.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to DMZ static NAT | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter missing outside access-group blocks DMZ | ping 203.0.113.10 /  / Pinging 203.0.113.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Bind access-group OUT_TO_DMZ | PASS |
| NEG-02 | Starter missing inside dynamic PAT | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable INSIDE_NET dynamic PAT | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; ASA 3-zone policy & PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; external DMZ access blocked.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-02 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Reply from 198.51.100.10: bytes=32 time<1ms TTL=126 / Reply from 198.51.100.10: bytes=32 time=3ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:38:03+00:00 · `PC-Inside` · completed activity SHA-256 `132aa4cde20dab45ed8e41eb06fb00f199749960d80501497680c348b9853d0e`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.10

Pinging 198.51.100.10 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.10: bytes=32 time=22ms TTL=126
Reply from 198.51.100.10: bytes=32 time=2ms TTL=126

Ping statistics for 198.51.100.10:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 2ms, Maximum = 22ms, Average = 12ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.10

Pinging 198.51.100.10 with 32 bytes of data:

Reply from 198.51.100.10: bytes=32 time=26ms TTL=126
Reply from 198.51.100.10: bytes=32 time=1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 26ms, Average = 6ms

C:\>
```

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 203.0.113.10 /  / Pinging 203.0.113.10 with 32 bytes of data: /  / Reply from 203.0.113.10: bytes=32 time=1ms TTL=126 / Reply from 203.0.113.10: bytes=32 time<1ms TTL=126 / Re
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:38:23+00:00 · `PC-Ext` · completed activity SHA-256 `132aa4cde20dab45ed8e41eb06fb00f199749960d80501497680c348b9853d0e`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 203.0.113.10

Pinging 203.0.113.10 with 32 bytes of data:

Request timed out.
Reply from 203.0.113.10: bytes=32 time<1ms TTL=126
Reply from 203.0.113.10: bytes=32 time<1ms TTL=126
Reply from 203.0.113.10: bytes=32 time=1ms TTL=126

Ping statistics for 203.0.113.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 1ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 203.0.113.10

Pinging 203.0.113.10 with 32 bytes of data:

Reply from 203.0.113.10: bytes=32 time=1ms TTL=126
Reply from 203.0.113.10: bytes=32 time=32ms TTL=126
Reply from 203.0.113.10: bytes=32 time=48ms TTL=126
Reply from 203.0.113.10: bytes=32 time<1ms TTL=126

Ping statistics for 203.0.113.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 48ms, Average = 20ms

C:\>
```
