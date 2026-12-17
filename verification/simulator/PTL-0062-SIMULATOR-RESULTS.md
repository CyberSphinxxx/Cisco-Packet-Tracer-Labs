# PTL-0062 — Packet Tracer Simulator Verification: IPv6 ACL Policy and Diagnostic Matrix

- **Lab ID:** PTL-0062
- **Category / Difficulty:** `network-security` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:44:17 UTC)
- **Device Inventory:** R1-Edge (2911), SW-Access (2960-24TT), SW-Srv (2960-24TT), Srv-IPv6 (Server-PT), Corp-PC & Guest-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 72922 | `4c5c91d6d3bae30f912588434333450c507d41096e7f18506e976ccd5187e3ac` | Reopened & fault verified |
| `assets/completed.pkt` | 72916 | `74519f4c8a5f3f2db00d02cf052b646a7e1c4aa09e33154abd3a2e3becef9a1a` | Reopened & POS re-verified |
| `assets/topology.png` | 35854 | `2f80bb822a44a951bfaa32a4e7634acaddfacb07e41aa000a0fbda4ebd5b5d62` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Dual-VLAN IPv6 Router-on-a-Stick with protected Server-PT segment verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Corp-PC> ping 2001:DB8:30::100` | ping 2001:DB8:30::100 /  / Pinging 2001:DB8:30::100 with 32 bytes of data: /  / Reply from 2001:DB8:30::100: bytes=32 time<1ms TTL=127 / Reply from 2001:DB8:30: | 0% loss (authorized) | PASS |
| POS-02 | `Guest-PC> ping 2001:DB8:10::10` | ping 2001:DB8:10::10 /  / Pinging 2001:DB8:10::10 with 32 bytes of data: /  / Reply from 2001:DB8:10::10: bytes=32 time<1ms TTL=127 / Reply from 2001:DB8:10::10 | 0% loss (permitted) | PASS |
| POS-03 | `Guest-PC> ping 2001:DB8:30::100` | ping 2001:DB8:30::100 /  / Pinging 2001:DB8:30::100 with 32 bytes of data: /  / Reply from 2001:DB8:20::1: Destination host unreachable. / Reply from 2001:DB8:2 | 100% loss (blocked by GUEST_V6_POLICY) | PASS |
| POS-04 | `R1-Edge# show ipv6 access-list` | IPv6 access list GUEST_V6_POLICY /     deny ipv6 2001:DB8:20::/64 2001:DB8:30::/64 (4 match(es)) /     permit ipv6 any any (4 match(es)) | GUEST_V6_POLICY rules active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Policy unbound: Guest-PC reaches Srv-IPv6 | ping 2001:DB8:30::100 /  / Pinging 2001:DB8:30::100 with 32 bytes of data: /  / Reply from 2001:DB8:30::100: bytes=32 time<1ms TTL=127 / Reply from 2001:DB8:30: | Bind ipv6 traffic-filter GUEST_V6_POLICY in | PASS |
| NEG-02 | show ipv6 interface Gi0/0.20 omits filter | GigabitEthernet0/0.20 is up, line protocol is up /   IPv6 is enabled, link-local address is FE80::2D0:BCFF:FE20:A701 /   No Virtual link-local address(es) | Verify inbound ACL binding | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Corp->Srv passed and Guest->Srv blocked.
- **Starter PKT Reload:** Reopened starter.pkt; Guest->Srv bypassed enforcement as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
