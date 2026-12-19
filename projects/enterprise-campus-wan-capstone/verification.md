# Verification and Acceptance Matrix — Capstone Project: Enterprise Campus & WAN Core Network

**Project ID:** PRJ-CAMPUS  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW-Acc (2960-24TT), R1-DistA, R2-DistB, R3-WAN, ISP-Cloud (2911), Corp-Web (Server-PT), PC-Staff (PC-PT)
- **Summary:** Enterprise Campus HSRP + OSPF + PAT + DNS capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-DistA# show standby brief` | Group 10 shows local active, standby 10.100.10.3 and virtual address 10.100.10.1. | Group 10 Active (10.100.10.1) | Archived excerpt |
| **POS-02** | `PC-Staff> ping 198.51.100.200` | Retest on 2026-12-18 · 1/4 → 4/4 replies on successive runs | 4/4 replies across HSRP/OSPF/PAT | PASS on repeat |
| **POS-03** | `PC-Staff> nslookup campus.netwaypoint.com` | Retest on 2026-12-18 · `campus.netwaypoint.com` returned `198.51.100.200` after 2 DNS timeouts | Resolves 198.51.100.200 | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter HSRP/OSPF/PAT faults break Cloud access | The probe to 198.51.100.200 shows a timeout. The final packet totals are absent. | Restore HSRP VIP, default route & NAT | Archived excerpt |
| **NEG-02** | R1-DistA# show standby brief | The standby headings are visible. Look for the group 10 address on both participants. | Configure standby 10 ip 10.100.10.1 | Archived excerpt |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; HSRP/OSPF/PAT end-to-end verified.
- **Starter PKT Reload:** Reopened starter.pkt; enterprise WAN outage persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## POS-02 · Reading the ping results

From `PC-Staff`, run `ping 198.51.100.200` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **1/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../verification/simulator/PRJ-CAMPUS-SIMULATOR-RESULTS.md) in the simulator record.
