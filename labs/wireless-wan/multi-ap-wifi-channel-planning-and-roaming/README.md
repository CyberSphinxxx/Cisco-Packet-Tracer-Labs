# PTL-0088: Multi-AP Wi-Fi Channel Planning and Roaming

> **Category:** wireless-wan · **Difficulty:** intermediate · **Lab ID:** PTL-0088 · **Document:** reviewed · **Simulator:** tested pass

Deploy two Extended Service Set (ESS) access points (`AP-West` on Channel `1`, `AP-East` on Channel `11`) broadcasting the unified SSID `CORP-WIFI` with identical WPA2-PSK AES credentials to enable non-overlapping coverage and seamless roaming.

## Learning Objectives
- Configure `AP-West` (Channel `1`) and `AP-East` (Channel `11`) into one ESS (`CORP-WIFI`)
- Match WPA2-PSK AES passphrases across both APs so wireless clients roam seamlessly during AP failover
- Diagnose co-channel contention and credential mismatches breaking ESS client connectivity

## Prerequisites

- [PTL-0066 · Wireless LAN Controller and Managed AP](../wireless-lan-controller-and-managed-ap/README.md)

## Topology
![Multi-AP Wi-Fi Channel Planning and Roaming Topology](assets/topology.png)

```text
                      [R1-GW 192.168.50.1/24]
                                |
                              [SW1]
                 +--------------+--------------+
                 |              |              |
         [AP-West (Ch 1)]   [File-Srv]   [AP-East (Ch 11)]
         "CORP-WIFI"        .50.100       "CORP-WIFI"
               :                                :
       [Laptop-West .50.21]             [Laptop-East .50.22]
```

Both APs share Layer 2 broadcast domain `192.168.50.0/24`, SSID `CORP-WIFI`, and WPA2-PSK AES key `RoamSecret2026` on orthogonal channels `1` and `11`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Wireless / Role |
|---|---|---|---|---|
| **R1-GW** | `Gi0/0` | `192.168.50.1` | `255.255.255.0` | Gateway + DHCP (`CORP_WIFI`) |
| **File-Srv** | `Fa0` | `192.168.50.100` | `255.255.255.0` | Target Server |
| **Laptop-West** | `Wireless0` | `192.168.50.21` | `255.255.255.0` | ESS Client (.21 / DHCP) |
| **Laptop-East** | `Wireless0` | `192.168.50.22` | `255.255.255.0` | ESS Client (.22 / DHCP) |

## Lab Tasks

**Separate association from airtime.** Make a two-column inventory of AP-West and AP-East. Compare the SSID, security mode and client credentials separately from radio channels. A credential mismatch can prevent joining. Shared airtime can affect performance even when a client joins successfully.

1. Inspect `AP-West` and `AP-East` Port 1 settings in `starter.pkt` (`AP-East` overlaps on Channel `1`, and both APs have mismatched PSK `WrongPass99` locking out `CORP-WIFI` clients).
2. Configure `AP-West` on **Channel 1** and `AP-East` on non-overlapping **Channel 11**, both using SSID `CORP-WIFI` and WPA2-PSK AES key `RoamSecret2026`.
3. Re-connect `Laptop-West` and `Laptop-East` via **Desktop -> PC Wireless** / **Config -> Wireless0** to `CORP-WIFI` (`RoamSecret2026`, DHCP from `R1-GW` pool `CORP_WIFI` or `.50.21`/`.50.22`), and verify `ping 192.168.50.100`.

## Configuration Walkthrough

Keep the service identity consistent while assigning the lab's separate channels. Reconnect at each end and note the associated access point, address and gateway. A successful fixed-location connection does not measure handoff delay.

1. Open `AP-West` -> **Config** -> **Port 1**:
   - SSID: `CORP-WIFI`, Channel: `1`, Authentication: `WPA2-PSK` (AES), Pass Phrase: `RoamSecret2026`
2. Open `AP-East` -> **Config** -> **Port 1**:
   - SSID: `CORP-WIFI`, Channel: `11`, Authentication: `WPA2-PSK` (AES), Pass Phrase: `RoamSecret2026`

Give the client a known starting location. Align authentication first and confirm an association before adjusting the channel plan. Two reachable APs can share a channel. A wrong key and contention produce different symptoms and need separate tests.

## Verification

**Targets for your run**

- Both `AP-West` (`Ch 1`) and `AP-East` (`Ch 11`) associate clients cleanly when sharing `CORP-WIFI` and `RoamSecret2026`.
- `Laptop-West -> 192.168.50.100` and `Laptop-East -> 192.168.50.100` pass 4/4.

Track the associated AP while moving the laptop in the simulator. Compare its IP address and a repeated probe on each side. Record a change of AP only if its identity changes. The simulator cannot establish a real building's roaming latency.

## Troubleshooting

If a client cannot join either AP, inspect the saved profile. If it joins only one, compare security at the other. If it joins both but loses its address, follow each wired VLAN path. Avoid inferring real RF coverage or roaming time from a simulator icon.

## Key Takeaways
- Seamless roaming requires identical ESSID, encryption cipher, and authentication credentials across non-overlapping RF channels on a shared subnet.

## References
- https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/technical-reference/wireless-rf-reference-guide.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-GW.txt](configs/R1-GW.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0088-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0088-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
