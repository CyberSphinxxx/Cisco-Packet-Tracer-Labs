# PRJ-CLINIC — Packet Tracer Simulator Verification: Capstone Project: Secure Healthcare Clinic VLAN, Wi-Fi & PAT Network

- **Lab ID:** PRJ-CLINIC
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-18 02:56:45 UTC)
- **Device Inventory:** SW1-Clinic (2960-24TT), R1-ClinicGW, ISP-Router (2911), AP-Guest (AccessPoint-PT), EHR-Server & Cloud-Web (Server-PT), 3x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 79581 | `d9421fd30353122a975dd697a644de49b471c67b346c2d89869570985e7f0226` | Reopened & fault verified |
| `assets/completed.pkt` | 79465 | `725b58853154379e815bf4a9e42124c489eb99ea24ec867db78e52811d54aced` | Reopened & POS re-verified |
| `assets/topology.png` | 19427 | `419ecdb95e07d0e0daa6994296de5fc89b141be6e7d690ba61f0414f7a9f1bab` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Clinic VLAN segmentation, Port Security, Extended ACL guest isolation, and PAT verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Doctor-PC> ping 10.10.20.50` | ping 10.10.20.50 /  / Pinging 10.10.20.50 with 32 bytes of data: /  / Request timed out. / Reply from 10.10.20.50: bytes=32 time<1ms TTL=127 / Reply from 10.10.20.50: bytes=32 time | Clinical (10.10.10.11) reaches EHR-Server | PASS |
| POS-02 | `Guest-PC> ping 198.51.100.50` | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.50: bytes=32 time<1ms TTL=126 | Guest (10.10.30.11) reaches Cloud via PAT | PASS |
| POS-03 | `Guest-PC> ping 10.10.20.50` | ping 10.10.20.50 /  / Pinging 10.10.20.50 with 32 bytes of data: /  / Reply from 10.10.30.1: Destination host unreachable. / Reply from 10.10.30.1: De | Blocked by GUEST_ISO ACL | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter missing ip nat outside drops Cloud | ping 198.51.100.50 /  / Pinging 198.51.100.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable ip nat outside on Gi0/1 | PASS |
| NEG-02 | Starter GUEST_ISO ACL missing on Gi0/0.30 | GUEST_ISO detached in running-config | Apply ip access-group GUEST_ISO in | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Guest reached Cloud while Guest -> EHR stayed blocked.
- **Starter PKT Reload:** Reopened starter.pkt; Cloud PAT outage persisted.

## Limits and Unsupported Features

Simulated in PT 9.0.1; Guest AP WPA2-PSK is configured on AP-Guest while Guest-PC wired port tests persistent VLAN 30 ACL/DHCP/PAT across .pkt reload.
