# Verification Guide: PTL-0101 — Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0101: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-HQ> ping 198.51.100.80` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies across trunk/OSPF/PAT | PASS on repeat |
| **POS-02** | `PC-HQ> nslookup partner.netwaypoint.org` | Retest on 2026-12-18 · `partner.netwaypoint.org` returned `198.51.100.80` after 2 DNS timeouts | Resolves to 198.51.100.80 | PASS |
| **POS-03** | `R2-Edge# show ip nat translations` | ICMP traffic from 10.80.10.10 appears as 203.0.113.2 toward 198.51.100.80. | PAT session mapped cleanly | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter 3-domain faults break external access | The probe to 198.51.100.80 shows a timeout. The final packet totals are absent. | Repair trunk, OSPF & NAT | Archived excerpt |
| **NEG-02** | R2-Edge# show ip ospf neighbor | (none) | Remove passive-interface Gi0/1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; external partner reachability & DNS verified.
- **Starter Reload:** Reopened starter.pkt; Ticket 108 outage persisted.

## POS-01 · Reading the ping results

From `PC-HQ`, run `ping 198.51.100.80` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0101-SIMULATOR-RESULTS.md) in the simulator record.
