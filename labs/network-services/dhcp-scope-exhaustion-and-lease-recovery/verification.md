# Verification Guide: PTL-0059 — DHCP Scope Exhaustion and Lease Recovery

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0059: DHCP Scope Exhaustion and Lease Recovery**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-1..PC-3> ipconfig /renew` | One visible renewal is 192.168.50.13/24. Record the other two leases separately. | All 3 PCs receive 192.168.50.x/24 | Archived excerpt |
| **POS-02** | `R1-DHCP# show ip dhcp binding` | The first visible binding is 192.168.50.11 to 00D0.976B.1D19. Count unique clients. | 3 leased IPv4 bindings active | Archived excerpt |
| **POS-03** | `PC-3> ping 192.168.50.1` | The excerpt shows a reply from 192.168.50.1. Check the final packet totals. | 4/4 replies, 0% loss | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Pool exhausted by 192.168.50.1-254 exclusion | ipconfig /renew | Restrict exclusion to .1-.10 | PASS |
| **NEG-02** | Zero active DHCP bindings present | Only the binding headings are visible. Count active leases in the full table. | Renew PCs after fixing exclusion | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-3 retained lease and pinged 192.168.50.1 cleanly.
- **Starter Reload:** Reopened starter.pkt; PC-3 holds no 192.168.50.x lease.

[View the original simulator record](../../../verification/simulator/PTL-0059-SIMULATOR-RESULTS.md).
