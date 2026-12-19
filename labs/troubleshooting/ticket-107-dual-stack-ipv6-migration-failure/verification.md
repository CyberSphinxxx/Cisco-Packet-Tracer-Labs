# Verification Guide: PTL-0100 — Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0100: Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Dev> ping 10.70.2.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 IPv4 replies | PASS on repeat |
| **POS-02** | `PC-Dev> ping 2001:DB8:72::10` | The excerpt shows a reply from 2001:DB8:72::10. Check the final packet totals. | 4/4 IPv6 replies | Archived excerpt |
| **POS-03** | `R1-Dev# show ipv6 ospf neighbor` | Peer 2.2.2.2 is FULL/DR with interface ID 1. | 2.2.2.2 FULL OSPFv3 neighbor | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter IPv4 baseline remains operational | A reply is visible from 10.70.2.10. Check the final totals. | IPv4 control baseline PASS | Archived excerpt |
| **NEG-02** | Starter IPv6 blocked across 3 faults | The probe to 2001:DB8:72::10 shows a timeout. The final packet totals are absent. | Enable routing, Area 0, & remove V6_LOCK | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 verified.
- **Starter Reload:** Reopened starter.pkt; IPv6 failure persisted while IPv4 stayed up.

## POS-01 · Reading the ping results

From `PC-Dev`, run `ping 10.70.2.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0100-SIMULATOR-RESULTS.md) in the simulator record.
