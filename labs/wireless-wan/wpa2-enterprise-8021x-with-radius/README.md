# PTL-0089: WPA2-Enterprise (802.1X) with RADIUS Server

> **Category:** wireless-wan · **Difficulty:** advanced · **Lab ID:** PTL-0089 · **Document:** reviewed · **Simulator:** tested pass

Integrate a Cisco `WLC-PT` wireless controller and `LAP-PT` access point with an enterprise AAA RADIUS server (`192.168.20.50`, `RadSharedSecret1`) across segmented Management (`VLAN 10`) and Authentication (`VLAN 20`) networks.

## Learning Objectives
- Provision `RADIUS-Srv` (`192.168.20.50`) with AAA RADIUS client `WLC1` (`192.168.100.5`) and user `alice`
- Register `192.168.20.50:1645` in `WLC1` `RadiusClientProcess` with matching shared secret `RadSharedSecret1`
- Verify CAPWAP Option 43 DHCP lease and inter-VLAN reachability between `WLC1` and `RADIUS-Srv`

## Prerequisites
- Completion of PTL-0066 (Wireless LAN Controller) and PTL-0063 (AAA TACACS+/RADIUS).

## Topology
![WPA2-Enterprise (802.1X) with RADIUS Server Topology](assets/topology.png)

```text
                      [R1-Core] (Gi0/0.10: .100.1 | Gi0/0.20: .20.1)
                          | dot1q trunk
                      [SW-PoE]
              +-----------+-----------+-----------+
              |                       |           |
       [WLC1 .100.5]            [RADIUS-Srv]  [Admin-PC]
              |                   .20.50        .20.20
       [LAP-Corp .100.x]
```

`WLC1` authenticates wireless 802.1X users against `RADIUS-Srv` (`192.168.20.50`) over inter-VLAN routing on `R1-Core`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **R1-Core** | `Gi0/0.10` | `192.168.100.1` | `255.255.255.0` | CAPWAP GW |
| **R1-Core** | `Gi0/0.20` | `192.168.20.1` | `255.255.255.0` | RADIUS GW |
| **WLC1** | `Vlan1` | `192.168.100.5` | `255.255.255.0` | RADIUS Client |
| **RADIUS-Srv** | `Fa0` | `192.168.20.50` | `255.255.255.0` | AAA Server |
| **Admin-PC** | `Fa0` | `192.168.20.20` | `255.255.255.0` | Mgmt Host |

## Lab Tasks
1. Verify `Admin-PC -> 192.168.20.50` fails in `starter.pkt` (`SW-PoE Fa0/10` shut down) and `WLC1` lacks a configured RADIUS server.
2. Execute `no shutdown` on `SW-PoE Fa0/10`.
3. In `WLC1` **Controller -> Security -> RADIUS Authentication**, add `192.168.20.50` with secret `RadSharedSecret1` and create the `802.1X` WLAN profile via WLC GUI.

## Configuration Walkthrough
```ios
SW-PoE(config)# interface FastEthernet0/10
SW-PoE(config-if)# no shutdown
```

## Verification
- `Admin-PC> ping 192.168.100.5` (`WLC1`) and `192.168.20.50` (`RADIUS-Srv`) pass.
- `WLC1 RadiusClientProcess` stores 1 active RADIUS server entry and `LAP-Corp` receives CAPWAP lease `192.168.100.21`.

## Troubleshooting
- Ensure RADIUS shared secrets match character-for-character on both the WLC RADIUS server table and the ACS/AAA server client database.

## Key Takeaways
- WPA2-Enterprise centralizes user credentials on RADIUS so stolen devices or departed staff can be revoked without rotating a shared site-wide PSK.

## References
- https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/70333-wpa2-radius.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Core.txt](configs/R1-Core.txt), [SW-PoE.txt](configs/SW-PoE.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0089-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0089-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
