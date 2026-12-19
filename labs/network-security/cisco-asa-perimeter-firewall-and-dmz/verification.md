# Verification Guide: PTL-0086 — Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0086: Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `FW1# show nat` | DMZ_WEB maps to 203.0.113.10. The excerpt stops at the beginning of the inside rule. | INSIDE_NET PAT & DMZ_WEB NAT active | Archived excerpt |
| **POS-02** | `PC-Inside> ping 198.51.100.10` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via dynamic PAT | PASS on repeat |
| **POS-03** | `PC-Ext> ping 203.0.113.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to DMZ static NAT | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter missing outside access-group blocks DMZ | The probe to 203.0.113.10 shows a timeout. The final packet totals are absent. | Bind access-group OUT_TO_DMZ | Archived excerpt |
| **NEG-02** | Starter missing inside dynamic PAT | The probe to 198.51.100.10 shows a timeout. The final packet totals are absent. | Enable INSIDE_NET dynamic PAT | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; ASA 3-zone policy & PAT verified.
- **Starter Reload:** Reopened starter.pkt; external DMZ access blocked.

## POS-02 · Reading the ping results

From `PC-Inside`, run `ping 198.51.100.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0086-SIMULATOR-RESULTS.md) in the simulator record.

## POS-03 · Reading the ping results

From `PC-Ext`, run `ping 203.0.113.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0086-SIMULATOR-RESULTS.md) in the simulator record.
