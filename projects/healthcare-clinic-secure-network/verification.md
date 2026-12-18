# Verification and Acceptance Matrix — Capstone Project: Secure Healthcare Clinic VLAN, Wi-Fi & PAT Network

**Project ID:** PRJ-CLINIC  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW1-Clinic (2960-24TT), R1-ClinicGW, ISP-Router (2911), AP-Guest (AccessPoint-PT), EHR-Server & Cloud-Web (Server-PT), 3x PC-PT
- **Summary:** Clinic VLAN segmentation, Port Security, Extended ACL guest isolation, and PAT verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Doctor-PC> ping 10.10.20.50` | ping 10.10.20.50 / Pinging 10.10.20.50 with 32 bytes of data: / Request timed out. / Reply from 10.10.20.50: bytes=32 time<1ms TTL=127 / Reply from 10.10.20.50: | Clinical (10.10.10.11) reaches EHR-Server | PASS |
| **POS-02** | `Guest-PC> ping 198.51.100.50` | ping 198.51.100.50 / Pinging 198.51.100.50 with 32 bytes of data: / Request timed out. / Request timed out. / Reply from 198.51.100.50: bytes=32 time<1ms TTL=12 | Guest (10.10.30.11) reaches Cloud via PAT | PASS |
| **POS-03** | `Guest-PC> ping 10.10.20.50` | ping 10.10.20.50 / Pinging 10.10.20.50 with 32 bytes of data: / Reply from 10.10.30.1: Destination host unreachable. / Reply from 10.10.30.1: De | Blocked by GUEST_ISO ACL | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter missing ip nat outside drops Cloud | ping 198.51.100.50 / Pinging 198.51.100.50 with 32 bytes of data: / Request timed out. / Request timed out. | Enable ip nat outside on Gi0/1 | PASS |
| **NEG-02** | Starter GUEST_ISO ACL missing on Gi0/0.30 | GUEST_ISO detached in running-config | Apply ip access-group GUEST_ISO in | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; Guest reached Cloud while Guest -> EHR stayed blocked.
- **Starter PKT Reload:** Reopened starter.pkt; Cloud PAT outage persisted.
- **Limits Note:** Simulated in PT 9.0.1; Guest AP WPA2-PSK is configured on AP-Guest while Guest-PC wired port tests persistent VLAN 30 ACL/DHCP/PAT across .pkt reload.
