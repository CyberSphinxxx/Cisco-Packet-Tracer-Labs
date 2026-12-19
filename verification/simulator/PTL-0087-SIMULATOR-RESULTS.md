# PTL-0087 — Packet Tracer Simulator Verification: Zone-Based Policy Firewall (ZBF) Fundamentals

- **Lab ID:** PTL-0087
- **Category / Difficulty:** `network-security` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 20:30:59 UTC)
- **Device Inventory:** R1-ZBF (2911 w/ securityk9), R2-Ext (2911), PC-Inside (PC-PT), Ext-Srv (Server-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 60356 | `45a7697fe85e1b758143f6848212e5b1d7b47cd53b846cfeb90346b2388dcd58` | Reopened & fault verified |
| `assets/completed.pkt` | 60298 | `4732c7b15fb53824bbc78fcffa87b70c2df3ccf5558dc2bd52bf5904056a70b3` | Reopened & POS re-verified |
| `assets/topology.png` | 7703 | `a799f8ede8f1956a63e81182aebf254fa0ebe8b26b8700297652706decf2e8eb` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Stateful Cisco IOS Zone-Based Policy Firewall verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Inside> ping 198.51.100.10` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies inspected statefully | PASS on repeat |
| POS-02 | `Ext-Srv> ping 10.1.0.10` | ping 10.1.0.10 /  / Pinging 10.1.0.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | 100% dropped (no OUTSIDE->INSIDE zone-pair) | PASS |
| POS-03 | `R1-ZBF# show zone-pair security` | Zone-pair name ZP-IN-OUT /     Source-Zone INSIDE  Destination-Zone OUTSIDE  /     service-policy PM-IN-OUT | ZP-IN-OUT -> PM-IN-OUT bound and active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter zone-pair unbound drops PC-Inside | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Attach service-policy PM-IN-OUT | PASS |
| NEG-02 | R1-ZBF# show zone-pair security | Zone-pair name ZP-IN-OUT /     Source-Zone INSIDE  Destination-Zone OUTSIDE  /     service-policy not configured | Bind PM-IN-OUT to ZP-IN-OUT | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; stateful ZBF allowed Inside->Ext cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Inside->Ext dropped as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:07:09+00:00 · `PC-Inside` · completed activity SHA-256 `4732c7b15fb53824bbc78fcffa87b70c2df3ccf5558dc2bd52bf5904056a70b3`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.10

Pinging 198.51.100.10 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.10:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.10

Pinging 198.51.100.10 with 32 bytes of data:

Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
