# PTL-0080 — Packet Tracer Simulator Verification: VTP Modes and Revision Number Recovery

- **Lab ID:** PTL-0080
- **Category / Difficulty:** `switching` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:41:28 UTC)
- **Device Inventory:** SW-Server, SW-Trans, SW-Client (2960-24TT), PC-Eng1 & PC-Eng2 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 88972 | `d4475ec499289e232635939faa8c7ec620f16faeb7821bfef5f54c804d2874ee` | Reopened & fault verified |
| `assets/completed.pkt` | 88922 | `e8ebca1a39515349228b233b314561a63e3b709fde09cf850726ac3757f0e3fa` | Reopened & POS re-verified |
| `assets/topology.png` | 32386 | `c2ef23417cf7a23b293cd3afa1f537a731ec6d19bff4fdb284d70aa7cfcad525` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

3-switch VTP v2 Server-Transparent-Client topology verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `SW-Client# show vtp status` | VTP Version                     : 2 / Configuration Revision          : 6 / Maximum VLANs supported locally : 255 / Number of existing VLANs        : 8 / VTP Operating Mode       | Client mode, domain NETWAY | PASS |
| POS-02 | `SW-Client# show vlan brief` | VLAN Name                             Status    Ports / ---- -------------------------------- --------- ------------------------------- / 1    default                         | VLANs 10 ENG, 20 HR, 30 FIN synced | PASS |
| POS-03 | `PC-Eng1> ping 10.30.10.12` | ping 10.30.10.12 /  / Pinging 10.30.10.12 with 32 bytes of data: /  / Reply from 10.30.10.12: bytes=32 time<1ms TTL=128 / Reply from 10.30.10.12: bytes=32 time<1ms TTL=128 / Reply  | 4/4 replies over VLAN 10 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW-Client missing synced VLAN 30 FIN | VLAN Name                             Status    Ports / ---- -------------------------------- --------- ------------------------------- / 1    default     | Align VTP domain to NETWAY | PASS |
| NEG-02 | Starter SW-Client domain mismatch (WRONGNET) | VTP Version                     : 2 / Configuration Revision          : 0 / Maximum VLANs supported locally : 255 / Number of existing VLANs        : 5 / VTP  | Run vtp domain NETWAY | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; VTP synced VLANs and PC-Eng1 -> 10.30.10.12 passed.
- **Starter PKT Reload:** Reopened starter.pkt; WRONGNET persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
