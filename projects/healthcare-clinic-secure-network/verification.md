# Verification and Acceptance Matrix — Capstone Project: Secure Healthcare Clinic VLAN, Wi-Fi & PAT Network

**Project ID:** PRJ-CLINIC  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW1-Clinic (2960-24TT), R1-ClinicGW, ISP-Router (2911), AP-Guest (AccessPoint-PT), EHR-Server & Cloud-Web (Server-PT), 3x PC-PT
- **Summary:** Clinic VLAN segmentation, Port Security, Extended ACL guest isolation, and PAT verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Doctor-PC> ping 10.10.20.50` | A timeout preceded a reply from 10.10.20.50. Check the final packet totals. | Clinical (10.10.10.11) reaches EHR-Server | Archived excerpt |
| **POS-02** | `Guest-PC> ping 198.51.100.50` | A timeout preceded a reply from 198.51.100.50. Check the final packet totals. | Guest (10.10.30.11) reaches Cloud via PAT | Archived excerpt |
| **POS-03** | `Guest-PC> ping 10.10.20.50` | A gateway returned an unreachable message. Check the policy counters before attributing the block to a rule. | Blocked by GUEST_ISO ACL | Archived excerpt |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter missing ip nat outside drops Cloud | The probe to 198.51.100.50 shows a timeout. The final packet totals are absent. | Enable ip nat outside on Gi0/1 | Archived excerpt |
| **NEG-02** | Starter GUEST_ISO ACL missing on Gi0/0.30 | GUEST_ISO detached in running-config | Apply ip access-group GUEST_ISO in | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; Guest reached Cloud while Guest -> EHR stayed blocked.
- **Starter PKT Reload:** Reopened starter.pkt; Cloud PAT outage persisted.
- **Limits Note:** Simulated in PT 9.0.1; Guest AP WPA2-PSK is configured on AP-Guest while Guest-PC wired port tests persistent VLAN 30 ACL/DHCP/PAT across .pkt reload.

[View the original simulator record](../../verification/simulator/PRJ-CLINIC-SIMULATOR-RESULTS.md).
