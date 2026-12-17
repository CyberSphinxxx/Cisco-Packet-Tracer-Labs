# Verification Guide: PTL-0079 — PVST+ Per-VLAN Root Bridge Load Balancing

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0079: PVST+ Per-VLAN Root Bridge Load Balancing**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `SW-Dist1# show spanning-tree vlan 10` | VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    24586 /              Address     000C.852E.028C /              This bridge is the ro | This bridge is the root (VLAN 10) | PASS |
| **POS-02** | `SW-Dist2# show spanning-tree vlan 20` | VLAN0020 /   Spanning tree enabled protocol ieee /   Root ID    Priority    24596 /              Address     00D0.D308.9234 /              This bridge is the ro | This bridge is the root (VLAN 20) | PASS |
| **POS-03** | `PC-V10-A -> .10.20 & PC-V20-A -> .20.20` | V10: OK \| V20: ping 192.168.20.20 /  / Pinging 192.168.20.20 with 32 bytes of data: /  / Reply from 192 | 4/4 replies on both VLANs | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Acc1 priority 4096 hijacks VLAN 10 | VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    4106 /              Address     0001.97BB.08E4 /              Cost        19 /       | Remove priority 4096 on SW-Acc1 | PASS |
| **NEG-02** | Starter SW-Dist2 loses VLAN 20 root | VLAN0020 /   Spanning tree enabled protocol ieee /   Root ID    Priority    4116 /              Address     0001.97BB.08E4 /              Cost        19 /       | Restore Dist2 primary for VLAN 20 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; SW-Dist1 remained VLAN 10 root.
- **Starter Reload:** Reopened starter.pkt; SW-Acc1 hijacked VLAN 10 root.
