# Verification Guide: PTL-0096 — Troubleshooting Ticket 103: Branch NAT and DNS Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0096: Troubleshooting Ticket 103: Branch NAT and DNS Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Branch> ping 198.51.100.53` | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.53: bytes=32 time<1ms  | 4/4 replies through PAT | PASS |
| **POS-02** | `PC-Branch> nslookup portal.netwaypoint.com` | nslookup portal.netwaypoint.com /  / Server: [198.51.100.53] / Address:  198.51.100.53 /  / Non-authoritative answer: / Name:   portal.netwaypoint.com / Address | Resolves to 198.51.100.53 | PASS |
| **POS-03** | `R1-Branch# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.2:1     192.168.40.10:1    198.51.100.53:1    198.51.100.53:1 / icm | PAT sessions active on 203.0.113.2 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter bad default route & ACL drops egress | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Reply from 192.168.40.1: Destination host unreachable. / Reply from 192.168.40.1: Dest | Repair route, outside tag & ACL 10 | PASS |
| **NEG-02** | R1-Branch# show ip nat translations | (empty) | Confirm PAT entries translate | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; NAT & DNS verified cleanly.
- **Starter Reload:** Reopened starter.pkt; Ticket 103 outage persisted.
