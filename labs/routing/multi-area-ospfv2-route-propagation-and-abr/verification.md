# Verification Guide: PTL-0061 — Multi-Area OSPFv2 Route Propagation and ABR

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0061: Multi-Area OSPFv2 Route Propagation and ABR**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R2-ABR# show ip ospf neighbor` | The capture shows 1.1.1.1 in FULL/BDR. Check the second area for its other peer. | FULL neighbors 1.1.1.1 and 3.3.3.3 | Archived excerpt |
| **POS-02** | `R1-Area1# show ip route ospf` | The excerpt includes an O IA entry for 10.2.23.0. Check both remote prefixes. | O IA routes to 10.2.0.0/24 & 10.2.23.0/30 | Archived excerpt |
| **POS-03** | `PC-Area1> ping 10.2.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies, 0% loss | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | R3-Area2 Gi0/0 mismatch (Area 0 vs Area 2) | Peer 1.1.1.1 appears as FULL/BDR. Check for a second peer on the area 2 link. | Move 10.2.23.0/30 back to Area 2 | Archived excerpt |
| **NEG-02** | PC-Area1 -> 10.2.0.10 unreachable | 10.1.0.1 reports 10.2.0.10 unreachable. | Verify OSPF adjacency and retry ping | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-Area1 -> 10.2.0.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-Area1 -> 10.2.0.10 failed as expected.

## POS-03 · Reading the ping results

From `PC-Area1`, run `ping 10.2.0.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0061-SIMULATOR-RESULTS.md) in the simulator record.
