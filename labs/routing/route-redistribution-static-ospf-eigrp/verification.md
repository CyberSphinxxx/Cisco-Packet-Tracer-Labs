# Verification Guide: PTL-0073 — Route Redistribution Between Static, OSPF, and EIGRP

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0073: Route Redistribution Between Static, OSPF, and EIGRP**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-OSPF# show ip route ospf` | The excerpt shows an O E2 entry via 10.0.12.2. Match each redistributed LAN individually. | O E2 192.168.30.0/24 & 172.31.1.0/24 present | Archived excerpt |
| **POS-02** | `R3-EIGRP# show ip route eigrp` | An external EIGRP entry for 10.10.1.0/24 is visible. Check the second prefix separately. | D EX 10.10.1.0/24 & 172.31.1.0/24 present | Archived excerpt |
| **POS-03** | `PC-OSPF> ping 192.168.30.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across ASBR | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter R3-EIGRP missing OSPF/static routes | An external route to 10.0.12.0/30 exists via 10.0.23.1. Check the source LAN and static prefix separately. | Restore redistribute ospf 1 & static metrics | Archived excerpt |
| **NEG-02** | PC-OSPF -> 192.168.30.10 fails return path | The probe to 192.168.30.10 shows a timeout. The final packet totals are absent. | Restore bidirectional redistribution on R2-ASBR | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-OSPF reached 192.168.30.10 4/4.
- **Starter Reload:** Reopened starter.pkt; asymmetric failure persisted.

## POS-03 · Reading the ping results

From `PC-OSPF`, run `ping 192.168.30.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0073-SIMULATOR-RESULTS.md) in the simulator record.
