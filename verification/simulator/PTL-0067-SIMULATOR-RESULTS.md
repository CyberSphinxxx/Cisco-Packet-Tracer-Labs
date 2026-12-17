# PTL-0067 — Packet Tracer Simulator Verification: Isolated Smart Office IoT Networking

- **Lab ID:** PTL-0067
- **Category / Difficulty:** `wireless-wan` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 18:07:44 UTC)
- **Device Inventory:** R1-Gate (2911), SW-Office (2960-24TT), AP-IoT (AccessPoint-PT), Corp-DB & IoT-Ctrl (Server-PT), Corp-PC (PC-PT), IoT-Mobile (Laptop-PT), IoT-LED (Smart LED)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 93788 | `a613a3049f546000ced0ba1ce5566f77c8c6dcde8e577cf39f4076883227ab1e` | Reopened & fault verified |
| `assets/completed.pkt` | 93743 | `4ae5f186bd2f38b9ce5f971a9a0779b5c2d239e1bae1d7ed32c3c45d8506dadc` | Reopened & POS re-verified |
| `assets/topology.png` | 38487 | `e768158f7f52ffe442ff6e1fa4717adea0c9c5733f1978f1147da76abe39ec3c` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Smart Office VLAN 30 segmentation lab verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Corp-PC> ping 192.168.10.50` | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Reply from 192.168.10.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.10.50: bytes= | Corp-DB reachable (0% loss) | PASS |
| POS-02 | `IoT-Ctrl> ping 192.168.30.21` | ping 192.168.30.21 /  / Pinging 192.168.30.21 with 32 bytes of data: /  / Reply from 192.168.30.21: bytes=32 time<1ms TTL=255 / Reply from 192.168.30.21: bytes= | IoT-LED reachable inside VLAN 30 | PASS |
| POS-03 | `IoT-Ctrl> ping 192.168.30.22` | ping 192.168.30.22 /  / Pinging 192.168.30.22 with 32 bytes of data: /  / Reply from 192.168.30.22: bytes=32 time=22ms TTL=128 / Reply from 192.168.30.22: bytes | IoT-Mobile reachable via AP-IoT inside VLAN 30 | PASS |
| POS-04 | `IoT-Ctrl> ping 192.168.10.50` | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Reply from 192.168.30.1: Destination host unreachable. / Reply from 192.168.30.1: Dest | 100% loss (blocked by IOT_ISOLATION) | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter policy missing allows IoT -> Corp-DB | ping 192.168.10.50 /  / Pinging 192.168.10.50 with 32 bytes of data: /  / Request timed out. / Reply from 192.168.10.50: bytes=32 time<1ms TTL=127 / Reply from 19 | Bind ip access-group IOT_ISOLATION in | PASS |
| NEG-02 | Starter Fa0/13 in VLAN 10 isolates AP-IoT | ping 192.168.30.22 /  / Pinging 192.168.30.22 with 32 bytes of data: /  / Request timed out. / Request timed out. | Move Fa0/13 to switchport access vlan 30 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; IoT-LED reachable and IoT->Corp blocked.
- **Starter PKT Reload:** Reopened starter.pkt; IoT->Corp leak confirmed.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
