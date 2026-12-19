# PTL-0101: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage

> **Category:** troubleshooting · **Difficulty:** advanced · **Lab ID:** PTL-0101 · **Document:** reviewed · **Simulator:** tested pass

PC-HQ cannot contact the partner at 198.51.100.80 or resolve partner.netwaypoint.org. Restore both services and show which observations justified each change.

## Learning Objectives
- Find the last reachable hop from PC-HQ
- Distinguish an absent route from an untranslated flow
- Verify the partner by address and by name

## Prerequisites

- [PTL-0055 · Integrated Branch Network Troubleshooting Challenge](../../routing/integrated-branch-network-troubleshooting-challenge/README.md)
- [PTL-0098 · Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure](../ticket-105-multi-site-ospf-convergence-failure/README.md)
- [PTL-0100 · Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure](../ticket-107-dual-stack-ipv6-migration-failure/README.md)

## Topology
![Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage Topology](assets/topology.png)

```text
[PC-HQ 10.80.10.10] --- [SW-HQ (Trunk)] --- [R1-HQ] --- 10.80.12.0/30 --- [R2-Edge (PAT)] --- 203.0.113.0/30 --- [R3-ISP] --- [Partner-DNS 198.51.100.80]
```

Full end-to-end reachability requires L2 VLAN `10` trunking, OSPF Area `0` + `O*E2` default propagation, PAT overload (`203.0.113.2`), and external DNS resolution.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Domain |
|---|---|---|---|---|
| **PC-HQ** | `Fa0` | `10.80.10.10` | `255.255.255.0` | DNS `198.51.100.80` |
| **R1-HQ** | `Gi0/0.10` | `10.80.10.1` | `255.255.255.0` | HQ Gateway |
| **R1-HQ** | `Gi0/1` | `10.80.12.1` | `255.255.255.252` | OSPF Core |
| **R2-Edge** | `Gi0/0` | `10.80.12.2` | `255.255.255.252` | `ip nat inside` |
| **R2-Edge** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` |
| **R3-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP WAN |
| **R3-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Partner LAN |
| **Partner-DNS** | `Fa0` | `198.51.100.80` | `255.255.255.0` | Public DNS |

## Lab Tasks

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Find the last reachable hop from PC-HQ.
2. Distinguish an absent route from an untranslated flow.
3. Verify the partner by address and by name.

**First hint.** Start with 10.80.10.1. If that test fails, compare VLAN 10 on the access and trunk paths. Once it works, look for the routing peer across 10.80.12.0/30 and a route beyond the edge. Only then send a new workstation probe and inspect translations while it runs.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Isolate faults layer-by-layer from `PC-HQ` outward: gateway `10.80.10.1`, OSPF neighbor `1.1.1.1 <-> 2.2.2.2`, NAT translations, and DNS resolution.
2. Allow `VLAN 10,99` on `SW-HQ Gi0/1`, remove `passive-interface Gi0/1` on `R1-HQ`, and enable `ip nat outside` on `R2-Edge Gi0/1`.
3. Verify `PC-HQ` pings `198.51.100.80` and resolves `partner.netwaypoint.org`.

```ios
SW-HQ(config)# interface GigabitEthernet0/1
SW-HQ(config-if)# switchport trunk allowed vlan 10,99

R1-HQ(config)# router ospf 1
R1-HQ(config-router)# no passive-interface GigabitEthernet0/1

R2-Edge(config)# interface GigabitEthernet0/1
R2-Edge(config-if)# ip nat outside
```

Use the gateway as a stopping point. After the trunk repair, leave the remaining configuration untouched and repeat the local probe. With the routing peer restored, verify the default on R1-HQ before moving to R2-Edge. Trigger a new flow from the workstation to exercise translation. A probe from the outside interface skips that step.

| From PC-HQ toward the partner | Collect before moving on | If the next step fails |
|---|---|---|
| Desk → 10.80.10.1 | A reply sourced from the gateway | Check the peer across 10.80.12.0/30. |
| R1-HQ → R2-Edge | A FULL neighbor and a learned default | Check the edge route and both translation roles. |
| R2-Edge → 198.51.100.80 | Inside local 10.80.10.10 paired with 203.0.113.2 during a fresh probe | Repeat by IP before testing the name. |
| Resolver → workstation | A returned record for `partner.netwaypoint.org` | Distinguish a timeout from a reply carrying the wrong address. |

## Verification

**Targets for your run**

- `R2-Edge# show ip nat translations` maps `10.80.10.10 -> 203.0.113.2`.
- `PC-HQ> nslookup partner.netwaypoint.org` resolves `198.51.100.80` cleanly.

The recorded retest improved from 2/4 to 4/4 replies. The recorded name lookup returned 198.51.100.80 after two DNS timeouts. Preserve the first attempt in your handoff and note the retry separately. Which observation proves that the resolver answered, and which shows that a packet crossed the edge?

## Troubleshooting

If the trunk carries the expected segment but the peer list is empty, compare the interfaces sending hellos. A working peer with an empty translation table calls for checking the two edge roles. After numeric access returns, query the partner name and compare the returned IP. A cached answer alone cannot certify the path.

## Key Takeaways
- Bottom-up isolation turns compound enterprise outages into independent, rapidly solvable tickets.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/13699-29.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-HQ.txt](configs/R1-HQ.txt), [R2-Edge.txt](configs/R2-Edge.txt), [R3-ISP.txt](configs/R3-ISP.txt), [SW-HQ.txt](configs/SW-HQ.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0101-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0101-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
