# Capstone Project: Multi-Branch Retail WAN over GRE, EIGRP & Syslog/NTP

> **Project Level:** Capstone / Comprehensive · **Target Audience:** Branch WAN Operators & CCNA/ENSA Students · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Connects corporate headquarters (`10.50.10.0/24`) to two remote retail stores (`10.50.20.0/24` and `10.50.30.0/24`) across dual GRE tunnels (`Tunnel0`, `Tunnel1`) running **EIGRP AS 100**, local branch DHCP pools, and centralized **Syslog + NTP** monitoring (`Syslog-NTP-Srv 10.50.10.60`).

---

## 2. Integrated Architecture & Topology

![Capstone Project: Multi-Branch Retail WAN over GRE, EIGRP & Syslog/NTP Topology](assets/topology.png)

```text
[ERP-Server .50] --+
[Syslog-NTP .60] --+-- [HQ-SW] -- [HQ-Router] --- [ISP-Core] --- [Store1-Rtr] --- [POS-Store1]
                                         |              |
                                         |              +------- [Store2-Rtr] --- [POS-Store2]
                                         +== GRE Tunnel0/1 (EIGRP AS 100) ==+
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device | Interface | IPv4 Address | Mask | Role |
|---|---|---|---|---|
| **HQ-Router** | `Gi0/0` / `Gi0/1` | `10.50.10.1` / `203.0.113.2` | `/24` / `/30` | HQ LAN / ISP Underlay |
| **HQ-Router** | `Tunnel0` / `Tunnel1` | `10.255.1.1` / `10.255.2.1` | `255.255.255.252` | Hub GRE Overlays |
| **ISP-Core** | `Gi0/0` / `Gi0/1` / `Gi0/2` | `203.0.113.1` / `192.0.2.1` / `198.51.100.1` | `/30` / `/30` / `/30` | ISP Transit Core |
| **Store1-Rtr** | `Gi0/0` / `Gi0/1` / `Tunnel0` | `192.0.2.2` / `10.50.20.1` / `10.255.1.2` | `/30` / `/24` / `/30` | Store 1 Branch |
| **Store2-Rtr** | `Gi0/0` / `Gi0/1` / `Tunnel0` | `198.51.100.2` / `10.50.30.1` / `10.255.2.2` | `/30` / `/24` / `/30` | Store 2 Branch |
| **ERP-Server / Syslog-NTP** | `Fa0` | `10.50.10.50` / `10.50.10.60` | `255.255.255.0` | HQ ERP & Management |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0070: EIGRP for IPv4 Configuration and Summarization](../../labs/routing/eigrp-for-ipv4-configuration-and-summarization/README.md)
- [PTL-0072: EIGRP Neighbor and Metric Troubleshooting](../../labs/troubleshooting/eigrp-neighbor-and-metric-troubleshooting/README.md)
- [PTL-0074: GRE Point-to-Point Tunnel Over WAN](../../labs/wireless-wan/gre-point-to-point-tunnel-over-wan/README.md)
- [PTL-0085: Syslog Severity, Authenticated NTP, and FTP Backup](../../labs/network-services/syslog-severity-ntp-auth-and-ftp-backup/README.md)

### Engineering Implementation Checklist

1. Fix `HQ-Router Tunnel0` destination from `192.0.2.99` to `192.0.2.2`.
2. Migrate `Store2-Rtr` from mismatched EIGRP AS `200` to matching `router eigrp 100`.
3. Verify both GRE tunnels show established EIGRP neighbors and Store POS endpoints reach `ERP-Server` (`10.50.10.50`).

### Independent acceptance exercise

Compare the two stores independently. For each POS terminal trace the path to ERP-Server and match the next hop to its HQ tunnel. A working outer address with no EIGRP peer points to the tunnel or routing process. Check the ERP subnet and the return route to each store after both peers appear.

---

## 5. Configuration Reference & Deliverables

```ios
HQ-Router(config)# interface Tunnel0
HQ-Router(config-if)# tunnel destination 192.0.2.2

Store2-Rtr(config)# no router eigrp 200
Store2-Rtr(config)# router eigrp 100
Store2-Rtr(config-router)# eigrp router-id 3.3.3.3
Store2-Rtr(config-router)# no auto-summary
Store2-Rtr(config-router)# network 10.50.30.0 0.0.0.255
Store2-Rtr(config-router)# network 10.255.2.0 0.0.0.3
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [HQ-SW.txt](configs/HQ-SW.txt), [HQ-Router.txt](configs/HQ-Router.txt), [ISP-Core.txt](configs/ISP-Core.txt), [Store1-Rtr.txt](configs/Store1-Rtr.txt), [Store2-Rtr.txt](configs/Store2-Rtr.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-RETAIL-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-RETAIL-SIMULATOR-RESULTS.md)
