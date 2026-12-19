# PTL-0085: Syslog Severity, Authenticated NTP, and FTP Backup

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0085 · **Document:** reviewed · **Simulator:** tested pass

Harden operations telemetry with MD5-authenticated NTP (`ntp authenticate`), severity-filtered Syslog logging (`notifications`), and credentialed IOS FTP config backup parameters toward `Ops-Srv`.

## Learning Objectives
- Synchronize `R1-Core` time via MD5-authenticated NTP (`ntp authentication-key 1 md5 ...`, `ntp trusted-key 1`)
- Filter and ship severity 0–5 events (`logging trap notifications`) to `Ops-Srv` (`10.50.0.10`)
- Configure non-interactive IOS FTP credentials (`ip ftp username/password`) matching `Ops-Srv`

## Prerequisites

- [PTL-0023 · NTP and Syslog Network Monitoring](../ntp-and-syslog-network-monitoring/README.md)

## Topology
![Syslog Severity, Authenticated NTP, and FTP Backup Topology](assets/topology.png)

```text
[R1-Core 10.50.0.1] --- [SW1] --- [Ops-Srv 10.50.0.10] (NTP MD5 + Syslog + FTP)
                             \--- [Admin-PC 10.50.0.20]
```

`Ops-Srv` runs NTP (MD5 key ID `1`), Syslog, and FTP (`netops`/`FtpPass123`); `R1-Core` carries `Loopback99` (`10.99.99.1/32`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Services |
|---|---|---|---|---|
| **R1-Core** | `Gi0/0` | `10.50.0.1` | `255.255.255.0` | NTP/Syslog/FTP Client |
| **R1-Core** | `Loopback99` | `10.99.99.1` | `255.255.255.255` | Event Trigger |
| **Ops-Srv** | `Fa0` | `10.50.0.10` | `255.255.255.0` | NTP + Syslog + FTP |
| **Admin-PC** | `Fa0` | `10.50.0.20` | `255.255.255.0` | Admin Host |

## Lab Tasks

**Correlate three independent services.** Record the router time, the selected time source and the last collector entry before changing anything. Plan one identifiable lab event and a unique backup filename. That gives you separate evidence for timing, log delivery and file transfer.

1. Verify `R1-Core# show ntp status` displays `Clock is unsynchronized` in `starter.pkt`.
2. Re-enable `logging host 10.50.0.10`, `ntp trusted-key 1`, and `ntp server 10.50.0.10 key 1` on `R1-Core`.
3. Confirm `show ntp status` reports `Clock is synchronized` and `Ops-Srv` Syslog receives severity-5 event entries, plus verify `copy running-config ftp:` readiness.

## Configuration Walkthrough

Match the trusted key ID with the selected time source and allow time to synchronize. Then compare the event time with the collector entry and inspect the backup directory. Use only the simulated lab account for the FTP exercise.

```ios
R1-Core(config)# logging host 10.50.0.10
R1-Core(config)# ntp trusted-key 1
R1-Core(config)# ntp server 10.50.0.10 key 1
```

Establish clock synchronization before generating an event. On the client compare the trusted key ID with the association and server settings. Once time is stable, choose an unused interface for a harmless state change and note the device clock.

## Verification

**Targets for your run**

- `R1-Core# show ntp status` reports `Clock is synchronized` to `10.50.0.10`.
- `Ops-Srv` Syslog service captures router interface state changes.

Locate the event by device and time on Ops-Srv. Then check the backup directory independently for a new file with the intended name. A log message about a transfer is insufficient if the stored configuration cannot be read back.

## Troubleshooting

If the clock stays unsynchronized, verify reachability and the authentication agreement. If time works but no event appears, inspect the logging destination and severity threshold. If the file is missing, inspect the transfer response and write permissions independently.

## Key Takeaways
- Accurate authenticated timestamps correlate Syslog audit trails cleanly before configuration backups are archived via FTP.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/bsm/configuration/15-mt/bsm-15-mt-book/bsm-time-calendar-set.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Core.txt](configs/R1-Core.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0085-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0085-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
