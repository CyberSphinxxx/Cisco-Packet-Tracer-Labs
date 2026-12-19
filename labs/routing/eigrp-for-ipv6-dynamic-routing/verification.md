# Verification Guide: PTL-0071 — EIGRP for IPv6 Dynamic Routing

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0071: EIGRP for IPv6 Dynamic Routing**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R2# show ipv6 eigrp neighbors` | Process 100 is visible. Match each link-local peer to its interface. | FE80::1 & FE80::3 neighbors active | Archived excerpt |
| **POS-02** | `R1# show ipv6 route` | The local link 2001:DB8:12::/64 is connected. Look for a D entry for the remote subnet. | 2001:DB8:3::/64 installed | Archived excerpt |
| **POS-03** | `PC1> ping 2001:DB8:3::10` | The excerpt shows a reply from 2001:DB8:3::10. Check the final packet totals. | 4/4 IPv6 echo replies | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter R2 EIGRPv6 left shutdown | IPv6-EIGRP neighbors for process 100 / % EIGRP 100 is in SHUTDOWN | Execute no shutdown under ipv6 router eigrp 100 | PASS |
| **NEG-02** | PC1 -> PC2 IPv6 unreachable | 2001:DB8:1::1 reports 2001:DB8:3::10 unreachable. | Confirm neighbor adjacencies and retry | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC1 pinged 2001:DB8:3::10 cleanly.
- **Starter Reload:** Reopened starter.pkt; PC1 -> PC2 timed out as expected.

[View the original simulator record](../../../verification/simulator/PTL-0071-SIMULATOR-RESULTS.md).
