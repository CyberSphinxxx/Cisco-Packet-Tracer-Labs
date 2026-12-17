# Verification Guide: PTL-0092 — Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0092: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R3-Area0# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / O IA    10.0.12.0 [110/2] via 10.0.23.1, 00:05:20, GigabitEthernet0/0 / O IA    10.10.1.0 [110/3] via 10. | O IA 10.10.1.0 learned from Area 1 | PASS |
| **POS-02** | `R3-Area0# show ipv6 route` | U - Per-user Static route, M - MIPv6 /        I1 - ISIS L1, I2 - ISIS L2, IA - ISIS interarea, IS - ISIS summary /        ND - ND Default, NDp - ND Prefix, DCE  | OI 2001:DB8:1::/64 learned from Area 1 | PASS |
| **POS-03** | `PC-A dual-stack pings -> PC-B` | IPv4: OK \| IPv6: ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2 | 4/4 on both IPv4 & IPv6 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter Area 1/0 mismatch drops IPv4 | ping 10.10.3.10 /  / Pinging 10.10.3.10 with 32 bytes of data: /  / Reply from 10.10.1.1: Destination host unreachable. / Request timed out. / Reply from 10.10. | Assign Gi0/1 to Area 0 | PASS |
| **NEG-02** | Starter Area 1/0 mismatch drops IPv6 | ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2001:DB8:1::1: Destination host unreachable. / Request timed out. / Reply | Assign ipv6 ospf 1 area 0 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 pings passed 4/4.
- **Starter Reload:** Reopened starter.pkt; dual-stack pings failed as expected.
