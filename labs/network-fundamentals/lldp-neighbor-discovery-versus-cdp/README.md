# PTL-0058: LLDP Neighbor Discovery versus CDP

> **Category:** network-fundamentals · **Difficulty:** beginner · **Lab ID:** PTL-0058 · **Document:** reviewed · **Simulator:** tested pass

Enable vendor-neutral IEEE 802.1AB Link Layer Discovery Protocol (`lldp run`), disable proprietary CDP (`no cdp run`), and map connected router/switch topologies with `show lldp neighbors detail`.

## Learning Objectives
- Contrast Cisco proprietary CDP (default enabled) with IEEE 802.1AB LLDP (default disabled on IOS)
- Globally enable LLDP and disable CDP across a multi-device router/switch triangle
- Inspect Chassis ID, Port ID, System Name, and System Capabilities using `show lldp neighbors detail`

## Prerequisites

- [PTL-0024 · CDP Neighbor Discovery and Topology Audit](../cdp-neighbor-discovery-and-topology-audit/README.md)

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

**Build a two-sided neighbor map.** Write down the local interface and remote port ID learned on each switch before changing protocols. Reverse one pair and predict what the opposite device should report. An adjacent switch can advertise its identity even when it has no usable management address.

1. Verify CDP is running by default while LLDP reports `LLDP is not enabled`.
2. Globally enable `lldp run` and disable `no cdp run` on `R1-Core`, `SW1-East`, and `SW2-West`.
3. Inspect `show lldp neighbors` and `show lldp neighbors detail`.

## Configuration Walkthrough

Enable LLDP at both ends before removing CDP in your copy. Keep the two observations separate because old entries may remain until their hold timer expires.

```ios
R1-Core(config)# lldp run
SW1-East(config)# lldp run
SW2-West(config)# lldp run
! Compare both tables before retiring CDP
R1-Core(config)# no cdp run
SW1-East(config)# no cdp run
SW2-West(config)# no cdp run
```

Start on the east link. Enable LLDP on R1-Core alone and inspect the table. Predict what will change when SW1-East begins advertising. Enable the west switch next. With both protocols briefly active, compare the local interface in each table before disabling CDP on all three nodes. The capability legend in the starter capture has no usable neighbor row.

| Observer | Local port | Expected remote port | Cross-check |
|---|---|---|---|
| R1-Core | Gi0/0 | SW1-East Gi0/1 | East should report the router's Gi0/0. |
| R1-Core | Gi0/1 | SW2-West Gi0/1 | A matching port number does not identify the chassis. |
| SW1-East | Fa0/24 | SW2-West Fa0/24 | This link is invisible in the router's one-hop view. |

## Verification

**Targets for your run**

- `show lldp neighbors` lists `SW1-East` and `SW2-West` on `R1-Core`.
- `show cdp neighbors` confirms `CDP is not enabled`.

Cover the router's table. Use the two switches to predict which router port faces east. Check the corresponding Port ID in the detailed view, then uncover the table. If the names agree but the ports appear reversed, check which device issued the command. The local interface belongs to that device.

## Troubleshooting

A one-way entry points toward transmit on the missing neighbor or receive on the observer. If an entire table is empty, check global discovery and link state first. Wait for a fresh advertisement before concluding that the port map has changed.

## Key Takeaways
- LLDP standardizes multi-vendor Layer 2 discovery using IEEE 802.1AB TLV frames with optional fields that can differ from CDP.

## References
- https://www.cisco.com/c/en/us/td/docs/switches/lan/c9000/lyr2-fwd/cdp-lldp-mac-udld/cdp-lldp-mac-udld-configuration-guide/c-configure-lldp.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Core.txt](configs/R1-Core.txt), [SW1-East.txt](configs/SW1-East.txt), [SW2-West.txt](configs/SW2-West.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0058-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0058-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
