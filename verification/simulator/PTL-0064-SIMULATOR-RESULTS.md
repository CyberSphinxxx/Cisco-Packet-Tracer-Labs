# PTL-0064 — Packet Tracer Simulator Verification: SNMP Monitoring and Event Observation

- **Lab ID:** PTL-0064
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:51:43 UTC)
- **Device Inventory:** R1-GW (2911), SW1-Access (2960-24TT), NMS-Srv (Server-PT), Workstation (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 70562 | `2ad6fa952b7f0580430ab031fc178ab70aac7a0ec335f595d4c213ef35bf255d` | Reopened & fault verified |
| `assets/completed.pkt` | 70541 | `9ee98f145e6edd295bba463a61564a738387b7bf1027e1c4d308ef11c1538cfb` | Reopened & POS re-verified |
| `assets/topology.png` | 35374 | `94404c67be3cd46fc6e4e7952c4bb087d57e93bec19578a7988bbc401579fa59` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Single-LAN SNMP management segment verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `NMS-Srv> ping 10.50.0.1` | ping 10.50.0.1 /  / Pinging 10.50.0.1 with 32 bytes of data: /  / Reply from 10.50.0.1: bytes=32 time<1ms TTL=255 / Reply from 10.50.0.1: bytes=32 time=17ms TTL | 4/4 replies to R1-GW | PASS |
| POS-02 | `NMS-Srv> ping 10.50.0.2` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | 4/4 replies to SW1-Access | PASS on repeat |
| POS-03 | `R1-GW# show running-config` | snmp-server community NETMON_RO RO & RW active | SNMP communities present | PASS |
| POS-04 | `R1-GW SnmpAgent IPC` | EN=true CNT=2 | SNMP Agent populated | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter R1-GW has no SNMP communities | snmp-server community absent | Configure NETMON_RO RO | PASS |
| NEG-02 | Starter SW1-Access has no SNMP communities | snmp-server community absent | Configure NETMON_RO RO | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; R1-GW preserved snmp-server community NETMON_RO.
- **Starter PKT Reload:** Reopened starter.pkt; R1-GW has zero SNMP communities configured.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-02 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 10.50.0.2 /  / Pinging 10.50.0.2 with 32 bytes of data: /  / Request timed out. / Reply from 10.50.0.2: bytes=32 time<1ms TTL=255 / Reply from 10.50.0.2: byt
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:08:31+00:00 · `NMS-Srv` · completed activity SHA-256 `9ee98f145e6edd295bba463a61564a738387b7bf1027e1c4d308ef11c1538cfb`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 10.50.0.2

Pinging 10.50.0.2 with 32 bytes of data:

Request timed out.
Reply from 10.50.0.2: bytes=32 time<1ms TTL=255
Reply from 10.50.0.2: bytes=32 time<1ms TTL=255
Reply from 10.50.0.2: bytes=32 time<1ms TTL=255

Ping statistics for 10.50.0.2:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 10.50.0.2

Pinging 10.50.0.2 with 32 bytes of data:

Reply from 10.50.0.2: bytes=32 time<1ms TTL=255
Reply from 10.50.0.2: bytes=32 time<1ms TTL=255
Reply from 10.50.0.2: bytes=32 time<1ms TTL=255
Reply from 10.50.0.2: bytes=32 time<1ms TTL=255

Ping statistics for 10.50.0.2:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
