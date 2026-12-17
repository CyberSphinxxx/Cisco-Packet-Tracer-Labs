# Verification Guide: PTL-0095 — Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0095: Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Floor1> ping 10.20.20.10` | ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.20.20.10: bytes=32 time<1ms TTL=127 / Reply from 10.20. | 4/4 replies across repaired trunk & SVI | PASS |
| **POS-02** | `SW-Dist# show spanning-tree vlan 10` | VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    24586 /              Address     000B.BE73.23EE /              This bridge is the ro | SW-Dist is root bridge | PASS |
| **POS-03** | `SW-Floor1# show interfaces trunk` | ort        Vlans allowed and active in management domain / Fa0/1       10,20 /  / Port        Vlans in spanning tree forwarding state and not pruned / Fa0/1     | VLANs 10,20 permitted on trunk | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter allowed-VLAN 20 only & native mismatch | ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore allowed vlan 10,20 & native 1 | PASS |
| **NEG-02** | SW-Dist loses VLAN 10 root to SW-Floor1 |  / VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    4106 /              Address     000B.BEB6.CC20 /              Cost        19 /    | Remove priority 4096 on SW-Floor1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; inter-floor ping passed 4/4.
- **Starter Reload:** Reopened starter.pkt; Ticket 102 outage persisted.
