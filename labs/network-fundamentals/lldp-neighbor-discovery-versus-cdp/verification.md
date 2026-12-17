# Verification Guide: PTL-0058 — LLDP Neighbor Discovery versus CDP

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0058: LLDP Neighbor Discovery versus CDP**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-Core# show lldp neighbors` | Capability codes: /     (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device /     (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other / Devic | SW1-East & SW2-West discovered | PASS |
| **POS-02** | `R1-Core# show lldp neighbors detail` | ------------------------------------------------ / Chassis id: 0001.43A2.7C19 / Port id: Gig0/1 / Port Description: GigabitEthernet0/1 / System Name: SW2-West / | System Name, Capabilities & Port Description | PASS |
| **POS-03** | `R1-Core# show cdp neighbors` | % CDP is not enabled | CDP is not enabled | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter state has LLDP globally disabled | % LLDP is not enabled | Execute lldp run on all nodes | PASS |
| **NEG-02** | Starter state exposes topology over default CDP | Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge /                   S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone / Device ID  | Execute no cdp run | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1-Core shows LLDP neighbors SW1-East and SW2-West.
- **Starter Reload:** Reopened starter.pkt; R1-Core confirms LLDP is not enabled.
