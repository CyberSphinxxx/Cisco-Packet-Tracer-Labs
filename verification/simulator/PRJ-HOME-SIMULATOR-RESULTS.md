# PRJ-HOME — Packet Tracer Simulator Verification: Capstone Project: Secure Home & Small Office Network

- **Lab ID:** PRJ-HOME
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:29:41 UTC)
- **Device Inventory:** SOHO-GW (DLC100), AP-Home (AccessPoint-PT), R1-ISP (2911), NAS-Srv & Cloud-DNS (Server-PT), PC-Work (PC-PT), Laptop-WiFi (Laptop-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 116637 | `71e7d76cf64c5f09b501d42ff86a2c7247f2c706cbcf35988b44d5cb98f25700` | Reopened & fault verified |
| `assets/completed.pkt` | 116699 | `176fabd84def702fbafa509f5410f7e64b49079a05d2ce25ad9c48d4cdf96b9f` | Reopened & POS re-verified |
| `assets/topology.png` | 16987 | `0d250dba640673de68d65511723248563b4581eb0db5a012d404c0f497e53fea` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Secure Home/SOHO wired + WPA2-PSK + NAT + DNS capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-Work> ping 198.51.100.53` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via SOHO PAT | PASS on repeat |
| POS-02 | `Laptop-WiFi> ping 192.168.0.50` | ping 192.168.0.50 /  / Pinging 192.168.0.50 with 32 bytes of data: /  / Reply from 192.168.0.50: bytes=32 time=20ms TTL=128 / Reply from 192.168.0.50: bytes=32 time=13ms TTL=128 /  | 4/4 replies over WPA2-PSK | PASS |
| POS-03 | `PC-Work> nslookup cloud.netwaypoint.com` | Retest on 2026-12-18 · `cloud.netwaypoint.com` returned `198.51.100.53` after 2 DNS timeouts | Resolves 198.51.100.53 | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter bad WAN GW blocks Cloud-DNS | ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Request timed out. / Request timed out. | Set WAN GW 203.0.113.1 | PASS |
| NEG-02 | Starter wrong PSK disconnects Laptop-WiFi | ping 192.168.0.50 /  / Pinging 192.168.0.50 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore HomeSafe2026! | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; PC-Work reached Cloud-DNS cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & Wi-Fi failures persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 198.51.100.53 /  / Pinging 198.51.100.53 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:26:32+00:00 · `PC-Work` · completed activity SHA-256 `176fabd84def702fbafa509f5410f7e64b49079a05d2ce25ad9c48d4cdf96b9f`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 198.51.100.53

Pinging 198.51.100.53 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.53:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 2

```text
ping 198.51.100.53

Pinging 198.51.100.53 with 32 bytes of data:

Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126
Reply from 198.51.100.53: bytes=32 time<1ms TTL=126

Ping statistics for 198.51.100.53:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

## POS-03 · DNS lookup retest

Packet Tracer 9.0.1 on PC-Work, started 2026-12-18T10:37:13+00:00. The completed file matched the SHA-256 above.

Previous excerpt for comparison, superseded by the capture below.

```text
nslookup cloud.netwaypoint.com /  / Server: [198.51.100.53] / Address:  198.51.100.53 /  / Non-authoritative answer: / Name:   cloud.netwaypoint.com / Address:   19
```

Lookup 1

```text
nslookup cloud.netwaypoint.com

Server: [198.51.100.53]
Address:  198.51.100.53
DNS request timed out.
	timeout was 15000 milli seconds.
DNS request timed out.
	timeout was 15000 milli seconds.

Server: [198.51.100.53]
Address:  198.51.100.53

Non-authoritative answer:
Name:   cloud.netwaypoint.com
Address:   198.51.100.53

C:\>
```
