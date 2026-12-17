# PTL-0079 — Packet Tracer Simulator Verification: PVST+ Per-VLAN Root Bridge Load Balancing

- **Lab ID:** PTL-0079
- **Category / Difficulty:** `switching` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:39:11 UTC)
- **Device Inventory:** SW-Dist1, SW-Dist2, SW-Acc1 (2960-24TT), 4x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 86344 | `7ec36e726892aea9d0eed722e9f7ad2a7708045831d480e8df5ed26014db33a5` | Reopened & fault verified |
| `assets/completed.pkt` | 86215 | `a5d1b52279f91f947e90c1e952521a639dd23fd920f2356d6ab4dd52e640b41b` | Reopened & POS re-verified |
| `assets/topology.png` | 36530 | `3eaa495ccb58a2ae1f740ba769d6e8ebded7d91fc4116c7bfbac530de204a0ff` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

3-switch PVST+ triangle with per-VLAN root load balancing verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `SW-Dist1# show spanning-tree vlan 10` | VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    24586 /              Address     000C.852E.028C /              This bridge is the root /              He | This bridge is the root (VLAN 10) | PASS |
| POS-02 | `SW-Dist2# show spanning-tree vlan 20` | VLAN0020 /   Spanning tree enabled protocol ieee /   Root ID    Priority    24596 /              Address     00D0.D308.9234 /              This bridge is the root /              He | This bridge is the root (VLAN 20) | PASS |
| POS-03 | `PC-V10-A -> .10.20 & PC-V20-A -> .20.20` | V10: OK \| V20: ping 192.168.20.20 /  / Pinging 192.168.20.20 with 32 bytes of data: /  / Reply from 192 | 4/4 replies on both VLANs | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW-Acc1 priority 4096 hijacks VLAN 10 | VLAN0010 /   Spanning tree enabled protocol ieee /   Root ID    Priority    4106 /              Address     0001.97BB.08E4 /              Cost        19 /       | Remove priority 4096 on SW-Acc1 | PASS |
| NEG-02 | Starter SW-Dist2 loses VLAN 20 root | VLAN0020 /   Spanning tree enabled protocol ieee /   Root ID    Priority    4116 /              Address     0001.97BB.08E4 /              Cost        19 /       | Restore Dist2 primary for VLAN 20 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; SW-Dist1 remained VLAN 10 root.
- **Starter PKT Reload:** Reopened starter.pkt; SW-Acc1 hijacked VLAN 10 root.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
