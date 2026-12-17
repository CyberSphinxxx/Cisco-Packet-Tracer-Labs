# PTL-0058: LLDP Neighbor Discovery versus CDP

> **Category:** network-fundamentals · **Difficulty:** beginner · **Lab ID:** PTL-0058 · **Document:** reviewed · **Simulator:** tested pass

Enable vendor-neutral IEEE 802.1AB Link Layer Discovery Protocol (`lldp run`), disable proprietary CDP (`no cdp run`), and map connected router/switch topologies with `show lldp neighbors detail`.

## Learning Objectives
- Contrast Cisco proprietary CDP (default enabled) with IEEE 802.1AB LLDP (default disabled on IOS)
- Globally enable LLDP and disable CDP across a multi-device router/switch triangle
- Inspect Chassis ID, Port ID, System Name, and System Capabilities using `show lldp neighbors detail`

## Prerequisites
- Completion of PTL-0024 (CDP Neighbor Discovery and Topology Audit).

## Topology
![LLDP Neighbor Discovery versus CDP Topology](assets/topology.png)

```text
           [R1-Core] (2911)
         Gi0/0 /       \ Gi0/1
              /         \
    Gi0/1 [SW1-East]===Fa0/24===[SW2-West] Gi0/1
```

Closed 3-node Layer 2 discovery triangle using Gigabit uplinks to `R1-Core` and a crossover trunk between switches.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **R1-Core** | `Gi0/0` | `10.10.1.1` | `255.255.255.0` | East Link |
| **R1-Core** | `Gi0/1` | `10.10.2.1` | `255.255.255.0` | West Link |
| **SW1-East** | `Vlan1` | `10.10.1.2` | `255.255.255.0` | East SVI |
| **SW2-West** | `Vlan1` | `10.10.2.2` | `255.255.255.0` | West SVI |

## Lab Tasks
1. Verify CDP is running by default while LLDP reports `LLDP is not enabled`.
2. Globally enable `lldp run` and disable `no cdp run` on `R1-Core`, `SW1-East`, and `SW2-West`.
3. Inspect `show lldp neighbors` and `show lldp neighbors detail`.

## Configuration Walkthrough
```ios
R1-Core(config)# no cdp run
R1-Core(config)# lldp run
```

## Verification
- `show lldp neighbors` lists `SW1-East` and `SW2-West` on `R1-Core`.
- `show cdp neighbors` confirms `CDP is not enabled`.

## Troubleshooting
- If one neighbor fails to appear, verify `lldp transmit` and `lldp receive` are not disabled per interface and `lldp run` is configured globally.

## Key Takeaways
- LLDP standardizes multi-vendor Layer 2 discovery using IEEE 802.1AB TLV frames with identical operational visibility to CDP.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/cether/configuration/xe-16/ce-xe-16-book/ce-lldp.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Core.txt](configs/R1-Core.txt), [SW1-East.txt](configs/SW1-East.txt), [SW2-West.txt](configs/SW2-West.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0058-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0058-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
