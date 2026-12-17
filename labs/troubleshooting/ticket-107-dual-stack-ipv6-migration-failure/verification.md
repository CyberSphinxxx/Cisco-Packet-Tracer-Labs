# Verification Guide: PTL-0100 — Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0100: Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Dev> ping 10.70.2.10` | ping 10.70.2.10 /  / Pinging 10.70.2.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.70.2.10: bytes=32 time<1ms TTL=126 / Reply from 10.70.2.1 | 4/4 IPv4 replies | PASS |
| **POS-02** | `PC-Dev> ping 2001:DB8:72::10` | ping 2001:DB8:72::10 /  / Pinging 2001:DB8:72::10 with 32 bytes of data: /  / Reply from 2001:DB8:72::10: bytes=32 time<1ms TTL=126 / Reply from 2001:DB8:72::10 | 4/4 IPv6 replies | PASS |
| **POS-03** | `R1-Dev# show ipv6 ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Interface ID    Interface / 2.2.2.2           1   FULL/DR         00:00:34    1               GigabitEthernet0 | 2.2.2.2 FULL OSPFv3 neighbor | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter IPv4 baseline remains operational | ping 10.70.2.10 /  / Pinging 10.70.2.10 with 32 bytes of data: /  / Reply from 10.70.2.10: bytes=32 time<1ms TTL=126 / Reply from 10.70.2.10: bytes=32 time<1ms  | IPv4 control baseline PASS | PASS |
| **NEG-02** | Starter IPv6 blocked across 3 faults | ping 2001:DB8:72::10 /  / Pinging 2001:DB8:72::10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable routing, Area 0, & remove V6_LOCK | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 verified.
- **Starter Reload:** Reopened starter.pkt; IPv6 failure persisted while IPv4 stayed up.
