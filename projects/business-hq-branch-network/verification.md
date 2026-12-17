# Verification and Acceptance Matrix — Capstone Project: Business HQ-to-Branch Routed WAN & NAT

**Project ID:** PRJ-BRANCH  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW-HQ (2960-24TT), R1-HQ, ISP, R2-Branch (2911), HQ-App & Ext-Cloud (Server-PT), PC-HQ & PC-Branch (PC-PT)
- **Summary:** HQ-Branch GRE OSPF WAN + Local Internet PAT capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Branch> ping 10.1.10.50` | ping 10.1.10.50 / Pinging 10.1.10.50 with 32 bytes of data: / Request timed out. / Reply from 10.1.10.50: bytes=32 time<1ms TTL=126 / Reply from 10.1.10.50: byt | 4/4 replies across GRE OSPF | PASS |
| **POS-02** | `PC-HQ> ping 198.51.100.100` | ping 198.51.100.100 / Pinging 198.51.100.100 with 32 bytes of data: / Request timed out. / Request timed out. / Reply from 198.51.100.100: bytes=32 time<1ms TTL | 4/4 replies via PAT | PASS |
| **POS-03** | `R1-HQ# show ip ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Address         Interface / 2.2.2.2           0   FULL/  -        00:00:34    10.255.0.2      Tunnel0 | 2.2.2.2 FULL via Tunnel0 | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter bad GRE peer drops HQ<->Branch | ping 10.1.10.50 / Pinging 10.1.10.50 with 32 bytes of data: / Request timed out. / Reply from 192.0.2.1: Destination host unreachable. / Reply fro | Set tunnel destination 192.0.2.2 | PASS |
| **NEG-02** | Starter missing ip nat outside blocks Cloud | ping 198.51.100.100 / Pinging 198.51.100.100 with 32 bytes of data: / Request timed out. / Request timed out. | Apply ip nat outside on Gi0/1 | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; Branch->HQ ERP & HQ->Cloud PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & PAT outages persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
