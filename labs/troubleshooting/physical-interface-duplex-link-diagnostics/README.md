# PTL-0057: Physical Interface, Duplex and Link Diagnostics

> **Category:** troubleshooting · **Difficulty:** beginner · **Lab ID:** PTL-0057 · **Document:** reviewed · **Simulator:** tested pass

Diagnose Layer 1/Layer 2 interface faults including speed/duplex downgrades (`Half-duplex, 10Mb/s`) and administratively down router uplinks using `show interfaces` and `show interfaces status`.

## Learning Objectives
- Interpret Layer 1 physical vs Layer 2 line protocol status states (`up/up`, `administratively down/down`)
- Identify hardcoded `speed 10` / `duplex half` degradation with `show interfaces` and `show interfaces status`
- Re-enable administratively shutdown interfaces and standardize FastEthernet ports to 100Mb/s Full-duplex

## Prerequisites
- Completion of PTL-0008 (Cisco IOS Navigation).

## Topology
![Physical Interface, Duplex and Link Diagnostics Topology](assets/topology.png)

```text
[PC-A] 172.16.10.10/24 --- Fa0/1 [SW-Access] Gi0/1 --- Gi0/0 [R1] Gi0/1 --- Gi0/1 [SW-Dist] Fa0/1 --- [PC-B] 172.16.20.10/24
```

`R1` interconnects the two access-switch segments (`172.16.10.0/24` and `172.16.20.0/24`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway |
|---|---|---|---|---|
| **R1** | `Gi0/0` | `172.16.10.1` | `255.255.255.0` | N/A |
| **R1** | `Gi0/1` | `172.16.20.1` | `255.255.255.0` | N/A |
| **PC-A** | `Fa0` | `172.16.10.10` | `255.255.255.0` | `172.16.10.1` |
| **PC-B** | `Fa0` | `172.16.20.10` | `255.255.255.0` | `172.16.20.1` |

## Lab Tasks
1. Inspect `SW-Access# show interfaces FastEthernet0/1` and observe `Half-duplex, 10Mb/s`.
2. Inspect `R1# show ip interface brief` and identify `GigabitEthernet0/1` in `administratively down` state.
3. Remediate both ports (`speed 100`, `duplex full` on `SW-Access Fa0/1`; `no shutdown` on `R1 Gi0/1`).
4. Verify `Full-duplex, 100Mb/s`, `up/up`, and `PC-A -> 172.16.20.10` reachability.

## Configuration Walkthrough
```ios
SW-Access(config)# interface FastEthernet0/1
SW-Access(config-if)# speed 100
SW-Access(config-if)# duplex full
SW-Access(config-if)# end

R1(config)# interface GigabitEthernet0/1
R1(config-if)# no shutdown
R1(config-if)# end
```

## Verification
- `SW-Access# show interfaces FastEthernet0/1` reports `Full-duplex, 100Mb/s`.
- `PC-A> ping 172.16.20.10` passes 4/4.

## Troubleshooting
- Always isolate Layer 1 before routing: a port showing `administratively down` will never pass ARP or ICMP traffic.

## Key Takeaways
- Interface speed/duplex mismatches or legacy forced 10/Half configurations degrade throughput; `show interfaces` reveals physical negotiation settings directly.

## References
- https://www.cisco.com/c/en/us/support/docs/switches/catalyst-6500-series-switches/17053-46.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [SW-Access.txt](configs/SW-Access.txt), [SW-Dist.txt](configs/SW-Dist.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0057-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0057-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
