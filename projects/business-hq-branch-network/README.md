# Capstone Project: Business HQ-to-Branch Routed WAN & NAT

> **Project Level:** Capstone / Comprehensive · **Target Audience:** CCNA WAN & Enterprise Branch Architects · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Connects corporate headquarters (`10.1.10.0/24`) and a remote branch (`10.2.20.0/24`) over a GRE `Tunnel0` overlay running OSPFv2 Area 0 while providing local internet PAT egress via `ISP` (`Ext-Cloud 198.51.100.100`) without exposing private subnets in the ISP core.

---

## 2. Integrated Architecture & Topology

![Capstone Project: Business HQ-to-Branch Routed WAN & NAT Topology](assets/topology.png)

```text
[Ext-Cloud 198.51.100.100]
                                                    |
[PC-HQ/HQ-App .1.10.x] --- [SW-HQ] --- [R1-HQ] --- [ISP] --- [R2-Branch] --- [PC-Branch 10.2.20.10]
                                           \===(GRE OSPF Tunnel0 10.255.0.0/30)===/
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-HQ** | `Fa0` | `10.1.10.10` | `255.255.255.0` | HQ Workstation |
| **HQ-App** | `Fa0` | `10.1.10.50` | `255.255.255.0` | ERP + DNS Server |
| **R1-HQ** | `Gi0/0` | `10.1.10.1` | `255.255.255.0` | `ip nat inside` |
| **R1-HQ** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | Underlay WAN / Outside NAT |
| **R1-HQ** | `Tunnel0` | `10.255.0.1` | `255.255.255.252` | GRE OSPF Overlay |
| **ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | HQ WAN Peer |
| **ISP** | `Gi0/1` | `192.0.2.1` | `255.255.255.252` | Branch WAN Peer |
| **ISP** | `Gi0/2` | `198.51.100.1` | `255.255.255.0` | Public Cloud GW |
| **Ext-Cloud** | `Fa0` | `198.51.100.100` | `255.255.255.0` | External Server |
| **R2-Branch** | `Gi0/0` | `192.0.2.2` | `255.255.255.252` | Underlay WAN / Outside NAT |
| **R2-Branch** | `Gi0/1` | `10.2.20.1` | `255.255.255.0` | `ip nat inside` |
| **R2-Branch** | `Tunnel0` | `10.255.0.2` | `255.255.255.252` | GRE OSPF Overlay |
| **PC-Branch** | `Fa0` | `10.2.20.10` | `255.255.255.0` | Branch Host |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0074: GRE Point-to-Point Tunnel Over WAN](../../labs/wireless-wan/gre-point-to-point-tunnel-over-wan/README.md)
- [PTL-0075: OSPFv2 Dynamic Routing Over GRE Tunnel](../../labs/routing/ospfv2-dynamic-routing-over-gre-tunnel/README.md)
- [PTL-0083: Dynamic NAT Pool Versus Overload (PAT)](../../labs/network-services/dynamic-nat-address-pool-versus-pat/README.md)

### Engineering Implementation Checklist

1. Correct `R1-HQ Tunnel0` destination from `192.0.2.99` to `192.0.2.2`.
2. Enable `ip nat outside` on `R1-HQ Gi0/1`.
3. Verify OSPF convergence across `Tunnel0`, Branch-to-HQ ERP reachability, and HQ-to-Cloud PAT egress.

### Independent acceptance exercise

Prove that the two paths separate. From PC-Branch test HQ-App, then from PC-HQ test 198.51.100.100. Record the learned HQ route at the branch and the outside translation for the second probe. If cloud access returns while the app stays unreachable, inspect the tunnel's remote endpoint and neighbor before changing PAT again.

---

## 5. Configuration Reference & Deliverables

```ios
R1-HQ(config)# interface Tunnel0
R1-HQ(config-if)# tunnel destination 192.0.2.2
R1-HQ(config-if)# interface GigabitEthernet0/1
R1-HQ(config-if)# ip nat outside
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [SW-HQ.txt](configs/SW-HQ.txt), [R1-HQ.txt](configs/R1-HQ.txt), [ISP.txt](configs/ISP.txt), [R2-Branch.txt](configs/R2-Branch.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-BRANCH-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-BRANCH-SIMULATOR-RESULTS.md)
