# Verification and Acceptance Matrix — Capstone Project: Multi-Branch Retail WAN over GRE, EIGRP & Syslog/NTP

**Project ID:** PRJ-RETAIL  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** HQ-SW (2960-24TT), HQ-Router, ISP-Core, Store1-Rtr, Store2-Rtr (2911), ERP-Server & Syslog-NTP-Srv (Server-PT), 2x PC-PT
- **Summary:** Dual-GRE EIGRP AS 100 retail WAN and centralized Syslog/NTP capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `HQ-Router# show ip eigrp neighbors` | The peer list includes 10.255.1.2 on Tun0 and 10.255.2.2 on Tun1. | Both 10.255.1.2 & 10.255.2.2 active | Archived excerpt |
| **POS-02** | `POS-Store1> ping 10.50.10.50` | A timeout preceded a reply from 10.50.10.50. Check the final packet totals. | Store 1 reaches HQ ERP across Tunnel0 | Archived excerpt |
| **POS-03** | `POS-Store2> ping 10.50.10.50` | The excerpt shows a reply from 10.50.10.50. Check the final packet totals. | Store 2 reaches HQ ERP across Tunnel1 | Archived excerpt |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter bad HQ Tunnel0 peer blocks Store 1 | 10.50.20.1 reports 10.50.10.50 unreachable. | Fix tunnel destination 192.0.2.2 | Archived excerpt |
| **NEG-02** | Starter Store2 EIGRP AS 200 blocks Store 2 | 10.50.30.1 reports 10.50.10.50 unreachable. | Align Store2-Rtr to router eigrp 100 | Archived excerpt |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; both retail stores reached HQ ERP cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; Store 1 tunnel & Store 2 EIGRP faults persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

[View the original simulator record](../../verification/simulator/PRJ-RETAIL-SIMULATOR-RESULTS.md).
