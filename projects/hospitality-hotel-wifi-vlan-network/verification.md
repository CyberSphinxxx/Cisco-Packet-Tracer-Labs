# Verification and Acceptance Matrix — Capstone Project: Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network

**Project ID:** PRJ-HOTEL  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** Core-MLS (3560-24PS), Floor1-SW & Floor2-SW (2960-24TT), GW-Router & ISP-Edge (2911), AP-Floor1 & AP-Floor2 (AccessPoint-PT), PMS-Server & Public-DNS (Server-PT), 2x PC-PT
- **Summary:** Hospitality LACP, 3560 SVI routing, DHCP helper relay, Guest ACL isolation, and multi-channel APs verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Core-MLS# show etherchannel summary` | Ports / ------+-------------+-----------+---------------------------------------------- / 1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P) | Po1(SU) LACP bundled Fa0/1(P) Fa0/2(P) | PASS |
| **POS-02** | `FrontDesk-PC> ping 172.16.20.50` | A timeout preceded a reply from 172.16.20.50. Check the final packet totals. | FrontDesk (172.16.10.11) reaches PMS | Archived excerpt |
| **POS-03** | `Guest-Wired-PC> ping 198.51.100.53 (& blocked 172.16.20.50)` | Test the cloud and PMS addresses separately. The archived fragment ends before either outcome. | Guest internet passes, PMS blocked | Archived excerpt |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter missing Vlan30 helper drops Guest DHCP | Got 169.254.62.94 | Add ip helper-address 172.16.255.2 | PASS |
| **NEG-02** | Starter Port-channel1 shutdown drops Po1 | Ports / ------+-------------+-----------+---------------------------------------------- / 1      Po1(SD)           LACP   Fa0/1(D) Fa0/2(D) | Run no shutdown on Core-MLS interface Port-channel1 | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; LACP Po1, Staff->PMS, Guest->Cloud PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; Guest APIPA and Po1(SD) faults persisted.
- **Limits Note:** Simulated in PT 9.0.1; AP-Floor1/AP-Floor2 broadcast Hotel-Guest on channels 1 and 11 while Guest-Wired-PC validates persistent VLAN 30 relay/ACL/PAT across reload.

[View the original simulator record](../../verification/simulator/PRJ-HOTEL-SIMULATOR-RESULTS.md).
