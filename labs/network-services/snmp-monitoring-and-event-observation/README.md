# PTL-0064: SNMP Monitoring and Event Observation

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0064 · **Document:** reviewed · **Simulator:** tested pass

Configure SNMPv2c read-only (`RO`) and read-write (`RW`) community strings, system metadata (`location`, `contact`), and trap host targets across Cisco IOS routers and switches monitored from an NMS station.

## Learning Objectives
- Configure `snmp-server community` access levels (`RO` vs `RW`) on `R1-GW` and `SW1-Access`
- Define SNMP system contact, location strings, and SNMPv2c trap receiver targets
- Verify management-plane reachability from `NMS-Srv` (`10.50.0.100`) and inspect SNMP MIB Browser queries in PT

## Prerequisites
- Completion of PTL-0023 (NTP and Syslog Network Monitoring).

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
1. Configure `snmp-server community NETMON_RO RO` on `R1-GW` and `SW1-Access`.
2. Add `snmp-server host 10.50.0.100 version 2c NETMON_RO` on `R1-GW`.
3. From `Workstation` or `NMS-Srv` Desktop -> **MIB Browser**, query `.iso.org.dod.internet.mgmt.mib-2.system` (`sysName`, `sysUpTime`) against `10.50.0.1`.

## Configuration Walkthrough
```ios
R1-GW(config)# snmp-server community NETMON_RO RO
R1-GW(config)# snmp-server location Campus-Core
R1-GW(config)# snmp-server contact netops@netwaypoint.com
R1-GW(config)# snmp-server host 10.50.0.100 version 2c NETMON_RO
```

## Verification
- `show running-config` confirms `snmp-server community` entries on both `R1-GW` and `SW1-Access`.
- `NMS-Srv` reaches both `10.50.0.1` and `10.50.0.2` cleanly.

## Troubleshooting
- Avoid using default communities like `public`/`private` in production; verify community string case sensitivity in the PT MIB Browser.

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
