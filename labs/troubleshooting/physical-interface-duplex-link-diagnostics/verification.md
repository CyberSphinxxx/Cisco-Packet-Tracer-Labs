# Verification Guide: PTL-0057 — Physical Interface, Duplex and Link Diagnostics

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0057: Physical Interface, Duplex and Link Diagnostics**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `SW-Access# show interfaces Fa0/1` | Fa0/1 is up at both the physical and line protocol layers. | Full-duplex, 100Mb/s, up/up | Archived excerpt |
| **POS-02** | `SW-Access# show interfaces status` | Fa0/1 reports connected, full duplex and 100 Mb/s. Check the peer port as well. | Fa0/1 & Gi0/1 connected | Archived excerpt |
| **POS-03** | `PC-A> ping 172.16.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies, 0% loss | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | SW-Access Fa0/1 pinned to speed 10 / duplex half | Fa0/1 is up/up. Check the operational speed and duplex lines further down the interface output. | Configure speed 100 and duplex full | Archived excerpt |
| **NEG-02** | R1 Gi0/1 administratively shut | The capture shows the interface headings and an active address. Inspect the Gi0/1 row separately. | Execute no shutdown on R1 Gi0/1 | Archived excerpt |
| **NEG-03** | PC-A -> PC-B fails before remediation | 172.16.10.1 reports 172.16.20.10 unreachable. | Restore both ports and verify | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-A -> 172.16.20.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-A -> 172.16.20.10 timed out as expected.

## POS-03 · Reading the ping results

From `PC-A`, run `ping 172.16.20.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0057-SIMULATOR-RESULTS.md) in the simulator record.
