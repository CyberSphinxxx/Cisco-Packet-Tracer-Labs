# Verification Guide: PTL-0074 — GRE Point-to-Point Tunnel Over WAN

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0074: GRE Point-to-Point Tunnel Over WAN**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-HQ# show interfaces Tunnel0` | Tunnel0 has 10.255.0.1/30. Verify both interface and protocol state. | Tunnel0 up/up | Archived excerpt |
| **POS-02** | `ISP-Core# show ip route` | The table includes a 198.51.100.0/24 section. Search the complete table for private routes. | Zero 192.168.x.x routes on ISP | Archived excerpt |
| **POS-03** | `PC-HQ> ping 192.168.20.10` | The excerpt shows a reply from 192.168.20.10. Check the final packet totals. | 4/4 replies across GRE tunnel | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter R1-HQ tunnel destination mismatch | tunnel destination 198.51.100.99 | Set tunnel destination 198.51.100.2 | PASS |
| **NEG-02** | PC-HQ -> 192.168.20.10 fails | The probe to 192.168.20.10 shows a timeout. The final packet totals are absent. | Correct tunnel destination and retry | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-HQ pinged 192.168.20.10 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-HQ ping timed out.

[View the original simulator record](../../../verification/simulator/PTL-0074-SIMULATOR-RESULTS.md).
