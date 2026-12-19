# Capstone Project: Enterprise Campus & WAN Core Network

> **Project Level:** Capstone / Comprehensive · **Target Audience:** Advanced CCNA Engineers & Enterprise Campus Architects · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Synthesizes redundant First-Hop HSRPv2 distribution gateways (`R1-DistA` Active, `R2-DistB` Standby with WAN interface tracking), OSPFv2 Area 0 default-route injection (`default-information originate`), PortFast/BPDU Guard edge hardening, and perimeter PAT overload reaching `Corp-Web` (`198.51.100.200`) across `ISP-Cloud`.

---

## 2. Integrated Architecture & Topology

![Capstone Project: Enterprise Campus & WAN Core Network Topology](assets/topology.png)

```text
+-- [R1-DistA (HSRP10 Act)] -- 10.0.13.0/30 --+
[PC-Staff .10.10] -- [SW-Acc]                                       [R3-WAN (PAT)] --- [ISP-Cloud] --- [Corp-Web 198.51.100.200]
                      +-- [R2-DistB (HSRP10 Stb)] -- 10.0.23.0/30 --+
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-Staff** | `Fa0` | `10.100.10.10` | `255.255.255.0` | GW `10.100.10.1` |
| **R1-DistA** | `Gi0/0.10` | `10.100.10.2` | `255.255.255.0` | HSRP Pri 110 |
| **R1-DistA** | `Gi0/1` | `10.0.13.1` | `255.255.255.252` | Area 0 Link 1 |
| **R2-DistB** | `Gi0/0.10` | `10.100.10.3` | `255.255.255.0` | HSRP Pri 90 |
| **R2-DistB** | `Gi0/1` | `10.0.23.1` | `255.255.255.252` | Area 0 Link 2 |
| **R3-WAN** | `Gi0/0` | `10.0.13.2` | `255.255.255.252` | `ip nat inside` |
| **R3-WAN** | `Gi0/1` | `10.0.23.2` | `255.255.255.252` | `ip nat inside` |
| **R3-WAN** | `Gi0/2` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` |
| **ISP-Cloud** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP Peer |
| **ISP-Cloud** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Cloud Network |
| **Corp-Web** | `Fa0` | `198.51.100.200` | `255.255.255.0` | HTTP + DNS |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0082: HSRP Multi-Group Load Balancing and Tracking](../../labs/routing/hsrp-multi-group-load-balancing-and-tracking/README.md)
- [PTL-0068: OSPFv2 Cost Tuning and Default Route Propagation](../../labs/routing/ospfv2-cost-tuning-and-default-route-propagation/README.md)
- [PTL-0081: STP Root Guard and Loop Guard Defense](../../labs/network-security/stp-root-guard-and-loop-guard-defense/README.md)
- [PTL-0083: Dynamic NAT Pool Versus Overload (PAT)](../../labs/network-services/dynamic-nat-address-pool-versus-pat/README.md)

### Engineering Implementation Checklist

1. Restore HSRP Group 10 virtual gateway `10.100.10.1` on `R1-DistA` and `R2-DistB`.
2. Re-enable `default-information originate` under `R3-WAN router ospf 1`.
3. Enable `ip nat outside` on `R3-WAN Gi0/2` and verify `PC-Staff` resolves `campus.netwaypoint.com`.

### Independent acceptance exercise

Write a failover timeline. Record the virtual address, active router and WAN default next hop. On a copy, interrupt the active LAN link and retry Corp-Web from PC-Staff after convergence. Check that the virtual address stays constant. Compare a new connection with an existing flow, then restore the link and record which router takes over.

---

## 5. Configuration Reference & Deliverables

```ios
R1-DistA(config)# interface GigabitEthernet0/0.10
R1-DistA(config-subif)# standby 10 ip 10.100.10.1

R2-DistB(config)# interface GigabitEthernet0/0.10
R2-DistB(config-subif)# standby 10 ip 10.100.10.1

R3-WAN(config)# router ospf 1
R3-WAN(config-router)# default-information originate
R3-WAN(config)# interface GigabitEthernet0/2
R3-WAN(config-if)# ip nat outside
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [SW-Acc.txt](configs/SW-Acc.txt), [R1-DistA.txt](configs/R1-DistA.txt), [R2-DistB.txt](configs/R2-DistB.txt), [R3-WAN.txt](configs/R3-WAN.txt), [ISP-Cloud.txt](configs/ISP-Cloud.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-CAMPUS-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-CAMPUS-SIMULATOR-RESULTS.md)
