# Verification Guide: PTL-0060 — Email Services, DNS MX Records and SMTP/POP3

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0060: Email Services, DNS MX Records and SMTP/POP3**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Alice-PC> ping 172.16.20.50` | ping 172.16.20.50 /  / Pinging 172.16.20.50 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.20.50: bytes=32 time<1ms TTL=127 / Reply from 172 | 4/4 replies to Mail-DNS-Srv | PASS |
| **POS-02** | `Alice-PC> nslookup mail.corp.local` | nslookup mail.corp.local /  / Server: [172.16.20.50] / Address:  172.16.20.50 /  / Non-authoritative answer: / Name:   mail.corp.local / Address:   172.16.20.50 | Resolves to 172.16.20.50 | PASS |
| **POS-03** | `Mail-DNS-Srv IPC Email/DNS check` | DNS=true DB=2 SMTP=true/corp.local POP3=true ACCTS=alice:Cisco123,bob:Cisco123 | DNS, SMTP (corp.local), POP3 & accounts active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter DNS service disabled | nslookup mail.corp.local | Enable DNS and populate records | PASS |
| **NEG-02** | Starter SMTP & POP3 services disabled | DNS=false SMTP=false POP3=false | Enable SMTP/POP3 and set corp.local domain | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Alice-PC resolved mail.corp.local -> 172.16.20.50.
- **Starter Reload:** Reopened starter.pkt; Alice-PC DNS lookup failed as expected.
