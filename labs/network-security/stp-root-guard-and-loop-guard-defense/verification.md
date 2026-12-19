# Verification Guide: PTL-0081 — STP Root Guard and Loop Guard Defense

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0081: STP Root Guard and Loop Guard Defense**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `SW-Core# show spanning-tree vlan 1` | Fa0/1 was listening in the excerpt. The reload record reports blocking. Check the final state after convergence. | SW-Core root & Fa0/1 held non-forwarding (LIS) | Archived excerpt |
| **POS-02** | `SW-Core# show running-config` | spanning-tree guard root + bpduguard enable active | STP guards present | PASS |
| **POS-03** | `PC-Core> ping 10.81.0.20` | The excerpt shows a reply from 10.81.0.20. Check the final packet totals. | 4/4 replies across legitimate trunk | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Core missing Root Guard | The VLAN 1 root has a path cost of 19 on this switch. Check Fa0/1 guard settings separately. | Apply spanning-tree guard root on Fa0/1 | Archived excerpt |
| **NEG-02** | SW-Rogue priority 0 becomes root | The downstream switch reports itself as root for VLAN 1. | Block superior BPDUs via Root Guard | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; SW-Core retained Root and blocked SW-Rogue Fa0/1.
- **Starter Reload:** Reopened starter.pkt; SW-Rogue hijacked Root Bridge.

[View the original simulator record](../../../verification/simulator/PTL-0081-SIMULATOR-RESULTS.md).
