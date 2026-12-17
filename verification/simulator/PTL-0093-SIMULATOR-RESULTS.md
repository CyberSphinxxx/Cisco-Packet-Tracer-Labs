# PTL-0093 — Packet Tracer Simulator Verification: IPv6 NDP, Link-Local, and RA Troubleshooting

- **Lab ID:** PTL-0093
- **Category / Difficulty:** `troubleshooting` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:42:20 UTC)
- **Device Inventory:** R1-Left & R2-Right (2911), PC-Left & PC-Right (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 76536 | `7d22683b35fd52010f63a5870fb117dea333aefadd632580f07c600898749543` | Reopened & fault verified |
| `assets/completed.pkt` | 76377 | `7416b0d1d3aac32666ac8bc4eff52f261a553cd280d2ae4cb0d3aa3e9e569c47` | Reopened & POS re-verified |
| `assets/topology.png` | 6933 | `e49f9dfb58dbff486f14e4c97b227043d8a9f6d99b0af58c3f8ee44c061bc91b` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

IPv6 NDP, link-local next-hop routing, and RA troubleshooting verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Left> ping 2001:DB8:B::10` | ping 2001:DB8:B::10 /  / Pinging 2001:DB8:B::10 with 32 bytes of data: /  / Reply from 2001:DB8:B::10: bytes=32 time<1ms TTL=126 / Reply from 2001:DB8:B::10: bytes=32 time<1ms TTL= | 4/4 IPv6 replies across FE80 next hops | PASS |
| POS-02 | `R1-Left# show ipv6 neighbors` | IPv6 Address                              Age Link-layer Addr State Interface / 2001:DB8:A::10                              0 0007.EC32.A947  REACH Gig0/0 / FE80::2           | NDP Neighbor cache populated | PASS |
| POS-03 | `R1-Left# show ipv6 interface Gi0/0` | GigabitEthernet0/0 is up, line protocol is up /   IPv6 is enabled, link-local address is FE80::1 /   No Virtual link-local address(es): /   Global unicast address(es) | FE80::1 & 2001:DB8:A::1 UP/UP | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter IPv6 faults drop PC-Left ping | ping 2001:DB8:B::10 /  / Pinging 2001:DB8:B::10 with 32 bytes of data: /  / Reply from 2001:DB8:A::1: Destination host unreachable. / Reply from 2001:DB8:A::1:  | Restore unicast-routing & route | PASS |
| NEG-02 | R2-Right lacks ipv6 unicast-routing | ipv6 unicast-routing absent | Enable ipv6 unicast-routing | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-Left -> 2001:DB8:B::10 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC-Left failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
