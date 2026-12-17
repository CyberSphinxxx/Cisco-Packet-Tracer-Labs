# Verification Guide: PTL-0067 — Isolated Smart Office IoT Networking

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0067: Isolated Smart Office IoT Networking**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Corp-PC> ping 192.168.10.50` | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Reply from 192.168.10.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.10.50: bytes= | Corp-DB reachable (0% loss) | PASS |
| **POS-02** | `IoT-Ctrl> ping 192.168.30.21` | ping 192.168.30.21 /  / Pinging 192.168.30.21 with 32 bytes of data: /  / Reply from 192.168.30.21: bytes=32 time<1ms TTL=255 / Reply from 192.168.30.21: bytes= | IoT-LED reachable inside VLAN 30 | PASS |
| **POS-03** | `IoT-Ctrl> ping 192.168.30.22` | ping 192.168.30.22 /  / Pinging 192.168.30.22 with 32 bytes of data: /  / Reply from 192.168.30.22: bytes=32 time=22ms TTL=128 / Reply from 192.168.30.22: bytes | IoT-Mobile reachable via AP-IoT inside VLAN 30 | PASS |
| **POS-04** | `IoT-Ctrl> ping 192.168.10.50` | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Reply from 192.168.30.1: Destination host unreachable. / Reply from 192.168.30.1: Dest | 100% loss (blocked by IOT_ISOLATION) | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter policy missing allows IoT -> Corp-DB | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Request timed out. / Reply from 192.168.10.50: bytes=32 time<1ms TTL=127 / Reply from  | Bind ip access-group IOT_ISOLATION in | PASS |
| **NEG-02** | Starter Fa0/13 in VLAN 10 isolates AP-IoT | ping 192.168.30.22 /  / Pinging 192.168.30.22 with 32 bytes of data: /  / Request timed out. / Request timed out. | Move Fa0/13 to switchport access vlan 30 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; IoT-LED reachable and IoT->Corp blocked.
- **Starter Reload:** Reopened starter.pkt; IoT->Corp leak confirmed.
