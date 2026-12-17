# PTL-0081: STP Root Guard and Loop Guard Defense

> **Category:** network-security · **Difficulty:** advanced · **Lab ID:** PTL-0081 · **Document:** reviewed · **Simulator:** tested pass

Protect core Spanning Tree topology stability against rogue priority-0 root bridge injection using `spanning-tree guard root` (`ROOT_Inc` state) alongside edge `PortFast` + `BPDU Guard`, while contrasting IOS Loop Guard behavior.

## Learning Objectives
- Configure `spanning-tree guard root` on `SW-Core Fa0/1` facing untrusted downstream switches
- Observe `SW-Core Fa0/1` enter `ROOT_Inc` / `BKN*` blocking when `SW-Rogue` injects priority `0` BPDUs
- Harden user access ports with `spanning-tree portfast` and `spanning-tree bpduguard enable`

## Prerequisites
- Completion of PTL-0079 (PVST+ Per-VLAN Root Bridge Load Balancing).

## Topology
![STP Root Guard and Loop Guard Defense Topology](assets/topology.png)

```text
                      [PC-Core] 10.81.0.10
                            | Fa0/10 (PortFast + BPDU Guard)
                        [SW-Core] (Root Pri 4096)
                       /         \
         Fa0/1 (Root Guard)       Fa0/2
           /                       \
   [SW-Rogue (Pri 0)]         [SW-Access] --- Fa0/10 --- [PC-User] 10.81.0.20
```

`SW-Core` uses priority `4096`; `SW-Rogue` advertises priority `0` on `Fa0/1` to test Root Guard blocking (`ROOT_Inc`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-Core** | `Fa0` | `10.81.0.10` | `255.255.255.0` | Core Host |
| **PC-User** | `Fa0` | `10.81.0.20` | `255.255.255.0` | Access Host |

## Lab Tasks
1. Check `SW-Core# show spanning-tree vlan 1` in `starter.pkt` and observe `SW-Rogue` (priority `0`) hijacking Root Bridge status.
2. Enable `spanning-tree guard root` on `SW-Core Fa0/1`.
3. Confirm `SW-Core` reclaims Root Bridge status and places `Fa0/1` into root-inconsistent (`BKN*` / `ROOT_Inc`) blocking while `PC-Core -> 10.81.0.20` continues working cleanly.

## Configuration Walkthrough
```ios
SW-Core(config)# interface FastEthernet0/1
SW-Core(config-if)# spanning-tree guard root
```

## Verification
- `SW-Core# show spanning-tree vlan 1` displays `This bridge is the root` with `Fa0/1` held in `BKN*` / `ROOT_Inc`.
- `PC-Core> ping 10.81.0.20` passes 4/4.

## Troubleshooting
- Unlike `BPDU Guard` (`err-disabled` requiring manual or timer recovery), `Root Guard` auto-recovers once superior BPDUs stop arriving.

## Key Takeaways
- Use Root Guard on distribution-to-access or customer-facing switch boundaries, BPDU Guard on PortFast access ports, and Loop Guard (on hardware/IOS-XE platforms) on non-designated redundant trunks against unidirectional fiber failures.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/12-2_55_se/configuration/guide/scg_2960/swstpopt.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [SW-Access.txt](configs/SW-Access.txt), [SW-Core.txt](configs/SW-Core.txt), [SW-Rogue.txt](configs/SW-Rogue.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0081-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0081-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
