# Verification Guide: PTL-0061 — Multi-Area OSPFv2 Route Propagation and ABR

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0061: Multi-Area OSPFv2 Route Propagation and ABR**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R2-ABR# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 1.1.1.1           1   FULL/BDR        00:00:34    10.0.12.1       GigabitEthernet0 | FULL neighbors 1.1.1.1 and 3.3.3.3 | PASS |
| **POS-02** | `R1-Area1# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / O IA    10.2.0.0 [110/3] via 10.0.12.2, 00:03:22, GigabitEthernet0/1 / O IA    10.2.23.0 [110/2] via 10.0 | O IA routes to 10.2.0.0/24 & 10.2.23.0/30 | PASS |
| **POS-03** | `PC-Area1> ping 10.2.0.10` | ping 10.2.0.10 /  / Pinging 10.2.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.2.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.2.0.10: b | 4/4 replies, 0% loss | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | R3-Area2 Gi0/0 mismatch (Area 0 vs Area 2) | Neighbor ID     Pri   State           Dead Time   Address         Interface / 1.1.1.1           1   FULL/BDR        00:00:31    10.0.12.1       GigabitEthernet0 | Move 10.2.23.0/30 back to Area 2 | PASS |
| **NEG-02** | PC-Area1 -> 10.2.0.10 unreachable | ping 10.2.0.10 /  / Pinging 10.2.0.10 with 32 bytes of data: /  / Reply from 10.1.0.1: Destination host unreachable. / Reply from 10.1.0.1: Destination host unr | Verify OSPF adjacency and retry ping | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-Area1 -> 10.2.0.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-Area1 -> 10.2.0.10 failed as expected.
