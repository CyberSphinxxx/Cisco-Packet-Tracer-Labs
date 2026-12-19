# Verification Guide: PTL-0076 — Site-to-Site IPsec VPN with IKEv1

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0076: Site-to-Site IPsec VPN with IKEv1**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-HQ> ping 192.168.200.10` | Retest on 2026-12-18 · 0/4 → 2/4 → 4/4 replies on successive runs | 4/4 encrypted VPN echo replies | PASS on repeat |
| **POS-02** | `R1-Edge# show crypto isakmp sa` | The security association shows QM_IDLE and connection ID 1001. | QM_IDLE IKEv1 SA active | Archived excerpt |
| **POS-03** | `R1-Edge# show crypto ipsec sa` | The selector excerpt ends before the packet counts. Compare both counters before and after sending traffic. | ESP encaps/decaps counters incrementing | Archived excerpt |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter PSK mismatch & unbound crypto map | The probe to 192.168.200.10 shows a timeout. The final packet totals are absent. | Restore VPNSharedKey1 & bind CMAP-VPN | Archived excerpt |
| **NEG-02** | R1-Edge# show crypto isakmp sa | The ISAKMP table shows headings without an IPv4 peer entry. | Verify QM_IDLE peer active | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; IKEv1 tunnel re-negotiated on traffic and passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-HQ -> PC-Remote blocked as expected.

## POS-01 · Reading the ping results

From `PC-HQ`, run `ping 192.168.200.10` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **0/4 → 2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../../verification/simulator/PTL-0076-SIMULATOR-RESULTS.md) in the simulator record.
