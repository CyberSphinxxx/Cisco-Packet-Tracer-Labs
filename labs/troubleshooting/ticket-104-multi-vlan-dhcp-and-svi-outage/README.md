# PTL-0097: Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0097 · **Document:** reviewed · **Simulator:** tested pass

Workstations in two departments have self-assigned addresses. The help desk needs to know whether one shared service or two different access paths account for the failures.

## Learning Objectives
- Compare lease acquisition in two VLANs
- Follow a request to the central server
- Test routing between the assigned subnets

## Prerequisites

- [PTL-0019 · Layer 3 Switch SVIs and Routed Ports](../../routing/layer-3-switch-svis-and-routed-ports/README.md)
- [PTL-0052 · DHCP Helper-Address Multi-Subnet Troubleshooting](../../network-services/dhcp-relay-troubleshooting-across-vlans/README.md)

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

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Compare lease acquisition in two VLANs.
2. Follow a request to the central server.
3. Test routing between the assigned subnets.

**First hint.** Record the state of both gateway interfaces, the switch forwarding configuration and the relay destination for each VLAN. Renew one PC at a time and watch which request can reach 10.99.0.2. Keep the first working lease as a control.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Verify `PC-V10` and `PC-V20` fall back to APIPA (`169.254.x.x`) in `starter.pkt`.
2. Enable `ip routing`, execute `no shutdown` on `SW-Dist Vlan10`, and fix `ip helper-address 10.99.0.2` on `Vlan20`.
3. Renew DHCP on both PCs and verify `PC-V10` reaches `PC-V20` across the Layer 3 switch.

```ios
SW-Dist(config)# ip routing
SW-Dist(config)# interface Vlan10
SW-Dist(config-if)# no shutdown
SW-Dist(config-if)# interface Vlan20
SW-Dist(config-if)# no ip helper-address 10.99.0.99
SW-Dist(config-if)# ip helper-address 10.99.0.2
```

Treat the two rooms as separate clients of a common service. Restore the gateway state and check which client first obtains a lease. Follow the remaining request from its incoming SVI to the relay destination. Avoid changing a working pool to repair a misdirected request.

## Verification

**Targets for your run**

- `PC-V10` leases `10.10.10.11` and `PC-V20` leases `10.20.20.11` from `R1-DHCP`.
- `PC-V10> ping 10.20.20.11` succeeds 4/4.

Compare each actual lease with the matching server binding. Use the issued addresses for the cross-VLAN check if they differ from the reference. A different host suffix is acceptable when the mask, subnet, default router and binding agree.

## Troubleshooting

If only VLAN 10 fails, inspect its SVI and active member ports. If only VLAN 20 fails, compare the relay address and the scope selected for that subnet. If leases work but interdepartmental traffic fails, trace forwarding between the SVIs.

## Key Takeaways
- Centralizing DHCP pools behind `ip helper-address` requires active SVIs, `ip routing`, and matching return static/dynamic routes back to each relayed subnet.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/dynamic-address-allocation-resolution/27470-100.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-DHCP.txt](configs/R1-DHCP.txt), [SW-Access.txt](configs/SW-Access.txt), [SW-Dist.txt](configs/SW-Dist.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0097-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0097-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
