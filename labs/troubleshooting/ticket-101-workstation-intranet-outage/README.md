# PTL-0094: Troubleshooting Ticket 101: Workstation Intranet Outage

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0094 · **Document:** reviewed · **Simulator:** tested pass

Resolve a helpdesk intranet escalation (`Ticket 101`) where `PC-User` fails HTTP and DNS access to `intranet.netwaypoint.local` (`172.16.50.10`) due to a blackhole VLAN assignment on `SW1 Fa0/1` (`VLAN 99`) and an outbound ACL block on `R2-Core Gi0/1`.

## Learning Objectives
- Trace L2-to-L3 connectivity systematically from `PC-User` toward `192.168.10.1` and `172.16.50.10`
- Reassign `SW1 Fa0/1` back from VLAN `99` to VLAN `10` (`USERS`)
- Remove the stale `INTRANET_BLOCK` outbound ACL on `R2-Core Gi0/1` and verify `nslookup intranet.netwaypoint.local`

## Prerequisites
- Completion of PTL-0014 (VLANs) and PTL-0013 (Extended IPv4 ACLs).

## Topology
![Troubleshooting Ticket 101: Workstation Intranet Outage Topology](assets/topology.png)

```text
[PC-User 192.168.10.10] --- [SW1 (Fa0/1)] --- [R1-Edge] --- 10.0.12.0/30 --- [R2-Core (Gi0/1)] --- [Web-Intranet 172.16.50.10]
```

`Web-Intranet` hosts both HTTP and DNS for `intranet.netwaypoint.local` -> `172.16.50.10`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-User** | `Fa0` | `192.168.10.10` | `255.255.255.0` | DNS `172.16.50.10` |
| **R1-Edge** | `Gi0/0.10` | `192.168.10.1` | `255.255.255.0` | Users Gateway |
| **R1-Edge** | `Gi0/1` | `10.0.12.1` | `255.255.255.252` | OSPF Transit |
| **R2-Core** | `Gi0/0` | `10.0.12.2` | `255.255.255.252` | OSPF Transit |
| **R2-Core** | `Gi0/1` | `172.16.50.1` | `255.255.255.0` | Server LAN |
| **Web-Intranet** | `Fa0` | `172.16.50.10` | `255.255.255.0` | Web + DNS Server |

## Lab Tasks
1. Verify `PC-User` cannot ping its default gateway `192.168.10.1` in `starter.pkt` (`SW1 Fa0/1` sits in VLAN `99`).
2. Restore `switchport access vlan 10` on `SW1 Fa0/1` and confirm gateway reachability `192.168.10.1`.
3. Inspect `R2-Core# show ip interface Gi0/1` (`INTRANET_BLOCK`), remove `no ip access-group INTRANET_BLOCK out`, and verify `nslookup intranet.netwaypoint.local`.

## Configuration Walkthrough
```ios
SW1(config)# interface FastEthernet0/1
SW1(config-if)# switchport access vlan 10

R2-Core(config)# interface GigabitEthernet0/1
R2-Core(config-if)# no ip access-group INTRANET_BLOCK out
```

## Verification
- `PC-User> ping 172.16.50.10` passes 4/4.
- `PC-User> nslookup intranet.netwaypoint.local` returns `172.16.50.10`.

## Troubleshooting
- Always test the local default gateway (`192.168.10.1`) first: failure points directly to Layer 2/access-port issues before escalating to Layer 3 ACLs or routing.

## Key Takeaways
- Structured Layer 1 -> Layer 2 -> Layer 3 isolation quickly uncovers compound faults across access switches and core routers.

## References
- https://www.cisco.com/c/en/us/support/docs/switches/catalyst-2960-series-switches/212232-troubleshoot-vlan-and-trunk-issues.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [R2-Core.txt](configs/R2-Core.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0094-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0094-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
