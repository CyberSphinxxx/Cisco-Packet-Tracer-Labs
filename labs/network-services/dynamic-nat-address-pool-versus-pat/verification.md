# Verification Guide: PTL-0083 — Dynamic NAT Pool Versus Overload (PAT)

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0083: Dynamic NAT Pool Versus Overload (PAT)**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC1> ping 198.51.100.50` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via PAT | PASS on repeat |
| **POS-02** | `PC2> ping 198.51.100.50` | The excerpt shows a reply from 198.51.100.50. Check the final packet totals. | 4/4 replies sharing PUBPOOL IP | Archived excerpt |
| **POS-03** | `R1-NAT# show ip nat translations` | Inside local 192.168.10.11 maps to 203.0.113.10 with identifier 1024. Compare the other client. | Both .10.10 & .10.11 multiplexed on 203.0.113.10 | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter missing ip nat outside & rule | The probe to 198.51.100.50 shows a timeout. The final packet totals are absent. | Restore ip nat outside + overload | Archived excerpt |
| **NEG-02** | R1-NAT# show ip nat translations | (empty) | Verify PUBPOOL entries created | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC1 -> 198.51.100.50 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC1 -> 198.51.100.50 failed.

## POS-01 · Reading the ping results

From `PC1`, run `ping 198.51.100.50` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0083-SIMULATOR-RESULTS.md) in the simulator record.
