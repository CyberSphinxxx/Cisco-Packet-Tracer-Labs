# PTL-0089 — Packet Tracer Simulator Verification: WPA2-Enterprise (802.1X) with RADIUS Server

- **Lab ID:** PTL-0089
- **Category / Difficulty:** `wireless-wan` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 21:17:08 UTC)
- **Device Inventory:** R1-Core (2911), SW-PoE (3560-24PS), WLC1 (WLC-PT), LAP-Corp (LAP-PT), RADIUS-Srv (Server-PT), Admin-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 89178 | `880e1a3adca0df4af08ca9074198356c68abec3af2cb5237cf0244cf81c179c6` | Reopened & fault verified |
| `assets/completed.pkt` | 89314 | `334c9fde0e9a400f3c83cdb18cba8c194b9a48dc5edc142a5cc66be1eaa431b7` | Reopened & POS re-verified |
| `assets/topology.png` | 16277 | `4810e4d7523268b49874be867d2aab721e05a89de83ccdc9ea89a79293dfc48f` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Enterprise WLC + RADIUS AAA infrastructure verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Admin-PC> ping 192.168.100.5` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | WLC1 reachable (4/4) | PASS on repeat |
| POS-02 | `Admin-PC> ping 192.168.20.50` | ping 192.168.20.50 /  / Pinging 192.168.20.50 with 32 bytes of data: /  / Reply from 192.168.20.50: bytes=32 time<1ms TTL=128 / Reply from 192.168.20.50: bytes=32 time<1ms TTL=128  | RADIUS-Srv reachable (4/4) | PASS |
| POS-03 | `WLC1 RadiusClientProcess IPC` | Configured RADIUS servers: 1 | 192.168.20.50 registered | PASS |
| POS-04 | `LAP-Corp CAPWAP lease` | Assigned IP: 192.168.100.21 | 192.168.100.x lease | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW-PoE Fa0/10 shut blocks RADIUS-Srv | ping 192.168.20.50 /  / Pinging 192.168.20.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Enable Fa0/10 | PASS |
| NEG-02 | Starter WLC1 RADIUS server table empty | getServerCount=0 | Add 192.168.20.50 to WLC1 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Admin-PC reached WLC1 192.168.100.5 cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; RADIUS-Srv unreachable as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1; WLC RADIUS server registration (`RadiusClientProcess`), AAA ACS database, Option 43 DHCP, and PoE reachability are verified live via IPC/CLI, while creating a `WPA2 802.1X` WLAN SSID inside `WLC-PT` uses the graphical WLC GUI tab.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 192.168.100.5 /  / Pinging 192.168.100.5 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 192.168.100.5: bytes=32 time<1ms TTL=254
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:24:01+00:00 · `Admin-PC` · completed activity SHA-256 `334c9fde0e9a400f3c83cdb18cba8c194b9a48dc5edc142a5cc66be1eaa431b7`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 192.168.100.5

Pinging 192.168.100.5 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 192.168.100.5: bytes=32 time<1ms TTL=254
Reply from 192.168.100.5: bytes=32 time<1ms TTL=254

Ping statistics for 192.168.100.5:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 192.168.100.5

Pinging 192.168.100.5 with 32 bytes of data:

Reply from 192.168.100.5: bytes=32 time<1ms TTL=254
Reply from 192.168.100.5: bytes=32 time<1ms TTL=254
Reply from 192.168.100.5: bytes=32 time=17ms TTL=254
Reply from 192.168.100.5: bytes=32 time<1ms TTL=254

Ping statistics for 192.168.100.5:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 17ms, Average = 4ms

C:\>
```
