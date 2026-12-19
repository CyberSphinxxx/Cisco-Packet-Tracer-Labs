# Verification Guide: PTL-0064 — SNMP Monitoring and Event Observation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0064: SNMP Monitoring and Event Observation**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `NMS-Srv> ping 10.50.0.1` | The excerpt shows a reply from 10.50.0.1. Check the final packet totals. | 4/4 replies to R1-GW | Archived excerpt |
| **POS-02** | `NMS-Srv> ping 10.50.0.2` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to SW1-Access | PASS on repeat |
| **POS-03** | `R1-GW# show running-config` | snmp-server community NETMON_RO RO & RW active | SNMP communities present | PASS |
| **POS-04** | `R1-GW SnmpAgent IPC` | EN=true CNT=2 | SNMP Agent populated | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter R1-GW has no SNMP communities | snmp-server community absent | Configure NETMON_RO RO | PASS |
| **NEG-02** | Starter SW1-Access has no SNMP communities | snmp-server community absent | Configure NETMON_RO RO | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1-GW preserved snmp-server community NETMON_RO.
- **Starter Reload:** Reopened starter.pkt; R1-GW has zero SNMP communities configured.

## POS-02 · Reading the ping results

From `NMS-Srv`, run `ping 10.50.0.2` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0064-SIMULATOR-RESULTS.md) in the simulator record.
