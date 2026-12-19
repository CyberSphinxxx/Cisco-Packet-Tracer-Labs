# Capstone Project: IPv6 Dual-Stack Enterprise Migration (HSRP & OSPFv2/v3)

> **Project Level:** Capstone / Comprehensive · **Target Audience:** Enterprise Dual-Stack Architects & CCNA v2.0 Candidates · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Migrates an enterprise core (`Core-R1`, `Core-R2`, `Edge-R3`) cleanly to simultaneous IPv4 and IPv6 operation using single-area **OSPFv2 + OSPFv3** (`Area 0` across all core and server segments, with primary/standby path cost symmetry), **HSRP Group 10** redundant IPv4 gateway (`10.90.10.1`), and **IPv6 SLAAC + Stateless DHCPv6** (`other-config-flag` with local IOS DNS pool).

---

## 2. Integrated Architecture & Topology

![Capstone Project: IPv6 Dual-Stack Enterprise Migration (HSRP & OSPFv2/v3) Topology](assets/topology.png)

```text
[PC-Eng1 Static] --+                     +-- [Core-R1 HSRP Active] ---+
                   +-- [Dist-SW1] -------+                            +--- [Edge-R3 Area 0] --- [App-Server Dual-Stack]
[PC-Eng2 SLAAC ] --+                     +-- [Core-R2 HSRP Standby] --+
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device | Interface | IPv4 Address | IPv6 Address | Role |
|---|---|---|---|---|
| **Core-R1** | `Gi0/0` / `Gi0/1` | `10.90.10.2` (HSRP `10.90.10.1`) / `10.90.13.1/30` | `2001:DB8:10::2/64` / `2001:DB8:13::1/64` | Active HSRP + Stateless DHCPv6 |
| **Core-R2** | `Gi0/0` / `Gi0/1` | `10.90.10.3` / `10.90.23.1/30` | `2001:DB8:10::3/64` / `2001:DB8:23::1/64` | Standby HSRP |
| **Edge-R3** | `Gi0/0` / `Gi0/1` | `10.90.13.2/30` / `10.90.23.2/30` | `2001:DB8:13::2/64` / `2001:DB8:23::2/64` | Core P2P Uplinks (`Area 0`) |
| **Edge-R3** | `Gi0/2` | `10.90.50.1/24` | `2001:DB8:50::1/64` | Server Edge Router (`Area 0`) |
| **App-Server** | `Fa0` | `10.90.50.50/24` | `2001:DB8:50::50/64` | Dual-Stack Target |
| **PC-Eng1** | `Fa0` | `10.90.10.11/24` | `2001:DB8:10::11/64` | Dual-Stack Client |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0032: HSRP First-Hop Gateway Failover](../../labs/routing/hsrp-first-hop-gateway-failover/README.md)
- [PTL-0034: Single-Area OSPFv3 for IPv6](../../labs/routing/single-area-ospfv3-for-ipv6/README.md)
- [PTL-0091: Stateless DHCPv6, SLAAC, and DHCPv6 Relay](../../labs/network-services/stateless-dhcpv6-slaac-and-dhcpv6-relay/README.md)
- [PTL-0092: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core](../../labs/routing/dual-stack-multi-area-ospfv2-and-ospfv3-core/README.md)

### Engineering Implementation Checklist

1. Enable `ipv6 unicast-routing` globally on `Edge-R3` so OSPFv3 forwarding resumes.
2. Restore `standby 10 ip 10.90.10.1` on `Core-R1 Gi0/0` so `Core-R1` reclaims Active HSRP forwarding (`priority 110 preempt`).
3. Confirm both `ping 10.90.50.50` and `ping 2001:db8:50::50` succeed from `PC-Eng1`.

### Independent acceptance exercise

Build a four-cell test sheet. Use the static and autoconfigured engineering PCs as rows and the two numeric App-Server addresses as columns. If only the autoconfigured PC fails over IPv6, compare its advertised prefix and default router. A successful HSRP change for IPv4 cannot establish IPv6 forwarding.

---

## 5. Configuration Reference & Deliverables

```ios
Edge-R3(config)# ipv6 unicast-routing

Core-R1(config)# interface GigabitEthernet0/0
Core-R1(config-if)# standby 10 ip 10.90.10.1
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [Dist-SW1.txt](configs/Dist-SW1.txt), [Core-R1.txt](configs/Core-R1.txt), [Core-R2.txt](configs/Core-R2.txt), [Edge-R3.txt](configs/Edge-R3.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-DUALSTACK-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-DUALSTACK-SIMULATOR-RESULTS.md)
