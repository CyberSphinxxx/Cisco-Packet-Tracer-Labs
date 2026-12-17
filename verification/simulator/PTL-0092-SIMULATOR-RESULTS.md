# PTL-0092 — Packet Tracer Simulator Verification: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core

- **Lab ID:** PTL-0092
- **Category / Difficulty:** `routing` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:40:18 UTC)
- **Device Inventory:** R1-Area1, R2-ABR, R3-Area0 (2911), PC-A & PC-B (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 77043 | `f6bb146e1c183d2b5f6b94a6d138e9404d91162bb8c454917dc3615fb10ce966` | Reopened & fault verified |
| `assets/completed.pkt` | 76933 | `b049a1ef5620e6a5cb61ab194a108e0b6d16ab2087202c9582aad4c2bb21e7f6` | Reopened & POS re-verified |
| `assets/topology.png` | 7408 | `a41b6edfefa1d33e32f709dd056a32e2e65442fb4781f3601bf3edaa525c9e2a` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Dual-stack multi-area OSPFv2 + OSPFv3 verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R3-Area0# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 6 subnets, 3 masks / O IA    10.0.12.0 [110/2] via 10.0.23.1, 00:05:20, GigabitEthernet0/0 / O IA    10.10.1.0 [110/3] via 10.0.23.1, 00:05: | O IA 10.10.1.0 learned from Area 1 | PASS |
| POS-02 | `R3-Area0# show ipv6 route` | U - Per-user Static route, M - MIPv6 /        I1 - ISIS L1, I2 - ISIS L2, IA - ISIS interarea, IS - ISIS summary /        ND - ND Default, NDp - ND Prefix, DCE - Destination, | OI 2001:DB8:1::/64 learned from Area 1 | PASS |
| POS-03 | `PC-A dual-stack pings -> PC-B` | IPv4: OK \| IPv6: ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2 | 4/4 on both IPv4 & IPv6 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter Area 1/0 mismatch drops IPv4 | ping 10.10.3.10 /  / Pinging 10.10.3.10 with 32 bytes of data: /  / Reply from 10.10.1.1: Destination host unreachable. / Request timed out. / Reply from 10.10.1. | Assign Gi0/1 to Area 0 | PASS |
| NEG-02 | Starter Area 1/0 mismatch drops IPv6 | ping 2001:DB8:3::10 /  / Pinging 2001:DB8:3::10 with 32 bytes of data: /  / Reply from 2001:DB8:1::1: Destination host unreachable. / Request timed out. / Reply f | Assign ipv6 ospf 1 area 0 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 pings passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; dual-stack pings failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
