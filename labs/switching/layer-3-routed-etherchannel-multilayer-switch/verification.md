# Verification Guide: PTL-0078 — Layer 3 Routed EtherChannel on Multilayer Switches

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0078: Layer 3 Routed EtherChannel on Multilayer Switches**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `SW1-MLS# show etherchannel summary` |         1 /  / Group  Port-channel  Protocol    Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(RU)      | Po1(RU) LACP Fa0/1(P) Fa0/2(P) | PASS |
| **POS-02** | `SW1-MLS# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / O       10.20.20.0 [110/2] via 10.0.12.2, 00:05:30, Port-channel1 | O 10.20.20.0/24 via Port-channel1 | PASS |
| **POS-03** | `PC1> ping 10.20.20.10` | ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.20.20.10: bytes=32 time<1ms TTL=126 / Reply from 10.20. | 4/4 replies across L3 Po1 | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW1-MLS Po1 down & L2 member mismatch |         1 /  / Group  Port-channel  Protocol    Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(RD)      | Apply no switchport + active LACP | PASS |
| **NEG-02** | PC1 -> 10.20.20.10 unreachable | ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Reply from 10.10.10.1: Destination host unreachable. / Reply from 10.10.10.1: Destination  | Rebuild L3 Po1 and OSPF adjacency | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; L3 Po1(RU) converged and PC1 -> 10.20.20.10 passed.
- **Starter Reload:** Reopened starter.pkt; Po1 stayed down and PC1 failed.
