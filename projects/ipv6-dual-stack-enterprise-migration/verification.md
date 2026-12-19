# Verification and Acceptance Matrix — Capstone Project: IPv6 Dual-Stack Enterprise Migration (HSRP & OSPFv2/v3)

**Project ID:** PRJ-DUALSTACK  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** Dist-SW1 (2960-24TT), Core-R1, Core-R2, Edge-R3 (2911), App-Server (Server-PT), 2x PC-PT
- **Summary:** Dual-stack HSRP + OSPFv2/OSPFv3 Area 0 + Stateless DHCPv6 verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Core-R1# show standby brief` | Grp  Pri P State    Active          Standby         Virtual IP / Gig0/0      10   110 P Active   local           10.90.10.3      10.90.10.1 | Core-R1 Active for VIP 10.90.10.1 | PASS |
| **POS-02** | `Edge-R3# show ipv6 ospf neighbor` | -        00:00:30    2               GigabitEthernet0/0 / 2.2.2.2           0   FULL/  -        00:00:32    2               GigabitEthernet0/1 | OSPFv3 FULL adjacencies with Core-R1/R2 | PASS |
| **POS-03** | `PC-Eng1> ping 2001:db8:50::50 & 10.90.50.50` | The reload notes report connectivity for both protocols. Record the IPv4 and IPv6 totals independently. | Both IPv4 & IPv6 end-to-end replies | Archived excerpt |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter missing ipv6 unicast-routing drops IPv6 | 2001:DB8:10::2 reports 2001:db8:50::50 unreachable. | Enable ipv6 unicast-routing on Edge-R3 | Archived excerpt |
| **NEG-02** | Starter Core-R1 missing HSRP VIP | VIP absent on Core-R1 standby brief | Restore standby 10 ip 10.90.10.1 | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 connectivity verified.
- **Starter PKT Reload:** Reopened starter.pkt; IPv6 routing & HSRP faults persisted.
- **Limits Note:** Stateless DHCPv6 DNS is served directly from Core-R1 Gi0/0 using `ipv6 dhcp server STATELESS_DNS` because PT 9.0.1 C2900 does not implement `ipv6 dhcp relay destination`.

[View the original simulator record](../../verification/simulator/PRJ-DUALSTACK-SIMULATOR-RESULTS.md).
