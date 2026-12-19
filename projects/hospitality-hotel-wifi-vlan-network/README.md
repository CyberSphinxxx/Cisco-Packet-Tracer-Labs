# Capstone Project: Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network

> **Project Level:** Capstone / Comprehensive · **Target Audience:** Campus Switching Engineers & BSIT / CCNA Capstone Students · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Integrates a **3560-24PS multilayer core (`Core-MLS`)** running `ip routing`, LACP **EtherChannel (`Po1`)** downlinks to floor switches, non-overlapping dual-floor Wi-Fi AP channels (`1` and `11` on `Hotel-Guest`), `ip helper-address` DHCP relays to `GW-Router`, an Extended ACL (`GUEST_BLOCK`) shielding Staff/PMS subnets (`172.16.10.0/24` & `172.16.20.0/24`) from Guest traffic, and PAT overload to `Public-DNS` (`198.51.100.53`).

---

## 2. Integrated Architecture & Topology

![Capstone Project: Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network Topology](assets/topology.png)

```text
[FrontDesk-PC] --+
[PMS-Server  ] --+-- [Floor1-SW] ===LACP Po1=== [Core-MLS (3560 SVIs)] --- [GW-Router NAT] --- [ISP-Edge] --- [Public-DNS]
[AP-Floor1 c1] --+                                    |
                                                      +-- [Floor2-SW] --- [Guest-Wired-PC & AP-Floor2 ch11]
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device / VLAN | Interface | IPv4 Address | Mask | Role |
|---|---|---|---|---|
| **Core-MLS (VLAN 10 Staff)** | `Vlan10` | `172.16.10.1` | `255.255.255.0` | Staff SVI + `ip helper-address` |
| **Core-MLS (VLAN 20 PMS)** | `Vlan20` | `172.16.20.1` | `255.255.255.0` | PMS Server SVI |
| **Core-MLS (VLAN 30 Guest)** | `Vlan30` | `172.16.30.1` | `255.255.255.0` | Guest SVI + Helper + `GUEST_BLOCK` ACL |
| **Core-MLS -> GW-Router** | `Gi0/1` | `172.16.255.1` | `255.255.255.252` | Routed P2P (`no switchport`) |
| **GW-Router** | `Gi0/0` / `Gi0/1` | `172.16.255.2` / `203.0.113.2` | `/30` / `/30` | DHCP Server + PAT Edge |
| **ISP-Edge** | `Gi0/0` / `Gi0/1` | `203.0.113.1` / `198.51.100.1` | `/30` / `/24` | ISP Transit Edge |
| **PMS-Server / Public-DNS** | `Fa0` | `172.16.20.50` / `198.51.100.53` | `255.255.255.0` | Internal PMS & External Cloud |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0012: Configuring Cisco IOS DHCPv4 Server and Relay Agent](../../labs/network-services/dhcp-server-and-relay/README.md)
- [PTL-0017: Rapid Spanning Tree Protocol, PortFast, and BPDU Guard](../../labs/switching/rapid-stp-portfast-bpduguard/README.md)
- [PTL-0078: Layer 3 Routed EtherChannel on Multilayer Switches](../../labs/switching/layer-3-routed-etherchannel-multilayer-switch/README.md)
- [PTL-0088: Multi-AP Wi-Fi Channel Planning and Roaming](../../labs/wireless-wan/multi-ap-wifi-channel-planning-and-roaming/README.md)

### Engineering Implementation Checklist

1. Bring `Core-MLS interface Port-channel1` back up (`no shutdown`) so the LACP uplink bundle (`Fa0/1–2`) transitions from `Po1(SD)` to `Po1(SU)`.
2. Restore `ip helper-address 172.16.255.2` under `Core-MLS interface Vlan30` so Guest clients receive DHCP leases from `GW-Router`.
3. Confirm `FrontDesk-PC -> PMS-Server` passes, `Guest-Wired-PC -> Public-DNS` passes via PAT, and `Guest -> PMS-Server` stays blocked.

### Independent acceptance exercise

Compare a fresh lease on the guest floor with connectivity from FrontDesk-PC to PMS-Server. Check the lease's default router and test the public resolver by address. If the desk works and only a new guest fails, trace that VLAN's relay request to 172.16.255.2 before rebuilding the shared channel.

---

## 5. Configuration Reference & Deliverables

```ios
Core-MLS(config)# interface Port-channel1
Core-MLS(config-if)# no shutdown
Core-MLS(config)# interface Vlan30
Core-MLS(config-if)# ip helper-address 172.16.255.2
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [Floor1-SW.txt](configs/Floor1-SW.txt), [Floor2-SW.txt](configs/Floor2-SW.txt), [Core-MLS.txt](configs/Core-MLS.txt), [GW-Router.txt](configs/GW-Router.txt), [ISP-Edge.txt](configs/ISP-Edge.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-HOTEL-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-HOTEL-SIMULATOR-RESULTS.md)
