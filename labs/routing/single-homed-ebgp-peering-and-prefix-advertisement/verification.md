# Verification Guide: PTL-0077 — Single-Homed eBGP Peering and Prefix Advertisement

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0077: Single-Homed eBGP Peering and Prefix Advertisement**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-Cust# show ip bgp summary` | Router ID 1.1.1.1 and AS 65001 are visible. Check the neighbor row for received prefixes. | Neighbor 203.0.113.13 Established | Archived excerpt |
| **POS-02** | `R1-Cust# show ip route bgp` | B    8.8.8.8 [20/0] via 203.0.113.13, 00:00:00 / B    172.16.200.0 [20/0] via 203.0.113.13, 00:00:00 | B 172.16.200.0/24 & 8.8.8.8/32 learned | PASS |
| **POS-03** | `PC-Cust> ping 172.16.200.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies via eBGP | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter remote-as mismatch drops eBGP | (none) | Set remote-as 65100 | PASS |
| **NEG-02** | PC-Cust -> 172.16.200.10 unreachable | 198.51.10.1 reports 172.16.200.10 unreachable. | Fix eBGP peer AS | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; eBGP converged and PC-Cust -> 172.16.200.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-Cust -> 172.16.200.10 failed as expected.

## POS-03 · Reading the ping results

From `PC-Cust`, run `ping 172.16.200.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0077-SIMULATOR-RESULTS.md) in the simulator record.
