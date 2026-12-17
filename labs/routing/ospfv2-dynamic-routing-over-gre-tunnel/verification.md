# Verification Guide: PTL-0075 — OSPFv2 Dynamic Routing Over GRE Tunnel

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0075: OSPFv2 Dynamic Routing Over GRE Tunnel**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-SiteA# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           0   FULL/  -        00:00:33    10.255.1.2      Tunnel0 | 2.2.2.2 FULL via Tunnel0 | PASS |
| **POS-02** | `R1-SiteA# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 5 subnets, 3 masks / O       10.22.0.0 [110/1001] via 10.255.1.2, 00:04:54, Tunnel0 | O 10.22.0.0/24 via Tunnel0 | PASS |
| **POS-03** | `PC-SiteA> ping 10.22.0.10` | ping 10.22.0.10 /  / Pinging 10.22.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.22.0.10: bytes=32 time<1ms TTL=126 / Reply from 10.22.0.1 | 4/4 replies over OSPF/GRE | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter omits Tunnel0 network 10.255.1.0 | (none) | Add network 10.255.1.0 0.0.0.3 area 0 | PASS |
| **NEG-02** | PC-SiteA -> 10.22.0.10 fails | ping 10.22.0.10 /  / Pinging 10.22.0.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore OSPF neighbor over GRE | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; OSPF neighbor 2.2.2.2 FULL on Tunnel0.
- **Starter Reload:** Reopened starter.pkt; PC-SiteA -> 10.22.0.10 failed as expected.
