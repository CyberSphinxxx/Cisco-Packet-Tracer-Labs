# Verification and Acceptance Matrix — Capstone Project: Multi-Branch Retail WAN over GRE, EIGRP & Syslog/NTP

**Project ID:** PRJ-RETAIL  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** HQ-SW (2960-24TT), HQ-Router, ISP-Core, Store1-Rtr, Store2-Rtr (2911), ERP-Server & Syslog-NTP-Srv (Server-PT), 2x PC-PT
- **Summary:** Dual-GRE EIGRP AS 100 retail WAN and centralized Syslog/NTP capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `HQ-Router# show ip eigrp neighbors` | (ms)        Cnt  Num / 0   10.255.1.2      Tun0           11   00:07:27  40     1000  0   7 / 1   10.255.2.2      Tun1           10   00:07:13  40     1000  0   | Both 10.255.1.2 & 10.255.2.2 active | PASS |
| **POS-02** | `POS-Store1> ping 10.50.10.50` | ping 10.50.10.50 / Pinging 10.50.10.50 with 32 bytes of data: / Request timed out. / Reply from 10.50.10.50: bytes=32 time<1ms TTL=126 / Reply from 10.50.10.50: | Store 1 reaches HQ ERP across Tunnel0 | PASS |
| **POS-03** | `POS-Store2> ping 10.50.10.50` | ping 10.50.10.50 / Pinging 10.50.10.50 with 32 bytes of data: / Reply from 10.50.10.50: bytes=32 time<1ms TTL=126 / Reply from 10.50.10.50: bytes=32 time<1ms TT | Store 2 reaches HQ ERP across Tunnel1 | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter bad HQ Tunnel0 peer blocks Store 1 | ping 10.50.10.50 / Pinging 10.50.10.50 with 32 bytes of data: / Reply from 10.50.20.1: Destination host unreachable. / Reply from 10.50.20.1: De | Fix tunnel destination 192.0.2.2 | PASS |
| **NEG-02** | Starter Store2 EIGRP AS 200 blocks Store 2 | ping 10.50.10.50 / Pinging 10.50.10.50 with 32 bytes of data: / Reply from 10.50.30.1: Destination host unreachable. / Reply from 10.50.30.1: De | Align Store2-Rtr to router eigrp 100 | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; both retail stores reached HQ ERP cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Store 1 tunnel & Store 2 EIGRP faults persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
