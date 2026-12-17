# PTL-0074: GRE Point-to-Point Tunnel Over WAN

> **Category:** wireless-wan · **Difficulty:** intermediate · **Lab ID:** PTL-0074 · **Document:** reviewed · **Simulator:** tested pass

Encapsulate private LAN subnets (`192.168.10.0/24` and `192.168.20.0/24`) across a public provider core (`ISP-Core`) that holds zero private routes by deploying a point-to-point `Tunnel0` GRE interface.

## Learning Objectives
- Configure `interface Tunnel0` with `tunnel source`, `tunnel destination`, and `tunnel mode gre ip`
- Separate WAN underlay default routing from GRE overlay static routes across `ISP-Core`
- Troubleshoot a misconfigured `tunnel destination` breaking cross-site reachability

## Prerequisites
- Completion of PTL-0009 (Static and Default Routing).

## Topology
![GRE Point-to-Point Tunnel Over WAN Topology](assets/topology.png)

```text
[PC-HQ] 192.168.10.10 --- [R1-HQ] ==(GRE 10.255.0.1/30 -> 10.255.0.2/30)== [R2-Branch] --- [PC-Branch] 192.168.20.10
                                \---- 203.0.113.0/30 ---- [ISP-Core] ---- 198.51.100.0/30 ----/
```

`ISP-Core` routes only public `/30` WAN transit prefixes; private `192.168.10.0/24` and `192.168.20.0/24` packets travel encapsulated inside GRE.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Layer |
|---|---|---|---|---|
| **PC-HQ** | `Fa0` | `192.168.10.10` | `255.255.255.0` | HQ LAN |
| **R1-HQ** | `Gi0/0` | `192.168.10.1` | `255.255.255.0` | HQ Gateway |
| **R1-HQ** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | Underlay WAN |
| **R1-HQ** | `Tunnel0` | `10.255.0.1` | `255.255.255.252` | Overlay GRE |
| **ISP-Core** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | Public WAN |
| **ISP-Core** | `Gi0/1` | `198.51.100.1` | `255.255.255.252` | Public WAN |
| **R2-Branch** | `Gi0/0` | `198.51.100.2` | `255.255.255.252` | Underlay WAN |
| **R2-Branch** | `Gi0/1` | `192.168.20.1` | `255.255.255.0` | Branch Gateway |
| **R2-Branch** | `Tunnel0` | `10.255.0.2` | `255.255.255.252` | Overlay GRE |
| **PC-Branch** | `Fa0` | `192.168.20.10` | `255.255.255.0` | Branch LAN |

## Lab Tasks
1. Verify `ISP-Core` holds zero `192.168.x.x` routes via `show ip route`.
2. Inspect `R1-HQ interface Tunnel0` in `starter.pkt` to spot the invalid `tunnel destination 198.51.100.99`.
3. Update `R1-HQ Tunnel0` to `tunnel destination 198.51.100.2` and verify `PC-HQ -> 192.168.20.10`.

## Configuration Walkthrough
```ios
R1-HQ(config)# interface Tunnel0
R1-HQ(config-if)# tunnel destination 198.51.100.2
```

## Verification
- `R1-HQ# show interfaces Tunnel0` reports `Tunnel0 is up, line protocol is up`.
- `PC-HQ> ping 192.168.20.10` succeeds 4/4 without exposing private LAN prefixes on `ISP-Core`.

## Troubleshooting
- Never advertise a tunnel's public destination IP inside the GRE overlay route table, or recursive routing instability (`%TUN-5-RECURDOWN`) occurs.

## Key Takeaways
- GRE tunnels provide a simple unencrypted IP-in-IP transport supporting multicast and dynamic routing protocols over WAN links.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/interface/configuration/xe-16/ir-xe-16-book/ir-gre-tunnel.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [ISP-Core.txt](configs/ISP-Core.txt), [R1-HQ.txt](configs/R1-HQ.txt), [R2-Branch.txt](configs/R2-Branch.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0074-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0074-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
