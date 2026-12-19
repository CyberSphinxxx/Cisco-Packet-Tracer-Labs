# Verification Guide: PTL-0069 — OSPFv2 Multi-Area Summarization and Authentication

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0069: OSPFv2 Multi-Area Summarization and Authentication**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R3-Area0# show ip ospf neighbor` | Peer 2.2.2.2 is FULL/BDR at 10.0.23.1. | FULL neighbor 2.2.2.2 | Archived excerpt |
| **POS-02** | `R3-Area0# show ip route` | The reload record identifies 10.1.0.0. Search the entire table for more specific routes. | Single O IA 10.1.0.0 entry (.64/.128/.192 suppressed) | Archived excerpt |
| **POS-03** | `PC-Core> ping 10.1.0.1` | The excerpt shows a reply from 10.1.0.1. Check the final packet totals. | 4/4 replies across summarized ABR | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter MD5 key mismatch drops adjacency |  | Set key 1 md5 OspfKey123 on R3-Area0 | PASS |
| **NEG-02** | PC-Core -> 10.1.0.1 unreachable | 172.16.3.1 reports 10.1.0.1 unreachable. | Restore MD5 key and ABR area 1 range | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Area 0 MD5 neighbor 2.2.2.2 FULL, O IA 10.1.0.0 present with .64/.128/.192 suppressed, and PC-Core -> 10.1.0.1 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; Area 0 adjacency remained down.

[View the original simulator record](../../../verification/simulator/PTL-0069-SIMULATOR-RESULTS.md).
