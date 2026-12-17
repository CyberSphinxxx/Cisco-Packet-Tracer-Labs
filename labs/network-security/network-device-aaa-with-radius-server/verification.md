# Verification Guide: PTL-0063 — Network Device AAA Authentication with RADIUS

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0063: Network Device AAA Authentication with RADIUS**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Admin-PC> ping 192.168.10.50` | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Reply from 192.168.10.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.10.50: bytes= | 4/4 replies to RADIUS-Srv | PASS |
| **POS-02** | `R1-Edge# show running-config` | aaa new-model / VTY_RADIUS group radius local present | AAA + RADIUS config active | PASS |
| **POS-03** | `R1-Edge# show ip ssh` | SSH Enabled - version 1.99 / Authentication timeout: 120 secs; Authentication retries: 3 | SSH Enabled (v2) | PASS |
| **POS-04** | `RADIUS-Srv AcsServerProcess IPC` | EN=true U=netadmin:netadmin,RadiusPass123,Network Operator C=192.168.10.1::R:R1-Edge,1,192.168.10.1,RadSecret123 | RADIUS client & netadmin active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter R1 lacks aaa new-model | aaa new-model absent in running-config | Enable aaa new-model and method list | PASS |
| **NEG-02** | Starter RADIUS daemon stopped | AcsServerProcess.isEnabled()=false | Enable AAA service on RADIUS-Srv | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1-Edge retained aaa new-model and VTY_RADIUS configuration.
- **Starter Reload:** Reopened starter.pkt; RADIUS daemon disabled and aaa new-model absent.
