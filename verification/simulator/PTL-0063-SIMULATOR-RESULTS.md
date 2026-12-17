# PTL-0063 — Packet Tracer Simulator Verification: Network Device AAA Authentication with RADIUS

- **Lab ID:** PTL-0063
- **Category / Difficulty:** `network-security` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:49:48 UTC)
- **Device Inventory:** R1-Edge (2911), SW1 (2960-24TT), RADIUS-Srv (Server-PT), Admin-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 70576 | `21e88495638b593e8d055f76e3bc1839efc06cad4262f63dd5fabdedeea700c9` | Reopened & fault verified |
| `assets/completed.pkt` | 70611 | `06f9cc70fd1d49a4bb5f08de5a6d0abc618b54a19def17e3acedc394ce75dfae` | Reopened & POS re-verified |
| `assets/topology.png` | 35219 | `d5b326eb6d20fb6dc183c9a151cda5b8e70e08e6fc1289dc790f3c54fb183a61` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Single-subnet management LAN with AAA RADIUS server verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Admin-PC> ping 192.168.10.50` | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Reply from 192.168.10.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.10.50: bytes= | 4/4 replies to RADIUS-Srv | PASS |
| POS-02 | `R1-Edge# show running-config` | aaa new-model / VTY_RADIUS group radius local present | AAA + RADIUS config active | PASS |
| POS-03 | `R1-Edge# show ip ssh` | SSH Enabled - version 1.99 / Authentication timeout: 120 secs; Authentication retries: 3 | SSH Enabled (v2) | PASS |
| POS-04 | `RADIUS-Srv AcsServerProcess IPC` | EN=true U=netadmin:netadmin,RadiusPass123,Network Operator C=192.168.10.1::R:R1-Edge,1,192.168.10.1,RadSecret123 | RADIUS client & netadmin active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter R1 lacks aaa new-model | aaa new-model absent in running-config | Enable aaa new-model and method list | PASS |
| NEG-02 | Starter RADIUS daemon stopped | AcsServerProcess.isEnabled()=false | Enable AAA service on RADIUS-Srv | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; R1-Edge retained aaa new-model and VTY_RADIUS configuration.
- **Starter PKT Reload:** Reopened starter.pkt; RADIUS daemon disabled and aaa new-model absent.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
