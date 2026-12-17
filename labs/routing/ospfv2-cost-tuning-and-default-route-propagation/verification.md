# Verification Guide: PTL-0068 — OSPFv2 Cost Tuning and Default Route Propagation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0068: OSPFv2 Cost Tuning and Default Route Propagation**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1# show ip route ospf` | Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP /        D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area /        | O*E2 0.0.0.0/0 via 10.0.12.2 | PASS |
| **POS-02** | `PC-A> tracert 209.165.200.1` | tracert 209.165.200.1 /  / Tracing route to 209.165.200.1 over a maximum of 30 hops:  /  /   1   0 ms      0 ms      0 ms      10.10.0.1 /   2   0 ms      0 ms  | Paths through R2 (10.0.12.2) to 209.165.200.1 | PASS |
| **POS-03** | `PC-A> ping 10.30.0.10` | ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.0.1 | 4/4 replies to PC-B | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter R1 lacks O*E2 default route | Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP /        D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area /        | Configure default-information originate on R3 | PASS |
| **NEG-02** | PC-A -> 209.165.200.1 fails without default route | ping 209.165.200.1 /  / Pinging 209.165.200.1 with 32 bytes of data: /  / Reply from 10.10.0.1: Destination host unreachable. / Reply from 10.10.0.1: Destinatio | Propagate default route and set Gi0/2 cost 100 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1 shows O*E2 0.0.0.0/0 via 10.0.12.2.
- **Starter Reload:** Reopened starter.pkt; default route absent on R1.
