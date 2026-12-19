# Verification Guide: PTL-0096 — Troubleshooting Ticket 103: Branch NAT and DNS Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0096: Troubleshooting Ticket 103: Branch NAT and DNS Outage**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Branch> ping 198.51.100.53` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies through PAT | PASS on repeat |
| **POS-02** | `PC-Branch> nslookup portal.netwaypoint.com` | Retest on 2026-12-18 · `portal.netwaypoint.com` returned `198.51.100.53` after 2 DNS timeouts | Resolves to 198.51.100.53 | PASS |
| **POS-03** | `R1-Branch# show ip nat translations` | An ICMP entry maps 192.168.40.10 to 203.0.113.2 for traffic to 198.51.100.53. | PAT sessions active on 203.0.113.2 | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter bad default route & ACL drops egress | 192.168.40.1 reports 198.51.100.53 unreachable. | Repair route, outside tag & ACL 10 | Archived excerpt |
| **NEG-02** | R1-Branch# show ip nat translations | (empty) | Confirm PAT entries translate | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; NAT & DNS verified cleanly.
- **Starter Reload:** Reopened starter.pkt; Ticket 103 outage persisted.

## POS-01 · Reading the ping results

From `PC-Branch`, run `ping 198.51.100.53` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0096-SIMULATOR-RESULTS.md) in the simulator record.
