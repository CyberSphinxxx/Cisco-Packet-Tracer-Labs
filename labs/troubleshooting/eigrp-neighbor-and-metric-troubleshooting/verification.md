# Verification Guide: PTL-0072 — EIGRP Neighbor and Metric Troubleshooting

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0072: EIGRP Neighbor and Metric Troubleshooting**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R2# show ip eigrp neighbors` | IP-EIGRP neighbors for process 50 / H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq /                                    (sec)      | Peers 10.0.12.1 and 10.0.23.2 active | PASS |
| **POS-02** | `R1# show ip route eigrp` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / D       10.0.23.0/30 [90/3072] via 10.0.12.2, 00:04:15, GigabitEthernet0/1 / D       10.30.0.0/24 [ | D 10.30.0.0/24 learned | PASS |
| **POS-03** | `PC-A> ping 10.30.0.10` | ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.30.0.10: bytes=32 time<1ms TTL=125 / Reply from 10.30.0.1 | 4/4 replies to PC-B | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter 3 faults block both R2 neighbors | IP-EIGRP neighbors for process 50 | Fix passive link, K-weights, and AS | PASS |
| **NEG-02** | PC-A -> 10.30.0.10 unreachable | ping 10.30.0.10 /  / Pinging 10.30.0.10 with 32 bytes of data: /  / Reply from 10.10.0.1: Destination host unreachable. / Reply from 10.10.0.1: Destination host | Restore EIGRP 50 end-to-end | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-A pinged 10.30.0.10 cleanly.
- **Starter Reload:** Reopened starter.pkt; R2 had zero EIGRP neighbors.
