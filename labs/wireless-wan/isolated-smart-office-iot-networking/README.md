# PTL-0067: Isolated Smart Office IoT Networking

> **Category:** wireless-wan · **Difficulty:** intermediate · **Lab ID:** PTL-0067 · **Document:** reviewed · **Simulator:** tested pass

Segment Smart Office IoT endpoints (`Smart LED`, wireless IoT gateway client, and `IoT-Ctrl` server) into VLAN 30 isolated from Corporate VLAN 10 using an inbound extended ACL (`IOT_ISOLATION`).

## Learning Objectives
- Partition `Smart LED` and wireless `IoT-Mobile` endpoints with `IoT-Ctrl` inside dedicated VLAN 30 (`192.168.30.0/24`)
- Isolate VLAN 30 from Corporate VLAN 10 (`192.168.10.0/24`) using `IOT_ISOLATION` on `R1-Gate Gi0/0.30`
- Verify intra-VLAN IoT reachability and strict cross-VLAN isolation from corporate servers

## Prerequisites

- [PTL-0009 · VLAN Segmentation and Access Port Configuration](../../switching/vlan-segmentation-and-access-ports/README.md)
- [PTL-0050 · Guest Network Segmentation with ACLs](../../network-security/guest-network-segmentation-with-acls/README.md)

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

**Separate local membership from routed isolation.** Predict which conversations should stay inside the IoT segment and which must cross R1-Gate. Capture a local control test and an attempted database connection before modifying anything. A failed remote ping by itself could mean the whole segment is down.

1. Observe in `starter.pkt` that `AP-IoT` (`Fa0/13`) is misplaced in VLAN 10 and `IoT-Ctrl` can ping `Corp-DB` (`192.168.10.50`).
2. Assign `SW-Office Fa0/13` to VLAN 30 and bind `IOT_ISOLATION in` on `R1-Gate Gi0/0.30`.
3. Confirm `IoT-Ctrl` reaches `IoT-LED`/`IoT-Mobile` inside VLAN 30 while `IoT-Ctrl -> Corp-DB` is blocked.

## Configuration Walkthrough

Correct the AP access VLAN first and retest a local device. Applying the inbound policy on the IoT subinterface then limits traffic leaving that network. The router never sees ordinary same-subnet frames between local peers.

```ios
SW-Office(config)# interface FastEthernet0/13
SW-Office(config-if)# switchport access vlan 30

R1-Gate(config)# interface GigabitEthernet0/0.30
R1-Gate(config-subif)# ip access-group IOT_ISOLATION in
```

Start with AP-IoT's wired attachment. An access VLAN selects where untagged wireless traffic enters the wired network. Restore that membership and retry the two device addresses before judging whether the isolation rule blocks traffic to Corp-DB.

## Verification

**Targets for your run**

- `IoT-Ctrl> ping 192.168.30.21` & `.22` pass.
- `IoT-Ctrl> ping 192.168.10.50` fails (`100% loss`).

Test the same source against both sensors and the database. If all three fail, you have lost a control test. Recheck the controller's address and AP membership. If only the database answers unexpectedly, examine where the router receives IoT traffic.

## Troubleshooting

If local devices remain unreachable, compare their masks and AP attachment with Fa0/13. If they work but the database is still reachable, trace the router interface and inspect rule order. Verify the database from an authorized workstation to rule out a server failure.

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
