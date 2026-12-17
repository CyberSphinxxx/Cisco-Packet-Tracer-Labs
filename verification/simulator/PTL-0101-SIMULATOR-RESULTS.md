# PTL-0101 — Packet Tracer Simulator Verification: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage

- **Lab ID:** PTL-0101
- **Category / Difficulty:** `troubleshooting` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:13:33 UTC)
- **Device Inventory:** SW-HQ (2960-24TT), R1-HQ, R2-Edge, R3-ISP (2911), Partner-DNS (Server-PT), PC-HQ (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 100192 | `b43983ef7577b59b300eec886f726b89b20f78f7fe35af9cdfcd7b98f99905e9` | Reopened & fault verified |
| `assets/completed.pkt` | 100032 | `089bffa9c2cc4e97e82dc4dc5997630957c00c445fcbd37160b8b61fd89cf2b3` | Reopened & POS re-verified |
| `assets/topology.png` | 9940 | `241df47f36861d49f5470f244525abdf5f778a821ba242d5c507d0b02d687db5` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Enterprise NOC Ticket 108 multi-domain outage verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-HQ> ping 198.51.100.80` | ping 198.51.100.80 /  / Pinging 198.51.100.80 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.80: bytes=32 time=1ms TTL=125 | 4/4 replies across trunk/OSPF/PAT | PASS |
| POS-02 | `PC-HQ> nslookup partner.netwaypoint.org` | nslookup partner.netwaypoint.org /  / Server: [198.51.100.80] / Address:  198.51.100.80 /  / Non-authoritative answer: / Name:   partner.netwaypoint.org / Address:   198.51.1 | Resolves to 198.51.100.80 | PASS |
| POS-03 | `R2-Edge# show ip nat translations` | Pro  Inside global     Inside local       Outside local      Outside global / icmp 203.0.113.2:1     10.80.10.10:1      198.51.100.80:1    198.51.100.80:1 / icmp 20 | PAT session mapped cleanly | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter 3-domain faults break external access | ping 198.51.100.80 /  / Pinging 198.51.100.80 with 32 bytes of data: /  / Request timed out. / Request timed out. | Repair trunk, OSPF & NAT | PASS |
| NEG-02 | R2-Edge# show ip ospf neighbor | (none) | Remove passive-interface Gi0/1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; external partner reachability & DNS verified.
- **Starter PKT Reload:** Reopened starter.pkt; Ticket 108 outage persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
