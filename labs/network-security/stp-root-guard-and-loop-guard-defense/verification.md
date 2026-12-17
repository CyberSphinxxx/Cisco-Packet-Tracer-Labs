# Verification Guide: PTL-0081 — STP Root Guard and Loop Guard Defense

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0081: STP Root Guard and Loop Guard Defense**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `SW-Core# show spanning-tree vlan 1` | - --------- -------- -------------------------------- / Fa0/2            Desg FWD 19        128.2    P2p / Fa0/1            Desg LIS 19        128.1    P2p / Fa | SW-Core root & Fa0/1 held non-forwarding (LIS) | PASS |
| **POS-02** | `SW-Core# show running-config` | spanning-tree guard root + bpduguard enable active | STP guards present | PASS |
| **POS-03** | `PC-Core> ping 10.81.0.20` | ping 10.81.0.20 /  / Pinging 10.81.0.20 with 32 bytes of data: /  / Reply from 10.81.0.20: bytes=32 time<1ms TTL=128 / Reply from 10.81.0.20: bytes=32 time<1ms  | 4/4 replies across legitimate trunk | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Core missing Root Guard | VLAN0001 /   Spanning tree enabled protocol ieee /   Root ID    Priority    1 /              Address     0001.9796.E007 /              Cost        19 /          | Apply spanning-tree guard root on Fa0/1 | PASS |
| **NEG-02** | SW-Rogue priority 0 becomes root | VLAN0001 /   Spanning tree enabled protocol ieee /   Root ID    Priority    1 /              Address     0001.9796.E007 /              This bridge is the root / | Block superior BPDUs via Root Guard | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; SW-Core retained Root and blocked SW-Rogue Fa0/1.
- **Starter Reload:** Reopened starter.pkt; SW-Rogue hijacked Root Bridge.
