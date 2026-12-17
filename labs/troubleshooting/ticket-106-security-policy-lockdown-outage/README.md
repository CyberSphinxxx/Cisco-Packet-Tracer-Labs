# PTL-0099: Troubleshooting Ticket 106: Security Policy Lockdown Outage

> **Category:** troubleshooting · **Difficulty:** advanced · **Lab ID:** PTL-0099 · **Document:** reviewed · **Simulator:** tested pass

Resolve a post-hardening security lockout (`Ticket 106`) where `PC-Admin` was left in `VLAN 99`, an extended ACL (`ADMIN_POLICY`) placed `deny ip any any` before its specific `permit` ACE, and `line vty 0 4` blocked SSH management via `transport input none`.

## Learning Objectives
- Move `SW1 Fa0/1` out of quarantine VLAN `99` back into VLAN `10` (`ADMIN`)
- Reorder `ADMIN_POLICY` so `permit ip 10.60.10.0 0.0.0.255 host 10.60.20.10` precedes `deny ip any any`
- Re-enable `transport input ssh` under `line vty 0 4` on `R1-Sec`

## Prerequisites
- Completion of PTL-0013 (Extended IPv4 ACLs) and PTL-0020 (Device Hardening and SSH).

## Topology
![Troubleshooting Ticket 106: Security Policy Lockdown Outage Topology](assets/topology.png)

```text
[PC-Admin 10.60.10.10] --- [SW1 (Fa0/1)] --- [R1-Sec (ACL + SSHv2)] --- [App-Srv 10.60.20.10]
```

`R1-Sec` enforces `ADMIN_POLICY` inbound on `Gi0/0.10` and SSHv2 management on `line vty 0 4`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-Admin** | `Fa0` | `10.60.10.10` | `255.255.255.0` | Admin Host |
| **R1-Sec** | `Gi0/0.10` | `10.60.10.1` | `255.255.255.0` | Admin Gateway |
| **R1-Sec** | `Gi0/1` | `10.60.20.1` | `255.255.255.0` | Server Gateway |
| **App-Srv** | `Fa0` | `10.60.20.10` | `255.255.255.0` | App Server |

## Lab Tasks
1. Inspect `SW1# show vlan brief` (`Fa0/1` stuck in `VLAN 99`) and `R1-Sec# show access-lists` (`10 deny ip any any` shadowing `20 permit`) in `starter.pkt`.
2. Return `SW1 Fa0/1` to VLAN `10` (`ADMIN`).
3. Rebuild `ADMIN_POLICY` in top-down specific-before-general order and restore `transport input ssh` on `R1-Sec line vty 0 4`.

## Configuration Walkthrough
```ios
SW1(config)# interface FastEthernet0/1
SW1(config-if)# switchport access vlan 10

R1-Sec(config)# no ip access-list extended ADMIN_POLICY
R1-Sec(config)# ip access-list extended ADMIN_POLICY
R1-Sec(config-ext-nacl)# permit ip 10.60.10.0 0.0.0.255 host 10.60.20.10
R1-Sec(config-ext-nacl)# deny ip any any
R1-Sec(config)# line vty 0 4
R1-Sec(config-line)# transport input ssh
```

## Verification
- `PC-Admin> ping 10.60.20.10` passes 4/4.
- `R1-Sec# show ip ssh` reports `SSH Enabled - version 2.0`.

## Troubleshooting
- IOS evaluates ACL ACEs strictly top-to-bottom on first match; placing `deny ip any any` at sequence 10 shadows every rule beneath it.

## Key Takeaways
- Validate both Layer 2 quarantine assignments and ACL rule ordering after emergency security lockdown edits.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_data_acl/configuration/15-mt/sec-data-acl-15-mt-book.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Sec.txt](configs/R1-Sec.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0099-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0099-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
