# Verification Guide: PTL-0074 — GRE Point-to-Point Tunnel Over WAN

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0074: GRE Point-to-Point Tunnel Over WAN**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-HQ# show interfaces Tunnel0` | Tunnel0 is up, line protocol is up (connected) /   Hardware is Tunnel /   Internet address is 10.255.0.1/30 /   MTU 17916 bytes, BW 100 Kbit/sec, DLY 50000  | Tunnel0 up/up | PASS |
| **POS-02** | `ISP-Core# show ip route` | P - periodic downloaded static route / Gateway of last resort is not set /      198.51.100.0/24 is variably subnetted, 2 subnets, 2 masks / C       198.51.1 | Zero 192.168.x.x routes on ISP | PASS |
| **POS-03** | `PC-HQ> ping 192.168.20.10` | ping 192.168.20.10 /  / Pinging 192.168.20.10 with 32 bytes of data: /  / Reply from 192.168.20.10: bytes=32 time<1ms TTL=126 / Reply from 192.168.20.10: bytes= | 4/4 replies across GRE tunnel | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter R1-HQ tunnel destination mismatch | tunnel destination 198.51.100.99 | Set tunnel destination 198.51.100.2 | PASS |
| **NEG-02** | PC-HQ -> 192.168.20.10 fails | ping 192.168.20.10 /  / Pinging 192.168.20.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Correct tunnel destination and retry | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-HQ pinged 192.168.20.10 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-HQ ping timed out.
