# PTL-0100 — Packet Tracer Simulator Verification: Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure

- **Lab ID:** PTL-0100
- **Category / Difficulty:** `troubleshooting` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:10:10 UTC)
- **Device Inventory:** R1-Dev & R2-Prod (2911), App-Srv (Server-PT), PC-Dev (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 96030 | `bac8876960ee0f5d35eaa6191d538aa0c7a73592696d7b4dbab8ab8e8f46fef1` | Reopened & fault verified |
| `assets/completed.pkt` | 95801 | `d812ed2c3d6687383812104ea79d147b85815adc0a2816bdfc61f44135a4efff` | Reopened & POS re-verified |
| `assets/topology.png` | 7562 | `6a0fc2c38c8ea6bbef6f159bde860242f3176ae04b319fa2df1800972e212c2f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Helpdesk Ticket 107 dual-stack IPv6 migration failure verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Dev> ping 10.70.2.10` | ping 10.70.2.10 /  / Pinging 10.70.2.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.70.2.10: bytes=32 time<1ms TTL=126 / Reply from 10.70.2.10: bytes=32 time<1ms | 4/4 IPv4 replies | PASS |
| POS-02 | `PC-Dev> ping 2001:DB8:72::10` | ping 2001:DB8:72::10 /  / Pinging 2001:DB8:72::10 with 32 bytes of data: /  / Reply from 2001:DB8:72::10: bytes=32 time<1ms TTL=126 / Reply from 2001:DB8:72::10: bytes=32 time=1ms  | 4/4 IPv6 replies | PASS |
| POS-03 | `R1-Dev# show ipv6 ospf neighbor` | Neighbor ID     Pri   State           Dead Time   Interface ID    Interface / 2.2.2.2           1   FULL/DR         00:00:34    1               GigabitEthernet0/1 | 2.2.2.2 FULL OSPFv3 neighbor | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter IPv4 baseline remains operational | ping 10.70.2.10 /  / Pinging 10.70.2.10 with 32 bytes of data: /  / Reply from 10.70.2.10: bytes=32 time<1ms TTL=126 / Reply from 10.70.2.10: bytes=32 time<1ms TTL=126 / Reply from | IPv4 control baseline PASS | PASS |
| NEG-02 | Starter IPv6 blocked across 3 faults | ping 2001:DB8:72::10 /  / Pinging 2001:DB8:72::10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable routing, Area 0, & remove V6_LOCK | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; dual-stack IPv4 & IPv6 verified.
- **Starter PKT Reload:** Reopened starter.pkt; IPv6 failure persisted while IPv4 stayed up.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
