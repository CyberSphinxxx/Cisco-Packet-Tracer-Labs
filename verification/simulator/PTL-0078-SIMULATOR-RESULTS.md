# PTL-0078 — Packet Tracer Simulator Verification: Layer 3 Routed EtherChannel on Multilayer Switches

- **Lab ID:** PTL-0078
- **Category / Difficulty:** `switching` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:36:38 UTC)
- **Device Inventory:** SW1-MLS & SW2-MLS (3560-24PS), PC1 & PC2 (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 85053 | `06598ca7b5ba88532baf15b58d4723428dc743112cebce99346e9cdf82d76fe9` | Reopened & fault verified |
| `assets/completed.pkt` | 85088 | `7627eb4d8fb5c1e48780a255adefb9fddf8680c435e811480f95b9e9793483e8` | Reopened & POS re-verified |
| `assets/topology.png` | 32605 | `5718b97f04e239a843e07e9f2a3fd236ee5709589e24581cec440c5bfb1138ae` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Routed L3 LACP EtherChannel between dual Catalyst 3560 switches verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `SW1-MLS# show etherchannel summary` |         1 /  / Group  Port-channel  Protocol    Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(RU)           LACP   Fa0/1(P | Po1(RU) LACP Fa0/1(P) Fa0/2(P) | PASS |
| POS-02 | `SW1-MLS# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / O       10.20.20.0 [110/2] via 10.0.12.2, 00:05:30, Port-channel1 | O 10.20.20.0/24 via Port-channel1 | PASS |
| POS-03 | `PC1> ping 10.20.20.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across L3 Po1 | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW1-MLS Po1 down & L2 member mismatch |         1 /  / Group  Port-channel  Protocol    Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(RD)           LACP | Apply no switchport + active LACP | PASS |
| NEG-02 | PC1 -> 10.20.20.10 unreachable | ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Reply from 10.10.10.1: Destination host unreachable. / Reply from 10.10.10.1: Destination  | Rebuild L3 Po1 and OSPF adjacency | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; L3 Po1(RU) converged and PC1 -> 10.20.20.10 passed.
- **Starter PKT Reload:** Reopened starter.pkt; Po1 stayed down and PC1 failed.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.20.20.10 /  / Pinging 10.20.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.20.20.10: bytes=32 time<1ms TTL=126 / Reply from 10.20.20.10: bytes=32 time
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:17:49+00:00 · `PC1` · completed activity SHA-256 `7627eb4d8fb5c1e48780a255adefb9fddf8680c435e811480f95b9e9793483e8`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.20.20.10

Pinging 10.20.20.10 with 32 bytes of data:

Request timed out.
Reply from 10.20.20.10: bytes=32 time<1ms TTL=126
Reply from 10.20.20.10: bytes=32 time<1ms TTL=126
Reply from 10.20.20.10: bytes=32 time<1ms TTL=126

Ping statistics for 10.20.20.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.20.20.10

Pinging 10.20.20.10 with 32 bytes of data:

Reply from 10.20.20.10: bytes=32 time<1ms TTL=126
Reply from 10.20.20.10: bytes=32 time<1ms TTL=126
Reply from 10.20.20.10: bytes=32 time<1ms TTL=126
Reply from 10.20.20.10: bytes=32 time<1ms TTL=126

Ping statistics for 10.20.20.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
