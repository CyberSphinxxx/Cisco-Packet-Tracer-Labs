# PTL-0075: OSPFv2 Dynamic Routing Over GRE Tunnel

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0075 · **Document:** reviewed · **Simulator:** tested pass

Form an OSPFv2 Area 0 adjacency across a point-to-point GRE `Tunnel0` overlay while isolating WAN underlay default routing so private enterprise LANs converge dynamically without recursive routing loops.

## Learning Objectives
- Configure `ip mtu 1400` and `ip ospf network point-to-point` on `Tunnel0` interfaces
- Form an OSPF `FULL` adjacency across `Tunnel0` while excluding public WAN transit links from OSPF
- Diagnose missing OSPF adjacency over GRE caused by an omitted `network 10.255.1.0 0.0.0.3 area 0` statement

## Prerequisites

- [PTL-0074 · GRE Point-to-Point Tunnel Over WAN](../../wireless-wan/gre-point-to-point-tunnel-over-wan/README.md)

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

**Find the missing layer.** Test the remote WAN endpoint, remote tunnel address and remote LAN in that order. Record the first failure. A functioning tunnel can carry a direct probe even when there is no routing adjacency inside it.

1. Examine `R2-SiteB# show ip ospf neighbor` and `show running-config` in `starter.pkt` (`1.1.1.1` missing because `10.255.1.0/30` is absent from OSPF).
2. Add `network 10.255.1.0 0.0.0.3 area 0` under `R2-SiteB router ospf 1`.
3. Confirm `O 10.22.0.0/24 via 10.255.1.2, Tunnel0` installs cleanly and `PC-SiteA` pings `10.22.0.10`.

## Configuration Walkthrough

The /30 wildcard selects the tunnel interface for OSPF participation. Compare the local address on each end with the selected range. Keep reachability to both outer endpoints independent of routes exchanged through the overlay.

```ios
R2-SiteB(config)# router ospf 1
R2-SiteB(config-router)# network 10.255.1.0 0.0.0.3 area 0
```

Test the tunnel addresses before adding the OSPF network statement. The wildcard selects the tunnel interface for area 0. It does not by itself originate the remote site's workstation subnet. That subnet must enter OSPF at its own end.

## Verification

**Targets for your run**

- `R1-SiteA# show ip ospf neighbor` lists `2.2.2.2` `FULL/ -` on `Tunnel0`.
- `R1-SiteA# show ip route ospf` shows `O 10.22.0.0/24` via `Tunnel0`.

Find the tunnel peer and trace the learned LAN route to its next hop. If the inner peer responds but no neighbor forms, compare the area and passive state on the two tunnel interfaces. Keep the outer transport route independent.

## Troubleshooting

If both tunnel addresses communicate but no neighbor appears, compare area, passive state and interface selection. If the neighbor forms and the tunnel starts flapping, look up the outer destination again. Its next hop must remain on the physical path.

## Key Takeaways
- Keep underlay reachability (static or separate VRF/IGP) strictly decoupled from overlay dynamic routing.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/22327-gre-flap.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [ISP-Wan.txt](configs/ISP-Wan.txt), [R1-SiteA.txt](configs/R1-SiteA.txt), [R2-SiteB.txt](configs/R2-SiteB.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0075-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0075-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
