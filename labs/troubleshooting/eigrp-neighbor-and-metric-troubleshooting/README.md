# PTL-0072: EIGRP Neighbor and Metric Troubleshooting

> **Category:** troubleshooting · **Difficulty:** intermediate · **Lab ID:** PTL-0072 · **Document:** reviewed · **Simulator:** tested pass

Isolate and repair three classic EIGRP neighbor blockers across a 3-router chain: `passive-interface` on a transit uplink (`R1`), K-value weight mismatch (`R2`), and AS number mismatch (`R3`).

## Learning Objectives
- Identify `passive-interface` suppression blocking Hello exchanges across `R1-R2`
- Resolve EIGRP K-value (`metric weights`) mismatches on `R2` (`0 1 0 1 0 0` default)
- Align `R3` into EIGRP AS 50 and verify end-to-end PC connectivity

## Prerequisites

- [PTL-0070 · EIGRP for IPv4 Configuration and Summarization](../../routing/eigrp-for-ipv4-configuration-and-summarization/README.md)

## Topology
![EIGRP Neighbor and Metric Troubleshooting Topology](assets/topology.png)

```text
[PC-A] 10.10.0.10/24 --- [R1] --- 10.0.12.0/30 --- [R2] --- 10.0.23.0/30 --- [R3] --- [PC-B] 10.30.0.10/24
```

`R1`, `R2`, and `R3` must converge in EIGRP AS 50 with default K-values (`K1=1, K2=0, K3=1, K4=0, K5=0`).

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-A** | `Fa0` | `10.10.0.10` | `255.255.255.0` | Source Host |
| **R1** | `Gi0/0` | `10.10.0.1` | `255.255.255.0` | LAN A |
| **R1** | `Gi0/1` | `10.0.12.1` | `255.255.255.252` | Transit R1-R2 |
| **R2** | `Gi0/0` | `10.0.12.2` | `255.255.255.252` | Transit R1-R2 |
| **R2** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | Transit R2-R3 |
| **R3** | `Gi0/0` | `10.0.23.2` | `255.255.255.252` | Transit R2-R3 |
| **R3** | `Gi0/1` | `10.30.0.1` | `255.255.255.0` | LAN B |
| **PC-B** | `Fa0` | `10.30.0.10` | `255.255.255.0` | Dest Host |

## Lab Tasks

**Build a fault ledger.** Draw R1 to R2 and R2 to R3 as two rows. Add columns for AS, passive state and metric weights at each end. Record the mismatches before editing anything. A single remaining disagreement can mask the effect of a correct repair.

1. Run `show ip protocols` and `show ip eigrp neighbors` across `R1`, `R2`, and `R3` in `starter.pkt`.
2. Remove `passive-interface Gi0/1` on `R1`.
3. Remove `metric weights 0 1 1 1 1 0` on `R2` to restore defaults.
4. Recreate `R3` under `router eigrp 50` and test `PC-A -> 10.30.0.10`.

## Configuration Walkthrough

Enable hellos on the intended transit interface, restore compatible metric weights, then align the remote process. After each step, note which pair could now form a relationship and which condition still prevents the other one.

```ios
R1(config)# router eigrp 50
R1(config-router)# no passive-interface GigabitEthernet0/1

R2(config)# router eigrp 50
R2(config-router)# no metric weights

R3(config)# no router eigrp 55
R3(config)# router eigrp 50
R3(config-router)# no auto-summary
R3(config-router)# network 10.0.23.0 0.0.0.3
R3(config-router)# network 10.30.0.0 0.0.0.255
```

Make one column for each R2 neighbor and a row for hello transmission, autonomous system and metric weights. A passive link affects one side. Incompatible weights at the midpoint can affect both. Recheck the columns after each change.

## Verification

**Targets for your run**

- `R2# show ip eigrp neighbors` shows `10.0.12.1` and `10.0.23.2`.
- `PC-A> ping 10.30.0.10` succeeds.

Identify the first peer to reappear. If R3 is still absent after its process number changes, inspect the network statements in the replacement process. Restoring a process number alone does not reattach the interfaces from a removed process.

## Troubleshooting

If neither link recovers, compare the shared middle router's protocol settings against both neighbors. If one side works, keep that evidence and inspect the other interface. Once both peers appear, confirm the remote route and its reverse before repeating the workstation test.

## Key Takeaways
- EIGRP adjacency formation strictly requires matching subnet, AS number, K-values, and non-passive transit interfaces.

## References
- https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/16406-eigrp-toc.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [R2.txt](configs/R2.txt), [R3.txt](configs/R3.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0072-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0072-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
