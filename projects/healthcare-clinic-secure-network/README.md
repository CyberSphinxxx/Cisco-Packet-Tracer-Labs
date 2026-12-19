# Capstone Project: Secure Healthcare Clinic VLAN, Wi-Fi & PAT Network

> **Project Level:** Capstone / Comprehensive · **Target Audience:** Healthcare IT Technicians & CCNA Network Security Learners · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Secures a clinic LAN across three isolated segments—**Clinical (`VLAN 10`)**, **EHR Servers (`VLAN 20`)**, and **Guest Wi-Fi (`VLAN 30`)**—combining Switch Port Security with sticky MACs, Router-on-a-Stick DHCP pools, Extended ACL isolation (`GUEST_ISO`), and internet PAT overload through `ISP-Router` to `Cloud-Web` (`198.51.100.50`).

---

## 2. Integrated Architecture & Topology

![Capstone Project: Secure Healthcare Clinic VLAN, Wi-Fi & PAT Network Topology](assets/topology.png)

```text
[Doctor-PC VLAN 10] --+
[Nurse-PC  VLAN 10] --+-- [SW1-Clinic] ===dot1q (10,20,30, Native 99)=== [R1-ClinicGW] --- [ISP-Router] --- [Cloud-Web]
[EHR-Server VLAN20] --+                                                        | (PAT 203.0.113.2)
[Guest-PC / AP 30 ] --+
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device / VLAN | Interface | IPv4 Address | Mask | Role |
|---|---|---|---|---|
| **Doctor-PC / Nurse-PC (VLAN 10)** | `Fa0` | `10.10.10.11+` | `255.255.255.0` | DHCP (`CLINICAL_POOL`) |
| **EHR-Server (VLAN 20)** | `Fa0` | `10.10.20.50` | `255.255.255.0` | Internal EHR HTTP/DNS |
| **Guest-PC / AP-Guest (VLAN 30)** | `Fa0` | `10.10.30.11+` | `255.255.255.0` | Isolated Guest VLAN (`Clinic-Guest`) |
| **R1-ClinicGW** | `Gi0/0.10` / `.20` / `.30` | `10.10.10.1` / `10.10.20.1` / `10.10.30.1` | `255.255.255.0` | `ip nat inside` Gateways |
| **R1-ClinicGW -> ISP-Router** | `Gi0/1` | `203.0.113.2` | `255.255.255.252` | `ip nat outside` WAN |
| **ISP-Router** | `Gi0/0` / `Gi0/1` | `203.0.113.1` / `198.51.100.1` | `/30` / `/24` | ISP Transit Underlay |
| **Cloud-Web** | `Fa0` | `198.51.100.50` | `255.255.255.0` | External Web + DNS |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0007: Cisco Switch Security Hardening Best Practices](../../labs/network-security/switch-hardening/README.md)
- [PTL-0010: Router-on-a-Stick Inter-VLAN Routing](../../labs/routing/inter-vlan-routing-router-on-a-stick/README.md)
- [PTL-0013: Standard and Extended IPv4 Access Control Lists](../../labs/network-security/standard-and-extended-acls/README.md)
- [PTL-0020: IPv4 Dynamic PAT at the Edge](../../labs/network-services/ipv4-dynamic-pat-at-the-edge/README.md)
- [PTL-0036: Wireless VLAN Separation and Guest Access](../../labs/wireless-wan/wireless-vlan-separation-and-guest-access/README.md)

### Engineering Implementation Checklist

1. Rebind `ip access-group GUEST_ISO in` onto `R1-ClinicGW Gi0/0.30` so Guest Wi-Fi cannot reach VLAN 10 or `EHR-Server` (`10.10.20.50`).
2. Restore `ip nat outside` on `R1-ClinicGW Gi0/1` for internet PAT translation.
3. Verify `Doctor-PC` accesses `EHR-Server`, `Guest-PC` reaches `Cloud-Web`, and `Guest-PC -> EHR-Server` stays blocked.

### Independent acceptance exercise

Use synthetic traffic only. Test EHR-Server from Doctor-PC and Guest-PC, then test Cloud-Web from Guest-PC. A failed guest probe proves little unless the clinical client can reach the server and the guest can reach an allowed destination. Match the blocked attempt to a counter on GUEST_ISO before concluding that isolation works.

---

## 5. Configuration Reference & Deliverables

```ios
R1-ClinicGW(config)# interface GigabitEthernet0/0.30
R1-ClinicGW(config-subif)# ip access-group GUEST_ISO in
R1-ClinicGW(config)# interface GigabitEthernet0/1
R1-ClinicGW(config-if)# ip nat outside
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [SW1-Clinic.txt](configs/SW1-Clinic.txt), [R1-ClinicGW.txt](configs/R1-ClinicGW.txt), [ISP-Router.txt](configs/ISP-Router.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-CLINIC-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-CLINIC-SIMULATOR-RESULTS.md)
