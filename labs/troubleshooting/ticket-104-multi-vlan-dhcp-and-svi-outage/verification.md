# Verification Guide: PTL-0097 — Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0097: Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-V10 DHCP lease check` | Assigned IP: 10.10.10.11 | 10.10.10.11+ via relay | PASS |
| **POS-02** | `PC-V20 DHCP lease check` | Assigned IP: 10.20.20.11 | 10.20.20.11+ via relay | PASS |
| **POS-03** | `PC-V10> ping 10.20.20.11` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 inter-VLAN replies | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter PC-V10 APIPA failure | Got 169.254.162.1 | Enable ip routing & Vlan10 | PASS |
| **NEG-02** | Starter PC-V20 wrong helper 10.99.0.99 | Got 169.254.129.0 | Set ip helper-address 10.99.0.2 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; multi-VLAN DHCP & ping verified.
- **Starter Reload:** Reopened starter.pkt; APIPA fallback persisted.

## POS-03 · Reading the ping results

From `PC-V10`, run `ping 10.20.20.11` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0097-SIMULATOR-RESULTS.md) in the simulator record.
