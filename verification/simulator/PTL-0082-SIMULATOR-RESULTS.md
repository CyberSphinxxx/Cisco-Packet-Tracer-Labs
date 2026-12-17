# PTL-0082 — Packet Tracer Simulator Verification: HSRP Multi-Group Load Balancing and Tracking

- **Lab ID:** PTL-0082
- **Category / Difficulty:** `routing` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:49:17 UTC)
- **Device Inventory:** SW1-Access (2960-24TT), R1-GW, R2-GW, R3-WAN (2911), 3x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 87906 | `8a2837dc4607a4a8b5916fd711b3b007f37d7d49ce7fa853c03909481be3f511` | Reopened & fault verified |
| `assets/completed.pkt` | 87813 | `bcd0540975e8552a2a7e24e4828c5fbf731595e676d132507c2ce153df57699f` | Reopened & POS re-verified |
| `assets/topology.png` | 44115 | `d034ec35adfb9c0a8d3c34c6df0fa6bc51347982374b66dd25137920abf1292e` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Multi-group HSRPv2 load balancing and tracking verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-GW# show standby brief` |    Virtual IP / Gig         10   110 P Active   local           192.168.10.3    192.168.10.1    / Gig         20   90    Standby  192.168.20.3    local           192.168.20.1 | Gr 10 Active (192.168.10.1), Gr 20 Standby | PASS |
| POS-02 | `R2-GW# show standby brief` |    Virtual IP / Gig         10   90    Standby  192.168.10.2    local           192.168.10.1    / Gig         20   110 P Active   local           192.168.20.2    192.168.20.1 | Gr 20 Active (192.168.20.1), Gr 10 Standby | PASS |
| POS-03 | `PC-V10 & PC-V20 -> 172.16.50.10` | V10: ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Reques \| V20: OK | 4/4 replies for both VLANs | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter HSRP VIPs absent | P indicates configured to preempt. /                      \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP | Configure 192.168.10.1 & .20.1 VIPs | PASS |
| NEG-02 | PC-V10 -> 172.16.50.10 fails | ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore HSRP VIPs on both routers | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; dual-group HSRP Active/Standby verified.
- **Starter PKT Reload:** Reopened starter.pkt; PC-V10 failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
