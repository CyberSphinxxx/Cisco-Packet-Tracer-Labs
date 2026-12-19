# PTL-0099: Troubleshooting Ticket 106: Security Policy Lockdown Outage

> **Category:** troubleshooting · **Difficulty:** advanced · **Lab ID:** PTL-0099 · **Document:** reviewed · **Simulator:** tested pass

An administrator loses access to a protected service and remote device management after a policy change. Recover the approved paths while preserving the restrictions on other users.

## Learning Objectives
- Identify the source segment of an approved administrator
- Check how the service policy handles allowed and denied flows
- Confirm secure management access separately

## Prerequisites

- [PTL-0013 · Configuring Standard and Extended IPv4 Access Control Lists](../../network-security/standard-and-extended-acls/README.md)
- [PTL-0003 · Securing Switch Management with SSH](../../network-security/secure-switch-ssh/README.md)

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

Open [the starter activity](assets/starter.pkt) and save a working copy. Before reading the walkthrough, record the first failed check, a possible cause and a test that would rule it out.

1. Identify the source segment of an approved administrator.
2. Check how the service policy handles allowed and denied flows.
3. Confirm secure management access separately.

**First hint.** Verify the workstation's actual access segment before reading policy counters. Trace one permitted connection through the ordered rules, stopping at its first match. Then check the remote management transport separately from the data path.

Stop here to try the repair. Keep a record of which test changed after each edit.

## Configuration Walkthrough

**Repair sequence**

1. Inspect `SW1# show vlan brief` (`Fa0/1` stuck in `VLAN 99`) and `R1-Sec# show access-lists` (`10 deny ip any any` shadowing `20 permit`) in `starter.pkt`.
2. Return `SW1 Fa0/1` to VLAN `10` (`ADMIN`).
3. Rebuild `ADMIN_POLICY` in top-down specific-before-general order and restore `transport input ssh` on `R1-Sec line vty 0 4`.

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

Retain a simulated console session while repairing remote access. Confirm the admin station's local path first. For each intended packet, trace the rules from top to bottom and stop on the first match. Restore only the required management transport.

## Verification

**Targets for your run**

- `PC-Admin> ping 10.60.20.10` passes 4/4.
- `R1-Sec# show ip ssh` reports `SSH Enabled - version 2.0`.

Verify an authorized login in a new session while keeping a denied source as a control. A banner or enabled SSH process alone cannot establish that the intended user can sign in. Record the policy result separately from the login.

## Troubleshooting

If the intended rule never counts a packet, check whether an earlier entry matches first. If the server becomes reachable but management still fails, inspect the VTY transport. Repeat a prohibited connection from the restricted segment and keep that negative result in the handoff.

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
