# PTL-0083: Dynamic NAT Pool Versus Overload (PAT)

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0083 · **Document:** reviewed · **Simulator:** tested pass

Compare 1:1 dynamic NAT address pools against many-to-one PAT overload using a single public pool address (`203.0.113.10`) shared simultaneously by multiple LAN hosts reaching `Web-Ext` (`198.51.100.50`).

## Learning Objectives
- Define `ip nat pool PUBPOOL` and bind `access-list 10` with the `overload` keyword
- Verify simultaneous multi-host translations sharing `203.0.113.10` in `show ip nat translations`
- Diagnose missing `ip nat outside` and missing NAT translation bindings blocking ISP return routing

## Prerequisites

- [PTL-0020 · IPv4 Dynamic PAT at the Edge](../ipv4-dynamic-pat-at-the-edge/README.md)

## Topology
![Dynamic NAT Pool Versus Overload (PAT) Topology](assets/topology.png)

```text
[PC1 192.168.10.10] --+
                       +-- [SW1] --- [R1-NAT (PAT Pool 203.0.113.10)] --- 203.0.113.0/30 --- [R2-ISP] --- [Web-Ext 198.51.100.50]
[PC2 192.168.10.11] --+
```

`R2-ISP` routes `203.0.113.8/30` back to `R1-NAT` without knowing RFC 1918 `192.168.10.0/24`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC1** | `Fa0` | `192.168.10.10` | `255.255.255.0` | Inside Host 1 |
| **PC2** | `Fa0` | `192.168.10.11` | `255.255.255.0` | Inside Host 2 |
| **R1-NAT** | `Gi0/0` | `192.168.10.1` | `255.255.255.0` | `ip nat inside` |
| **R1-NAT** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` |
| **R2-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP WAN |
| **R2-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Public Server LAN |
| **Web-Ext** | `Fa0` | `198.51.100.50` | `255.255.255.0` | External Server |

## Lab Tasks

**Measure how many flows fit.** List the two inside addresses beside the one-address pool. Start traffic from PC1 and inspect the table before starting PC2. Predict what a second user would experience if the first user held the only address and translation used addresses alone.

1. Observe `PC1` and `PC2` fail to reach `198.51.100.50` in `starter.pkt`.
2. Add `ip nat outside` on `R1-NAT Gi0/1` and bind `ip nat inside source list 10 pool PUBPOOL overload`.
3. Ping `198.51.100.50` from both `PC1` and `PC2` and verify overloaded translations sharing `203.0.113.10`.

## Configuration Walkthrough

The outside interface defines the boundary. Overload lets multiple flows share an address by keeping additional identifiers. For echo traffic, compare the ICMP identifiers alongside the inside local and inside global columns.

```ios
R1-NAT(config)# interface GigabitEthernet0/1
R1-NAT(config-if)# ip nat outside
R1-NAT(config-if)# exit
R1-NAT(config)# ip nat inside source list 10 pool PUBPOOL overload
```

Generate a probe from PC1, then add a second from PC2 before the first entry ages out. Read across each row from the private source to its mapped address. Compare the pool range with the number of currently allocated addresses.

## Verification

**Targets for your run**

- Both `PC1` and `PC2` ping `198.51.100.50` simultaneously.
- `R1-NAT# show ip nat translations` maps both `192.168.10.10` and `192.168.10.11` onto `203.0.113.10` with distinct port/ID tokens.

Predict what removing overload on an isolated copy would do once the pool is full. Test with fresh sessions. If identifiers happen to match in two snapshots, check whether the sessions actually overlapped before interpreting the result.

## Troubleshooting

If the table stays empty, confirm traffic crosses the boundary and that list 10 includes the actual source. If entries appear for one PC only, compare the second gateway and matching rule. Read the table while both flows are active because temporary entries age out.

## Key Takeaways
- PAT (`overload`) multiplexes thousands of private sessions over one public IP via Layer 4 port/ICMP ID rewriting.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_nat/configuration/15-mt/nat-15-mt-book/iadnat-addr-consv.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-NAT.txt](configs/R1-NAT.txt), [R2-ISP.txt](configs/R2-ISP.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0083-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0083-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
