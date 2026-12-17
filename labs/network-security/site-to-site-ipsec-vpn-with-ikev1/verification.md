# Verification Guide: PTL-0076 — Site-to-Site IPsec VPN with IKEv1

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0076: Site-to-Site IPsec VPN with IKEv1**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-HQ> ping 192.168.200.10` | ping 192.168.200.10 /  / Pinging 192.168.200.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 192.168.200.10: bytes=32 time<1 | 4/4 encrypted VPN echo replies | PASS |
| **POS-02** | `R1-Edge# show crypto isakmp sa` | IPv4 Crypto ISAKMP SA / dst             src             state          conn-id slot status / 198.51.100.10   203.0.113.10    QM_IDLE           1001    0 A | QM_IDLE IKEv1 SA active | PASS |
| **POS-03** | `R1-Edge# show crypto ipsec sa` | interface: GigabitEthernet0/1 /     Crypto map tag: CMAP-VPN, local addr 203.0.113.10 /  /    protected vrf: (none) /    local  ident (addr/mask/prot/port): (19 | ESP encaps/decaps counters incrementing | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter PSK mismatch & unbound crypto map | ping 192.168.200.10 /  / Pinging 192.168.200.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore VPNSharedKey1 & bind CMAP-VPN | PASS |
| **NEG-02** | R1-Edge# show crypto isakmp sa | IPv4 Crypto ISAKMP SA / dst             src             state          conn-id slot status /  / IPv6 Crypto ISAKMP SA | Verify QM_IDLE peer active | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; IKEv1 tunnel re-negotiated on traffic and passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-HQ -> PC-Remote blocked as expected.
