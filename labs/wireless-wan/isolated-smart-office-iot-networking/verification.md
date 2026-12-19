# Verification Guide: PTL-0067 — Isolated Smart Office IoT Networking

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0067: Isolated Smart Office IoT Networking**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Corp-PC> ping 192.168.10.50` | The excerpt shows a reply from 192.168.10.50. Check the final packet totals. | Corp-DB reachable (0% loss) | Archived excerpt |
| **POS-02** | `IoT-Ctrl> ping 192.168.30.21` | The excerpt shows a reply from 192.168.30.21. Check the final packet totals. | IoT-LED reachable inside VLAN 30 | Archived excerpt |
| **POS-03** | `IoT-Ctrl> ping 192.168.30.22` | The excerpt shows a reply from 192.168.30.22. Check the final packet totals. | IoT-Mobile reachable via AP-IoT inside VLAN 30 | Archived excerpt |
| **POS-04** | `IoT-Ctrl> ping 192.168.10.50` | A gateway returned an unreachable message. Check the policy counters before attributing the block to a rule. | 100% loss (blocked by IOT_ISOLATION) | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter policy missing allows IoT -> Corp-DB | A timeout precedes a reply from 192.168.10.50. Check the final totals. | Bind ip access-group IOT_ISOLATION in | Archived excerpt |
| **NEG-02** | Starter Fa0/13 in VLAN 10 isolates AP-IoT | The probe to 192.168.30.22 shows a timeout. The final packet totals are absent. | Move Fa0/13 to switchport access vlan 30 | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; IoT-LED reachable and IoT->Corp blocked.
- **Starter Reload:** Reopened starter.pkt; IoT->Corp leak confirmed.

[View the original simulator record](../../../verification/simulator/PTL-0067-SIMULATOR-RESULTS.md).
