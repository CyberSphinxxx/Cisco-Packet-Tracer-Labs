# Verification Guide: PTL-0094 — Troubleshooting Ticket 101: Workstation Intranet Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0094: Troubleshooting Ticket 101: Workstation Intranet Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-User> ping 172.16.50.10` | ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.50.10: bytes=32 time<1ms TTL=126 / Reply from 172 | 4/4 replies to Web-Intranet | PASS |
| **POS-02** | `PC-User> nslookup intranet.netwaypoint.local` | nslookup intranet.netwaypoint.local /  / Server: [172.16.50.10] / Address:  172.16.50.10 /  / Non-authoritative answer: / Name:   intranet.netwaypoint.local / A | Resolves to 172.16.50.10 | PASS |
| **POS-03** | `R1-Edge# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           1   FULL/DR         00:00:38    10.0.12.2       GigabitE | OSPF neighbor 2.2.2.2 FULL | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter Ticket 101 outage drops Intranet ping | ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Fix SW1 VLAN 10 & R2 ACL | PASS |
| **NEG-02** | SW1# show interfaces Fa0/1 switchport | Access Mode VLAN: 99 | Set switchport access vlan 10 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-User reached 172.16.50.10 cleanly.
- **Starter Reload:** Reopened starter.pkt; Ticket 101 outage persisted.
