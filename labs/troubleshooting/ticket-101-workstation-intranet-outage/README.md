# PTL-0094: Troubleshooting Ticket 101: Workstation Intranet Outage

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0094 · **Document:** reviewed · **Simulator:** tested pass

PC-User cannot open intranet.netwaypoint.local. A colleague reports that the server should be at 172.16.50.10. Find out whether the fault follows the workstation, the routed path or the name.

## Learning Objectives
- Check the first hop from PC-User
- Trace access to the web server by address
- Verify the intranet name and load its page

## Prerequisites

- [PTL-0009 · VLAN Segmentation and Access Port Configuration](../../switching/vlan-segmentation-and-access-ports/README.md)
- [PTL-0013 · Configuring Standard and Extended IPv4 Access Control Lists](../../network-security/standard-and-extended-acls/README.md)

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

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Check the first hop from PC-User.
2. Trace access to the web server by address.
3. Verify the intranet name and load its page.

**First hint.** Compare the address and mask with 192.168.10.1, then inspect the switch's learned source port. Only after the first hop works should you test the server by address. Follow that probe through R2-Core and compare policy counters before and after it.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Verify `PC-User` cannot ping its default gateway `192.168.10.1` in `starter.pkt` (`SW1 Fa0/1` sits in VLAN `99`).
2. Restore `switchport access vlan 10` on `SW1 Fa0/1` and confirm gateway reachability `192.168.10.1`.
3. Inspect `R2-Core# show ip interface Gi0/1` (`INTRANET_BLOCK`), run `no ip access-group INTRANET_BLOCK out`, and verify `nslookup intranet.netwaypoint.local`.

```ios
SW1(config)# interface FastEthernet0/1
SW1(config-if)# switchport access vlan 10

R2-Core(config)# interface GigabitEthernet0/1
R2-Core(config-if)# no ip access-group INTRANET_BLOCK out
```

Stop after the desk port change and retry the gateway from PC-User. A reply at this point clears the desk-to-router segment. Send a fresh numeric probe toward the intranet and compare the matching policy counter at the core before changing the filter.

## Verification

**Targets for your run**

- `PC-User> ping 172.16.50.10` passes 4/4.
- `PC-User> nslookup intranet.netwaypoint.local` returns `172.16.50.10`.

Give the service desk two results, one for the numeric destination and another for the named site. If the first works and the second fails, record the resolver and answer before reopening the switching investigation.

## Troubleshooting

If the first hop fails, use the port map to distinguish misplaced access traffic from an incorrect PC mask. If the host reaches the gateway but the server remains silent, follow the outbound policy on Gi0/1. If the server answers by IP, query the resolver and then retrieve the actual page.

## Key Takeaways
- Structured Layer 1 -> Layer 2 -> Layer 3 isolation quickly uncovers compound faults across access switches and core routers.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst3750x_3560x/software/release/15-0_2_se/configuration/guide/3750x_cg/swvlan.pdf

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [R2-Core.txt](configs/R2-Core.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0094-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0094-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
