# Verification Guide: PTL-0093 — IPv6 NDP, Link-Local, and RA Troubleshooting

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0093: IPv6 NDP, Link-Local, and RA Troubleshooting**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Left> ping 2001:DB8:B::10` | The excerpt shows a reply from 2001:DB8:B::10. Check the final packet totals. | 4/4 IPv6 replies across FE80 next hops | Archived excerpt |
| **POS-02** | `R1-Left# show ipv6 neighbors` | The neighbor entry for 2001:DB8:A::10 shows REACH on Gig0/0. | NDP Neighbor cache populated | Archived excerpt |
| **POS-03** | `R1-Left# show ipv6 interface Gi0/0` | Gi0/0 is up with IPv6 enabled and link-local address FE80::1. | FE80::1 & 2001:DB8:A::1 UP/UP | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter IPv6 faults drop PC-Left ping | 2001:DB8:A::1 reports 2001:DB8:B::10 unreachable. | Restore unicast-routing & route | Archived excerpt |
| **NEG-02** | R2-Right lacks ipv6 unicast-routing | ipv6 unicast-routing absent | Enable ipv6 unicast-routing | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-Left -> 2001:DB8:B::10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-Left failed as expected.

[View the original simulator record](../../../verification/simulator/PTL-0093-SIMULATOR-RESULTS.md).
