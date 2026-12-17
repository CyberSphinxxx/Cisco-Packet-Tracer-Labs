# PTL-0084: Static PAT (Port Forwarding) for Internal Services

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0084 · **Document:** reviewed · **Simulator:** tested pass

Publish two separate internal HTTP servers (`172.16.10.10` and `172.16.10.20`) behind a single public WAN interface IP (`203.0.113.2`) using TCP Static PAT port forwarding (`80` and `8080`).

## Learning Objectives
- Configure `ip nat inside source static tcp` bindings mapping TCP `:80` and `:8080` to distinct internal hosts
- Verify persistent static protocol/port entries in `show ip nat translations`
- Diagnose missing port-forwarding rules blocking inbound TCP service exposure

## Prerequisites
- Completion of PTL-0083 (Dynamic NAT Pool Versus Overload).

## Topology
![Static PAT (Port Forwarding) for Internal Services Topology](assets/topology.png)

```text
[DMZ-Web 172.16.10.10:80] --+
                             +-- [SW1] --- [R1-Edge (203.0.113.2:80 & :8080)] --- [R2-ISP] --- [Ext-Client 198.51.100.10]
[DMZ-Portal .10.20:80]     --+
```

`R1-Edge` maps WAN `203.0.113.2:80 -> 172.16.10.10:80` and `203.0.113.2:8080 -> 172.16.10.20:80` simultaneously.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Port Mapping |
|---|---|---|---|---|
| **DMZ-Web** | `Fa0` | `172.16.10.10` | `255.255.255.0` | Public `:80 -> :80` |
| **DMZ-Portal** | `Fa0` | `172.16.10.20` | `255.255.255.0` | Public `:8080 -> :80` |
| **R1-Edge** | `Gi0/0` | `172.16.10.1` | `255.255.255.0` | `ip nat inside` |
| **R1-Edge** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` |
| **R2-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP WAN |
| **R2-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Client LAN |
| **Ext-Client** | `Fa0` | `198.51.100.10` | `255.255.255.0` | External Browser |

## Lab Tasks
1. Check `R1-Edge# show ip nat translations` in `starter.pkt` (`203.0.113.2:80` and `:8080` rules missing).
2. Add both `ip nat inside source static tcp` port-forwarding rules on `R1-Edge`.
3. Verify persistent static TCP translation entries and test external browser access from `Ext-Client` to `http://203.0.113.2` and `http://203.0.113.2:8080`.

## Configuration Walkthrough
```ios
R1-Edge(config)# ip nat inside source static tcp 172.16.10.10 80 203.0.113.2 80
R1-Edge(config)# ip nat inside source static tcp 172.16.10.20 80 203.0.113.2 8080
```

## Verification
- `R1-Edge# show ip nat translations` displays both `tcp 203.0.113.2:80 -> 172.16.10.10:80` and `tcp 203.0.113.2:8080 -> 172.16.10.20:80`.
- `Ext-Client` reaches `203.0.113.2` cleanly.

## Troubleshooting
- Using one-to-one `ip nat inside source static <private> <public>` hijacks all ports for one server; include `tcp <lport> ... <gport>` to share a single public IP across services.

## Key Takeaways
- Static PAT allows multiple internal servers to remain private behind a single public WAN address.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_nat/configuration/15-mt/nat-15-mt-book/iadnat-addr-consv.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [R2-ISP.txt](configs/R2-ISP.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0084-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0084-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
