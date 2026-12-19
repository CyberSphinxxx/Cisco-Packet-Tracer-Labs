# Verification Guide: PTL-0060 — Email Services, DNS MX Records and SMTP/POP3

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0060: Email Services, DNS MX Records and SMTP/POP3**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Alice-PC> ping 172.16.20.50` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to Mail-DNS-Srv | PASS on repeat |
| **POS-02** | `Alice-PC> nslookup mail.corp.local` | Retest on 2026-12-18 · `mail.corp.local` returned `172.16.20.50` after 1 DNS timeout | Resolves to 172.16.20.50 | PASS |
| **POS-03** | `Mail-DNS-Srv IPC Email/DNS check` | DNS=true DB=2 SMTP=true/corp.local POP3=true ACCTS=alice:Cisco123,bob:Cisco123 | DNS, SMTP (corp.local), POP3 & accounts active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter DNS service disabled | nslookup mail.corp.local | Enable DNS and populate records | PASS |
| **NEG-02** | Starter SMTP & POP3 services disabled | DNS=false SMTP=false POP3=false | Enable SMTP/POP3 and set corp.local domain | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Alice-PC resolved mail.corp.local -> 172.16.20.50.
- **Starter Reload:** Reopened starter.pkt; Alice-PC DNS lookup failed as expected.

## POS-01 · Reading the ping results

From `Alice-PC`, run `ping 172.16.20.50` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0060-SIMULATOR-RESULTS.md) in the simulator record.
