# Capstone Project: USTP IT222 Networking 1 Small Enterprise Network

> **Project Level:** Capstone / Comprehensive · **Target Audience:** BSIT Networking 1 Students & Junior Network Technicians · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Integrates core Networking 1 skills across three segmented departments—**Admin (`VLAN 10`)**, **Faculty (`VLAN 20`)**, and **Student (`VLAN 30`)**—using Router-on-a-Stick subinterfaces, native VLAN `99` trunking, centralized Cisco IOS DHCP pools, DNS/HTTP portal access (`172.16.10.10`), PortFast/BPDU Guard, and an inbound Extended ACL preventing Student hosts from reaching Admin workstations.

---

## 2. Integrated Architecture & Topology

![Capstone Project: USTP IT222 Networking 1 Small Enterprise Network Topology](assets/topology.png)

```text
[PC-Admin .10.10]   --+
[PC-Faculty DHCP]   --+-- [SW1-Access] ===dot1q (10,20,30, Native 99)=== [R1-GW] --- [Web-Portal 172.16.10.10]
[PC-Student DHCP]   --+
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device / VLAN | Interface | IPv4 Address / Subnet | Mask | Assignment |
|---|---|---|---|---|
| **PC-Admin (VLAN 10)** | `Fa0` | `192.168.10.10` | `255.255.255.0` | Static |
| **R1-GW (VLAN 10)** | `Gi0/0.10` | `192.168.10.1` | `255.255.255.0` | Admin GW |
| **PC-Faculty (VLAN 20)** | `Fa0` | `192.168.20.11+` | `255.255.255.0` | DHCP (`FACULTY_POOL`) |
| **R1-GW (VLAN 20)** | `Gi0/0.20` | `192.168.20.1` | `255.255.255.0` | Faculty GW |
| **PC-Student (VLAN 30)** | `Fa0` | `192.168.30.11+` | `255.255.255.0` | DHCP (`STUDENT_POOL`) |
| **R1-GW (VLAN 30)** | `Gi0/0.30` | `192.168.30.1` | `255.255.255.0` | Student GW + ACL |
| **R1-GW (Server LAN)** | `Gi0/1` | `172.16.10.1` | `255.255.255.0` | Portal GW |
| **Web-Portal** | `Fa0` | `172.16.10.10` | `255.255.255.0` | HTTP + DNS |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0009: VLAN Segmentation and Access Ports](../../labs/switching/vlan-segmentation-and-access-ports/README.md)
- [PTL-0010: Router-on-a-Stick Inter-VLAN Routing](../../labs/routing/inter-vlan-routing-router-on-a-stick/README.md)
- [PTL-0022: DNS Records and HTTP Web Services](../../labs/network-services/dns-records-and-http-web-services/README.md)
- [PTL-0013: Configuring Standard and Extended IPv4 Access Control Lists](../../labs/network-security/standard-and-extended-acls/README.md)

### Engineering Implementation Checklist

1. Restore native VLAN `99` on `SW1-Access Gi0/1` matching `R1-GW Gi0/0.99`.
2. Recreate `ip dhcp pool STUDENT_POOL` (`192.168.30.0/24`) on `R1-GW`.
3. Apply `ip access-group STUDENT_ISO in` on `R1-GW Gi0/0.30` to isolate VLAN 30 from Admin (`192.168.10.0/24`).

### Independent acceptance exercise

Renew the student lease and record the assigned subnet. Attempt to reach Web-Portal from both the faculty and student PCs, then test the restricted admin address from the student PC. Compare the policy counters. A missing student lease could otherwise look like successful isolation.

---

## 5. Configuration Reference & Deliverables

```ios
SW1-Access(config)# interface GigabitEthernet0/1
SW1-Access(config-if)# switchport trunk native vlan 99

R1-GW(config)# ip dhcp pool STUDENT_POOL
R1-GW(dhcp-config)# network 192.168.30.0 255.255.255.0
R1-GW(dhcp-config)# default-router 192.168.30.1
R1-GW(dhcp-config)# dns-server 172.16.10.10
R1-GW(config)# interface GigabitEthernet0/0.30
R1-GW(config-subif)# ip access-group STUDENT_ISO in
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [SW1-Access.txt](configs/SW1-Access.txt), [R1-GW.txt](configs/R1-GW.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-IT222-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-IT222-SIMULATOR-RESULTS.md)
