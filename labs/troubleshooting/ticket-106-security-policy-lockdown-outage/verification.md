# Verification Guide: PTL-0099 — Troubleshooting Ticket 106: Security Policy Lockdown Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0099: Troubleshooting Ticket 106: Security Policy Lockdown Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Admin> ping 10.60.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies allowed by ADMIN_POLICY | PASS on repeat |
| **POS-02** | `R1-Sec# show ip ssh` | SSH Enabled - version 2.0 / Authentication timeout: 120 secs; Authentication retries: 3 | SSH Enabled version 2.0 | PASS |
| **POS-03** | `R1-Sec# show access-lists` | Extended IP access list ADMIN_POLICY /     10 permit ip 10.60.10.0 0.0.0.255 host 10.60.20.10 (4 match(es)) /     20 deny ip any any | permit precedes deny ip any any | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter quarantine VLAN & shadowed ACL drops ping | The probe to 10.60.20.10 shows a timeout. The final packet totals are absent. | Restore VLAN 10 & ACL order | Archived excerpt |
| **NEG-02** | Starter line vty locked out (transport input none) | transport input none | Set transport input ssh | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; security policy permitted Admin -> App-Srv.
- **Starter Reload:** Reopened starter.pkt; Ticket 106 lockdown persisted.

## POS-01 · Reading the ping results

From `PC-Admin`, run `ping 10.60.20.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0099-SIMULATOR-RESULTS.md) in the simulator record.
