# Verification Guide: PTL-0098 — Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0098: Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R2-Core# show ip ospf neighbor` | Peer 3.3.3.3 is FULL/DR at 10.0.23.2. Check the other neighbor independently. | 1.1.1.1 & 3.3.3.3 FULL | Archived excerpt |
| **POS-02** | `R1-HQ# show ip route ospf` | The table includes O 10.30.3.0 with distance 110 and metric 3. | O 10.30.3.0 installed | Archived excerpt |
| **POS-03** | `PC-HQ> ping 10.30.3.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across repaired Area 0 | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter timer & area faults drop peers | (none) | Fix Hello 10s & Area 0 | PASS |
| **NEG-02** | PC-HQ -> 10.30.3.10 unreachable | 10.10.1.1 reports 10.30.3.10 unreachable. | Advertise 10.30.3.0 & repair peers | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; OSPF Area 0 converged cleanly.
- **Starter Reload:** Reopened starter.pkt; Ticket 105 outage persisted.

## POS-03 · Reading the ping results

From `PC-HQ`, run `ping 10.30.3.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0098-SIMULATOR-RESULTS.md) in the simulator record.
