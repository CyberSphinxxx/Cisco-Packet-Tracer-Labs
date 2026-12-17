# Verification Guide: PTL-0059 — DHCP Scope Exhaustion and Lease Recovery

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0059: DHCP Scope Exhaustion and Lease Recovery**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-1..PC-3> ipconfig /renew` | ipconfig /renew /  /    IP Address......................: 192.168.50.13 /    Subnet Mask.....................: 255.255.255.0 /    Default Gateway............... | All 3 PCs receive 192.168.50.x/24 | PASS |
| **POS-02** | `R1-DHCP# show ip dhcp binding` | IP address       Client-ID/              Lease expiration        Type /                  Hardware address / 192.168.50.11    00D0.976B.1D19           --         | 3 leased IPv4 bindings active | PASS |
| **POS-03** | `PC-3> ping 192.168.50.1` | ping 192.168.50.1 /  / Pinging 192.168.50.1 with 32 bytes of data: /  / Reply from 192.168.50.1: bytes=32 time<1ms TTL=255 / Reply from 192.168.50.1: bytes=32 t | 4/4 replies, 0% loss | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Pool exhausted by 192.168.50.1-254 exclusion | ipconfig /renew | Restrict exclusion to .1-.10 | PASS |
| **NEG-02** | Zero active DHCP bindings present | IP address       Client-ID/              Lease expiration        Type /                  Hardware address | Renew PCs after fixing exclusion | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-3 retained lease and pinged 192.168.50.1 cleanly.
- **Starter Reload:** Reopened starter.pkt; PC-3 holds no 192.168.50.x lease.
