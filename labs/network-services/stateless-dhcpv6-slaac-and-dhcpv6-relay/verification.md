# Verification Guide: PTL-0091 — Stateless DHCPv6, SLAAC, and DHCPv6 Relay

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0091: Stateless DHCPv6, SLAAC, and DHCPv6 Relay**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC1 SLAAC IPv6 check` | ipv6config /  / FastEthernet0 Connection:(default port) /  /    Connection-specific DNS Suffix..: netwaypoint.lab  /    Link-local IPv6 Address....... | 2001:DB8:1::/64 EUI-64 assigned | PASS |
| **POS-02** | `PC1> ping 2001:DB8:20::53` | ping 2001:DB8:20::53 /  / Pinging 2001:DB8:20::53 with 32 bytes of data: /  / Reply from 2001:DB8:20::53: bytes=32 time<1ms TTL=126 / Reply from 2001:DB8:20::53 | 4/4 IPv6 replies across R1/R2 | PASS |
| **POS-03** | `R1-Edge# show running-config` | ipv6 nd other-config-flag + ipv6 dhcp server STATELESS_DNS | Stateless flags active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter RA suppress blocks PC1 IPv6 | ping 2001:DB8:20::53 /  / Pinging 2001:DB8:20::53 with 32 bytes of data: /  / Reply from FE80::1: Destination host unreachable. / Reply from FE80::1: Destinatio | Remove ipv6 nd ra suppress | PASS |
| **NEG-02** | Starter R1-Edge running-config | ipv6 nd ra suppress present | Enable O-flag and Stateless DHCPv6 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC1 -> 2001:DB8:20::53 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC1 IPv6 failed as expected.
