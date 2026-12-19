# Verification Guide: PTL-0085 — Syslog Severity, Authenticated NTP, and FTP Backup

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0085: Syslog Severity, Authenticated NTP, and FTP Backup**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-Core# show ntp status` | The clock reports stratum 2 and synchronization to 10.50.0.10. Check the configured key separately. | Clock is synchronized via MD5 key 1 | Archived excerpt |
| **POS-02** | `R1-Core# show logging` | Informational traps are directed to 10.50.0.10 on UDP 514. | Trap logging to 10.50.0.10 active | Archived excerpt |
| **POS-03** | `Ops-Srv SyslogServer IPC` | Captured entries count: 7 | >=1 live syslog entry | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter NTP missing trusted-key & server | The clock is unsynchronized at stratum 16. Verify the configured source and trust settings. | Restore ntp trusted-key 1 & server | Archived excerpt |
| **NEG-02** | Starter Ops-Srv Syslog buffer empty | 0 entries on Ops-Srv | Restore logging host 10.50.0.10 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; authenticated NTP remained synchronized.
- **Starter Reload:** Reopened starter.pkt; NTP remained unsynchronized.

[View the original simulator record](../../../verification/simulator/PTL-0085-SIMULATOR-RESULTS.md).
