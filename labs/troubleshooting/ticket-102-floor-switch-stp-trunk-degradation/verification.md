# Verification Guide: PTL-0095 — Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0095: Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Floor1> ping 10.20.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across repaired trunk & SVI | PASS on repeat |
| **POS-02** | `SW-Dist# show spanning-tree vlan 10` | Root priority 24586 and address 000B.BE73.23EE are visible. Compare with the local bridge ID. | SW-Dist is root bridge | Archived excerpt |
| **POS-03** | `SW-Floor1# show interfaces trunk` | The excerpt lists VLANs 10 and 20. Verify that both are forwarding and unpruned. | VLANs 10,20 permitted on trunk | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter allowed-VLAN 20 only & native mismatch | The probe to 10.20.20.10 shows a timeout. The final packet totals are absent. | Restore allowed vlan 10,20 & native 1 | Archived excerpt |
| **NEG-02** | SW-Dist loses VLAN 10 root to SW-Floor1 | The VLAN 10 root address ends in CC20 with cost 19. Compare it with the floor and distribution bridge IDs. | Remove priority 4096 on SW-Floor1 | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; inter-floor ping passed 4/4.
- **Starter Reload:** Reopened starter.pkt; Ticket 102 outage persisted.

## POS-01 · Reading the ping results

From `PC-Floor1`, run `ping 10.20.20.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0095-SIMULATOR-RESULTS.md) in the simulator record.
