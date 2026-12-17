# PTL-0067: Isolated Smart Office IoT Networking

> **Category:** wireless-wan · **Difficulty:** intermediate · **Lab ID:** PTL-0067 · **Document:** reviewed · **Simulator:** tested pass

Segment Smart Office IoT endpoints (`Smart LED`, wireless IoT gateway client, and `IoT-Ctrl` server) into VLAN 30 isolated from Corporate VLAN 10 using an inbound extended ACL (`IOT_ISOLATION`).

## Learning Objectives
- Partition `Smart LED` and wireless `IoT-Mobile` endpoints with `IoT-Ctrl` inside dedicated VLAN 30 (`192.168.30.0/24`)
- Isolate VLAN 30 from Corporate VLAN 10 (`192.168.10.0/24`) using `IOT_ISOLATION` on `R1-Gate Gi0/0.30`
- Verify intra-VLAN IoT reachability and strict cross-VLAN isolation from corporate servers

## Prerequisites
- Completion of PTL-0009 (VLANs) and PTL-0050 (Guest Network Segmentation).

## Topology
![Isolated Smart Office IoT Networking Topology](assets/topology.png)

```text
                        [R1-Gate] (Gi0/0.10 / .30)
                            | Trunk
                       [SW-Office] (2960-24TT)
        +--------+----------+----------+---------+------------+
   (V10) [Corp-PC] [Corp-DB]      (V30) [IoT-Ctrl] [IoT-LED] [AP-IoT] )) [IoT-Mobile]
```

`SW-Office` assigns Corporate devices to VLAN 10 and Smart Office IoT devices/controller (including `AP-IoT` for wireless smart IoT client access) to VLAN 30 (`SMART_IOT`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway | VLAN |
|---|---|---|---|---|---|
| **R1-Gate** | `Gi0/0.10` | `192.168.10.1` | `255.255.255.0` | N/A | VLAN 10 |
| **R1-Gate** | `Gi0/0.30` | `192.168.30.1` | `255.255.255.0` | N/A | VLAN 30 (`IOT_ISOLATION in`) |
| **Corp-PC** | `Fa0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` | VLAN 10 |
| **Corp-DB** | `Fa0` | `192.168.10.50` | `255.255.255.0` | `192.168.10.1` | VLAN 10 |
| **IoT-Ctrl** | `Fa0` | `192.168.30.10` | `255.255.255.0` | `192.168.30.1` | VLAN 30 |
| **IoT-LED** | `Fa0` | `192.168.30.21` | `255.255.255.0` | `192.168.30.1` | VLAN 30 |
| **IoT-Mobile** | `Wireless0` | `192.168.30.22` | `255.255.255.0` | `192.168.30.1` | VLAN 30 |

## Lab Tasks
1. Observe in `starter.pkt` that `AP-IoT` (`Fa0/13`) is misplaced in VLAN 10 and `IoT-Ctrl` can ping `Corp-DB` (`192.168.10.50`).
2. Assign `SW-Office Fa0/13` to VLAN 30 and bind `IOT_ISOLATION in` on `R1-Gate Gi0/0.30`.
3. Confirm `IoT-Ctrl` reaches `IoT-LED`/`IoT-Mobile` inside VLAN 30 while `IoT-Ctrl -> Corp-DB` is blocked.

## Configuration Walkthrough
```ios
SW-Office(config)# interface FastEthernet0/13
SW-Office(config-if)# switchport access vlan 30

R1-Gate(config)# interface GigabitEthernet0/0.30
R1-Gate(config-subif)# ip access-group IOT_ISOLATION in
```

## Verification
- `IoT-Ctrl> ping 192.168.30.21` & `.22` pass.
- `IoT-Ctrl> ping 192.168.10.50` fails (`100% loss`).

## Troubleshooting
- Smart devices placed on the wrong switch access VLAN cannot reach their local controller broadcast/IP domain even when configured with the right subnet IP.

## Key Takeaways
- Placing IoT endpoints on an isolated VLAN enforces East-West containment if an IoT sensor is compromised.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_data_acl/configuration/xe-16/sec-data-acl-xe-16-book.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Gate.txt](configs/R1-Gate.txt), [SW-Office.txt](configs/SW-Office.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0067-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0067-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
