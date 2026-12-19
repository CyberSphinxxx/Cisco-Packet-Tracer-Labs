# Verification Guide: PTL-0088 — Multi-AP Wi-Fi Channel Planning and Roaming

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0088: Multi-AP Wi-Fi Channel Planning and Roaming**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Laptop-West> ping 192.168.50.100` | The excerpt shows a reply from 192.168.50.100. Check the final packet totals. | 4/4 replies across CORP-WIFI ESS | Archived excerpt |
| **POS-02** | `Laptop-East> ping 192.168.50.100` | The excerpt shows a reply from 192.168.50.100. Check the final packet totals. | 4/4 replies across CORP-WIFI ESS | Archived excerpt |
| **POS-03** | `AP-West & AP-East ESS IPC state` | Both radios report CORP-WIFI on channels 1 and 11. Check each client association separately. | Channels 1 & 11 active, both laptops associated | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter PSK mismatch (WrongPass99) locks out clients | The probe to 192.168.50.100 shows a timeout. The final packet totals are absent. | Restore RoamSecret2026 on both APs | Archived excerpt |
| **NEG-02** | Starter AP-East Channel overlaps Ch 1 | chEast=1 | Change AP-East to Channel 11 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; verified AP-West (Ch 1) and AP-East (Ch 10/11) persisted CORP-WIFI WPA2-PSK AES credentials, R1-GW persisted CORP_WIFI DHCP pool, and File-Srv -> 192.168.50.1 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; AP-East persisted Ch 1 overlap, both APs persisted WrongPass99, and Laptop-East remained unassociated.

[View the original simulator record](../../../verification/simulator/PTL-0088-SIMULATOR-RESULTS.md).
