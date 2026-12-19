# PTL-0097 — Packet Tracer Simulator Verification: Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage

- **Lab ID:** PTL-0097
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:58:43 UTC)
- **Device Inventory:** SW-Dist (3560-24PS), SW-Access (2960-24TT), R1-DHCP (2911), PC-V10 & PC-V20 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 85034 | `327e6f2857d6524d98dc78c228a12090b8bf77360c0dfedabe86a515a236c538` | Reopened & fault verified |
| `assets/completed.pkt` | 84946 | `04144e383e555588935eff2243aaed265fb0a3c36804a0572499aba7796d89cc` | Reopened & POS re-verified |
| `assets/topology.png` | 12701 | `02ff2e17f220b7e9fa85b721fc1b1044a3c212d26fa42c9815f19a13b824ffc3` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 104 multi-VLAN DHCP relay & SVI outage verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-V10 DHCP lease check` | Assigned IP: 10.10.10.11 | 10.10.10.11+ via relay | PASS |
| POS-02 | `PC-V20 DHCP lease check` | Assigned IP: 10.20.20.11 | 10.20.20.11+ via relay | PASS |
| POS-03 | `PC-V10> ping 10.20.20.11` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 inter-VLAN replies | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter PC-V10 APIPA failure | Got 169.254.162.1 | Enable ip routing & Vlan10 | PASS |
| NEG-02 | Starter PC-V20 wrong helper 10.99.0.99 | Got 169.254.129.0 | Set ip helper-address 10.99.0.2 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; multi-VLAN DHCP & ping verified.
- **Starter PKT Reload:** Reopened starter.pkt; APIPA fallback persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.20.20.11 /  / Pinging 10.20.20.11 with 32 bytes of data: /  / Request timed out. / Reply from 10.20.20.11: bytes=32 time<1ms TTL=127 / Reply from 10.20.20.11: bytes=32 time
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:20:56+00:00 · `PC-V10` · completed activity SHA-256 `04144e383e555588935eff2243aaed265fb0a3c36804a0572499aba7796d89cc`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.20.20.11

Pinging 10.20.20.11 with 32 bytes of data:

Request timed out.
Reply from 10.20.20.11: bytes=32 time<1ms TTL=127
Reply from 10.20.20.11: bytes=32 time<1ms TTL=127
Reply from 10.20.20.11: bytes=32 time<1ms TTL=127

Ping statistics for 10.20.20.11:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.20.20.11

Pinging 10.20.20.11 with 32 bytes of data:

Reply from 10.20.20.11: bytes=32 time<1ms TTL=127
Reply from 10.20.20.11: bytes=32 time<1ms TTL=127
Reply from 10.20.20.11: bytes=32 time<1ms TTL=127
Reply from 10.20.20.11: bytes=32 time<1ms TTL=127

Ping statistics for 10.20.20.11:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
