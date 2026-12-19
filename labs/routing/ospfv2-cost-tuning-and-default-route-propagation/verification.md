# Verification Guide: PTL-0068 — OSPFv2 Cost Tuning and Default Route Propagation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0068: OSPFv2 Cost Tuning and Default Route Propagation**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1# show ip route ospf` | The reload record shows an O*E2 default via 10.0.12.2. | O*E2 0.0.0.0/0 via 10.0.12.2 | Archived excerpt |
| **POS-02** | `PC-A> tracert 209.165.200.1` | The trace begins at 10.10.0.1. Follow the next hop before concluding which exit won. | Paths through R2 (10.0.12.2) to 209.165.200.1 | Archived excerpt |
| **POS-03** | `PC-A> ping 10.30.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to PC-B | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter R1 lacks O*E2 default route | The route code legend is visible. Inspect the gateway of last resort and the default prefix below it. | Configure default-information originate on R3 | Archived excerpt |
| **NEG-02** | PC-A -> 209.165.200.1 fails without default route | 10.10.0.1 reports 209.165.200.1 unreachable. | Propagate default route and set Gi0/2 cost 100 | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1 shows O*E2 0.0.0.0/0 via 10.0.12.2.
- **Starter Reload:** Reopened starter.pkt; default route absent on R1.

## POS-03 · Reading the ping results

From `PC-A`, run `ping 10.30.0.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0068-SIMULATOR-RESULTS.md) in the simulator record.
