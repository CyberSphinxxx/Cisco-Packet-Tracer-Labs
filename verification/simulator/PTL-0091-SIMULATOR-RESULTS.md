# PTL-0091 — Packet Tracer Simulator Verification: Stateless DHCPv6, SLAAC, and DHCPv6 Relay

- **Lab ID:** PTL-0091
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:25:17 UTC)
- **Device Inventory:** R1-Edge & R2-DHCP (2911), PC1 & PC-Server (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 73936 | `f653cb81ea122127b18d3e66f79a64e5922ad09ad1ceb06e376279056afcfb1b` | Reopened & fault verified |
| `assets/completed.pkt` | 73837 | `03ae6a45bd8b97c942b47a32f9dc437fc7027b53ef632a9367a59e5fa4c9cd56` | Reopened & POS re-verified |
| `assets/topology.png` | 7081 | `b5947f7e0c0bf833bce6883103e4c766c90bc9dd89715d7645b8c56a15db8662` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Stateless DHCPv6 + SLAAC verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC1 SLAAC IPv6 check` | ipv6config /  / FastEthernet0 Connection:(default port) /  /    Connection-specific DNS Suffix..: netwaypoint.lab  /    Link-local IPv6 Address....... | 2001:DB8:1::/64 EUI-64 assigned | PASS |
| POS-02 | `PC1> ping 2001:DB8:20::53` | ping 2001:DB8:20::53 /  / Pinging 2001:DB8:20::53 with 32 bytes of data: /  / Reply from 2001:DB8:20::53: bytes=32 time<1ms TTL=126 / Reply from 2001:DB8:20::53: bytes=32 time<1ms  | 4/4 IPv6 replies across R1/R2 | PASS |
| POS-03 | `R1-Edge# show running-config` | ipv6 nd other-config-flag + ipv6 dhcp server STATELESS_DNS | Stateless flags active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter RA suppress blocks PC1 IPv6 | ping 2001:DB8:20::53 /  / Pinging 2001:DB8:20::53 with 32 bytes of data: /  / Reply from FE80::1: Destination host unreachable. / Reply from FE80::1: Destinatio | Remove ipv6 nd ra suppress | PASS |
| NEG-02 | Starter R1-Edge running-config | ipv6 nd ra suppress present | Enable O-flag and Stateless DHCPv6 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC1 -> 2001:DB8:20::53 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC1 IPv6 failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 (`C2900 15.1(4)M5`), where `ipv6 nd other-config-flag` (`O=1`), `ipv6 dhcp pool STATELESS_DNS`, and `ipv6 dhcp server` are live and verified, while `ipv6 dhcp relay destination` is unimplemented on Packet Tracer `2911` interfaces (documented alongside the local `STATELESS_DNS` pool).
