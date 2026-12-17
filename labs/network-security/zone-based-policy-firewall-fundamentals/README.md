# PTL-0087: Zone-Based Policy Firewall (ZBF) Fundamentals

> **Category:** network-security · **Difficulty:** advanced · **Lab ID:** PTL-0087 · **Document:** reviewed · **Simulator:** tested pass

Build a stateful Cisco IOS Zone-Based Policy Firewall (`ZBF`) on a `securityk9`-licensed 2911 router using Class-Based Inspection (`class-map`, `policy-map type inspect`, and `zone-pair security ZP-IN-OUT`) allowing stateful `INSIDE -> OUTSIDE` egress while blocking unsolicited `OUTSIDE -> INSIDE` probes.

## Learning Objectives
- Define `INSIDE` and `OUTSIDE` security zones and bind them with `zone-member security`
- Build `class-map type inspect match-any` and `policy-map type inspect` with stateful `inspect` action
- Verify stateful `INSIDE -> OUTSIDE` ICMP inspection alongside default drop of unsolicited `OUTSIDE -> INSIDE` traffic

## Prerequisites
- Completion of PTL-0076 (Site-to-Site IPsec VPN) and `securityk9` license activation.

## Topology
![Zone-Based Policy Firewall (ZBF) Fundamentals Topology](assets/topology.png)

```text
[PC-Inside 10.1.0.10] --- (INSIDE) [R1-ZBF] (OUTSIDE) --- 203.0.113.0/30 --- [R2-Ext] --- [Ext-Srv 198.51.100.10]
```

`R1-ZBF` attaches `PM-IN-OUT` to `ZP-IN-OUT`; without an `OUTSIDE -> INSIDE` zone-pair, unsolicited inbound sessions drop automatically.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Security Zone |
|---|---|---|---|---|
| **PC-Inside** | `Fa0` | `10.1.0.10` | `255.255.255.0` | Inside Host |
| **R1-ZBF** | `Gi0/0` | `10.1.0.1` | `255.255.255.0` | `INSIDE` |
| **R1-ZBF** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `OUTSIDE` |
| **R2-Ext** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | WAN Peer |
| **R2-Ext** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | External Net |
| **Ext-Srv** | `Fa0` | `198.51.100.10` | `255.255.255.0` | External Server |

## Lab Tasks
1. Observe in `starter.pkt` that `PC-Inside -> 198.51.100.10` fails because `ZP-IN-OUT` lacks an attached `service-policy`.
2. Attach `service-policy type inspect PM-IN-OUT` inside `zone-pair security ZP-IN-OUT`.
3. Verify `PC-Inside -> 198.51.100.10` succeeds statefully while `Ext-Srv -> 10.1.0.10` continues to drop.

## Configuration Walkthrough
```ios
R1-ZBF(config)# zone-pair security ZP-IN-OUT source INSIDE destination OUTSIDE
R1-ZBF(config-sec-zone-pair)# service-policy type inspect PM-IN-OUT
```

## Verification
- `R1-ZBF# show zone-pair security` confirms `ZP-IN-OUT` (`INSIDE -> OUTSIDE`) bound to `PM-IN-OUT`.
- `PC-Inside -> 198.51.100.10` passes 4/4 while `Ext-Srv -> 10.1.0.10` drops 100%.

## Troubleshooting
- Once two interfaces belong to different security zones, ALL transit traffic between them drops by default until an explicit `zone-pair` and `service-policy type inspect` permit or inspect it.

## Key Takeaways
- Zone-Based Policy Firewalls replace error-prone stateless interface ACLs with directional security zone pairs and stateful session inspection.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_data_zbf/configuration/15-mt/sec-data-zbf-15-mt-book.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-ZBF.txt](configs/R1-ZBF.txt), [R2-Ext.txt](configs/R2-Ext.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0087-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0087-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
