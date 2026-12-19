# Verification Guide: PTL-0063 — Network Device AAA Authentication with RADIUS

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0063: Network Device AAA Authentication with RADIUS**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Admin-PC> ping 192.168.10.50` | The excerpt shows a reply from 192.168.10.50. Check the final packet totals. | 4/4 replies to RADIUS-Srv | Archived excerpt |
| **POS-02** | `R1-Edge# show running-config` | aaa new-model / VTY_RADIUS group radius local present | AAA + RADIUS config active | PASS |
| **POS-03** | `R1-Edge# show ip ssh` | SSH Enabled - version 1.99 / Authentication timeout: 120 secs; Authentication retries: 3 | SSH Enabled (v2) | PASS |
| **POS-04** | `RADIUS-Srv AcsServerProcess IPC` | EN=true U=netadmin:netadmin,RadiusPass123,Network Operator C=192.168.10.1::R:R1-Edge,1,192.168.10.1,RadSecret123 | RADIUS client & netadmin active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter R1 lacks aaa new-model | aaa new-model absent in running-config | Enable aaa new-model and method list | PASS |
| **NEG-02** | Starter RADIUS daemon stopped | AcsServerProcess.isEnabled()=false | Enable AAA service on RADIUS-Srv | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1-Edge retained aaa new-model and VTY_RADIUS configuration.
- **Starter Reload:** Reopened starter.pkt; RADIUS daemon disabled and aaa new-model absent.

[View the original simulator record](../../../verification/simulator/PTL-0063-SIMULATOR-RESULTS.md).
