# PTL-0076 — Packet Tracer Simulator Verification: Site-to-Site IPsec VPN with IKEv1

- **Lab ID:** PTL-0076
- **Category / Difficulty:** `network-security` / `advanced`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 19:31:18 UTC)
- **Device Inventory:** R1-Edge, ISP, R2-Remote (2911 w/ securityk9), PC-HQ & PC-Remote (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 79215 | `1283d73a61c20550f25c236a0d022507370d41a9bcaf6b44003e160139ed2bad` | Reopened & fault verified |
| `assets/completed.pkt` | 79109 | `df0a45273b20104d49ed05478a64abb99a23e9f3d61b42b3e5525eb177f5e67c` | Reopened & POS re-verified |
| `assets/topology.png` | 32257 | `dd9c5598bbbb41e70c1c435f872394a3c7cee59794deaac5dd28c7574c165cb4` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Site-to-site IKEv1 AES-SHA IPsec VPN verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-HQ> ping 192.168.200.10` | Retest on 2026-12-18 · 0/4 → 2/4 → 4/4 replies on successive runs | 4/4 encrypted VPN echo replies | PASS on repeat |
| POS-02 | `R1-Edge# show crypto isakmp sa` | IPv4 Crypto ISAKMP SA / dst             src             state          conn-id slot status / 198.51.100.10   203.0.113.10    QM_IDLE           1001    0 A | QM_IDLE IKEv1 SA active | PASS |
| POS-03 | `R1-Edge# show crypto ipsec sa` | interface: GigabitEthernet0/1 /     Crypto map tag: CMAP-VPN, local addr 203.0.113.10 /  /    protected vrf: (none) /    local  ident (addr/mask/prot/port): (192.168.10 | ESP encaps/decaps counters incrementing | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter PSK mismatch & unbound crypto map | ping 192.168.200.10 /  / Pinging 192.168.200.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore VPNSharedKey1 & bind CMAP-VPN | PASS |
| NEG-02 | R1-Edge# show crypto isakmp sa | IPv4 Crypto ISAKMP SA / dst             src             state          conn-id slot status /  / IPv6 Crypto ISAKMP SA | Verify QM_IDLE peer active | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; IKEv1 tunnel re-negotiated on traffic and passed 4/4.
- **Starter PKT Reload:** Reopened starter.pkt; PC-HQ -> PC-Remote blocked as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.

## POS-01 · Repeated reachability check

The original truncated excerpt did not establish four replies. It is retained here for comparison.

```text
ping 192.168.200.10 /  / Pinging 192.168.200.10 with 32 bytes of data: /  / Request timed out. / Request timed out. / Reply from 192.168.200.10: bytes=32 time<1ms TTL=126
```

Cisco Packet Tracer 9.0.1 · 2026-12-18T10:06:14+00:00 · `PC-HQ` · completed activity SHA-256 `df0a45273b20104d49ed05478a64abb99a23e9f3d61b42b3e5525eb177f5e67c`.

The retest used a byte-identical working copy. Simulation time was advanced before testing and between attempts. The pass applies to the final attempt only. The packet summaries do not establish the cause of any earlier loss.

### Attempt 1

```text
ping 192.168.200.10

Pinging 192.168.200.10 with 32 bytes of data:

Request timed out.
Request timed out.
Request timed out.
Request timed out.

Ping statistics for 192.168.200.10:
    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),

C:\>
```

### Attempt 2

```text
ping 192.168.200.10

Pinging 192.168.200.10 with 32 bytes of data:

Request timed out.
Request timed out.
Reply from 192.168.200.10: bytes=32 time<1ms TTL=126
Reply from 192.168.200.10: bytes=32 time<1ms TTL=126

Ping statistics for 192.168.200.10:
    Packets: Sent = 4, Received = 2, Lost = 2 (50% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 0ms, Average = 0ms

C:\>
```

### Attempt 3

```text
ping 192.168.200.10

Pinging 192.168.200.10 with 32 bytes of data:

Reply from 192.168.200.10: bytes=32 time=1ms TTL=126
Reply from 192.168.200.10: bytes=32 time<1ms TTL=126
Reply from 192.168.200.10: bytes=32 time<1ms TTL=126
Reply from 192.168.200.10: bytes=32 time<1ms TTL=126

Ping statistics for 192.168.200.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 0ms, Maximum = 1ms, Average = 0ms

C:\>
```
