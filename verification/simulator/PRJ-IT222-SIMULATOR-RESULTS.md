# PRJ-IT222 — Packet Tracer Simulator Verification: Capstone Project: USTP IT222 Networking 1 Small Enterprise Network

- **Lab ID:** PRJ-IT222
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:22:51 UTC)
- **Device Inventory:** SW1-Access (2960-24TT), R1-GW (2911), Web-Portal (Server-PT), 3x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 102577 | `ba10aaab2f254fc149b8a03e746969ac819c8c0884b7d3720863edacd624fa0e` | Reopened & fault verified |
| `assets/completed.pkt` | 102530 | `27e08911eb6ab0e9ed7514ae420fe419890ac3b33dd648ca71a74f244e8820e8` | Reopened & POS re-verified |
| `assets/topology.png` | 15176 | `182c0d037416b22de7b565e2ecabadf13a00f9a38512100ed0b047da871ca46f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

USTP IT222 multi-VLAN small network capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Faculty> ping 172.16.10.10` | ping 172.16.10.10 /  / Pinging 172.16.10.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.10.10: bytes=32 time<1ms TTL=127 / Reply from 172.16.10.10: bytes=32  | Faculty (192.168.20.11) reaches Portal | PASS |
| POS-02 | `PC-Student> ping 172.16.10.10` | ping 172.16.10.10 /  / Pinging 172.16.10.10 with 32 bytes of data: /  / Reply from 172.16.10.10: bytes=32 time<1ms TTL=127 / Reply from 172.16.10.10: bytes=32 time<1ms TTL=127 / Re | Student (192.168.30.11) reaches Portal | PASS |
| POS-03 | `PC-Student> ping 192.168.10.10` | ping 192.168.10.10 /  / Pinging 192.168.10.10 with 32 bytes of data: /  / Reply from 192.168.30.1: Destination host unreachable. / Reply from 192.168. | Blocked by STUDENT_ISO ACL | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter PC-Student APIPA failure | Got 169.254.124.28 | Restore native VLAN 99 & STUDENT_POOL | PASS |
| NEG-02 | Starter STUDENT_ISO ACL detached | STUDENT_ISO not bound to Gi0/0.30 | Bind STUDENT_ISO inbound | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Faculty reached Portal while Student -> Admin stayed blocked.
- **Starter PKT Reload:** Reopened starter.pkt; Student DHCP failed as expected.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
