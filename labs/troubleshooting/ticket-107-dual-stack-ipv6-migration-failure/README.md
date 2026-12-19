# PTL-0100: Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure

> **Category:** troubleshooting · **Difficulty:** advanced · **Lab ID:** PTL-0100 · **Document:** reviewed · **Simulator:** tested pass

A developer can reach 10.70.2.10 but cannot reach 2001:DB8:72::10 on the same server. Identify which parts of this path are shared and where the address families diverge.

## Learning Objectives
- Establish a working IPv4 baseline
- Trace the IPv6 path through the two routers
- Check that both services survive the repair

## Prerequisites

- [PTL-0092 · Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core](../../routing/dual-stack-multi-area-ospfv2-and-ospfv3-core/README.md)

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

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Establish a working IPv4 baseline.
2. Trace the IPv6 path through the two routers.
3. Check that both services survive the repair.

**First hint.** Use numeric probes to avoid fallback between families. At the first router, distinguish a local IPv6 reply from a forwarded request. Next compare IPv6 neighbors and the remote prefix before inspecting the outgoing filter on the server link.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Confirm `PC-Dev -> 10.70.2.10` succeeds while `PC-Dev -> 2001:DB8:72::10` fails in `starter.pkt`.
2. Enable `ipv6 unicast-routing` on `R1-Dev`.
3. Fix `R2-Prod Gi0/0` (`ipv6 ospf 1 area 0`) and remove `ipv6 traffic-filter V6_LOCK out` on `R2-Prod Gi0/1`.

```ios
R1-Dev(config)# ipv6 unicast-routing

R2-Prod(config)# interface GigabitEthernet0/0
R2-Prod(config-if)# ipv6 ospf 1 area 0
R2-Prod(config-if)# interface GigabitEthernet0/1
R2-Prod(config-if)# no ipv6 traffic-filter V6_LOCK out
```

Repeat the two numeric tests after each IPv6 change. First prove that routers can forward, then check the neighbor and learned prefix, and finally compare interface policy with the packet direction. Keep the working IPv4 path unchanged.

## Verification

**Targets for your run**

- `R1-Dev# show ipv6 ospf neighbor` shows `2.2.2.2 FULL`.
- `PC-Dev> ping 2001:DB8:72::10` achieves 4/4 alongside IPv4 `10.70.2.10`.

Prepare a migration report with a column for each protocol. If the neighbor appears but the IPv6 workstation still fails, identify the last responding hop. Successful IPv4 service cannot stand in for the missing IPv6 result.

## Troubleshooting

If the client can reach only the local router, check forwarding and the transit peer. If the remote route exists and packets still disappear near the server, compare the direction of the IPv6 filter with the intended policy. Retest both families after the correction.

## Key Takeaways
- Using IPv4 baseline tests immediately confirms physical links and narrows Ticket 107 strictly to IPv6 configuration.

## References
- https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/ip-routing/b-ip-routing/m_ip6-route-ospfv3-xe.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Dev.txt](configs/R1-Dev.txt), [R2-Prod.txt](configs/R2-Prod.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0100-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0100-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
