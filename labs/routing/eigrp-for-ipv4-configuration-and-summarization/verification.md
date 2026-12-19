# Verification Guide: PTL-0070 — EIGRP for IPv4 Configuration and Summarization

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0070: EIGRP for IPv4 Configuration and Summarization**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R2-Dist# show ip eigrp neighbors` | The output identifies process 100. Compare both neighbor addresses and uptimes. | Neighbors 10.1.12.1 & 10.1.23.2 active | Archived excerpt |
| **POS-02** | `R3-Branch# show ip route eigrp` | The reload record confirms the D route for 172.16.0.0/22. | D 172.16.0.0/22 summary present | Archived excerpt |
| **POS-03** | `PC-Branch> ping 172.16.1.1` | The excerpt shows a reply from 172.16.1.1. Check the final packet totals. | 4/4 replies to HQ Loopback1 | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter AS mismatch (200 vs 100) prevents adjacency | The process 100 neighbor heading is present. Compare the actual peer rows on both devices. | Reconfigure R3-Branch as EIGRP 100 | Archived excerpt |
| **NEG-02** | PC-Branch -> 172.16.1.1 unreachable | 192.168.30.1 reports 172.16.1.1 unreachable. | Verify AS 100 and summary address | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R3-Branch retained D 172.16.0.0/22 summary route.
- **Starter Reload:** Reopened starter.pkt; R3-Branch excluded from EIGRP 100 neighbors.

[View the original simulator record](../../../verification/simulator/PTL-0070-SIMULATOR-RESULTS.md).
