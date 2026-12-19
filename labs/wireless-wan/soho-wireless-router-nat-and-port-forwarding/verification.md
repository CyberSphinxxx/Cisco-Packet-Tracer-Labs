# Verification Guide: PTL-0090 — SOHO Wireless Router NAT and Port Forwarding

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0090: SOHO Wireless Router NAT and Port Forwarding**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Home-PC> ping 198.51.100.10` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies through SOHO PAT | PASS on repeat |
| **POS-02** | `Home-PC> ping 192.168.0.50` | The excerpt shows a reply from 192.168.0.50. Check the final packet totals. | 4/4 replies to Home-NAS | Archived excerpt |
| **POS-03** | `SOHO-GW WirelessRouter IPC` | {"wan":"203.0.113.2","natRules":1} | WAN 203.0.113.2 + 1 NAT rule active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter wrong WAN GW 203.0.113.99 drops egress | The probe to 198.51.100.10 shows a timeout. The final packet totals are absent. | Set WAN GW 203.0.113.1 | Archived excerpt |
| **NEG-02** | Starter port forwarding table empty | natRules=0 | Add NAS_HTTP 8080->192.168.0.50:80 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Home-PC -> 198.51.100.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; Home-PC failed as expected.

## POS-01 · Reading the ping results

From `Home-PC`, run `ping 198.51.100.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0090-SIMULATOR-RESULTS.md) in the simulator record.
