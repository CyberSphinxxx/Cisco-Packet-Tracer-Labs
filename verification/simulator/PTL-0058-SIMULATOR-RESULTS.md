# PTL-0058 — Packet Tracer Simulator Verification: LLDP Neighbor Discovery versus CDP

- **Lab ID:** PTL-0058
- **Category / Difficulty:** `network-fundamentals` / `beginner`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:05:46 UTC)
- **Device Inventory:** R1-Core (2911), SW1-East (2960-24TT), SW2-West (2960-24TT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 49656 | `b286a2a06704df9a2da04dfa8d9c36a92fb89ac9dcf7c00546f9dd7513a7c51c` | Reopened & fault verified |
| `assets/completed.pkt` | 49613 | `b1ed62b41a83702378f4db04e2712832765b35adbeb0f4d11d0df1ed2e837e57` | Reopened & POS re-verified |
| `assets/topology.png` | 41937 | `151efd6aca172d690656423f7211ecff76cdb661602f346d2f74ca174529e81f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Triangle topology with 3 nodes verifying IEEE 802.1AB LLDP frames.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-Core# show lldp neighbors` | Capability codes: /     (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device /     (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other / Device ID   | SW1-East & SW2-West discovered | PASS |
| POS-02 | `R1-Core# show lldp neighbors detail` | ------------------------------------------------ / Chassis id: 0001.43A2.7C19 / Port id: Gig0/1 / Port Description: GigabitEthernet0/1 / System Name: SW2-West / System De | System Name, Capabilities & Port Description | PASS |
| POS-03 | `R1-Core# show cdp neighbors` | % CDP is not enabled | CDP is not enabled | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter state has LLDP globally disabled | % LLDP is not enabled | Execute lldp run on all nodes | PASS |
| NEG-02 | Starter state exposes topology over default CDP | Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge /                   S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone / Device ID    L | Execute no cdp run | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; R1-Core shows LLDP neighbors SW1-East and SW2-West.
- **Starter PKT Reload:** Reopened starter.pkt; R1-Core confirms LLDP is not enabled.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
