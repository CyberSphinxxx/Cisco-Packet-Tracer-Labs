# PTL-0069: OSPFv2 Multi-Area Summarization and Authentication

> **Category:** routing · **Difficulty:** advanced · **Lab ID:** PTL-0069 · **Document:** reviewed · **Simulator:** tested pass

Configure Area Border Router inter-area route summarization (`area 1 range 10.1.0.0 255.255.255.0`) alongside OSPF Area 0 MD5 cryptographic neighbor authentication (`area 0 authentication message-digest`).

## Learning Objectives
- Summarize four contiguous `/26` Area 1 subnets into a single `10.1.0.0/24` Type-3 LSA at `R2-ABR`
- Secure Area 0 adjacencies with `area 0 authentication message-digest` and matching MD5 keys
- Isolate and resolve an OSPF MD5 key mismatch blocking backbone adjacency formation

## Prerequisites
- Completion of PTL-0061 (Multi-Area OSPFv2).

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
1. Check `R3-Area0# show ip ospf neighbor` in `starter.pkt` and observe `R2-ABR` missing due to authentication mismatch.
2. Align `R3-Area0 Gi0/0` MD5 key to `OspfKey123`.
3. Configure `area 1 range 10.1.0.0 255.255.255.0` on `R2-ABR` and verify `O IA 10.1.0.0/24` replaces four individual `/26` routes.

## Configuration Walkthrough
```ios
R3-Area0(config)# interface GigabitEthernet0/0
R3-Area0(config-if)# ip ospf message-digest-key 1 md5 OspfKey123

R2-ABR(config)# router ospf 1
R2-ABR(config-router)# area 1 range 10.1.0.0 255.255.255.0
```

## Verification
- `R3-Area0# show ip route` shows suppressed component subnets replaced by a single `O IA 10.1.0.0` summary entry.
- `PC-Core> ping 10.1.0.1` passes 4/4.

## Troubleshooting
- OSPF MD5 authentication drops Hello packets silently unless both key ID (`1`) and key secret match verbatim.

## Key Takeaways
- Summarization on ABRs (`area range`) shrinks backbone routing tables and insulates Area 0 from individual stub subnet flaps.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_ospf/configuration/xe-16/iro-xe-16-book/iro-auth.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Area1.txt](configs/R1-Area1.txt), [R2-ABR.txt](configs/R2-ABR.txt), [R3-Area0.txt](configs/R3-Area0.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0069-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0069-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
