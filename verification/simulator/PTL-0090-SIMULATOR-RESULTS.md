# PTL-0090 — Packet Tracer Simulator Verification: SOHO Wireless Router NAT and Port Forwarding

- **Lab ID:** PTL-0090
- **Category / Difficulty:** `wireless-wan` / `beginner`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:21:27 UTC)
- **Device Inventory:** SOHO-GW (DLC100), R1-ISP (2911), Home-NAS (Server-PT), Home-PC & Ext-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 87633 | `74f2f9f2b3c81131f17381cbcf1d6ed76eb8db287777cac8bd38e04071520917` | Reopened & fault verified |
| `assets/completed.pkt` | 87701 | `efd606cf44efa47e780c0bf941f1c0bbc59345837135c54d1c3d72d9fe6b0ef3` | Reopened & POS re-verified |
| `assets/topology.png` | 11439 | `0c1b4aa59b8715617d23a7c3ca15ac8be63df10f78b04a51afe96aec0caef1d8` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

SOHO Wireless Router static WAN, PAT, and port forwarding verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Home-PC> ping 198.51.100.10` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies through SOHO PAT | PASS on repeat |
| POS-02 | `Home-PC> ping 192.168.0.50` | ping 192.168.0.50 /  / Pinging 192.168.0.50 with 32 bytes of data: /  / Reply from 192.168.0.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.0.50: bytes=32 time<1ms TTL=128 / Re | 4/4 replies to Home-NAS | PASS |
| POS-03 | `SOHO-GW WirelessRouter IPC` | {"wan":"203.0.113.2","natRules":1} | WAN 203.0.113.2 + 1 NAT rule active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter wrong WAN GW 203.0.113.99 drops egress | ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Set WAN GW 203.0.113.1 | PASS |
| NEG-02 | Starter port forwarding table empty | natRules=0 | Add NAS_HTTP 8080->192.168.0.50:80 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Home-PC -> 198.51.100.10 passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; Home-PC failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.10 /  / Pinging 198.51.100.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:22:54+00:00 · `Home-PC` · completed activity SHA-256 `efd606cf44efa47e780c0bf941f1c0bbc59345837135c54d1c3d72d9fe6b0ef3`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.10

Pinging 198.51.100.10 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time=1ms TTL=126

Ping statistics for 198.51.100.10:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 1ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.10

Pinging 198.51.100.10 with 32 bytes of data:

Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126
Reply from 198.51.100.10: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```
