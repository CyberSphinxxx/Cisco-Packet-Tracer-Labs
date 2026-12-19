# PTL-0062: IPv6 ACL Policy and Diagnostic Matrix

> **Category:** network-security · **Difficulty:** intermediate · **Lab ID:** PTL-0062 · **Document:** reviewed · **Simulator:** tested pass

Configure named IPv6 Access Control Lists (`ipv6 access-list`) with `ipv6 traffic-filter`, verify permit/deny traffic matrices across VLANs, and preserve implicit/explicit Neighbor Discovery behavior.

## Learning Objectives
- Configure IPv6 Router-on-a-Stick subinterfaces (`2001:DB8:10::/64` and `2001:DB8:20::/64`)
- Author a named IPv6 ACL (`GUEST_V6_POLICY`) denying `2001:DB8:20::/64 -> 2001:DB8:30::/64` while allowing other IPv6 flows
- Verify positive, negative, and `show ipv6 access-list` outcomes after removing/reapplying `ipv6 traffic-filter`

## Prerequisites

- [PTL-0013 · Configuring Standard and Extended IPv4 Access Control Lists](../standard-and-extended-acls/README.md)
- [PTL-0026 · IPv6 SLAAC and Neighbor Discovery](../../ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md)

## Topology
![IPv6 ACL Policy and Diagnostic Matrix Topology](assets/topology.png)

```text
[Corp-PC]  2001:DB8:10::10/64 ---\
                                  [SW-Access] ==Trunk== [R1-Edge] --- [SW-Srv] --- [Srv-IPv6] 2001:DB8:30::100/64
[Guest-PC] 2001:DB8:20::10/64 ---/
```

`R1-Edge` binds VLAN 10 (`Gi0/0.10`), VLAN 20 (`Gi0/0.20`), and server segment `Gi0/1` (`2001:DB8:30::/64`).

## Addressing Table
| Device | Interface | IPv6 Prefix | Gateway | Role |
|---|---|---|---|---|
| **R1-Edge** | `Gi0/0.10` | `2001:DB8:10::1/64` | N/A | Corp VLAN 10 |
| **R1-Edge** | `Gi0/0.20` | `2001:DB8:20::1/64` | N/A | Guest VLAN 20 (`GUEST_V6_POLICY in`) |
| **R1-Edge** | `Gi0/1` | `2001:DB8:30::1/64` | N/A | Server Segment |
| **Corp-PC** | `Fa0` | `2001:DB8:10::10/64` | `2001:DB8:10::1` | Authorized Host |
| **Guest-PC** | `Fa0` | `2001:DB8:20::10/64` | `2001:DB8:20::1` | Restricted Guest |
| **Srv-IPv6** | `Fa0` | `2001:DB8:30::100/64` | `2001:DB8:30::1` | Protected Server |

## Lab Tasks

**Write an IPv6 policy matrix.** Make a grid with guest and corporate sources down the side and the protected server and ordinary peers across the top. Predict each outcome. Changing one source at a time separates a policy denial from a server outage.

1. Observe in `starter.pkt` that `Guest-PC` can unexpectedly ping `2001:DB8:30::100`.
2. Apply `ipv6 traffic-filter GUEST_V6_POLICY in` on `R1-Edge` `Gi0/0.20`.
3. Verify `Guest-PC -> Srv-IPv6` is blocked while `Corp-PC -> Srv-IPv6` and `Guest-PC -> Corp-PC` succeed.

## Configuration Walkthrough

Follow a guest request to its first routed interface. Binding the named list there evaluates the original guest source. Review rule order and keep required IPv6 neighbor discovery working when reasoning about broad denies.

```ios
R1-Edge(config)# interface GigabitEthernet0/0.20
R1-Edge(config-subif)# ipv6 traffic-filter GUEST_V6_POLICY in
R1-Edge(config-subif)# end
```

Make a three-row grid before attaching the filter. Two probes use the same server from different sources and two use the same guest source with different destinations. Attach the policy where guest packets enter the router so each row changes for a predictable reason.

## Verification

**Targets for your run**

- `Corp-PC> ping 2001:DB8:30::100` succeeds.
- `Guest-PC> ping 2001:DB8:30::100` times out.
- `Guest-PC> ping 2001:DB8:10::10` succeeds.

Repeat the allowed guest probe immediately after the denied one. If both fail, check IPv6 addressing and neighbor discovery before crediting the ACL. Where counters are available, compare only the change attributable to the denied test.

## Troubleshooting

If both client groups lose the server, inspect the server gateway and its neighbor table before widening a permit. If guests still succeed, confirm the IPv6 filter name, direction and subinterface. Repeat the allowed guest-to-peer test after any correction.

## Key Takeaways
- IPv6 ACLs implicitly append `permit icmp any any nd-ns`, `permit icmp any any nd-na`, and `deny ipv6 any any` on IOS.

## References
- https://www.rfc-editor.org/rfc/rfc4890

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [SW-Access.txt](configs/SW-Access.txt), [SW-Srv.txt](configs/SW-Srv.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0062-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0062-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
