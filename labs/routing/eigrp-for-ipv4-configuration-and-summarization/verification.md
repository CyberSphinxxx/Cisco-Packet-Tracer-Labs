# Verification Guide: PTL-0070 — EIGRP for IPv4 Configuration and Summarization

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0070: EIGRP for IPv4 Configuration and Summarization**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R2-Dist# show ip eigrp neighbors` | IP-EIGRP neighbors for process 100 / H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq /                                    (sec)     | Neighbors 10.1.12.1 & 10.1.23.2 active | PASS |
| **POS-02** | `R3-Branch# show ip route eigrp` | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / D       10.1.12.0/30 [90/3072] via 10.1.23.1, 00:04:09, GigabitEthernet0/0 /      172.16.0.0/22 is  | D 172.16.0.0/22 summary present | PASS |
| **POS-03** | `PC-Branch> ping 172.16.1.1` | ping 172.16.1.1 /  / Pinging 172.16.1.1 with 32 bytes of data: /  / Reply from 172.16.1.1: bytes=32 time<1ms TTL=253 / Reply from 172.16.1.1: bytes=32 time<1ms  | 4/4 replies to HQ Loopback1 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter AS mismatch (200 vs 100) prevents adjacency | IP-EIGRP neighbors for process 100 / H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq /                                    (sec)     | Reconfigure R3-Branch as EIGRP 100 | PASS |
| **NEG-02** | PC-Branch -> 172.16.1.1 unreachable | ping 172.16.1.1 /  / Pinging 172.16.1.1 with 32 bytes of data: /  / Reply from 192.168.30.1: Destination host unreachable. / Reply from 192.168.30.1: Destinatio | Verify AS 100 and summary address | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R3-Branch retained D 172.16.0.0/22 summary route.
- **Starter Reload:** Reopened starter.pkt; R3-Branch excluded from EIGRP 100 neighbors.
