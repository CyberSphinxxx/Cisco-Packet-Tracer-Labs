# Verification Guide: PTL-0066 — Wireless LAN Controller and Managed AP

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0066: Wireless LAN Controller and Managed AP**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Admin-PC> ping 192.168.100.5` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | WLC1 reachable (0% loss) | PASS on repeat |
| **POS-02** | `R1-Core# show ip dhcp binding` | The visible binding maps 192.168.100.21 to 0030.F206.CC01. | LAP-Floor1 leased 192.168.100.21 | Archived excerpt |
| **POS-03** | `Admin-PC> ping LAP-Floor1` | The excerpt shows a reply from 192.168.100.21. Check the final packet totals. | LAP-Floor1 reachable | Archived excerpt |
| **POS-04** | `R1-Core# show ip dhcp pool` | The pool lists 254 total addresses. Compare leased and excluded addresses before estimating capacity. | CAPWAP_MGMT pool active | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW-PoE Fa0/1 shutdown blocks WLC1 | The probe to 192.168.100.5 shows a timeout. The final packet totals are absent. | Run no shutdown on SW-PoE Fa0/1 | Archived excerpt |
| **NEG-02** | Starter CAPWAP_MGMT omits Option 43 | option 43 absent in running-config | Configure option 43 ip 192.168.100.5 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Admin-PC pinged WLC1 192.168.100.5 cleanly.
- **Starter Reload:** Reopened starter.pkt; WLC1 remained unreachable as expected.

## POS-01 · Reading the ping results

From `Admin-PC`, run `ping 192.168.100.5` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0066-SIMULATOR-RESULTS.md) in the simulator record.
