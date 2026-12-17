# Verification Guide: PTL-0099 — Troubleshooting Ticket 106: Security Policy Lockdown Outage

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0099: Troubleshooting Ticket 106: Security Policy Lockdown Outage**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Admin> ping 10.60.20.10` | ping 10.60.20.10 /  / Pinging 10.60.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.60.20.10: bytes=32 time=1ms TTL=127 / Reply from 10.60. | 4/4 replies allowed by ADMIN_POLICY | PASS |
| **POS-02** | `R1-Sec# show ip ssh` | SSH Enabled - version 2.0 / Authentication timeout: 120 secs; Authentication retries: 3 | SSH Enabled version 2.0 | PASS |
| **POS-03** | `R1-Sec# show access-lists` | Extended IP access list ADMIN_POLICY /     10 permit ip 10.60.10.0 0.0.0.255 host 10.60.20.10 (4 match(es)) /     20 deny ip any any | permit precedes deny ip any any | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter quarantine VLAN & shadowed ACL drops ping | ping 10.60.20.10 /  / Pinging 10.60.20.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore VLAN 10 & ACL order | PASS |
| **NEG-02** | Starter line vty locked out (transport input none) | transport input none | Set transport input ssh | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; security policy permitted Admin -> App-Srv.
- **Starter Reload:** Reopened starter.pkt; Ticket 106 lockdown persisted.
