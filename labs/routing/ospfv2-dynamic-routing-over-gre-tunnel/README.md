# PTL-0075: OSPFv2 Dynamic Routing Over GRE Tunnel

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0075 · **Document:** reviewed · **Simulator:** tested pass

Form an OSPFv2 Area 0 adjacency across a point-to-point GRE `Tunnel0` overlay while isolating WAN underlay default routing so private enterprise LANs converge dynamically without recursive routing loops.

## Learning Objectives
- Configure `ip mtu 1400` and `ip ospf network point-to-point` on `Tunnel0` interfaces
- Form an OSPF `FULL` adjacency across `Tunnel0` while excluding public WAN transit links from OSPF
- Diagnose missing OSPF adjacency over GRE caused by an omitted `network 10.255.1.0 0.0.0.3 area 0` statement

## Prerequisites
- Completion of PTL-0074 (GRE Point-to-Point Tunnel Over WAN).

## Topology
![OSPFv2 Dynamic Routing Over GRE Tunnel Topology](assets/topology.png)

```text
[PC-SiteA] 10.11.0.10/24 --- [R1-SiteA] ==(OSPFv2 over Tunnel0 10.255.1.0/30)== [R2-SiteB] --- [PC-SiteB] 10.22.0.10/24
                                     \---- 203.0.113.4/30 ---- [ISP-Wan] ---- 198.51.100.4/30 ----/
```

Only `10.11.0.0/24`, `10.22.0.0/24`, and `10.255.1.0/30` are advertised into OSPF Area 0; WAN endpoints use static default routes.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-SiteA** | `Fa0` | `10.11.0.10` | `255.255.255.0` | Site A Host |
| **R1-SiteA** | `Gi0/0` | `10.11.0.1` | `255.255.255.0` | Site A LAN |
| **R1-SiteA** | `Gi0/1` | `203.0.113.6` | `255.255.255.252` | Underlay WAN |
| **R1-SiteA** | `Tunnel0` | `10.255.1.1` | `255.255.255.252` | GRE OSPF Link |
| **ISP-Wan** | `Gi0/0` | `203.0.113.5` | `255.255.255.252` | Public Transit |
| **ISP-Wan** | `Gi0/1` | `198.51.100.5` | `255.255.255.252` | Public Transit |
| **R2-SiteB** | `Gi0/0` | `198.51.100.6` | `255.255.255.252` | Underlay WAN |
| **R2-SiteB** | `Gi0/1` | `10.22.0.1` | `255.255.255.0` | Site B LAN |
| **R2-SiteB** | `Tunnel0` | `10.255.1.2` | `255.255.255.252` | GRE OSPF Link |
| **PC-SiteB** | `Fa0` | `10.22.0.10` | `255.255.255.0` | Site B Host |

## Lab Tasks
1. Examine `R2-SiteB# show ip ospf neighbor` and `show running-config` in `starter.pkt` (`1.1.1.1` missing because `10.255.1.0/30` is absent from OSPF).
2. Add `network 10.255.1.0 0.0.0.3 area 0` under `R2-SiteB router ospf 1`.
3. Confirm `O 10.22.0.0/24 via 10.255.1.2, Tunnel0` installs cleanly and `PC-SiteA` pings `10.22.0.10`.

## Configuration Walkthrough
```ios
R2-SiteB(config)# router ospf 1
R2-SiteB(config-router)# network 10.255.1.0 0.0.0.3 area 0
```

## Verification
- `R1-SiteA# show ip ospf neighbor` lists `2.2.2.2` `FULL/ -` on `Tunnel0`.
- `R1-SiteA# show ip route ospf` shows `O 10.22.0.0/24` via `Tunnel0`.

## Troubleshooting
- If the WAN underlay subnet were advertised into OSPF over the tunnel, OSPF's lower cost or longest match could point the tunnel destination back through `Tunnel0` itself.

## Key Takeaways
- Keep underlay reachability (static or separate VRF/IGP) strictly decoupled from overlay dynamic routing.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/generic-routing-encapsulation-gre/25885-recursive-routing.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [ISP-Wan.txt](configs/ISP-Wan.txt), [R1-SiteA.txt](configs/R1-SiteA.txt), [R2-SiteB.txt](configs/R2-SiteB.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0075-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0075-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
