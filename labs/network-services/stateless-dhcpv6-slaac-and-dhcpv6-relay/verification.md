# Verification Guide: PTL-0091 — Stateless DHCPv6, SLAAC, and DHCPv6 Relay

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0091: Stateless DHCPv6, SLAAC, and DHCPv6 Relay**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC1 SLAAC IPv6 check` | The DNS suffix is netwaypoint.lab. Read the global address separately from the link-local address. | 2001:DB8:1::/64 EUI-64 assigned | Archived excerpt |
| **POS-02** | `PC1> ping 2001:DB8:20::53` | The excerpt shows a reply from 2001:DB8:20::53. Check the final packet totals. | 4/4 IPv6 replies across R1/R2 | Archived excerpt |
| **POS-03** | `R1-Edge# show running-config` | ipv6 nd other-config-flag + ipv6 dhcp server STATELESS_DNS | Stateless flags active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter RA suppress blocks PC1 IPv6 | FE80::1 reports 2001:DB8:20::53 unreachable. | Remove ipv6 nd ra suppress | Archived excerpt |
| **NEG-02** | Starter R1-Edge running-config | ipv6 nd ra suppress present | Enable O-flag and Stateless DHCPv6 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC1 -> 2001:DB8:20::53 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC1 IPv6 failed as expected.

[View the original simulator record](../../../verification/simulator/PTL-0091-SIMULATOR-RESULTS.md).
