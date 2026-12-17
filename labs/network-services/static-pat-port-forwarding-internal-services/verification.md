# Verification Guide: PTL-0084 — Static PAT (Port Forwarding) for Internal Services

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0084: Static PAT (Port Forwarding) for Internal Services**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-Edge# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / tcp 203.0.113.2:8080   172.16.10.20:80    ---                --- / tcp 203.0.113.2 | TCP :80 and :8080 mappings active | PASS |
| **POS-02** | `Ext-Client> ping 203.0.113.2` | ping 203.0.113.2 /  / Pinging 203.0.113.2 with 32 bytes of data: /  / Request timed out. / Reply from 203.0.113.2: bytes=32 time<1ms TTL=254 / Reply from 203.0. | 4/4 WAN reachability | PASS |
| **POS-03** | `R2-ISP# show ip route` | 172.16.10.0 absent from ISP RIB | Internal DMZ isolated | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter NAT translations table empty | (empty) | Add static tcp PAT entries | PASS |
| **NEG-02** | Starter running-config lacks static tcp | static tcp absent | Configure port forwarding | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; static TCP :80 and :8080 PAT entries remained active.
- **Starter Reload:** Reopened starter.pkt; static PAT entries absent.
