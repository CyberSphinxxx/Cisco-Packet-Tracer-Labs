# PTL-0071: EIGRP for IPv6 Dynamic Routing

> **Category:** routing · **Difficulty:** intermediate · **Lab ID:** PTL-0071 · **Document:** reviewed · **Simulator:** tested pass

Enable EIGRP for IPv6 (`ipv6 router eigrp 100`), configure explicit 32-bit router IDs, activate interfaces with `ipv6 eigrp 100`, and diagnose the classic EIGRPv6 `shutdown` process pitfall.

## Learning Objectives
- Configure `ipv6 unicast-routing`, link-local addresses, and `ipv6 eigrp 100` interface activation
- Verify `show ipv6 eigrp neighbors` exchanges link-local peers (`FE80::1`, `FE80::3`)
- Resolve EIGRPv6 adjacency failure caused by default process `shutdown` state

## Prerequisites
- Completion of PTL-0034 (OSPFv3 for IPv6).

## Topology
![EIGRP for IPv6 Dynamic Routing Topology](assets/topology.png)

```text
[PC1] 2001:DB8:1::10/64 --- [R1] --- 2001:DB8:12::/64 --- [R2] --- 2001:DB8:23::/64 --- [R3] --- [PC2] 2001:DB8:3::10/64
```

EIGRPv6 neighbors form strictly over `FE80::` link-local addresses on `Gi0/0` and `Gi0/1` transit interfaces.

## Addressing Table
| Device | Interface | IPv6 Global / Link-Local | Role |
|---|---|---|---|
| **PC1** | `Fa0` | `2001:DB8:1::10/64` (GW `2001:DB8:1::1`) | Source Host |
| **R1** | `Gi0/0` | `2001:DB8:1::1/64` (`FE80::1`) | LAN 1 |
| **R1** | `Gi0/1` | `2001:DB8:12::1/64` (`FE80::1`) | Transit R1-R2 |
| **R2** | `Gi0/0` | `2001:DB8:12::2/64` (`FE80::2`) | Transit R1-R2 |
| **R2** | `Gi0/1` | `2001:DB8:23::1/64` (`FE80::2`) | Transit R2-R3 |
| **R3** | `Gi0/0` | `2001:DB8:23::2/64` (`FE80::3`) | Transit R2-R3 |
| **R3** | `Gi0/1` | `2001:DB8:3::1/64` (`FE80::3`) | LAN 3 |
| **PC2** | `Fa0` | `2001:DB8:3::10/64` (GW `2001:DB8:3::1`) | Dest Host |

## Lab Tasks
1. Inspect `R2# show ipv6 protocols` / `show ipv6 eigrp neighbors` in `starter.pkt`.
2. Enter `ipv6 router eigrp 100` on `R2` and execute `no shutdown`.
3. Verify `FE80::1` and `FE80::3` adjacencies and end-to-end `PC1 -> 2001:DB8:3::10` ping.

## Configuration Walkthrough
```ios
R2(config)# ipv6 router eigrp 100
R2(config-rtr)# eigrp router-id 2.2.2.2
R2(config-rtr)# no shutdown
```

## Verification
- `R2# show ipv6 eigrp neighbors` displays `FE80::1` and `FE80::3`.
- `PC1> ping 2001:DB8:3::10` achieves 4/4.

## Troubleshooting
- Unlike EIGRP for IPv4, classic `ipv6 router eigrp <AS>` begins administratively shut down and uses `ipv6 eigrp <AS>` per interface rather than `network` statements.

## Key Takeaways
- Both `no shutdown` on `ipv6 router eigrp` and a unique 32-bit `eigrp router-id` are mandatory before EIGRPv6 sends Hellos.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_eigrp/configuration/xe-16/ire-xe-16-book/ire-eigrp-for-ipv6.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [R2.txt](configs/R2.txt), [R3.txt](configs/R3.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0071-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0071-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
