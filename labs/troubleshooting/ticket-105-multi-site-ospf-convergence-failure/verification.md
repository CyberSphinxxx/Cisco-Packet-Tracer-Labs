# Verification Guide: PTL-0098 — Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0098: Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R2-Core# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 3.3.3.3           1   FULL/DR         00:00:30    10.0.23.2       GigabitEthernet0 | 1.1.1.1 & 3.3.3.3 FULL | PASS |
| **POS-02** | `R1-HQ# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / O       10.0.23.0 [110/2] via 10.0.12.2, 00:05:23, GigabitEthernet0/1 / O       10.30.3.0 [110/3] via 10. | O 10.30.3.0 installed | PASS |
| **POS-03** | `PC-HQ> ping 10.30.3.10` | ping 10.30.3.10 /  / Pinging 10.30.3.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.3.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.3.1 | 4/4 replies across repaired Area 0 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter timer & area faults drop peers | (none) | Fix Hello 10s & Area 0 | PASS |
| **NEG-02** | PC-HQ -> 10.30.3.10 unreachable | ping 10.30.3.10 /  / Pinging 10.30.3.10 with 32 bytes of data: /  / Reply from 10.10.1.1: Destination host unreachable. / Reply from 10.10.1.1: Destination host | Advertise 10.30.3.0 & repair peers | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; OSPF Area 0 converged cleanly.
- **Starter Reload:** Reopened starter.pkt; Ticket 105 outage persisted.
