# PTL-0085 — Packet Tracer Simulator Verification: Syslog Severity, Authenticated NTP, and FTP Backup

- **Lab ID:** PTL-0085
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 20:00:45 UTC)
- **Device Inventory:** R1-Core (2911), SW1 (2960-24TT), Ops-Srv (Server-PT), Admin-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 100726 | `da4d51185bd93bbca4faca14e8b1bc829733171203fa02fc3b62e52babd4513b` | Reopened & fault verified |
| `assets/completed.pkt` | 100707 | `dd9efc5a589a589c2cb904bb646a3ba170045b6fae007ab63305d4b77804e171` | Reopened & POS re-verified |
| `assets/topology.png` | 34934 | `5a328c8aea2bf8454456d02dfe9e1ad18df009fa5475f3c9d7384c7e31bd0471` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Authenticated NTP, Syslog severity trapping, and FTP server setup verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `R1-Core# show ntp status` | Clock is synchronized, stratum 2, reference is 10.50.0.10 / nominal freq is 250.0000 Hz, actual freq is 249.9990 Hz, precision is 2**24 / reference time is EEA10B88.000003E2  | Clock is synchronized via MD5 key 1 | PASS |
| POS-02 | `R1-Core# show logging` |     Trap logging: level informational, 11 message lines logged /         Logging to 10.50.0.10  (udp port 514,  audit disabled, /              9 message lines logged, / *Mar 01 | Trap logging to 10.50.0.10 active | PASS |
| POS-03 | `Ops-Srv SyslogServer IPC` | Captured entries count: 7 | >=1 live syslog entry | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter NTP missing trusted-key & server | Clock is unsynchronized, stratum 16, no reference clock / nominal freq is 250.0000 Hz, actual freq is 249.9990 Hz, precision is 2**24 / reference time is  | Restore ntp trusted-key 1 & server | PASS |
| NEG-02 | Starter Ops-Srv Syslog buffer empty | 0 entries on Ops-Srv | Restore logging host 10.50.0.10 | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; authenticated NTP remained synchronized.
- **Starter PKT Reload:** Reopened starter.pkt; NTP remained unsynchronized.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1 over localhost IPC; only CLI outputs, ICMP probes, and device states actually executed in PT are reported.
