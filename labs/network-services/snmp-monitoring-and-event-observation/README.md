# PTL-0064: SNMP Monitoring and Event Observation

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0064 · **Document:** reviewed · **Simulator:** tested pass

Configure SNMPv2c read-only (`RO`) and read-write (`RW`) community strings, system metadata (`location`, `contact`), and trap host targets across Cisco IOS routers and switches monitored from an NMS station.

## Learning Objectives
- Configure `snmp-server community` access levels (`RO` vs `RW`) on `R1-GW` and `SW1-Access`
- Define SNMP system contact, location strings, and SNMPv2c trap receiver targets
- Verify management-plane reachability from `NMS-Srv` (`10.50.0.100`) and inspect SNMP MIB Browser queries in PT

## Prerequisites

- [PTL-0023 · NTP and Syslog Network Monitoring](../ntp-and-syslog-network-monitoring/README.md)

## Topology
![SNMP Monitoring and Event Observation Topology](assets/topology.png)

```text
[R1-GW] 10.50.0.1/24 --- Gi0/1 [SW1-Access] (Vlan1: 10.50.0.2)
                                   +--- Fa0/1 --- [NMS-Srv]     10.50.0.100
                                   +--- Fa0/2 --- [Workstation] 10.50.0.20
```

`NMS-Srv` polls both `R1-GW` (`10.50.0.1`) and `SW1-Access` (`10.50.0.2`) using SNMPv2c community `NETMON_RO`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway |
|---|---|---|---|---|
| **R1-GW** | `Gi0/0` | `10.50.0.1` | `255.255.255.0` | N/A |
| **SW1-Access** | `Vlan1` | `10.50.0.2` | `255.255.255.0` | `10.50.0.1` |
| **NMS-Srv** | `Fa0` | `10.50.0.100` | `255.255.255.0` | `10.50.0.1` |
| **Workstation** | `Fa0` | `10.50.0.20` | `255.255.255.0` | `10.50.0.1` |

## Lab Tasks

**Separate polling from notifications.** Predict which device initiates a MIB read and which initiates an event notification. From the management station, record the target address, object and result for one read. Repeat against the switch to check that the two identities differ.

1. Configure `snmp-server community NETMON_RO RO` on `R1-GW` and `SW1-Access`.
2. Add `snmp-server host 10.50.0.100 version 2c NETMON_RO` on `R1-GW`.
3. From `Workstation` or `NMS-Srv` Desktop -> **MIB Browser**, query `.iso.org.dod.internet.mgmt.mib-2.system` (`sysName`, `sysUpTime`) against `10.50.0.1`.

## Configuration Walkthrough

A read-only community enables queries in this simulation. A notification destination tells the agent where to send events. Configuring that destination alone cannot demonstrate a successful poll. Keep the community confined to this disposable lab.

```ios
R1-GW(config)# snmp-server community NETMON_RO RO
R1-GW(config)# snmp-server location Campus-Core
R1-GW(config)# snmp-server contact netops@netwaypoint.com
R1-GW(config)# snmp-server host 10.50.0.100 version 2c NETMON_RO
```

Draw one row per management address. A successful ping from NMS-Srv tests the return path. Now select the read-only community and request the system name from each device in the MIB browser. Keep community strings confined to this simulation.

## Verification

**Targets for your run**

- `show running-config` confirms `snmp-server community` entries on both `R1-GW` and `SW1-Access`.
- `NMS-Srv` reaches both `10.50.0.1` and `10.50.0.2` cleanly.

Match the returned names to the two addresses. If only one query fails, compare the target device's community and access settings with the working device. If the simulator lacks the requested object, record that limit separately from reachability.

## Troubleshooting

If the switch answers ping but the MIB browser times out, verify the target, SNMP version and exact community. If a name is readable but no event appears, inspect the event destination and receiver separately. Record unsupported simulator functions as limits.

## Key Takeaways
- SNMP separates read-only polling (`RO`) from state-modifying (`RW`) access while allowing asynchronous trap notifications.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/snmp/configuration/xe-16/snmp-xe-16-book.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-GW.txt](configs/R1-GW.txt), [SW1-Access.txt](configs/SW1-Access.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0064-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0064-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
