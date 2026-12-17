# PTL-0097: Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0097 · **Document:** reviewed · **Simulator:** tested pass

Repair a multi-VLAN DHCP relay and inter-VLAN routing outage (`Ticket 104`) on Catalyst 3560 distribution switch `SW-Dist` by restoring `ip routing`, enabling administratively shut `Vlan10`, and fixing an erroneous `ip helper-address 10.99.0.99` on `Vlan20`.

## Learning Objectives
- Identify missing `ip routing` on `SW-Dist` preventing inter-VLAN and DHCP server transit
- Re-enable `interface Vlan10` (`no shutdown`) and correct `ip helper-address 10.99.0.2` on `Vlan20`
- Confirm both VLANs receive central DHCP leases from `R1-DHCP` and ping across SVIs

## Prerequisites
- Completion of PTL-0019 (Layer 3 Switch SVIs) and PTL-0059 (DHCP Relay Agent).

## Topology
![Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage Topology](assets/topology.png)

```text
[PC-V10 (DHCP)] --+
                  +-- [SW-Access] ===trunk=== [SW-Dist MLS (SVI 10/20 + Helper)] --- 10.99.0.0/30 --- [R1-DHCP]
[PC-V20 (DHCP)] --+
```

`R1-DHCP` (`10.99.0.2`) serves central scopes `STAFF_POOL` (`10.10.10.0/24`) and `GUEST_POOL` (`10.20.20.0/24`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-V10** | `Fa0` | `10.10.10.11+` (DHCP) | `255.255.255.0` | VLAN 10 Client |
| **PC-V20** | `Fa0` | `10.20.20.11+` (DHCP) | `255.255.255.0` | VLAN 20 Client |
| **SW-Dist** | `Vlan10` | `10.10.10.1` | `255.255.255.0` | VLAN 10 SVI |
| **SW-Dist** | `Vlan20` | `10.20.20.1` | `255.255.255.0` | VLAN 20 SVI |
| **SW-Dist** | `Gi0/2` | `10.99.0.1` | `255.255.255.252` | Relay Egress |
| **R1-DHCP** | `Gi0/0` | `10.99.0.2` | `255.255.255.252` | Central DHCP |

## Lab Tasks
1. Verify `PC-V10` and `PC-V20` fall back to APIPA (`169.254.x.x`) in `starter.pkt`.
2. Enable `ip routing`, execute `no shutdown` on `SW-Dist Vlan10`, and fix `ip helper-address 10.99.0.2` on `Vlan20`.
3. Renew DHCP on both PCs and verify `PC-V10` reaches `PC-V20` across the Layer 3 switch.

## Configuration Walkthrough
```ios
SW-Dist(config)# ip routing
SW-Dist(config)# interface Vlan10
SW-Dist(config-if)# no shutdown
SW-Dist(config-if)# interface Vlan20
SW-Dist(config-if)# no ip helper-address 10.99.0.99
SW-Dist(config-if)# ip helper-address 10.99.0.2
```

## Verification
- `PC-V10` leases `10.10.10.11` and `PC-V20` leases `10.20.20.11` from `R1-DHCP`.
- `PC-V10> ping 10.20.20.11` succeeds 4/4.

## Troubleshooting
- Multilayer switches boot with `ip routing` disabled by default; without it, SVIs act purely as management interfaces and neither forward inter-VLAN traffic nor relay DHCP.

## Key Takeaways
- Centralizing DHCP pools behind `ip helper-address` requires active SVIs, `ip routing`, and matching return static/dynamic routes back to each relayed subnet.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_dhcp/configuration/15-e/dhcp-15-e-book/config-dhcp-relay-agent.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-DHCP.txt](configs/R1-DHCP.txt), [SW-Access.txt](configs/SW-Access.txt), [SW-Dist.txt](configs/SW-Dist.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0097-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0097-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
