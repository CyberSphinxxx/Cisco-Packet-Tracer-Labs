# Verification Guide: PTL-0079 — PVST+ Per-VLAN Root Bridge Load Balancing

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0079: PVST+ Per-VLAN Root Bridge Load Balancing**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `SW-Dist1# show spanning-tree vlan 10` | The root priority is 24586. The reload record identifies SW-Dist1 as the VLAN 10 root. | This bridge is the root (VLAN 10) | Archived excerpt |
| **POS-02** | `SW-Dist2# show spanning-tree vlan 20` | The root priority is 24596. Compare the root and local bridge addresses for VLAN 20. | This bridge is the root (VLAN 20) | Archived excerpt |
| **POS-03** | `PC-V10-A -> .10.20 & PC-V20-A -> .20.20` | V10: OK \| V20: ping 192.168.20.20 /  / Pinging 192.168.20.20 with 32 bytes of data: /  / Reply from 192 | 4/4 replies on both VLANs | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Acc1 priority 4096 hijacks VLAN 10 | VLAN 10 reports root priority 4106 and cost 19. Match the root MAC to the access switch. | Remove priority 4096 on SW-Acc1 | Archived excerpt |
| **NEG-02** | Starter SW-Dist2 loses VLAN 20 root | VLAN 20 reports priority 4116 and the same root address as VLAN 10. | Restore Dist2 primary for VLAN 20 | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; SW-Dist1 remained VLAN 10 root.
- **Starter Reload:** Reopened starter.pkt; SW-Acc1 hijacked VLAN 10 root.

[View the original simulator record](../../../verification/simulator/PTL-0079-SIMULATOR-RESULTS.md).
