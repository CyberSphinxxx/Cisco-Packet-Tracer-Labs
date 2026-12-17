# PTL-0096: Troubleshooting Ticket 103: Branch NAT and DNS Outage

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0096 · **Document:** reviewed · **Simulator:** tested pass

Resolve a branch office internet/DNS outage (`Ticket 103`) caused by three simultaneous edge misconfigurations on `R1-Branch`: an unreachable static default next hop (`203.0.113.99`), omitted `ip nat outside`, and NAT ACL `10` matching the wrong subnet (`192.168.50.0/24`).

## Learning Objectives
- Correct the static default route next hop (`203.0.113.1`) on `R1-Branch`
- Re-apply `ip nat outside` on `Gi0/1` and update `access-list 10` to permit `192.168.40.0 0.0.0.255`
- Verify PAT translation entries and `nslookup portal.netwaypoint.com` resolution

## Prerequisites
- Completion of PTL-0018 (NAT and PAT Fundamentals) and PTL-0022 (DHCP and DNS).

## Topology
![Troubleshooting Ticket 103: Branch NAT and DNS Outage Topology](assets/topology.png)

```text
[PC-Branch 192.168.40.10] --- [R1-Branch (PAT Gi0/1)] --- 203.0.113.0/30 --- [R2-ISP] --- [Ext-DNS 198.51.100.53]
```

`Ext-DNS` answers DNS `A` lookups for `portal.netwaypoint.com` -> `198.51.100.53`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-Branch** | `Fa0` | `192.168.40.10` | `255.255.255.0` | Branch Host |
| **R1-Branch** | `Gi0/0` | `192.168.40.1` | `255.255.255.0` | `ip nat inside` |
| **R1-Branch** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` |
| **R2-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP Edge |
| **R2-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | DNS Network |
| **Ext-DNS** | `Fa0` | `198.51.100.53` | `255.255.255.0` | Public DNS |

## Lab Tasks
1. Run `show ip route`, `show ip nat statistics`, and `show access-lists` on `R1-Branch` in `starter.pkt`.
2. Fix the default route (`203.0.113.1`), add `ip nat outside` to `Gi0/1`, and change `access-list 10` to `192.168.40.0 0.0.0.255`.
3. Confirm `PC-Branch` pings `198.51.100.53` and resolves `portal.netwaypoint.com`.

## Configuration Walkthrough
```ios
R1-Branch(config)# no ip route 0.0.0.0 0.0.0.0 203.0.113.99
R1-Branch(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1-Branch(config)# interface GigabitEthernet0/1
R1-Branch(config-if)# ip nat outside
R1-Branch(config-if)# exit
R1-Branch(config)# no access-list 10
R1-Branch(config)# access-list 10 permit 192.168.40.0 0.0.0.255
```

## Verification
- `R1-Branch# show ip nat translations` creates PAT mappings on `203.0.113.2`.
- `PC-Branch> nslookup portal.netwaypoint.com` returns `198.51.100.53`.

## Troubleshooting
- PAT requires three mandatory pieces working together: a valid route to the destination, accurate `inside`/`outside` interface roles, and a NAT ACL matching the source subnet.

## Key Takeaways
- Inspect `show ip nat statistics` and `show ip nat translations` alongside the routing table whenever external internet and DNS fail simultaneously.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/13772-12.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Branch.txt](configs/R1-Branch.txt), [R2-ISP.txt](configs/R2-ISP.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0096-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0096-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
