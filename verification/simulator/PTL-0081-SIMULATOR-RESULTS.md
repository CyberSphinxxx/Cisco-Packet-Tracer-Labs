# PTL-0081 — Packet Tracer Simulator Verification: STP Root Guard and Loop Guard Defense

- **Lab ID:** PTL-0081
- **Category / Difficulty:** `network-security` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:45:29 UTC)
- **Device Inventory:** SW-Core, SW-Rogue, SW-Access (2960-24TT), PC-Core & PC-User (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 86133 | `a1dabfad650c8d75845917e6ba8f65da39cf0b5b642ae237854e6af3e8c49329` | Reopened & fault verified |
| `assets/completed.pkt` | 86081 | `64e83736db95a94c08fd5dabd672238671e7626e40d90d4cddf5cc4d0a2452cf` | Reopened & POS re-verified |
| `assets/topology.png` | 38582 | `956b1f9f89d51dba78a9b711807e256e695f9b7eb1152c768dda529be117251b` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Catalyst 2960 STP Root Guard and PortFast/BPDU Guard topology verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `SW-Core# show spanning-tree vlan 1` | - --------- -------- -------------------------------- / Fa0/2            Desg FWD 19        128.2    P2p / Fa0/1            Desg LIS 19        128.1    P2p / Fa0/10           Desg  | SW-Core root & Fa0/1 held non-forwarding (LIS) | PASS |
| POS-02 | `SW-Core# show running-config` | spanning-tree guard root + bpduguard enable active | STP guards present | PASS |
| POS-03 | `PC-Core> ping 10.81.0.20` | ping 10.81.0.20 /  / Pinging 10.81.0.20 with 32 bytes of data: /  / Reply from 10.81.0.20: bytes=32 time<1ms TTL=128 / Reply from 10.81.0.20: bytes=32 time<1ms TTL=128 / Reply from | 4/4 replies across legitimate trunk | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW-Core missing Root Guard | VLAN0001 /   Spanning tree enabled protocol ieee /   Root ID    Priority    1 /              Address     0001.9796.E007 /              Cost        19 /              Port  | Apply spanning-tree guard root on Fa0/1 | PASS |
| NEG-02 | SW-Rogue priority 0 becomes root | VLAN0001 /   Spanning tree enabled protocol ieee /   Root ID    Priority    1 /              Address     0001.9796.E007 /              This bridge is the root /           | Block superior BPDUs via Root Guard | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; SW-Core retained Root and blocked SW-Rogue Fa0/1.
- **Starter PKT Reload:** Reopened starter.pkt; SW-Rogue hijacked Root Bridge.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1: `spanning-tree guard root` prevents rogue priority-0 root takeover by holding `Fa0/1` non-forwarding (`Desg LIS` display in PT 9.0.1 vs `BKN* *ROOT_Inc` on hardware IOS), `portfast`/`bpduguard enable` work live, and `spanning-tree guard loop` (Loop Guard) is not implemented in PT 9.0.1 Catalyst 2960/3560 CLI.
