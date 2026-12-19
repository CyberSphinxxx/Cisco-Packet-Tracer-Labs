# Verification Guide: PTL-0084 — Static PAT (Port Forwarding) for Internal Services

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0084: Static PAT (Port Forwarding) for Internal Services**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-Edge# show ip nat translations` | TCP port 8080 maps to 172.16.10.20 port 80. Verify the separate port 80 entry. | TCP :80 and :8080 mappings active | Archived excerpt |
| **POS-02** | `Ext-Client> ping 203.0.113.2` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 WAN reachability | PASS on repeat |
| **POS-03** | `R2-ISP# show ip route` | 172.16.10.0 absent from ISP RIB | Internal DMZ isolated | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter NAT translations table empty | (empty) | Add static tcp PAT entries | PASS |
| **NEG-02** | Starter running-config lacks static tcp | static tcp absent | Configure port forwarding | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; static TCP :80 and :8080 PAT entries remained active.
- **Starter Reload:** Reopened starter.pkt; static PAT entries absent.

## POS-02 · Reading the ping results

From `Ext-Client`, run `ping 203.0.113.2` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **3/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0084-SIMULATOR-RESULTS.md) in the simulator record.
