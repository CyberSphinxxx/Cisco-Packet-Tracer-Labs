# Verification Guide: PTL-0085 — Syslog Severity, Authenticated NTP, and FTP Backup

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0085: Syslog Severity, Authenticated NTP, and FTP Backup**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-Core# show ntp status` | Clock is synchronized, stratum 2, reference is 10.50.0.10 / nominal freq is 250.0000 Hz, actual freq is 249.9990 Hz, precision is 2**24 / reference time is EEA1 | Clock is synchronized via MD5 key 1 | PASS |
| **POS-02** | `R1-Core# show logging` |     Trap logging: level informational, 11 message lines logged /         Logging to 10.50.0.10  (udp port 514,  audit disabled, /              9 message lines l | Trap logging to 10.50.0.10 active | PASS |
| **POS-03** | `Ops-Srv SyslogServer IPC` | Captured entries count: 7 | >=1 live syslog entry | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter NTP missing trusted-key & server | Clock is unsynchronized, stratum 16, no reference clock / nominal freq is 250.0000 Hz, actual freq is 249.9990 Hz, precision is 2**24 / reference time is  | Restore ntp trusted-key 1 & server | PASS |
| **NEG-02** | Starter Ops-Srv Syslog buffer empty | 0 entries on Ops-Srv | Restore logging host 10.50.0.10 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; authenticated NTP remained synchronized.
- **Starter Reload:** Reopened starter.pkt; NTP remained unsynchronized.
