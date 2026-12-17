# Verification Guide: PTL-0089 — WPA2-Enterprise (802.1X) with RADIUS Server

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0089: WPA2-Enterprise (802.1X) with RADIUS Server**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Admin-PC> ping 192.168.100.5` | ping 192.168.100.5 /  / Pinging 192.168.100.5 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 192.168.100.5: bytes=32 time<1ms  | WLC1 reachable (4/4) | PASS |
| **POS-02** | `Admin-PC> ping 192.168.20.50` | ping 192.168.20.50 /  / Pinging 192.168.20.50 with 32 bytes of data: /  / Reply from 192.168.20.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.20.50: bytes= | RADIUS-Srv reachable (4/4) | PASS |
| **POS-03** | `WLC1 RadiusClientProcess IPC` | Configured RADIUS servers: 1 | 192.168.20.50 registered | PASS |
| **POS-04** | `LAP-Corp CAPWAP lease` | Assigned IP: 192.168.100.21 | 192.168.100.x lease | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW-PoE Fa0/10 shut blocks RADIUS-Srv | ping 192.168.20.50 /  / Pinging 192.168.20.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable Fa0/10 | PASS |
| **NEG-02** | Starter WLC1 RADIUS server table empty | getServerCount=0 | Add 192.168.20.50 to WLC1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Admin-PC reached WLC1 192.168.100.5 cleanly.
- **Starter Reload:** Reopened starter.pkt; RADIUS-Srv unreachable as expected.
