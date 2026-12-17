# PTL-0059: DHCP Scope Exhaustion and Lease Recovery

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0059 · **Document:** reviewed · **Simulator:** tested pass

Investigate an exhausted Cisco IOS DHCPv4 pool caused by over-broad `ip dhcp excluded-address` reservations, clear stale bindings, restore usable lease capacity, and verify multi-host recovery.

## Learning Objectives
- Diagnose client APIPA/0.0.0.0 failures caused by an over-broad `ip dhcp excluded-address` range
- Audit active leases and exclusions with `show ip dhcp binding` and `show running-config | section dhcp`
- Correct the exclusion range cleanly, clear stale bindings, and verify all 3 workstations obtain valid leases

## Prerequisites
- Completion of PTL-0012 (Configuring Cisco IOS DHCPv4 Server and Relay Agent).

## Topology
![DHCP Scope Exhaustion and Lease Recovery Topology](assets/topology.png)

```text
       [R1-DHCP] (192.168.50.1/24)
            | Gi0/0 - Gi0/1
          [SW1] (2960-24TT)
      +-----+-----+-----+
   [PC-1]      [PC-2]  [PC-3]
```

`R1-DHCP` hosts the `OFFICE_LAN` pool (`192.168.50.0/24`) for three workstations behind `SW1`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway |
|---|---|---|---|---|
| **R1-DHCP** | `Gi0/0` | `192.168.50.1` | `255.255.255.0` | N/A |
| **PC-1..PC-3** | `Fa0` | DHCP (`192.168.50.11 - .254`) | `255.255.255.0` | `192.168.50.1` |

## Lab Tasks
1. Verify `PC-1`, `PC-2`, and `PC-3` fail `ipconfig /renew` in `starter.pkt`.
2. Inspect `R1-DHCP` running configuration and notice `ip dhcp excluded-address 192.168.50.1 192.168.50.254`.
3. Replace it with `ip dhcp excluded-address 192.168.50.1 192.168.50.10`, run `ipconfig /renew` on each host, and verify gateway pings.

## Configuration Walkthrough
```ios
R1-DHCP(config)# no ip dhcp excluded-address 192.168.50.1 192.168.50.254
R1-DHCP(config)# ip dhcp excluded-address 192.168.50.1 192.168.50.10
R1-DHCP(config)# end
R1-DHCP# clear ip dhcp binding *
```

## Verification
- `R1-DHCP# show ip dhcp binding` lists active leases for all 3 clients.
- `PC-3> ping 192.168.50.1` passes 4/4.

## Troubleshooting
- Always verify both `ip dhcp excluded-address` ranges and `clear ip dhcp binding *` when restoring an exhausted DHCP scope.

## Key Takeaways
- Misconfigured `ip dhcp excluded-address` ranges silently starve DHCP clients even when interfaces and `network` statements look healthy.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_dhcp/configuration/xe-16/dhcp-xe-16-book/config-dhcp-server.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-DHCP.txt](configs/R1-DHCP.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0059-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0059-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
