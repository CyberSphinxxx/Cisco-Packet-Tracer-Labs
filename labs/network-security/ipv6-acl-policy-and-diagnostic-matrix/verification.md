# Verification Guide: PTL-0062 — IPv6 ACL Policy and Diagnostic Matrix

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0062: IPv6 ACL Policy and Diagnostic Matrix**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Corp-PC> ping 2001:DB8:30::100` | ping 2001:DB8:30::100 /  / Pinging 2001:DB8:30::100 with 32 bytes of data: /  / Reply from 2001:DB8:30::100: bytes=32 time<1ms TTL=127 / Reply from 2001:DB8:30: | 0% loss (authorized) | PASS |
| **POS-02** | `Guest-PC> ping 2001:DB8:10::10` | ping 2001:DB8:10::10 /  / Pinging 2001:DB8:10::10 with 32 bytes of data: /  / Reply from 2001:DB8:10::10: bytes=32 time<1ms TTL=127 / Reply from 2001:DB8:10::10 | 0% loss (permitted) | PASS |
| **POS-03** | `Guest-PC> ping 2001:DB8:30::100` | ping 2001:DB8:30::100 /  / Pinging 2001:DB8:30::100 with 32 bytes of data: /  / Reply from 2001:DB8:20::1: Destination host unreachable. / Reply from 2001:DB8:2 | 100% loss (blocked by GUEST_V6_POLICY) | PASS |
| **POS-04** | `R1-Edge# show ipv6 access-list` | IPv6 access list GUEST_V6_POLICY /     deny ipv6 2001:DB8:20::/64 2001:DB8:30::/64 (4 match(es)) /     permit ipv6 any any (4 match(es)) | GUEST_V6_POLICY rules active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Policy unbound: Guest-PC reaches Srv-IPv6 | ping 2001:DB8:30::100 /  / Pinging 2001:DB8:30::100 with 32 bytes of data: /  / Reply from 2001:DB8:30::100: bytes=32 time<1ms TTL=127 / Reply from 2001:DB8:30: | Bind ipv6 traffic-filter GUEST_V6_POLICY in | PASS |
| **NEG-02** | show ipv6 interface Gi0/0.20 omits filter | GigabitEthernet0/0.20 is up, line protocol is up /   IPv6 is enabled, link-local address is FE80::2D0:BCFF:FE20:A701 /   No Virtual link-local address(es) | Verify inbound ACL binding | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Corp->Srv passed and Guest->Srv blocked.
- **Starter Reload:** Reopened starter.pkt; Guest->Srv bypassed enforcement as expected.
