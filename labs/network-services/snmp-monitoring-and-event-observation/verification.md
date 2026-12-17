# Verification Guide: PTL-0064 — SNMP Monitoring and Event Observation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0064: SNMP Monitoring and Event Observation**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `NMS-Srv> ping 10.50.0.1` | ping 10.50.0.1 /  / Pinging 10.50.0.1 with 32 bytes of data: /  / Reply from 10.50.0.1: bytes=32 time<1ms TTL=255 / Reply from 10.50.0.1: bytes=32 time=17ms TTL | 4/4 replies to R1-GW | PASS |
| **POS-02** | `NMS-Srv> ping 10.50.0.2` | ping 10.50.0.2 /  / Pinging 10.50.0.2 with 32 bytes of data: /  / Request timed out. / Reply from 10.50.0.2: bytes=32 time<1ms TTL=255 / Reply from 10.50.0.2: b | 4/4 replies to SW1-Access | PASS |
| **POS-03** | `R1-GW# show running-config` | snmp-server community NETMON_RO RO & RW active | SNMP communities present | PASS |
| **POS-04** | `R1-GW SnmpAgent IPC` | EN=true CNT=2 | SNMP Agent populated | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter R1-GW has no SNMP communities | snmp-server community absent | Configure NETMON_RO RO | PASS |
| **NEG-02** | Starter SW1-Access has no SNMP communities | snmp-server community absent | Configure NETMON_RO RO | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; R1-GW preserved snmp-server community NETMON_RO.
- **Starter Reload:** Reopened starter.pkt; R1-GW has zero SNMP communities configured.
