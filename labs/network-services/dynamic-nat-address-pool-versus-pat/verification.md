# Verification Guide: PTL-0083 — Dynamic NAT Pool Versus Overload (PAT)

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0083: Dynamic NAT Pool Versus Overload (PAT)**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC1> ping 198.51.100.50` | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.50: bytes=32 time<1ms  | 4/4 replies via PAT | PASS |
| **POS-02** | `PC2> ping 198.51.100.50` | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Reply from 198.51.100.50: bytes=32 time<1ms TTL=126 / Reply from 198.51.100.50: bytes= | 4/4 replies sharing PUBPOOL IP | PASS |
| **POS-03** | `R1-NAT# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.10:1024 192.168.10.11:1    198.51.100.50:1    198.51.100.50:1024 /  | Both .10.10 & .10.11 multiplexed on 203.0.113.10 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter missing ip nat outside & rule | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore ip nat outside + overload | PASS |
| **NEG-02** | R1-NAT# show ip nat translations | (empty) | Verify PUBPOOL entries created | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC1 -> 198.51.100.50 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC1 -> 198.51.100.50 failed.
