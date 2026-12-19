# Verification Guide: PTL-0080 — VTP Modes and Revision Number Recovery

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0080: VTP Modes and Revision Number Recovery**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `SW-Client# show vtp status` | Eight VLANs appear in the count. Confirm the VTP mode and revision separately. | Client mode, domain NETWAY | Archived excerpt |
| **POS-02** | `SW-Client# show vlan brief` | The table starts with the default VLAN. Check the learned VLAN IDs below it. | VLANs 10 ENG, 20 HR, 30 FIN synced | Archived excerpt |
| **POS-03** | `PC-Eng1> ping 10.30.10.12` | The excerpt shows a reply from 10.30.10.12. Check the final packet totals. | 4/4 replies over VLAN 10 | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Client missing synced VLAN 30 FIN | The capture begins with VLAN 1. Inspect the full list for VLAN 30 and its name. | Align VTP domain to NETWAY | Archived excerpt |
| **NEG-02** | Starter SW-Client domain mismatch (WRONGNET) | VTP version 2 and revision zero are visible. Check the actual domain on the running client. | Run vtp domain NETWAY | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; VTP synced VLANs and PC-Eng1 -> 10.30.10.12 passed.
- **Starter Reload:** Reopened starter.pkt; WRONGNET persisted.

[View the original simulator record](../../../verification/simulator/PTL-0080-SIMULATOR-RESULTS.md).
