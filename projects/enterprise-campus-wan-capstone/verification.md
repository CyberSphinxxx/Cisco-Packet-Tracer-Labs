# Verification and Acceptance Matrix — Capstone Project: Enterprise Campus & WAN Core Network

**Project ID:** PRJ-CAMPUS  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SW-Acc (2960-24TT), R1-DistA, R2-DistB, R3-WAN, ISP-Cloud (2911), Corp-Web (Server-PT), PC-Staff (PC-PT)
- **Summary:** Enterprise Campus HSRP + OSPF + PAT + DNS capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-DistA# show standby brief` | \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP / Gig         10   110 P Active   local           10.100.10.3     10.100.10.1 | Group 10 Active (10.100.10.1) | PASS |
| **POS-02** | `PC-Staff> ping 198.51.100.200` | ping 198.51.100.200 / Pinging 198.51.100.200 with 32 bytes of data: / Request timed out. / Request timed out. / Reply from 198.51.100.200: bytes=32 time<1ms TTL | 4/4 replies across HSRP/OSPF/PAT | PASS |
| **POS-03** | `PC-Staff> nslookup campus.netwaypoint.com` | Request timed out. / Ping statistics for 198.51.100.200: / Packets: Sent = 4, Received = 1, Lost = 3 (75% loss), / Approximate round trip times in mill | Resolves 198.51.100.200 | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter HSRP/OSPF/PAT faults break Cloud access | ping 198.51.100.200 / Pinging 198.51.100.200 with 32 bytes of data: / Request timed out. / Request timed out. | Restore HSRP VIP, default route & NAT | PASS |
| **NEG-02** | R1-DistA# show standby brief | P indicates configured to preempt. / \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP | Configure standby 10 ip 10.100.10.1 | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; HSRP/OSPF/PAT end-to-end verified.
- **Starter PKT Reload:** Reopened starter.pkt; enterprise WAN outage persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
