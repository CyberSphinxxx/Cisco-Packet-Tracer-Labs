# Verification Guide: PTL-0088 — Multi-AP Wi-Fi Channel Planning and Roaming

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0088: Multi-AP Wi-Fi Channel Planning and Roaming**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Laptop-West> ping 192.168.50.100` | ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of data: /  / Reply from 192.168.50.100: bytes=32 time=20ms TTL=128 / Reply from 192.168.50.100: b | 4/4 replies across CORP-WIFI ESS | PASS |
| **POS-02** | `Laptop-East> ping 192.168.50.100` | ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of data: /  / Reply from 192.168.50.100: bytes=32 time=17ms TTL=128 / Reply from 192.168.50.100: b | 4/4 replies across CORP-WIFI ESS | PASS |
| **POS-03** | `AP-West & AP-East ESS IPC state` | {"chWest":1,"chEast":11,"ssidWest":"CORP-WIFI","ssidEast":"CORP-WIFI","ap1Up":true,"ap2Up":true,"ap1Mac":"0060.47B6.11C3","ap2Mac":"0007.EC66.9290","apMacWest": | Channels 1 & 11 active, both laptops associated | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter PSK mismatch (WrongPass99) locks out clients | ping 192.168.50.100 /  / Pinging 192.168.50.100 with 32 bytes of data: /  / Request timed out. / Request timed \| ping 192.168.50.100 /  / Pinging 192.168.50.10 | Restore RoamSecret2026 on both APs | PASS |
| **NEG-02** | Starter AP-East Channel overlaps Ch 1 | chEast=1 | Change AP-East to Channel 11 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; verified AP-West (Ch 1) and AP-East (Ch 10/11) persisted CORP-WIFI WPA2-PSK AES credentials, R1-GW persisted CORP_WIFI DHCP pool, and File-Srv -> 192.168.50.1 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; AP-East persisted Ch 1 overlap, both APs persisted WrongPass99, and Laptop-East remained unassociated.
