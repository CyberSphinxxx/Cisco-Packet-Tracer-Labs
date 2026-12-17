# PTL-0082: HSRP Multi-Group Load Balancing and Tracking

> **Category:** routing · **Difficulty:** intermediate · **Lab ID:** PTL-0082 · **Document:** reviewed · **Simulator:** tested pass

Deploy multi-group HSRPv2 across dual edge routers (`R1-GW` Active for VLAN 10, `R2-GW` Active for VLAN 20) with `preempt` and uplink `track` decrement so traffic load-balances cleanly across both WAN links.

## Learning Objectives
- Configure `standby version 2` Group 10 (`192.168.10.1`) Active on `R1-GW` and Group 20 (`192.168.20.1`) Active on `R2-GW`
- Bind `standby <group> preempt` and `standby <group> track Gi0/1 30` for automatic WAN-failure failover
- Restore HSRP virtual IPs and verify dual-VLAN reachability to `PC-Server` (`172.16.50.10`)

## Prerequisites
- Completion of PTL-0021 (HSRP First-Hop Redundancy).

## Topology
![HSRP Multi-Group Load Balancing and Tracking Topology](assets/topology.png)

```text
                      +-- Gi0/1 -- [R1-GW (HSRP10 Act)] -- 10.0.13.0/30 --+
[PC-V10 / V20] -- [SW1-Access]                                           [R3-WAN] --- [PC-Server] 172.16.50.10
                      +-- Gi0/2 -- [R2-GW (HSRP20 Act)] -- 10.0.23.0/30 --+
```

VLAN 10 uses `R1-GW` (`192.168.10.1` VIP) and VLAN 20 uses `R2-GW` (`192.168.20.1` VIP) simultaneously.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-V10** | `Fa0` | `192.168.10.10` | `255.255.255.0` | GW `.10.1` |
| **PC-V20** | `Fa0` | `192.168.20.10` | `255.255.255.0` | GW `.20.1` |
| **R1-GW** | `Gi0/0.10` | `192.168.10.2` | `255.255.255.0` | HSRP 10 Pri 110 |
| **R1-GW** | `Gi0/0.20` | `192.168.20.2` | `255.255.255.0` | HSRP 20 Pri 90 |
| **R1-GW** | `Gi0/1` | `10.0.13.1` | `255.255.255.252` | WAN Link 1 |
| **R2-GW** | `Gi0/0.10` | `192.168.10.3` | `255.255.255.0` | HSRP 10 Pri 90 |
| **R2-GW** | `Gi0/0.20` | `192.168.20.3` | `255.255.255.0` | HSRP 20 Pri 110 |
| **R2-GW** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | WAN Link 2 |
| **R3-WAN** | `Gi0/0` | `10.0.13.2` | `255.255.255.252` | R1 Peer |
| **R3-WAN** | `Gi0/1` | `10.0.23.2` | `255.255.255.252` | R2 Peer |
| **R3-WAN** | `Gi0/2` | `172.16.50.1` | `255.255.255.0` | Server LAN |
| **PC-Server** | `Fa0` | `172.16.50.10` | `255.255.255.0` | Target Host |

## Lab Tasks
1. Verify `R1-GW# show standby brief` and `R2-GW# show standby brief` in `starter.pkt` lack the virtual gateway IPs `.10.1` and `.20.1`.
2. Configure `standby 10 ip 192.168.10.1` and `standby 20 ip 192.168.20.1` on both `R1-GW` and `R2-GW`.
3. Verify `R1-GW` is Active for Group 10 and `R2-GW` is Active for Group 20, then ping `172.16.50.10` from both PCs.

## Configuration Walkthrough
```ios
R1-GW(config)# interface Gi0/0.10
R1-GW(config-subif)# standby 10 ip 192.168.10.1
R1-GW(config-subif)# interface Gi0/0.20
R1-GW(config-subif)# standby 20 ip 192.168.20.1

R2-GW(config)# interface Gi0/0.10
R2-GW(config-subif)# standby 10 ip 192.168.10.1
R2-GW(config-subif)# interface Gi0/0.20
R2-GW(config-subif)# standby 20 ip 192.168.20.1
```

## Verification
- `R1-GW# show standby brief` shows `Gi0/0.10 Grp 10 Active`.
- `R2-GW# show standby brief` shows `Gi0/0.20 Grp 20 Active`.

## Troubleshooting
- Always configure `standby <grp> preempt` on higher-priority routers and verify track decrement (`30`) exceeds priority margin (`110 - 90 = 20`) so failover triggers reliably.

## Key Takeaways
- Splitting HSRP active roles per VLAN eliminates idle backup uplinks without changing client gateway defaults.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipapp_fhrp/configuration/15-mt/fhp-15-mt-book/fhp-hsrp.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-GW.txt](configs/R1-GW.txt), [R2-GW.txt](configs/R2-GW.txt), [R3-WAN.txt](configs/R3-WAN.txt), [SW1-Access.txt](configs/SW1-Access.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0082-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0082-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
