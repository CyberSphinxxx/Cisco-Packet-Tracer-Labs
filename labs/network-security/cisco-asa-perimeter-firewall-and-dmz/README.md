# PTL-0086: Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ

> **Category:** network-security · **Difficulty:** advanced · **Lab ID:** PTL-0086 · **Document:** reviewed · **Simulator:** tested pass

Deploy a 3-zone Cisco ASA 5505 perimeter firewall (`inside` level 100, `dmz` level 50 with `no forward interface Vlan1`, `outside` level 0), inside-to-outside dynamic PAT, DMZ static NAT (`203.0.113.10`), ICMP inspection, and inbound `OUT_TO_DMZ` access-group rules.

## Learning Objectives
- Segment ASA 5505 switchports into `Vlan1` (`inside` 100), `Vlan2` (`outside` 0), and `Vlan3` (`dmz` 50) under Base license limits
- Configure `object network` dynamic PAT for `INSIDE_NET` and static DMZ NAT (`172.16.10.10 -> 203.0.113.10`)
- Permit inbound outside-to-DMZ traffic explicitly via `access-list OUT_TO_DMZ` and stateful `inspect icmp`

## Prerequisites
- Completion of PTL-0018 (NAT and PAT Fundamentals) and PTL-0013 (Extended IPv4 ACLs).

## Topology
![Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ Topology](assets/topology.png)

```text
[PC-Inside 192.168.10.10] --- Et0/1(Vlan1) [FW1 ASA 5505] Et0/0(Vlan2) --- 203.0.113.0/30 --- [R1-ISP] --- [PC-Ext 198.51.100.10]
                                              Et0/2(Vlan3 dmz)
                                                     |
                                            [DMZ-Web 172.16.10.10]
```

`FW1` enforces stateful inspection: higher-to-lower security levels flow by default (with `inspect icmp`), while `outside` (0) -> `dmz` (50) requires explicit `OUT_TO_DMZ` ACL rules.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Security Zone |
|---|---|---|---|---|
| **PC-Inside** | `Fa0` | `192.168.10.10` | `255.255.255.0` | Inside Host |
| **FW1** | `Vlan1 (Et0/1)` | `192.168.10.1` | `255.255.255.0` | `inside` (100) |
| **FW1** | `Vlan2 (Et0/0)` | `203.0.113.2` | `255.255.255.252` | `outside` (0) |
| **FW1** | `Vlan3 (Et0/2)` | `172.16.10.1` | `255.255.255.0` | `dmz` (50) |
| **DMZ-Web** | `Fa0` | `172.16.10.10` | `255.255.255.0` | Static `203.0.113.10` |
| **R1-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP Link |
| **R1-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | External LAN |
| **PC-Ext** | `Fa0` | `198.51.100.10` | `255.255.255.0` | External Host |

## Lab Tasks
1. Observe in `starter.pkt` that `PC-Inside` fails outbound Internet reachability and `PC-Ext` is denied when reaching DMZ NAT `203.0.113.10`.
2. Add `nat (inside,outside) dynamic interface` inside `object network INSIDE_NET`.
3. Re-bind `access-group OUT_TO_DMZ in interface outside` and test both `PC-Inside -> 198.51.100.10` and `PC-Ext -> 203.0.113.10`.

## Configuration Walkthrough
```ios
FW1(config)# object network INSIDE_NET
FW1(config-network-object)# nat (inside,outside) dynamic interface
FW1(config-network-object)# exit
FW1(config)# access-group OUT_TO_DMZ in interface outside
```

## Verification
- `FW1# show nat` verifies inside dynamic PAT (`INSIDE_NET`) and DMZ static NAT (`DMZ_WEB -> 203.0.113.10`).
- `PC-Inside -> 198.51.100.10` and `PC-Ext -> 203.0.113.10` both succeed 4/4.

## Troubleshooting
- ASA ACLs match real internal host IPs (`172.16.10.10`), not pre-NAT translated outside IPs (`203.0.113.10`). Also remember `no forward interface Vlan1` when configuring a 3rd VLAN on ASA 5505 Base licenses and `no dhcpd enable inside` if altering the default inside subnet.

## Key Takeaways
- Cisco ASA enforces directional security-level zoning plus MPF inspection (`inspect icmp`) across inside, DMZ, and untrusted WAN edges.

## References
- https://www.cisco.com/c/en/us/td/docs/security/asa/asa84/configuration/guide/asa_84_cli_config.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [FW1.txt](configs/FW1.txt), [R1-ISP.txt](configs/R1-ISP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0086-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0086-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
