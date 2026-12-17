# Verification Guide: PTL-0073 — Route Redistribution Between Static, OSPF, and EIGRP

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0073: Route Redistribution Between Static, OSPF, and EIGRP**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-OSPF# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 5 subnets, 3 masks / O E2    10.0.23.0 [110/20] via 10.0.12.2, 00:04:32, GigabitEthernet0/1 /      172.31.0.0/24 is subnetted, | O E2 192.168.30.0/24 & 172.31.1.0/24 present | PASS |
| **POS-02** | `R3-EIGRP# show ip route eigrp` | 10.0.0.0/8 is variably subnetted, 4 subnets, 3 masks / D EX    10.0.12.0/30 [170/28416] via 10.0.23.1, 00:05:11, GigabitEthernet0/0 / D EX    10.10.1.0/24 [170/ | D EX 10.10.1.0/24 & 172.31.1.0/24 present | PASS |
| **POS-03** | `PC-OSPF> ping 192.168.30.10` | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Reply from 192.168.30.10: bytes=32 time<1ms TTL=125 / Reply from  | 4/4 replies across ASBR | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter R3-EIGRP missing OSPF/static routes | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / D EX    10.0.12.0/30 [170/28416] via 10.0.23.1, 00:09:01, GigabitEthernet0/0 | Restore redistribute ospf 1 & static metrics | PASS |
| **NEG-02** | PC-OSPF -> 192.168.30.10 fails return path | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore bidirectional redistribution on R2-ASBR | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-OSPF reached 192.168.30.10 4/4.
- **Starter Reload:** Reopened starter.pkt; asymmetric failure persisted.
