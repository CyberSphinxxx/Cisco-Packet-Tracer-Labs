# Verification Guide: PTL-0056 — ICMP, Extended Ping, Traceroute and TTL Fault Investigation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0056: ICMP, Extended Ping, Traceroute and TTL Fault Investigation**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Src> ping 192.168.30.10` | The excerpt shows a reply from 192.168.30.10. Check the final packet totals. | 4/4 replies, 0% loss | Archived excerpt |
| **POS-02** | `PC-Src> tracert 192.168.30.10` | The first hop is 192.168.10.1. Compare each later hop with the routing diagram. | All 4 hops (192.168.10.1, 10.1.12.2, 10.1.23.2, 192.168.30.10) | Archived excerpt |
| **POS-03** | `R1# ping 192.168.30.10` | R1 received five replies to five probes (100%). | 100 percent (5/5) success | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | R3 missing return route to 192.168.10.0/24 | The probe to 192.168.30.10 shows a timeout. The final packet totals are absent. | Add ip route 192.168.10.0 255.255.255.0 10.1.23.1 on R3 | Archived excerpt |
| **NEG-02** | Check where tracert stops before repair | The captured command is ping, with a timeout. Run tracert separately to locate the last visible hop. | Restore symmetric return route on R3 | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt from clean canvas; PC-Src -> 192.168.30.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt from clean canvas; PC-Src -> 192.168.30.10 timed out as expected.

[View the original simulator record](../../../verification/simulator/PTL-0056-SIMULATOR-RESULTS.md).
