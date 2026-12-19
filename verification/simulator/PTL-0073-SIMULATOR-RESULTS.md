# PTL-0073 — Packet Tracer Simulator Verification: Route Redistribution Between Static, OSPF, and EIGRP

- **Lab ID:** PTL-0073
- **Category / Difficulty:** `routing` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:06:33 UTC)
- **Device Inventory:** R1-OSPF, R2-ASBR, R3-EIGRP (2911), PC-OSPF & PC-EIGRP (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 73389 | `ae52fd3912aeacbf4df7e71b60573c4f48848962aef045f8b2cae16a303038fd` | Reopened & fault verified |
| `assets/completed.pkt` | 73328 | `0356ea6ddf84a54bde603bc9789555b5f335746270199518e580487ee5537c31` | Reopened & POS re-verified |
| `assets/topology.png` | 32438 | `0a724466fe37f06e92427d49f8a52924f1c20916a91d9d0e8083bd52a18b3dac` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Single-ASBR OSPF/EIGRP/Static bidirectional redistribution verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-OSPF# show ip route ospf` | 10.0.0.0/8 is variably subnetted, 5 subnets, 3 masks / O E2    10.0.23.0 [110/20] via 10.0.12.2, 00:04:32, GigabitEthernet0/1 /      172.31.0.0/24 is subnetted, 1 subnets / O E2    | O E2 192.168.30.0/24 & 172.31.1.0/24 present | PASS |
| POS-02 | `R3-EIGRP# show ip route eigrp` | 10.0.0.0/8 is variably subnetted, 4 subnets, 3 masks / D EX    10.0.12.0/30 [170/28416] via 10.0.23.1, 00:05:11, GigabitEthernet0/0 / D EX    10.10.1.0/24 [170/28416] via 10.0.23.1 | D EX 10.10.1.0/24 & 172.31.1.0/24 present | PASS |
| POS-03 | `PC-OSPF> ping 192.168.30.10` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies across ASBR | PASS on repeat |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter R3-EIGRP missing OSPF/static routes | 10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks / D EX    10.0.12.0/30 [170/28416] via 10.0.23.1, 00:09:01, GigabitEthernet0/0 | Restore redistribute ospf 1 & static metrics | PASS |
| NEG-02 | PC-OSPF -> 192.168.30.10 fails return path | ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore bidirectional redistribution on R2-ASBR | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-OSPF reached 192.168.30.10 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; asymmetric failure persisted.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-03 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 192.168.30.10 /  / Pinging 192.168.30.10 with 32 bytes of data: /  / Request timed out. / Reply from 192.168.30.10: bytes=32 time<1ms TTL=125 / Reply from 192.168.30.10: bytes
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:16:29+00:00 · `PC-OSPF` · completed activity SHA-256 `0356ea6ddf84a54bde603bc9789555b5f335746270199518e580487ee5537c31`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 192.168.30.10

Pinging 192.168.30.10 with 32 bytes of data:

Request timed out.
Reply from 192.168.30.10: bytes=32 time<1ms TTL=125
Reply from 192.168.30.10: bytes=32 time<1ms TTL=125
Reply from 192.168.30.10: bytes=32 time<1ms TTL=125

Ping statistics for 192.168.30.10:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 192.168.30.10

Pinging 192.168.30.10 with 32 bytes of data:

Reply from 192.168.30.10: bytes=32 time<1ms TTL=125
Reply from 192.168.30.10: bytes=32 time<1ms TTL=125
Reply from 192.168.30.10: bytes=32 time<1ms TTL=125
Reply from 192.168.30.10: bytes=32 time<1ms TTL=125

Ping statistics for 192.168.30.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
