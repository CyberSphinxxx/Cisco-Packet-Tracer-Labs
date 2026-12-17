# Verification Guide: PTL-0093 — IPv6 NDP, Link-Local, and RA Troubleshooting

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0093: IPv6 NDP, Link-Local, and RA Troubleshooting**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Left> ping 2001:DB8:B::10` | ping 2001:DB8:B::10 /  / Pinging 2001:DB8:B::10 with 32 bytes of data: /  / Reply from 2001:DB8:B::10: bytes=32 time<1ms TTL=126 / Reply from 2001:DB8:B::10: by | 4/4 IPv6 replies across FE80 next hops | PASS |
| **POS-02** | `R1-Left# show ipv6 neighbors` | IPv6 Address                              Age Link-layer Addr State Interface / 2001:DB8:A::10                              0 0007.EC32.A947  REACH Gig0/0 / FE8 | NDP Neighbor cache populated | PASS |
| **POS-03** | `R1-Left# show ipv6 interface Gi0/0` | GigabitEthernet0/0 is up, line protocol is up /   IPv6 is enabled, link-local address is FE80::1 /   No Virtual link-local address(es): /   Global unicast addre | FE80::1 & 2001:DB8:A::1 UP/UP | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter IPv6 faults drop PC-Left ping | ping 2001:DB8:B::10 /  / Pinging 2001:DB8:B::10 with 32 bytes of data: /  / Reply from 2001:DB8:A::1: Destination host unreachable. / Reply from 2001:DB8:A::1:  | Restore unicast-routing & route | PASS |
| **NEG-02** | R2-Right lacks ipv6 unicast-routing | ipv6 unicast-routing absent | Enable ipv6 unicast-routing | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-Left -> 2001:DB8:B::10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-Left failed as expected.
