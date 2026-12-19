# Verification Guide: PTL-0089 — WPA2-Enterprise (802.1X) with RADIUS Server

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0089: WPA2-Enterprise (802.1X) with RADIUS Server**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Admin-PC> ping 192.168.100.5` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | WLC1 reachable (4/4) | PASS on repeat |
| **POS-02** | `Admin-PC> ping 192.168.20.50` | The excerpt shows a reply from 192.168.20.50. Check the final packet totals. | RADIUS-Srv reachable (4/4) | Archived excerpt |
| **POS-03** | `WLC1 RadiusClientProcess IPC` | Configured RADIUS servers: 1 | 192.168.20.50 registered | PASS |
| **POS-04** | `LAP-Corp CAPWAP lease` | Assigned IP: 192.168.100.21 | 192.168.100.x lease | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW-PoE Fa0/10 shut blocks RADIUS-Srv | The probe to 192.168.20.50 shows a timeout. The final packet totals are absent. | Enable Fa0/10 | Archived excerpt |
| **NEG-02** | Starter WLC1 RADIUS server table empty | getServerCount=0 | Add 192.168.20.50 to WLC1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Admin-PC reached WLC1 192.168.100.5 cleanly.
- **Starter Reload:** Reopened starter.pkt; RADIUS-Srv unreachable as expected.

## POS-01 · Reading the ping results

From `Admin-PC`, run `ping 192.168.100.5` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0089-SIMULATOR-RESULTS.md) in the simulator record.
