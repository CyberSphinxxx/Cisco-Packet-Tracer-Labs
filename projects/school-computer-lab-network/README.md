# Capstone Project: School Computer Lab Multi-VLAN Network

> **Project Level:** Capstone / Comprehensive · **Target Audience:** CCNA Switching Candidates & Campus Network Designers · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Engineers a school multi-room computer lab featuring LACP EtherChannel uplinks (`Po1(SU)`), Catalyst 3560 Layer 3 SVI routing (`VLAN 10 Lab A`, `VLAN 20 Lab B`, `VLAN 30 Exam Server`), centralized `ip helper-address` DHCP allocation via `R1-DHCP`, and internal DNS/HTTP delivery for `exam.school.local`.

---

## 2. Integrated Architecture & Topology

![Capstone Project: School Computer Lab Multi-VLAN Network Topology](assets/topology.png)

```text
[PC-LabA (DHCP)] --+
                   +-- [SW-LabA] ===Po1 LACP=== [SW-Core 3560 (SVI 10/20/30)] --- [Exam-Srv 10.10.30.10]
[PC-LabB (DHCP)] --+                                  \--- 10.99.30.0/30 --- [R1-DHCP 10.99.30.2]
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device / VLAN | Interface | IPv4 Address | Subnet Mask | Assignment |
|---|---|---|---|---|
| **PC-LabA (VLAN 10)** | `Fa0` | `10.10.10.11+` | `255.255.255.0` | DHCP Relayed |
| **PC-LabB (VLAN 20)** | `Fa0` | `10.10.20.11+` | `255.255.255.0` | DHCP Relayed |
| **SW-Core (VLAN 10)** | `Vlan10` | `10.10.10.1` | `255.255.255.0` | Lab A SVI |
| **SW-Core (VLAN 20)** | `Vlan20` | `10.10.20.1` | `255.255.255.0` | Lab B SVI |
| **SW-Core (VLAN 30)** | `Vlan30` | `10.10.30.1` | `255.255.255.0` | Exam Server SVI |
| **Exam-Srv (VLAN 30)** | `Fa0` | `10.10.30.10` | `255.255.255.0` | DNS + HTTP |
| **SW-Core** | `Gi0/1` | `10.99.30.1` | `255.255.255.252` | Relay Link |
| **R1-DHCP** | `Gi0/0` | `10.99.30.2` | `255.255.255.252` | Central DHCP |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0017: LACP EtherChannel Trunk](../../labs/switching/etherchannel-lacp/README.md)
- [PTL-0019: Layer 3 Switch SVIs](../../labs/routing/layer-3-switch-svis-and-routed-ports/README.md)
- [PTL-0012: Configuring Cisco IOS DHCPv4 Server and Relay Agent](../../labs/network-services/dhcp-server-and-relay/README.md)

### Engineering Implementation Checklist

1. Enable `ip routing` and `no shutdown` `Port-channel1` on `SW-Core`.
2. Configure `ip helper-address 10.99.30.2` on both `Vlan10` and `Vlan20`.
3. Renew DHCP on `PC-LabA` and `PC-LabB` and verify HTTP/ICMP reachability to `Exam-Srv` (`10.10.30.10`).

---

## 5. Configuration Reference & Deliverables

```ios
SW-Core(config)# ip routing
SW-Core(config)# interface Port-channel1
SW-Core(config-if)# no shutdown
SW-Core(config-if)# interface Vlan20
SW-Core(config-if)# ip helper-address 10.99.30.2
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [SW-LabA.txt](configs/SW-LabA.txt), [SW-Core.txt](configs/SW-Core.txt), [R1-DHCP.txt](configs/R1-DHCP.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-SCHOOL-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-SCHOOL-SIMULATOR-RESULTS.md)
