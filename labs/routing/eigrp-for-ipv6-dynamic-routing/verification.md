# Verification Guide: PTL-0071 — EIGRP for IPv6 Dynamic Routing

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0071: EIGRP for IPv6 Dynamic Routing**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R2# show ipv6 eigrp neighbors` | IPv6-EIGRP neighbors for process 100 / H   Address                 Interface     Hold   Uptime   SRTT   RTO  Q  Seq /                                      | FE80::1 & FE80::3 neighbors active | PASS |
| **POS-02** | `R1# show ipv6 route` | C   2001:DB8:1::/64 [0/0] / L   2001:DB8:1::1/128 [0/0] / D   2001:DB8:3::/64 [90/28672] / C   2001:DB8:12::/64 [0/0] / L   2001:DB8:12::1/128 [0/0] / D   2001: | 2001:DB8:3::/64 installed | PASS |
| **POS-03** | `PC1> ping 2001:DB8:3::10` | ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2001:DB8:3::10: bytes=32 time=11ms TTL=125 / Reply from 2001:DB8:3::10: b | 4/4 IPv6 echo replies | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter R2 EIGRPv6 left shutdown | IPv6-EIGRP neighbors for process 100 / % EIGRP 100 is in SHUTDOWN | Execute no shutdown under ipv6 router eigrp 100 | PASS |
| **NEG-02** | PC1 -> PC2 IPv6 unreachable | ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2001:DB8:1::1: Destination host unreachable. / Reply from 2001:DB8:1::1:  | Confirm neighbor adjacencies and retry | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC1 pinged 2001:DB8:3::10 cleanly.
- **Starter Reload:** Reopened starter.pkt; PC1 -> PC2 timed out as expected.
