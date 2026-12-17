# Verification Guide: PTL-0101 — Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0101: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-HQ> ping 198.51.100.80` | ping 198.51.100.80 /  / Pinging 198.51.100.80 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.80: bytes=32 time=1ms  | 4/4 replies across trunk/OSPF/PAT | PASS |
| **POS-02** | `PC-HQ> nslookup partner.netwaypoint.org` | nslookup partner.netwaypoint.org /  / Server: [198.51.100.80] / Address:  198.51.100.80 /  / Non-authoritative answer: / Name:   partner.netwaypoint.org / Addre | Resolves to 198.51.100.80 | PASS |
| **POS-03** | `R2-Edge# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.2:1     10.80.10.10:1      198.51.100.80:1    198.51.100.80:1 / icm | PAT session mapped cleanly | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter 3-domain faults break external access | ping 198.51.100.80 /  / Pinging 198.51.100.80 with 32 bytes of data: /  / Request timed out. / Request timed out. | Repair trunk, OSPF & NAT | PASS |
| **NEG-02** | R2-Edge# show ip ospf neighbor | (none) | Remove passive-interface Gi0/1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; external partner reachability & DNS verified.
- **Starter Reload:** Reopened starter.pkt; Ticket 108 outage persisted.
