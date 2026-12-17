# Verification Guide: PTL-0077 — Single-Homed eBGP Peering and Prefix Advertisement

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0077: Single-Homed eBGP Peering and Prefix Advertisement**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-Cust# show ip bgp summary` | BGP router identifier 1.1.1.1, local AS number 65001 / BGP table version is 4, main routing table version 6 / 3 network entries using 396 bytes of memory / 3 pa | Neighbor 203.0.113.13 Established | PASS |
| **POS-02** | `R1-Cust# show ip route bgp` | B    8.8.8.8 [20/0] via 203.0.113.13, 00:00:00 / B    172.16.200.0 [20/0] via 203.0.113.13, 00:00:00 | B 172.16.200.0/24 & 8.8.8.8/32 learned | PASS |
| **POS-03** | `PC-Cust> ping 172.16.200.10` | ping 172.16.200.10 /  / Pinging 172.16.200.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.200.10: bytes=32 time<1ms TTL=126 / Reply from  | 4/4 replies via eBGP | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter remote-as mismatch drops eBGP | (none) | Set remote-as 65100 | PASS |
| **NEG-02** | PC-Cust -> 172.16.200.10 unreachable | ping 172.16.200.10 /  / Pinging 172.16.200.10 with 32 bytes of data: /  / Reply from 198.51.10.1: Destination host unreachable. / Reply from 198.51.10.1: Destin | Fix eBGP peer AS | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; eBGP converged and PC-Cust -> 172.16.200.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-Cust -> 172.16.200.10 failed as expected.
