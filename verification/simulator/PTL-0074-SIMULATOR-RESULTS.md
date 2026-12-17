# PTL-0074 — Packet Tracer Simulator Verification: GRE Point-to-Point Tunnel Over WAN

- **Lab ID:** PTL-0074
- **Category / Difficulty:** `wireless-wan` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:09:41 UTC)
- **Device Inventory:** R1-HQ, ISP-Core, R2-Branch (2911), PC-HQ & PC-Branch (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 73896 | `805358fce2751aa8ad6dd46893ead4fcf5f0cd9bf9393772e54f4a432dc57c4a` | Reopened & fault verified |
| `assets/completed.pkt` | 73830 | `d6b52f4da50500e8488aaea9c8407b5c46e7d1dcf2cc20a0992be34d4193fd6b` | Reopened & POS re-verified |
| `assets/topology.png` | 32407 | `06594ce48d548ac791c75583ff12c55ef79d3fbb7be0c68351e8ea89d02ac7da` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

GRE point-to-point overlay across ISP transit verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-HQ# show interfaces Tunnel0` | Tunnel0 is up, line protocol is up (connected) /   Hardware is Tunnel /   Internet address is 10.255.0.1/30 /   MTU 17916 bytes, BW 100 Kbit/sec, DLY 50000  | Tunnel0 up/up | PASS |
| POS-02 | `ISP-Core# show ip route` | P - periodic downloaded static route / Gateway of last resort is not set /      198.51.100.0/24 is variably subnetted, 2 subnets, 2 masks / C       198.51.1 | Zero 192.168.x.x routes on ISP | PASS |
| POS-03 | `PC-HQ> ping 192.168.20.10` | ping 192.168.20.10 /  / Pinging 192.168.20.10 with 32 bytes of data: /  / Reply from 192.168.20.10: bytes=32 time<1ms TTL=126 / Reply from 192.168.20.10: bytes=32 time<1ms TTL=126  | 4/4 replies across GRE tunnel | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter R1-HQ tunnel destination mismatch | tunnel destination 198.51.100.99 | Set tunnel destination 198.51.100.2 | PASS |
| NEG-02 | PC-HQ -> 192.168.20.10 fails | ping 192.168.20.10 /  / Pinging 192.168.20.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Correct tunnel destination and retry | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-HQ pinged 192.168.20.10 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC-HQ ping timed out.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
