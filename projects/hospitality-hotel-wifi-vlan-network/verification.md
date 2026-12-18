# Verification and Acceptance Matrix — Capstone Project: Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network

**Project ID:** PRJ-HOTEL  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** Core-MLS (3560-24PS), Floor1-SW & Floor2-SW (2960-24TT), GW-Router & ISP-Edge (2911), AP-Floor1 & AP-Floor2 (AccessPoint-PT), PMS-Server & Public-DNS (Server-PT), 2x PC-PT
- **Summary:** Hospitality LACP, 3560 SVI routing, DHCP helper relay, Guest ACL isolation, and multi-channel APs verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Core-MLS# show etherchannel summary` | Ports / ------+-------------+-----------+---------------------------------------------- / 1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P) | Po1(SU) LACP bundled Fa0/1(P) Fa0/2(P) | PASS |
| **POS-02** | `FrontDesk-PC> ping 172.16.20.50` | ping 172.16.20.50 / Pinging 172.16.20.50 with 32 bytes of data: / Request timed out. / Reply from 172.16.20.50: bytes=32 time<1ms TTL=127 / Reply from 172.16.20 | FrontDesk (172.16.10.11) reaches PMS | PASS |
| **POS-03** | `Guest-Wired-PC> ping 198.51.100.53 (& blocked 172.16.20.50)` | ping 198.51.100.53 / Pinging 198.51.100.53 with 32 bytes of data: / \| ping 172.16.20.50 / Pinging 172.16.20.50 with 32 bytes of data: / R | Guest internet passes, PMS blocked | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter missing Vlan30 helper drops Guest DHCP | Got 169.254.62.94 | Add ip helper-address 172.16.255.2 | PASS |
| **NEG-02** | Starter Port-channel1 shutdown drops Po1 | Ports / ------+-------------+-----------+---------------------------------------------- / 1      Po1(SD)           LACP   Fa0/1(D) Fa0/2(D) | Run no shutdown on Core-MLS interface Port-channel1 | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; LACP Po1, Staff->PMS, Guest->Cloud PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; Guest APIPA and Po1(SD) faults persisted.
- **Limits Note:** Simulated in PT 9.0.1; AP-Floor1/AP-Floor2 broadcast Hotel-Guest on channels 1 and 11 while Guest-Wired-PC validates persistent VLAN 30 relay/ACL/PAT across reload.
