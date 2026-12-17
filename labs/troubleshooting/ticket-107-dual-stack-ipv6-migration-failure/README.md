# PTL-0100: Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure

> **Category:** troubleshooting · **Difficulty:** advanced · **Lab ID:** PTL-0100 · **Document:** reviewed · **Simulator:** tested pass

Diagnose an IPv6 migration regression (`Ticket 107`) where IPv4 (`OSPFv2`) works cleanly between `PC-Dev` and `App-Srv`, while IPv6 fails across three faults: missing `ipv6 unicast-routing` (`R1-Dev`), OSPFv3 Area mismatch (`area 1` on `R2-Prod Gi0/0`), and an outbound `V6_LOCK` traffic filter on `R2-Prod Gi0/1`.

## Learning Objectives
- Re-enable `ipv6 unicast-routing` on `R1-Dev` so OSPFv3 and IPv6 forwarding start
- Realign `R2-Prod Gi0/0` to `ipv6 ospf 1 area 0`
- Remove the blocking `ipv6 traffic-filter V6_LOCK out` on `R2-Prod Gi0/1`

## Prerequisites
- Completion of PTL-0092 (Dual-Stack Multi-Area OSPFv2 and OSPFv3).

## Topology
![Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure Topology](assets/topology.png)

```text
[PC-Dev 10.70.1.10 / 2001:DB8:71::10] --- [R1-Dev] --- [R2-Prod] --- [App-Srv 10.70.2.10 / 2001:DB8:72::10]
```

IPv4 runs normally in `starter.pkt`, proving L1/L2 links work cleanly and isolating the ticket strictly to IPv6 control/data plane settings.

## Addressing Table
| Device | Interface | IPv4 Address | IPv6 Address | Role |
|---|---|---|---|---|
| **PC-Dev** | `Fa0` | `10.70.1.10/24` (`255.255.255.0`) | `2001:DB8:71::10/64` | Dev Host |
| **R1-Dev** | `Gi0/0` | `10.70.1.1/24` (`255.255.255.0`) | `2001:DB8:71::1/64` | Dev GW |
| **R1-Dev** | `Gi0/1` | `10.70.12.1/30` (`255.255.255.252`) | `2001:DB8:7012::1/64` | OSPF Transit |
| **R2-Prod** | `Gi0/0` | `10.70.12.2/30` (`255.255.255.252`) | `2001:DB8:7012::2/64` | OSPF Transit |
| **R2-Prod** | `Gi0/1` | `10.70.2.1/24` (`255.255.255.0`) | `2001:DB8:72::1/64` | Server GW |
| **App-Srv** | `Fa0` | `10.70.2.10/24` (`255.255.255.0`) | `2001:DB8:72::10/64` | App Server |

## Lab Tasks
1. Confirm `PC-Dev -> 10.70.2.10` succeeds while `PC-Dev -> 2001:DB8:72::10` fails in `starter.pkt`.
2. Enable `ipv6 unicast-routing` on `R1-Dev`.
3. Fix `R2-Prod Gi0/0` (`ipv6 ospf 1 area 0`) and remove `ipv6 traffic-filter V6_LOCK out` on `R2-Prod Gi0/1`.

## Configuration Walkthrough
```ios
R1-Dev(config)# ipv6 unicast-routing

R2-Prod(config)# interface GigabitEthernet0/0
R2-Prod(config-if)# ipv6 ospf 1 area 0
R2-Prod(config-if)# interface GigabitEthernet0/1
R2-Prod(config-if)# no ipv6 traffic-filter V6_LOCK out
```

## Verification
- `R1-Dev# show ipv6 ospf neighbor` shows `2.2.2.2 FULL`.
- `PC-Dev> ping 2001:DB8:72::10` achieves 4/4 alongside IPv4 `10.70.2.10`.

## Troubleshooting
- Because IPv4 and IPv6 use independent routing tables and ACL bindings in dual-stack deployments, verify `ipv6 unicast-routing`, OSPFv3 adjacency, and `show ipv6 interface` filters independently.

## Key Takeaways
- Using IPv4 baseline tests immediately confirms physical links and narrows Ticket 107 strictly to IPv6 configuration.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_ospf/configuration/xe-16/iro-xe-16-book/ip6-route-ospfv3.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Dev.txt](configs/R1-Dev.txt), [R2-Prod.txt](configs/R2-Prod.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0100-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0100-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
