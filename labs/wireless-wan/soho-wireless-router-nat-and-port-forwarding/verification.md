# Verification Guide: PTL-0090 — SOHO Wireless Router NAT and Port Forwarding

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0090: SOHO Wireless Router NAT and Port Forwarding**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Home-PC> ping 198.51.100.10` | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.10: bytes=32 time<1ms  | 4/4 replies through SOHO PAT | PASS |
| **POS-02** | `Home-PC> ping 192.168.0.50` | ping 192.168.0.50 /  / Pinging 192.168.0.50 with 32 bytes of data: /  / Reply from 192.168.0.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.0.50: bytes=32 t | 4/4 replies to Home-NAS | PASS |
| **POS-03** | `SOHO-GW WirelessRouter IPC` | {"wan":"203.0.113.2","natRules":1} | WAN 203.0.113.2 + 1 NAT rule active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter wrong WAN GW 203.0.113.99 drops egress | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Set WAN GW 203.0.113.1 | PASS |
| **NEG-02** | Starter port forwarding table empty | natRules=0 | Add NAS_HTTP 8080->192.168.0.50:80 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Home-PC -> 198.51.100.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; Home-PC failed as expected.
