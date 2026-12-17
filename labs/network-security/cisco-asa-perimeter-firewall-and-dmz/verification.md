# Verification Guide: PTL-0086 — Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0086: Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `FW1# show nat` | Auto NAT Policies (Section 2) / 1 (dmz) to (outside) source static DMZ_WEB 203.0.113.10 /     translate_hits = 0, untranslate_hits = 0 / 2 (inside) to (outside) | INSIDE_NET PAT & DMZ_WEB NAT active | PASS |
| **POS-02** | `PC-Inside> ping 198.51.100.10` | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Reply from 198.51.100.10: bytes=32 time<1ms TTL=126 / Reply from 198.51.100.10: bytes= | 4/4 replies via dynamic PAT | PASS |
| **POS-03** | `PC-Ext> ping 203.0.113.10` | ping 203.0.113.10 /  / Pinging 203.0.113.10 with 32 bytes of data: /  / Reply from 203.0.113.10: bytes=32 time=1ms TTL=126 / Reply from 203.0.113.10: bytes=32 t | 4/4 replies to DMZ static NAT | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter missing outside access-group blocks DMZ | ping 203.0.113.10 /  / Pinging 203.0.113.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Bind access-group OUT_TO_DMZ | PASS |
| **NEG-02** | Starter missing inside dynamic PAT | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable INSIDE_NET dynamic PAT | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; ASA 3-zone policy & PAT verified.
- **Starter Reload:** Reopened starter.pkt; external DMZ access blocked.
