# Verification Guide: PTL-0080 — VTP Modes and Revision Number Recovery

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0080: VTP Modes and Revision Number Recovery**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `SW-Client# show vtp status` | VTP Version                     : 2 / Configuration Revision          : 6 / Maximum VLANs supported locally : 255 / Number of existing VLANs        : 8 / VTP Op | Client mode, domain NETWAY | PASS |
| **POS-02** | `SW-Client# show vlan brief` | VLAN Name                             Status    Ports / ---- -------------------------------- --------- ------------------------------- / 1    default           | VLANs 10 ENG, 20 HR, 30 FIN synced | PASS |
| **POS-03** | `PC-Eng1> ping 10.30.10.12` | ping 10.30.10.12 /  / Pinging 10.30.10.12 with 32 bytes of data: /  / Reply from 10.30.10.12: bytes=32 time<1ms TTL=128 / Reply from 10.30.10.12: bytes=32 time< | 4/4 replies over VLAN 10 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Client missing synced VLAN 30 FIN | VLAN Name                             Status    Ports / ---- -------------------------------- --------- ------------------------------- / 1    default     | Align VTP domain to NETWAY | PASS |
| **NEG-02** | Starter SW-Client domain mismatch (WRONGNET) | VTP Version                     : 2 / Configuration Revision          : 0 / Maximum VLANs supported locally : 255 / Number of existing VLANs        : 5 / VTP  | Run vtp domain NETWAY | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; VTP synced VLANs and PC-Eng1 -> 10.30.10.12 passed.
- **Starter Reload:** Reopened starter.pkt; WRONGNET persisted.
