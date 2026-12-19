# PTL-0080: VTP Modes and Revision Number Recovery

> **Category:** switching · **Difficulty:** intermediate · **Lab ID:** PTL-0080 · **Document:** reviewed · **Simulator:** tested pass

Configure VLAN Trunking Protocol (VTP v2) Server, Transparent, and Client switches, relay VTP advertisements transparently through `SW-Trans`, and remediate domain mismatches safely without risking stale revision overwrites.

## Learning Objectives
- Configure `SW-Server` (Server), `SW-Trans` (Transparent), and `SW-Client` (Client) in VTP v2 domain `NETWAY`
- Verify `SW-Trans` relays VTP advertisements across trunks while retaining an independent local VLAN database
- Reset VTP configuration revision counters via `vtp mode transparent` before joining an active VTP domain

## Prerequisites

- [PTL-0009 · VLAN Segmentation and Access Port Configuration](../vlan-segmentation-and-access-ports/README.md)
- [PTL-0044 · VLAN Trunk Allowed-List Troubleshooting](../vlan-trunk-allowed-list-troubleshooting/README.md)

## Topology
![VTP Modes and Revision Number Recovery Topology](assets/topology.png)

```text
[PC-Eng1] 10.30.10.11/24 --- [SW-Server (VTP Server)] ==trunk== [SW-Trans (Transparent)] ==trunk== [SW-Client (Client)] --- [PC-Eng2] 10.30.10.12/24
```

`SW-Trans` operates in VTP v2 Transparent mode so VTP messages for domain `NETWAY` transit toward `SW-Client` cleanly.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | VTP Role |
|---|---|---|---|---|
| **PC-Eng1** | `Fa0` | `10.30.10.11` | `255.255.255.0` | VLAN 10 Host |
| **PC-Eng2** | `Fa0` | `10.30.10.12` | `255.255.255.0` | VLAN 10 Host |

## Lab Tasks

**Inspect before joining a domain.** Use the isolated file to record domain, version, mode, revision and VLAN inventory at both ends. Decide which switch holds the intended database. A high revision is a sequence number, not a quality check on the VLAN definitions.

1. Run `show vtp status` and `show vlan brief` on `SW-Client` in `starter.pkt` (`VTP Domain Name : WRONGNET`, VLANs `20` and `30` missing).
2. Switch `SW-Client` to `vtp domain NETWAY` (or toggle via `transparent` to zero revision number first).
3. Verify `10 ENG`, `20 HR`, and `30 FIN` replicate dynamically to `SW-Client`, then test `PC-Eng1 -> 10.30.10.12`.

## Configuration Walkthrough

Check the client revision and trunk before joining NETWAY. A domain or mode change can affect revision state in this simulated version. Verify the resulting number explicitly before relying on it.

```ios
SW-Client(config)# vtp mode transparent
SW-Client(config)# vtp domain NETWAY
SW-Client(config)# vtp mode client
```

In this isolated topology, note the domain, mode and revision on all peers before reconnecting the client. Verify the authoritative VLAN list first. Matching a domain with an unknown revision history is unsafe on a shared network.

## Verification

**Targets for your run**

- `SW-Client# show vtp status` reports `VTP Operating Mode : Client` and domain `NETWAY`.
- `SW-Client# show vlan brief` lists VLANs `10`, `20`, and `30`.

Check for FIN by name and ID after synchronization. A matching revision with no working endpoint can still indicate a missing port assignment. Compare the VLAN database with the local access port, which the domain does not assign for you.

## Troubleshooting

If the domain agrees and VLANs remain absent, inspect the trunk and compare VTP version and authentication settings. If the VLANs exist but a PC still fails, examine local access membership. Replicating a VLAN database does not assign a workstation port.

## Key Takeaways
- Transparent mode forwards VTP v2 advertisements within a matching domain while protecting local VLAN assignments.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/12-2_55_se/configuration/guide/scg_2960/swvtp.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [SW-Client.txt](configs/SW-Client.txt), [SW-Server.txt](configs/SW-Server.txt), [SW-Trans.txt](configs/SW-Trans.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0080-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0080-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
