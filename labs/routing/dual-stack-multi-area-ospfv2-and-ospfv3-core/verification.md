# Verification Guide: PTL-0092 — Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0092: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R3-Area0# show ip route ospf` | The table shows an O IA entry for 10.10.1.0. Check the installed prefix length. | O IA 10.10.1.0 learned from Area 1 | Archived excerpt |
| **POS-02** | `R3-Area0# show ipv6 route` | The excerpt contains the route legend. Locate the remote IPv6 prefix below it and verify its next hop. | OI 2001:DB8:1::/64 learned from Area 1 | Archived excerpt |
| **POS-03** | `PC-A dual-stack pings -> PC-B` | IPv4: OK \| IPv6: ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2 | 4/4 on both IPv4 & IPv6 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter Area 1/0 mismatch drops IPv4 | 10.10.1.1 reports 10.10.3.10 unreachable. A probe also times out. | Assign Gi0/1 to Area 0 | Archived excerpt |
| **NEG-02** | Starter Area 1/0 mismatch drops IPv6 | 2001:DB8:1::1 reports 2001:DB8:3::10 unreachable. A probe also times out. | Assign ipv6 ospf 1 area 0 | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 pings passed 4/4.
- **Starter Reload:** Reopened starter.pkt; dual-stack pings failed as expected.

[View the original simulator record](../../../verification/simulator/PTL-0092-SIMULATOR-RESULTS.md).
