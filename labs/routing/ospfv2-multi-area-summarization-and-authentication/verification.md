# Verification Guide: PTL-0069 — OSPFv2 Multi-Area Summarization and Authentication

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0069: OSPFv2 Multi-Area Summarization and Authentication**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R3-Area0# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           1   FULL/BDR        00:00:30    10.0.23.1       GigabitE | FULL neighbor 2.2.2.2 | PASS |
| **POS-02** | `R3-Area0# show ip route` | Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP /        D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area /        N1 -  | Single O IA 10.1.0.0 entry (.64/.128/.192 suppressed) | PASS |
| **POS-03** | `PC-Core> ping 10.1.0.1` | ping 10.1.0.1 /  / Pinging 10.1.0.1 with 32 bytes of data: /  / Reply from 10.1.0.1: bytes=32 time<1ms TTL=253 / Reply from 10.1.0.1: bytes=32 time<1ms TTL=253  | 4/4 replies across summarized ABR | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter MD5 key mismatch drops adjacency |  | Set key 1 md5 OspfKey123 on R3-Area0 | PASS |
| **NEG-02** | PC-Core -> 10.1.0.1 unreachable | ping 10.1.0.1 /  / Pinging 10.1.0.1 with 32 bytes of data: /  / Reply from 172.16.3.1: Destination host unreachable. / Reply from 172.16.3.1: Destination host u | Restore MD5 key and ABR area 1 range | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Area 0 MD5 neighbor 2.2.2.2 FULL, O IA 10.1.0.0 present with .64/.128/.192 suppressed, and PC-Core -> 10.1.0.1 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; Area 0 adjacency remained down.
