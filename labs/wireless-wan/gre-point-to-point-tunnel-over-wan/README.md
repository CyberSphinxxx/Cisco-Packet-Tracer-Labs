# PTL-0074: GRE Point-to-Point Tunnel Over WAN

> **Category:** wireless-wan · **Difficulty:** intermediate · **Lab ID:** PTL-0074 · **Document:** reviewed · **Simulator:** tested pass

Encapsulate private LAN subnets (`192.168.10.0/24` and `192.168.20.0/24`) across a public provider core (`ISP-Core`) that holds zero private routes by deploying a point-to-point `Tunnel0` GRE interface.

## Learning Objectives
- Configure `interface Tunnel0` with `tunnel source`, `tunnel destination`, and `tunnel mode gre ip`
- Separate WAN underlay default routing from GRE overlay static routes across `ISP-Core`
- Troubleshoot a misconfigured `tunnel destination` breaking cross-site reachability

## Prerequisites

- [PTL-0001 · Dual-Stack IPv4 and IPv6 Static Routing](../../routing/dual-stack-static-routing/README.md)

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

**Trace the outer and inner packets.** Draw an outer path between WAN addresses and an inner path between private subnets. Look up the far WAN address before checking the tunnel. The provider needs a route for the outer packet and can forward it without learning either private LAN.

1. Verify `ISP-Core` holds zero `192.168.x.x` routes via `show ip route`.
2. Inspect `R1-HQ interface Tunnel0` in `starter.pkt` to spot the invalid `tunnel destination 198.51.100.99`.
3. Update `R1-HQ Tunnel0` to `tunnel destination 198.51.100.2` and verify `PC-HQ -> 192.168.20.10`.

## Configuration Walkthrough

Compare each tunnel destination with the opposite source. An apparently active tunnel interface alone cannot establish two-way forwarding. Test the peer tunnel address and only then the far LAN.

```ios
R1-HQ(config)# interface Tunnel0
R1-HQ(config-if)# tunnel destination 198.51.100.2
```

On R1-HQ look up 198.51.100.2 in the ordinary routing table before editing the tunnel. It must remain reachable through the WAN independently of the tunnel. Compare the configured destination with the far router's source interface.

## Verification

**Targets for your run**

- `R1-HQ# show interfaces Tunnel0` reports `Tunnel0 is up, line protocol is up`.
- `PC-HQ> ping 192.168.20.10` succeeds 4/4 without exposing private LAN prefixes on `ISP-Core`.

Probe the outer endpoint, then the inner peer, then the remote LAN. If only the last fails, check routes and the remote workstation gateway. Reaching the tunnel address proves neither complete LAN routing nor confidentiality.

## Troubleshooting

If the outer address fails, inspect the WAN next hop. If it works and the inner peer fails, compare the endpoint pair in both directions. If the peer works but the workstation fails, look for a private route via the tunnel and a corresponding reverse route.

## Key Takeaways
- GRE tunnels provide a simple unencrypted IP-in-IP transport supporting multicast and dynamic routing protocols over WAN links.

## References
- https://www.rfc-editor.org/rfc/rfc2784

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [ISP-Core.txt](configs/ISP-Core.txt), [R1-HQ.txt](configs/R1-HQ.txt), [R2-Branch.txt](configs/R2-Branch.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0074-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0074-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
