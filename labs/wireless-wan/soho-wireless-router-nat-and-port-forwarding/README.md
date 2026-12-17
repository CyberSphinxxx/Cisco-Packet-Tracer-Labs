# PTL-0090: SOHO Wireless Router NAT and Port Forwarding

> **Category:** wireless-wan · **Difficulty:** beginner · **Lab ID:** PTL-0090 · **Document:** reviewed · **Simulator:** tested pass

Configure a consumer/SOHO Home Wireless Router (`DLC100`) with static WAN uplink addressing (`203.0.113.2/30`), LAN NAT overload for wired/wireless clients, WPA2-PSK wireless security (`SOHO-WIFI`), and Single Port Forwarding (`:8080 -> 192.168.0.50:80`).

## Learning Objectives
- Configure `SOHO-GW` WAN Internet port (`203.0.113.2/30`, GW `203.0.113.1`) and LAN gateway (`192.168.0.1/24`)
- Verify automatic outbound NAT from `Home-PC` (`192.168.0.100`) to `Ext-PC` (`198.51.100.10`)
- Publish internal `Home-NAS` web port `80` externally on TCP port `8080` via Single Port Forwarding

## Prerequisites
- Completion of PTL-0018 (NAT and PAT Fundamentals).

## Topology
![SOHO Wireless Router NAT and Port Forwarding Topology](assets/topology.png)

```text
[Home-PC 192.168.0.100] --+
                          +-- [SOHO-GW DLC100] --- 203.0.113.0/30 --- [R1-ISP] --- [Ext-PC 198.51.100.10]
[Home-NAS .0.50:80]     --+
```

`SOHO-GW` NATs `192.168.0.0/24` behind WAN IP `203.0.113.2` and forwards external TCP `:8080` requests to `Home-NAS` (`192.168.0.50:80`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **Home-PC** | `Fa0` | `192.168.0.100` | `255.255.255.0` | Internal Client |
| **Home-NAS** | `Fa0` | `192.168.0.50` | `255.255.255.0` | HTTP Target `:80` |
| **SOHO-GW** | `Vlan1 (LAN)` | `192.168.0.1` | `255.255.255.0` | LAN Gateway |
| **SOHO-GW** | `Internet (WAN)` | `203.0.113.2` | `255.255.255.252` | Static WAN |
| **R1-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP Edge |
| **R1-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Public Server LAN |
| **Ext-PC** | `Fa0` | `198.51.100.10` | `255.255.255.0` | External Host |

## Lab Tasks
1. Observe `Home-PC -> 198.51.100.10` fails in `starter.pkt` (`SOHO-GW` has wrong WAN gateway `203.0.113.99` and zero port-forwarding rules).
2. Open `SOHO-GW` -> **GUI -> Setup -> Basic Setup**: set WAN Default Gateway to `203.0.113.1`.
3. Under **Applications & Gaming -> Single Port Forwarding**, add `NAS_HTTP` external port `8080` -> internal `80` (`192.168.0.50`).

## Configuration Walkthrough
1. `SOHO-GW` **GUI -> Setup -> Basic Setup**:
   - Internet Connection Type: `Static IP`, IP `203.0.113.2`, Mask `255.255.255.252`, Default Gateway `203.0.113.1`
2. `SOHO-GW` **GUI -> Applications & Gaming -> Single Port Forwarding**:
   - Application: `NAS_HTTP`, External `8080`, Internal `80`, Protocol `TCP`, IP `192.168.0.50`, Enabled `checked`

## Verification
- `Home-PC> ping 198.51.100.10` passes 4/4 via automatic SOHO PAT.
- `SOHO-GW` port-forward rule table holds `NAS_HTTP` (`8080 -> 192.168.0.50:80`).

## Troubleshooting
- Always verify the SOHO router's WAN default gateway matches the upstream ISP interface IP (`203.0.113.1`) and confirm internal services bind a static LAN reservation or IP (`192.168.0.50`).

## Key Takeaways
- SOHO routers automate outbound PAT while exposing explicit inbound services only via Port Forwarding or DMZ entries.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/13772-12.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-ISP.txt](configs/R1-ISP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0090-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0090-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
