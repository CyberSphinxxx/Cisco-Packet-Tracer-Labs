# Verification Guide: PTL-0075 — OSPFv2 Dynamic Routing Over GRE Tunnel

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0075: OSPFv2 Dynamic Routing Over GRE Tunnel**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-SiteA# show ip ospf neighbor` | Peer 2.2.2.2 reached FULL on Tunnel0 via 10.255.1.2. | 2.2.2.2 FULL via Tunnel0 | Archived excerpt |
| **POS-02** | `R1-SiteA# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 5 subnets, 3 masks / O       10.22.0.0 [110/1001] via 10.255.1.2, 00:04:54, Tunnel0 | O 10.22.0.0/24 via Tunnel0 | PASS |
| **POS-03** | `PC-SiteA> ping 10.22.0.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies over OSPF/GRE | PASS on repeat |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter omits Tunnel0 network 10.255.1.0 | (none) | Add network 10.255.1.0 0.0.0.3 area 0 | PASS |
| **NEG-02** | PC-SiteA -> 10.22.0.10 fails | The probe to 10.22.0.10 shows a timeout. The final packet totals are absent. | Restore OSPF neighbor over GRE | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; OSPF neighbor 2.2.2.2 FULL on Tunnel0.
- **Starter Reload:** Reopened starter.pkt; PC-SiteA -> 10.22.0.10 failed as expected.

## POS-03 · Reading the ping results

From `PC-SiteA`, run `ping 10.22.0.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0075-SIMULATOR-RESULTS.md) in the simulator record.
