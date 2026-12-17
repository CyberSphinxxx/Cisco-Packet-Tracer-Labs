# Verification and Acceptance Matrix — Capstone Project: School Computer Lab Multi-VLAN Network

**Project ID:** PRJ-SCHOOL  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW-LabA (2960-24TT), SW-Core (3560-24PS), R1-DHCP (2911), Exam-Srv (Server-PT), 2x PC-PT
- **Summary:** School computer lab LACP + 3560 SVI + DHCP relay capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-LabA> ping 10.10.30.10` | ping 10.10.30.10 / Pinging 10.10.30.10 with 32 bytes of data: / Request timed out. / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply from 10.10.30.10: | Lab A (10.10.10.11) reaches Exam-Srv | PASS |
| **POS-02** | `PC-LabB> ping 10.10.30.10` | ping 10.10.30.10 / Pinging 10.10.30.10 with 32 bytes of data: / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply from 10.10.30.10: bytes=32 time<1ms TT | Lab B (10.10.20.11) reaches Exam-Srv | PASS |
| **POS-03** | `SW-Core# show etherchannel summary` | Protocol    Ports / ------+-------------+-----------+---------------------------------------------- / 1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P) | Po1(SU) active LACP trunk | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter Po1 shut & no routing drops DHCP | Got 169.254.230.26 | Enable Po1 & ip routing | PASS |
| **NEG-02** | PC-LabA -> 10.10.30.10 fails | ping 10.10.30.10 / Pinging 10.10.30.10 with 32 bytes of data: / Request timed out. / Request timed out. | Restore Core SVI forwarding | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; LACP Po1 & inter-lab routing verified.
- **Starter PKT Reload:** Reopened starter.pkt; APIPA fallback persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
