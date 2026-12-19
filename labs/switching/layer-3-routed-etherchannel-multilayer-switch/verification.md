# Verification Guide: PTL-0078 — Layer 3 Routed EtherChannel on Multilayer Switches

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0078: Layer 3 Routed EtherChannel on Multilayer Switches**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `SW1-MLS# show etherchannel summary` | Po1 shows RU. Inspect each member for the bundled flag. | Po1(RU) LACP Fa0/1(P) Fa0/2(P) | Archived excerpt |
| **POS-02** | `SW1-MLS# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / O       10.20.20.0 [110/2] via 10.0.12.2, 00:05:30, Port-channel1 | O 10.20.20.0/24 via Port-channel1 | PASS |
| **POS-03** | `PC1> ping 10.20.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across L3 Po1 | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW1-MLS Po1 down & L2 member mismatch | Po1 is marked RD, indicating a routed channel that is down. Inspect both member flags. | Apply no switchport + active LACP | Archived excerpt |
| **NEG-02** | PC1 -> 10.20.20.10 unreachable | 10.10.10.1 reports 10.20.20.10 unreachable. | Rebuild L3 Po1 and OSPF adjacency | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; L3 Po1(RU) converged and PC1 -> 10.20.20.10 passed.
- **Starter Reload:** Reopened starter.pkt; Po1 stayed down and PC1 failed.

## POS-03 · Reading the ping results

From `PC1`, run `ping 10.20.20.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0078-SIMULATOR-RESULTS.md) in the simulator record.
