# Verification Guide: PTL-0087 — Zone-Based Policy Firewall (ZBF) Fundamentals

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0087: Zone-Based Policy Firewall (ZBF) Fundamentals**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Inside> ping 198.51.100.10` | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.10: bytes=32 time<1ms  | 4/4 replies inspected statefully | PASS |
| **POS-02** | `Ext-Srv> ping 10.1.0.10` | ping 10.1.0.10 /  / Pinging 10.1.0.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | 100% dropped (no OUTSIDE->INSIDE zone-pair) | PASS |
| **POS-03** | `R1-ZBF# show zone-pair security` | Zone-pair name ZP-IN-OUT /     Source-Zone INSIDE  Destination-Zone OUTSIDE  /     service-policy PM-IN-OUT | ZP-IN-OUT -> PM-IN-OUT bound and active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter zone-pair unbound drops PC-Inside | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Attach service-policy PM-IN-OUT | PASS |
| **NEG-02** | R1-ZBF# show zone-pair security | Zone-pair name ZP-IN-OUT /     Source-Zone INSIDE  Destination-Zone OUTSIDE  /     service-policy not configured | Bind PM-IN-OUT to ZP-IN-OUT | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; stateful ZBF allowed Inside->Ext cleanly.
- **Starter Reload:** Reopened starter.pkt; Inside->Ext dropped as expected.
