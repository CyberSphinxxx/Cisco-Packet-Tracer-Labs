# Capstone Project: Secure Home & Small Office Network

> **Project Level:** Capstone / Comprehensive · **Target Audience:** CCST Networking Candidates & SOHO Administrators · **Status:** Tested (Cisco Packet Tracer 9.0.1)

## 1. Executive Summary & Scenario

Builds an end-to-end secure SOHO wireless and wired office behind a `DLC100` gateway (`SOHO-GW`) and dedicated indoor access point (`AP-Home` on `Ethernet 3`), uniting static ISP WAN routing (`203.0.113.2/30`), WPA2-PSK AES Wi-Fi (`HOME-SECURE`, Channel `6`), NAS HTTP port forwarding (`8080 -> 192.168.0.50:80`), and external DNS lookups.

---

## 2. Integrated Architecture & Topology

![Capstone Project: Secure Home & Small Office Network Topology](assets/topology.png)

```text
[PC-Work .0.20] ---+
[NAS-Srv .0.50] ---+-- [SOHO-GW (DLC100)] --- 203.0.113.0/30 --- [R1-ISP] --- [Cloud-DNS 198.51.100.53]
[AP-Home (Ch 6)] --+        (PAT + Port Fwd)
       :
[Laptop-WiFi .30] (WPA2-PSK AES)
```

---

## 3. Addressing & Subnet Allocation Matrix

| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-Work** | `Fa0` | `192.168.0.20` | `255.255.255.0` | Wired Office PC |
| **Laptop-WiFi** | `Wireless0` | `192.168.0.30` | `255.255.255.0` | WPA2-PSK Wireless (`AP-Home`) |
| **NAS-Srv** | `Fa0` | `192.168.0.50` | `255.255.255.0` | Internal NAS (`:80`) |
| **SOHO-GW** | `Vlan1 (LAN)` | `192.168.0.1` | `255.255.255.0` | LAN Gateway |
| **SOHO-GW** | `Internet (WAN)` | `203.0.113.2` | `255.255.255.252` | Static WAN IP |
| **R1-ISP** | `Gi0/0` | `203.0.113.1` | `255.255.255.252` | ISP Edge |
| **R1-ISP** | `Gi0/1` | `198.51.100.1` | `255.255.255.0` | Public Cloud LAN |
| **Cloud-DNS** | `Fa0` | `198.51.100.53` | `255.255.255.0` | DNS Server |

---

## 4. Technical Specifications & Modular Prerequisite Mapping

Review these modular labs before attempting or grading this capstone:

- [PTL-0090: SOHO Wireless Router NAT and Port Forwarding](../../labs/wireless-wan/soho-wireless-router-nat-and-port-forwarding/README.md)
- [PTL-0083: Dynamic NAT Pool Versus Overload (PAT)](../../labs/network-services/dynamic-nat-address-pool-versus-pat/README.md)
- [PTL-0022: DNS Records and HTTP Web Services](../../labs/network-services/dns-records-and-http-web-services/README.md)

### Engineering Implementation Checklist

1. Fix `SOHO-GW` WAN Default Gateway from `203.0.113.99` to `203.0.113.1`.
2. Restore WPA2-PSK AES passphrase `HomeSafe2026!` for SSID `HOME-SECURE` on `AP-Home` (`Ethernet 3`).
3. Add Single Port Forwarding `NAS_WEB` (`8080 -> 192.168.0.50:80`).

### Independent acceptance exercise

Test NAS access from the LAN before checking the published port from the simulated ISP side. Compare the externally requested port with the actual listening port on NAS-Srv. A successful outbound wireless session tests the shared WAN path but cannot establish that an unsolicited inbound request reaches the NAS.

---

## 5. Configuration Reference & Deliverables

1. `SOHO-GW` **GUI -> Setup -> Basic Setup**: set Static WAN Gateway `203.0.113.1`.
2. `AP-Home` **Config -> Port 1**: SSID `HOME-SECURE`, Channel `6`, WPA2-PSK AES `HomeSafe2026!`.
3. `SOHO-GW` **Applications & Gaming**: Forward External TCP `8080` to `192.168.0.50` port `80`.

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [R1-ISP.txt](configs/R1-ISP.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-HOME-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-HOME-SIMULATOR-RESULTS.md)
