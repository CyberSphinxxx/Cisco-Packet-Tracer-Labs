# Verification Guide: PTL-0097 — Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0097: Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-V10 DHCP lease check` | Assigned IP: 10.10.10.11 | 10.10.10.11+ via relay | PASS |
| **POS-02** | `PC-V20 DHCP lease check` | Assigned IP: 10.20.20.11 | 10.20.20.11+ via relay | PASS |
| **POS-03** | `PC-V10> ping 10.20.20.11` | ping 10.20.20.11 /  / Pinging 10.20.20.11 with 32 bytes of data: /  / Request timed out. / Reply from 10.20.20.11: bytes=32 time<1ms TTL=127 / Reply from 10.20. | 4/4 inter-VLAN replies | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter PC-V10 APIPA failure | Got 169.254.162.1 | Enable ip routing & Vlan10 | PASS |
| **NEG-02** | Starter PC-V20 wrong helper 10.99.0.99 | Got 169.254.129.0 | Set ip helper-address 10.99.0.2 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; multi-VLAN DHCP & ping verified.
- **Starter Reload:** Reopened starter.pkt; APIPA fallback persisted.
