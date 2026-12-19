# Verification and Acceptance Matrix — Capstone Project: USTP IT222 Networking 1 Small Enterprise Network

**Project ID:** PRJ-IT222  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW1-Access (2960-24TT), R1-GW (2911), Web-Portal (Server-PT), 3x PC-PT
- **Summary:** USTP IT222 multi-VLAN small network capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Faculty> ping 172.16.10.10` | A timeout preceded a reply from 172.16.10.10. Check the final packet totals. | Faculty (192.168.20.11) reaches Portal | Archived excerpt |
| **POS-02** | `PC-Student> ping 172.16.10.10` | The excerpt shows a reply from 172.16.10.10. Check the final packet totals. | Student (192.168.30.11) reaches Portal | Archived excerpt |
| **POS-03** | `PC-Student> ping 192.168.10.10` | A gateway returned an unreachable message. Check the policy counters before attributing the block to a rule. | Blocked by STUDENT_ISO ACL | Archived excerpt |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter PC-Student APIPA failure | Got 169.254.124.28 | Restore native VLAN 99 & STUDENT_POOL | PASS |
| **NEG-02** | Starter STUDENT_ISO ACL detached | STUDENT_ISO not bound to Gi0/0.30 | Bind STUDENT_ISO inbound | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; Faculty reached Portal while Student -> Admin stayed blocked.
- **Starter PKT Reload:** Reopened starter.pkt; Student DHCP failed as expected.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

[View the original simulator record](../../verification/simulator/PRJ-IT222-SIMULATOR-RESULTS.md).
