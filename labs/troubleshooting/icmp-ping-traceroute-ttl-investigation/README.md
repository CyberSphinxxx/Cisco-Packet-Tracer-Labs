# PTL-0056: ICMP, Extended Ping, Traceroute and TTL Fault Investigation

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0056 · **Document:** reviewed · **Simulator:** tested pass

Use ICMP echo, router extended ping with explicit source interface, and multi-hop tracert TTL expiry probes to localize an asymmetric return-route blackhole across a 3-router transit chain.

## Learning Objectives
- Trace hop-by-hop Layer 3 forwarding paths using PC tracert and Cisco IOS ICMP Time Exceeded responses
- Distinguish forward-path reachability from asymmetric return-route blackholes using extended ping
- Inspect R1, R2, and R3 routing tables at the exact hop where traceroute stalls
- Restore missing return static routes and confirm end-to-end bidirectional reachability

## Prerequisites

- [PTL-0015 · IPv4 Subnetting and VLSM Network Design](../../ip-addressing/ipv4-subnetting-and-vlsm/README.md)
- [PTL-0048 · Multi-Site Routing with Branch Networks](../../routing/multi-site-routing-with-branch-networks/README.md)

## Topology
![ICMP, Extended Ping, Traceroute and TTL Fault Investigation Topology](assets/topology.png)

```text
[PC-Src] 192.168.10.10/24 --- Gi0/0 [R1] Gi0/1 --- Gi0/0 [R2] Gi0/1 --- Gi0/0 [R3] Gi0/1 --- [PC-Dst] 192.168.30.10/24
                                     10.1.12.1/30  10.1.12.2   10.1.23.1  10.1.23.2/30
```

All links are Gigabit Ethernet full-duplex transit segments. `R1` anchors `192.168.10.0/24`, `R3` anchors `192.168.30.0/24`, and `R2` serves as the intermediate transit hop.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway |
|---|---|---|---|---|
| **PC-Src** | `Fa0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **R1** | `Gi0/0` | `192.168.10.1` | `255.255.255.0` | N/A |
| **R1** | `Gi0/1` | `10.1.12.1` | `255.255.255.252` | N/A |
| **R2** | `Gi0/0` | `10.1.12.2` | `255.255.255.252` | N/A |
| **R2** | `Gi0/1` | `10.1.23.1` | `255.255.255.252` | N/A |
| **R3** | `Gi0/0` | `10.1.23.2` | `255.255.255.252` | N/A |
| **R3** | `Gi0/1` | `192.168.30.1` | `255.255.255.0` | N/A |
| **PC-Dst** | `Fa0` | `192.168.30.10` | `255.255.255.0` | `192.168.30.1` |

## Lab Tasks

**Locate the last useful reply.** On PC-Src, draw one arrow for each probe and another for the ICMP response. A reply from 10.1.12.2 proves that a short-lived probe reached R2 and that R2 could send a message back. A missing reply from the next hop leaves two directions to investigate.

1. Open `starter.pkt` and run `ping 192.168.30.10` and `tracert 192.168.30.10` on `PC-Src`.
2. Note where `tracert` stops returning ICMP Time Exceeded messages (`10.1.12.2` responds because `R2` has a return route, whereas `R3` lacks a route to `192.168.10.0/24`).
3. Run `R1# ping 192.168.30.10` (or the interactive `ping` prompt to specify source interface `10.1.12.1` vs `192.168.10.1`) to confirm `R3` reaches `10.1.12.0/30` but drops replies to `192.168.10.0/24`.
4. Add the missing return route on `R3` (`ip route 192.168.10.0 255.255.255.0 10.1.23.1`) and re-verify full 4-hop `tracert` and `ping`.

## Configuration Walkthrough

Compare R3's lookup for 192.168.10.10 with its lookup for the source of a router-generated probe. The different sources explain why testing from an intermediate interface can hide the missing LAN route.

```ios
R3# configure terminal
R3(config)# ip route 192.168.10.0 255.255.255.0 10.1.23.1
R3(config)# end
R3# write memory
```

Trace from PC-Src first and circle the last responding hop. R3 can know the destination LAN and still lack a path for its time-exceeded message back to PC-Src. Check the next hop on the R2–R3 link before adding the single return route.

## Verification

**Targets for your run**

- Confirm `PC-Src> ping 192.168.30.10` achieves 4/4 replies (`0% loss`).
- Confirm `PC-Src> tracert 192.168.30.10` displays hops `192.168.10.1 -> 10.1.12.2 -> 10.1.23.2 -> 192.168.30.10`.
- Confirm `R1# ping 192.168.30.10` prints `!!!!!`.

Repeat the trace and compare the first changed hop with the gateway used by PC-Src. If one hop still times out but the destination answers, record that as a missing ICMP response. A star on its own cannot locate a forwarding failure.

## Troubleshooting

If the trace stops at R2, check R2's route to the far LAN before changing R3. If the request reaches the far side in Simulation mode, follow the response toward the source. Repeat the trace from PC-Src so the source address stays constant.

## Key Takeaways
- `tracert` relies on decrementing TTL and catching ICMP Time Exceeded back from each router; a router with no return route to the probe source still forwards forward traffic if possible, making return-path failures appear as silent timeouts at that hop.

## References
- https://www.ietf.org/rfc/rfc792.txt
- https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13730-ext-ping-trace.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [R2.txt](configs/R2.txt), [R3.txt](configs/R3.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0056-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0056-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
