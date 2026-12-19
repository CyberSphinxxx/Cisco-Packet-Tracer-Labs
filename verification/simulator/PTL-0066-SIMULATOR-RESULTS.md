# PTL-0066 — Packet Tracer Simulator Verification: Wireless LAN Controller and Managed AP

- **Lab ID:** PTL-0066
- **Category / Difficulty:** `wireless-wan` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:58:32 UTC)
- **Device Inventory:** R1-Core (2911), SW-PoE (3560-24PS), WLC1 (WLC-PT), LAP-Floor1 (LAP-PT), Admin-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 60031 | `c747e1a9cbb87f7d7536d1e8b82aa60560fd6e931ed10b5b5bc0b64409ee50f3` | Reopened & fault verified |
| `assets/completed.pkt` | 59923 | `728f9aa18ece277ee24f8850a33e076187471500ed3ccdb1ba8bc2057b3f743d` | Reopened & POS re-verified |
| `assets/topology.png` | 39751 | `1f3c0f7f3b37694ba0e25d08c20c7963cd6ffe18eb83a78e2321f7cac6ddcc0c` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Switched PoE CAPWAP control-plane lab verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Admin-PC> ping 192.168.100.5` | Retest on 2026-12-18 · 3/4 → 4/4 replies on successive runs | WLC1 reachable (0% loss) | PASS on repeat |
| POS-02 | `R1-Core# show ip dhcp binding` | IP address       Client-ID/              Lease expiration        Type /                  Hardware address / 192.168.100.21   0030.F206.CC01           --   | LAP-Floor1 leased 192.168.100.21 | PASS |
| POS-03 | `Admin-PC> ping LAP-Floor1` | ping 192.168.100.21 /  / Pinging 192.168.100.21 with 32 bytes of data: /  / Reply from 192.168.100.21: bytes=32 time<1ms TTL=255 / Reply from 192.168.100.21: by | LAP-Floor1 reachable | PASS |
| POS-04 | `R1-Core# show ip dhcp pool` | Pool CAPWAP_MGMT : /  Utilization mark (high/low)    : 100 / 0 /  Subnet size (first/next)       : 0 / 0  /  Total addresses                : 254 /  Leased ad | CAPWAP_MGMT pool active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter SW-PoE Fa0/1 shutdown blocks WLC1 | ping 192.168.100.5 /  / Pinging 192.168.100.5 with 32 bytes of data: /  / Request timed out. / Request timed out. | Run no shutdown on SW-PoE Fa0/1 | PASS |
| NEG-02 | Starter CAPWAP_MGMT omits Option 43 | option 43 absent in running-config | Configure option 43 ip 192.168.100.5 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Admin-PC pinged WLC1 192.168.100.5 cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; WLC1 remained unreachable as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1; WLC-PT Wireless LAN SSID creation uses Packet Tracer's graphical Config tab rather than IOS CLI or IPC methods, so CLI/IPC checks verify PoE power, Option 43 DHCP lease, and management-plane reachability.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 192.168.100.5 /  / Pinging 192.168.100.5 with 32 bytes of data: /  / Request timed out. / Reply from 192.168.100.5: bytes=32 time=1ms TTL=255 / Reply from 19
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:23:30+00:00 · `Admin-PC` · completed activity SHA-256 `728f9aa18ece277ee24f8850a33e076187471500ed3ccdb1ba8bc2057b3f743d`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 192.168.100.5

Pinging 192.168.100.5 with 32 bytes of data:

Request timed out.
Reply from 192.168.100.5: bytes=32 time=4ms TTL=255
Reply from 192.168.100.5: bytes=32 time<1ms TTL=255
Reply from 192.168.100.5: bytes=32 time<1ms TTL=255

Ping statistics for 192.168.100.5:
    Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 4ms, Average = 1ms

C:\>
```

### Attempt 2

```text
ping 192.168.100.5

Pinging 192.168.100.5 with 32 bytes of data:

Reply from 192.168.100.5: bytes=32 time<1ms TTL=255
Reply from 192.168.100.5: bytes=32 time<1ms TTL=255
Reply from 192.168.100.5: bytes=32 time=1ms TTL=255
Reply from 192.168.100.5: bytes=32 time=12ms TTL=255

Ping statistics for 192.168.100.5:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 12ms, Average = 3ms

C:\>
```
