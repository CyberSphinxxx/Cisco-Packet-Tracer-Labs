# Verification Guide: PTL-0056 — ICMP, Extended Ping, Traceroute and TTL Fault Investigation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0056: ICMP, Extended Ping, Traceroute and TTL Fault Investigation**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Src> ping 192.168.30.10` | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Reply from 192.168.30.10: bytes=32 time<1ms TTL=125 / Reply from 192.168.30.10: bytes= | 4/4 replies, 0% loss | PASS |
| **POS-02** | `PC-Src> tracert 192.168.30.10` | tracert 192.168.30.10 /  / Tracing route to 192.168.30.10 over a maximum of 30 hops:  /  /   1   0 ms      0 ms      0 ms      192.168.10.1 /   2   0 ms      0  | All 4 hops (192.168.10.1, 10.1.12.2, 10.1.23.2, 192.168.30.10) | PASS |
| **POS-03** | `R1# ping 192.168.30.10` | Type escape sequence to abort. / Sending 5, 100-byte ICMP Echos to 192.168.30.10, timeout is 2 seconds: / !!!!! / Success rate is 100 percent (5/5), round-trip  | 100 percent (5/5) success | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | R3 missing return route to 192.168.10.0/24 | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Add ip route 192.168.10.0 255.255.255.0 10.1.23.1 on R3 | PASS |
| **NEG-02** | Partial tracert visibility stopped before R3 | Cisco Packet Tracer PC Command Line 1.0 / C:\> / C:\>ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Request time | Restore symmetric return route on R3 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt from clean canvas; PC-Src -> 192.168.30.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt from clean canvas; PC-Src -> 192.168.30.10 timed out as expected.
