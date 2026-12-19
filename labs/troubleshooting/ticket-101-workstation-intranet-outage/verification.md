# Verification Guide: PTL-0094 — Troubleshooting Ticket 101: Workstation Intranet Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0094: Troubleshooting Ticket 101: Workstation Intranet Outage**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-User> ping 172.16.50.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to Web-Intranet | PASS on repeat |
| **POS-02** | `PC-User> nslookup intranet.netwaypoint.local` | Retest on 2026-12-18 · `intranet.netwaypoint.local` returned `172.16.50.10` after 1 DNS timeout | Resolves to 172.16.50.10 | PASS |
| **POS-03** | `R1-Edge# show ip ospf neighbor` | Peer 2.2.2.2 is FULL/DR at 10.0.12.2. | OSPF neighbor 2.2.2.2 FULL | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter Ticket 101 outage drops Intranet ping | The probe to 172.16.50.10 shows a timeout. The final packet totals are absent. | Fix SW1 VLAN 10 & R2 ACL | Archived excerpt |
| **NEG-02** | SW1# show interfaces Fa0/1 switchport | Access Mode VLAN: 99 | Set switchport access vlan 10 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-User reached 172.16.50.10 cleanly.
- **Starter Reload:** Reopened starter.pkt; Ticket 101 outage persisted.

## POS-01 · Reading the ping results

From `PC-User`, run `ping 172.16.50.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0094-SIMULATOR-RESULTS.md) in the simulator record.
