# Verification Guide: PTL-0058 — LLDP Neighbor Discovery versus CDP

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0058: LLDP Neighbor Discovery versus CDP**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-Core# show lldp neighbors` | The reload record identifies SW1-East and SW2-West. Match their device IDs to local ports. | SW1-East & SW2-West discovered | Archived excerpt |
| **POS-02** | `R1-Core# show lldp neighbors detail` | SW2-West advertises GigabitEthernet0/1. Compare that remote port with the local interface. | System Name, Capabilities & Port Description | Archived excerpt |
| **POS-03** | `R1-Core# show cdp neighbors` | % CDP is not enabled | CDP is not enabled | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter state has LLDP globally disabled | % LLDP is not enabled | Execute lldp run on all nodes | PASS |
| **NEG-02** | Inspect the starter CDP table | The CDP legend and Device ID heading are visible. No neighbor row is preserved here. | Execute no cdp run | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1-Core shows LLDP neighbors SW1-East and SW2-West.
- **Starter Reload:** Reopened starter.pkt; R1-Core confirms LLDP is not enabled.

[View the original simulator record](../../../verification/simulator/PTL-0058-SIMULATOR-RESULTS.md).
