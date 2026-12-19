# Verification and Acceptance Matrix — Capstone Project: Business HQ-to-Branch Routed WAN & NAT

**Project ID:** PRJ-BRANCH  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW-HQ (2960-24TT), R1-HQ, ISP, R2-Branch (2911), HQ-App & Ext-Cloud (Server-PT), PC-HQ & PC-Branch (PC-PT)
- **Summary:** HQ-Branch GRE OSPF WAN + Local Internet PAT capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Branch> ping 10.1.10.50` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across GRE OSPF | PASS on repeat |
| **POS-02** | `PC-HQ> ping 198.51.100.100` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via PAT | PASS on repeat |
| **POS-03** | `R1-HQ# show ip ospf neighbor` | Neighbor 2.2.2.2 reached FULL via 10.255.0.2 on Tunnel0. | 2.2.2.2 FULL via Tunnel0 | Archived excerpt |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter bad GRE peer drops HQ<->Branch | 192.0.2.1 reports 10.1.10.50 unreachable. A probe also times out. | Set tunnel destination 192.0.2.2 | Archived excerpt |
| **NEG-02** | Starter missing ip nat outside blocks Cloud | The probe to 198.51.100.100 shows a timeout. The final packet totals are absent. | Apply ip nat outside on Gi0/1 | Archived excerpt |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; Branch->HQ ERP & HQ->Cloud PAT verified.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & PAT outages persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## POS-01 · Reading the ping results

From `PC-Branch`, run `ping 10.1.10.50` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../verification/simulator/PRJ-BRANCH-SIMULATOR-RESULTS.md) in the simulator record.

## POS-02 · Reading the ping results

From `PC-HQ`, run `ping 198.51.100.100` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../verification/simulator/PRJ-BRANCH-SIMULATOR-RESULTS.md) in the simulator record.
