# PTL-0069: OSPFv2 Multi-Area Summarization and Authentication

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0069 · **Document:** reviewed · **Simulator:** tested pass

Configure Area Border Router inter-area route summarization (`area 1 range 10.1.0.0 255.255.255.0`) alongside OSPF Area 0 MD5 cryptographic neighbor authentication (`area 0 authentication message-digest`).

## Learning Objectives
- Summarize four contiguous `/26` Area 1 subnets into a single `10.1.0.0/24` Type-3 LSA at `R2-ABR`
- Secure Area 0 adjacencies with `area 0 authentication message-digest` and matching MD5 keys
- Isolate and resolve an OSPF MD5 key mismatch blocking backbone adjacency formation

## Prerequisites

- [PTL-0061 · Multi-Area OSPFv2 Route Propagation and ABR](../multi-area-ospfv2-route-propagation-and-abr/README.md)

## Topology
![OSPFv2 Multi-Area Summarization and Authentication Topology](assets/topology.png)

```text
(4x /26 Loopbacks 10.1.0.0/24) [R1-Area1] -- Area 1 -- [R2-ABR] -- Area 0 (MD5 Auth) -- [R3-Area0] --- [PC-Core 172.16.3.10]
```

`R2-ABR` summarizes four `/26` Area 1 prefixes into `10.1.0.0/24` before flooding into MD5-authenticated Area 0.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Area / Purpose |
|---|---|---|---|---|
| **R1-Area1** | `Loopback0` | `10.1.0.1` | `255.255.255.192` | Area 1 block 1 |
| **R1-Area1** | `Loopback1` | `10.1.0.65` | `255.255.255.192` | Area 1 block 2 |
| **R1-Area1** | `Loopback2` | `10.1.0.129` | `255.255.255.192` | Area 1 block 3 |
| **R1-Area1** | `Loopback3` | `10.1.0.193` | `255.255.255.192` | Area 1 block 4 |
| **R1-Area1** | `Gi0/0` | `10.10.12.1` | `255.255.255.252` | Area 1 transit |
| **R2-ABR** | `Gi0/0` | `10.10.12.2` | `255.255.255.252` | Area 1 transit |
| **R2-ABR** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | Area 0 MD5 Key `1` |
| **R3-Area0** | `Gi0/0` | `10.0.23.2` | `255.255.255.252` | Area 0 MD5 Key `1` |
| **R3-Area0** | `Gi0/1` | `172.16.3.1` | `255.255.255.0` | Core LAN Gateway |
| **PC-Core** | `Fa0` | `172.16.3.10` | `255.255.255.0` | Core Test Host |

## Lab Tasks

**Prove adjacency before aggregation.** Write the boundaries of four successive /26 networks beginning at 10.1.0.0. The last one ends at .255. That makes one aligned /24 possible. Before looking for that summary, identify which backbone peer must receive it.

1. Check `R3-Area0# show ip ospf neighbor` in `starter.pkt` and observe `R2-ABR` missing due to authentication mismatch.
2. Align `R3-Area0 Gi0/0` MD5 key to `OspfKey123`.
3. Configure `area 1 range 10.1.0.0 255.255.255.0` on `R2-ABR` and verify `O IA 10.1.0.0/24` replaces four individual `/26` routes.

## Configuration Walkthrough

Restore the authentication agreement on the shared link first. Once the neighbor is full, capture the component routes from the opposite area. Configure the range at the boundary so that a second lookup reveals what changed.

```ios
R3-Area0(config)# interface GigabitEthernet0/0
R3-Area0(config-if)# ip ospf message-digest-key 1 md5 OspfKey123

R2-ABR(config)# router ospf 1
R2-ABR(config-router)# area 1 range 10.1.0.0 255.255.255.0
```

Restore the matching authentication settings on the transit link and check the neighbor before editing the range. A range on the border router can combine routes that it actually knows inside area 1. It cannot compensate for an absent adjacency.

## Verification

**Targets for your run**

- `R3-Area0# show ip route` shows suppressed component subnets replaced by a single `O IA 10.1.0.0` summary entry.
- `PC-Core> ping 10.1.0.1` passes 4/4.

Compare a component route inside area 1 with the summary seen from the backbone. Test an address known to be allocated. Explain why the summary alone cannot establish that every host address covered by that prefix is reachable.

## Troubleshooting

If the neighbor is absent, compare area, authentication mode and key ID at both ends. If it is full but the specifics remain, check the area number on the range and the location of the observer. A router inside the source area still needs detailed topology information.

## Key Takeaways
- Summarization on ABRs (`area range`) shrinks backbone routing tables and insulates Area 0 from individual stub subnet flaps.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/open-shortest-path-first-ospf/13697-25.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Area1.txt](configs/R1-Area1.txt), [R2-ABR.txt](configs/R2-ABR.txt), [R3-Area0.txt](configs/R3-Area0.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0069-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0069-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
