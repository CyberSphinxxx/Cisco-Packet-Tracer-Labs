# Verification Guide: PTL-0087 — Zone-Based Policy Firewall (ZBF) Fundamentals

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0087: Zone-Based Policy Firewall (ZBF) Fundamentals**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Inside> ping 198.51.100.10` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies inspected statefully | PASS on repeat |
| **POS-02** | `Ext-Srv> ping 10.1.0.10` | The excerpt shows timeouts. Confirm all four outcomes and test in the permitted direction as a control. | 100% dropped (no OUTSIDE->INSIDE zone-pair) | Archived excerpt |
| **POS-03** | `R1-ZBF# show zone-pair security` | Zone-pair name ZP-IN-OUT /     Source-Zone INSIDE  Destination-Zone OUTSIDE  /     service-policy PM-IN-OUT | ZP-IN-OUT -> PM-IN-OUT bound and active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter zone-pair unbound drops PC-Inside | The probe to 198.51.100.10 shows a timeout. The final packet totals are absent. | Attach service-policy PM-IN-OUT | Archived excerpt |
| **NEG-02** | R1-ZBF# show zone-pair security | Zone-pair name ZP-IN-OUT /     Source-Zone INSIDE  Destination-Zone OUTSIDE  /     service-policy not configured | Bind PM-IN-OUT to ZP-IN-OUT | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; stateful ZBF allowed Inside->Ext cleanly.
- **Starter Reload:** Reopened starter.pkt; Inside->Ext dropped as expected.

## POS-01 · Reading the ping results

From `PC-Inside`, run `ping 198.51.100.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0087-SIMULATOR-RESULTS.md) in the simulator record.
