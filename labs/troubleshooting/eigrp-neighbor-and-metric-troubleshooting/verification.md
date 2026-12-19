# Verification Guide: PTL-0072 — EIGRP Neighbor and Metric Troubleshooting

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0072: EIGRP Neighbor and Metric Troubleshooting**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R2# show ip eigrp neighbors` | Process 50 is visible. Check for stable uptimes on the expected interfaces. | Peers 10.0.12.1 and 10.0.23.2 active | Archived excerpt |
| **POS-02** | `R1# show ip route eigrp` | The table includes D 10.30.0.0/24. Check its next hop on the live router. | D 10.30.0.0/24 learned | Archived excerpt |
| **POS-03** | `PC-A> ping 10.30.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to PC-B | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter 3 faults block both R2 neighbors | IP-EIGRP neighbors for process 50 | Fix passive link, K-weights, and AS | PASS |
| **NEG-02** | PC-A -> 10.30.0.10 unreachable | 10.10.0.1 reports 10.30.0.10 unreachable. | Restore EIGRP 50 end-to-end | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-A pinged 10.30.0.10 cleanly.
- **Starter Reload:** Reopened starter.pkt; R2 had zero EIGRP neighbors.

## POS-03 · Reading the ping results

From `PC-A`, run `ping 10.30.0.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0072-SIMULATOR-RESULTS.md) in the simulator record.
