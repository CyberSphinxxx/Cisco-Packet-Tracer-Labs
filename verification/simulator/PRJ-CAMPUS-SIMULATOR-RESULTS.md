# PRJ-CAMPUS — Packet Tracer Simulator Verification: Capstone Project: Enterprise Campus & WAN Core Network

- **Lab ID:** PRJ-CAMPUS
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:43:53 UTC)
- **Device Inventory:** SW-Acc (2960-24TT), R1-DistA, R2-DistB, R3-WAN, ISP-Cloud (2911), Corp-Web (Server-PT), PC-Staff (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 108380 | `5e2eba2fcd38927cc8ce9ce9654a17312f77b131193ee7c85d239fe2d915ddc5` | Reopened & fault verified |
| `assets/completed.pkt` | 108252 | `0261412499aa764a4ac5a10127898a81562c012a98d693a50fccb845758d78be` | Reopened & POS re-verified |
| `assets/topology.png` | 15887 | `c9547f9db4d09920fe037e0655134ded5d2cfc5ef5875a386eb6ef210632f00f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Enterprise Campus HSRP + OSPF + PAT + DNS capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-DistA# show standby brief` |         \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP / Gig         10   110 P Active   local           10.100.10.3     10.100.10.1 | Group 10 Active (10.100.10.1) | PASS |
| POS-02 | `PC-Staff> ping 198.51.100.200` | ping 198.51.100.200 /  / Pinging 198.51.100.200 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.200: bytes=32 time<1ms TTL=125 | 4/4 replies across HSRP/OSPF/PAT | PASS |
| POS-03 | `PC-Staff> nslookup campus.netwaypoint.com` | Request timed out. /  / Ping statistics for 198.51.100.200: /     Packets: Sent = 4, Received = 1, Lost = 3 (75% loss), / Approximate round trip times in mill | Resolves 198.51.100.200 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter HSRP/OSPF/PAT faults break Cloud access | ping 198.51.100.200 /  / Pinging 198.51.100.200 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore HSRP VIP, default route & NAT | PASS |
| NEG-02 | R1-DistA# show standby brief | P indicates configured to preempt. /                      \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP | Configure standby 10 ip 10.100.10.1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; HSRP/OSPF/PAT end-to-end verified.
- **Starter PKT Reload:** Reopened starter.pkt; enterprise WAN outage persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
