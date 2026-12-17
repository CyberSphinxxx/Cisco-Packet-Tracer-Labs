# Wireless RF Fundamentals, 802.11 Channels, WPA2/WPA3, and WLC Architecture

Enterprise Wi-Fi connects endpoints over shared radio-frequency (**RF**) spectrum rather than shielded copper pairs. Designing reliable wireless networks—and mastering **CCNA 200-301 Domains 1.0, 2.0, and 5.0**—requires understanding **2.4/5/6 GHz frequency bands**, **non-overlapping channel planning**, **CSMA/CA contention**, **autonomous vs. controller-based (CAPWAP) architectures**, and **WPA2/WPA3 security**.

> [!NOTE]
> Cisco Packet Tracer simulates logical SSID associations, WPA2-PSK/RADIUS flows, and basic signal radius circles cleanly—but **cannot model physical RF multipath attenuation, co-channel interference, or brick/concrete wall absorption**. Use real spectrum surveys for physical site designs.

---

## 1. Frequency Bands (`2.4 GHz`, `5 GHz`, `6 GHz`) & Channel Planning

| Band | Non-Overlapping 20 MHz Channels | Characteristics & Trade-offs |
|---|---|---|
| **`2.4 GHz` (`802.11b/g/n/ax`)** | **Channels `1`, `6`, `11`** (in North America/ETSI regions; 25 MHz center spacing) | Longest wall penetration, **heavy congestion** (only 3 clean 20 MHz channels, Bluetooth/microwaves). **Never use 40 MHz channel bonding in dense 2.4 GHz offices** or every adjacent AP collides! |
| **`5 GHz` (`802.11a/n/ac/ax`)** | Up to **25 non-overlapping 20 MHz channels** (UNII-1/2/2e/3) | Much higher capacity (`40`/`80` MHz bonding practical), shorter range, requires **DFS (Dynamic Frequency Selection)** radar checking on UNII-2/2e channels. |
| **`6 GHz` (`Wi-Fi 6E / Wi-Fi 7`)** | Dozens of wide 20/40/80/160 MHz channels | Clean greenfield spectrum; legacy Wi-Fi 5 clients cannot see 6 GHz and require **WPA3**. |

### Key RF Signal Metrics
- **RSSI (Received Signal Strength Indicator):** Measured in negative **dBm** (`-30 dBm` is extremely strong right next to the AP; `-65 dBm` to `-67 dBm` is ideal voice/enterprise edge; `-85 dBm` is near unusable). Remember every `+3 dB` doubles power; `-3 dB` halves it.
- **SNR (Signal-to-Noise Ratio):** Difference between client signal and background noise floor in **dB** (aim for `>= 20–25 dB` for clean high-rate data).
- **CSMA/CA (Carrier Sense Multiple Access with Collision Avoidance):** Because Wi-Fi radios are **half-duplex** and cannot detect collisions on the air simultaneously, clients listen (`clear channel assessment`) and wait randomized backoff timers plus RTS/CTS frames before transmitting.

---

## 2. Autonomous APs vs. Centralized WLC (Split-MAC & CAPWAP)

- **Autonomous Architecture:** Each standalone Access Point stores its own SSIDs, VLAN mappings, and security keys locally—effective for 1–3 APs in a small shop, but tedious to maintain across a campus.
- **Split-MAC / Controller-Based (`WLC` + Lightweight APs):**
  - Lightweight APs (**LAPs**) handle real-time RF tasks (beacons, ACKs, frame encryption) while a centralized **Wireless LAN Controller (WLC)** manages SSIDs, RF channel/power tuning, client roaming, and ACL/QoS policies.
  - Traffic between LAPs and the WLC flows over **CAPWAP tunnels**:
    - **UDP `5246`:** Encrypted **Control Plane** (DTLS).
    - **UDP `5247`:** **Data Plane** encapsulation (`FlexConnect` mode optionally switches local SSID traffic directly at the branch switch rather than backhauling to the HQ WLC).

---

## 3. Wireless Security: WPA2 vs. WPA3 & Guest Isolation

| Standard | Personal (PSK / SAE) | Enterprise (`802.1X` / RADIUS) | Notes |
|---|---|---|---|
| **WPA2 (`802.11i`)** | Pre-Shared Key (**PSK**) + **AES-CCMP** | EAP (`PEAP`/`EAP-TLS`) + RADIUS server | Avoid legacy WEP or TKIP! |
| **WPA3** | **SAE** (Simultaneous Authentication of Equals / Dragonfly handshake) | 192-bit CNSA suite option + mandatory **PMF** (Protected Management Frames) | Prevents offline PSK dictionary cracking; adds **OWE** Opportunistic Wireless Encryption for open guest portals. |

**Best-Practice Guest Wi-Fi Isolation:** Place employee and guest SSIDs on distinct VLANs (`switchport trunk` to AP/WLC), enforce separate DHCP pools, and block RFC 1918 internal subnets using an extended ACL on the guest SVI or router subinterface.

---

## 4. Hands-on Exploration in Packet Tracer

- Build a basic WPA2-PSK wireless LAN in [PTL-0035: WPA2 Wireless LAN Fundamentals](../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md).
- Isolate guest Wi-Fi VLANs from corporate servers in [PTL-0036: Wireless VLAN Separation and Guest Access](../labs/wireless-wan/wireless-vlan-separation-and-guest-access/README.md).

---

## 5. Knowledge Check

### Question 1
When deploying multiple `2.4 GHz` Access Points in the same office floorplan, which set of 20 MHz channels guarantees **zero spectral overlap** between adjacent cells?
- A) `1`, `2`, `3`
- B) `1`, `6`, `11`
- C) `3`, `6`, `9`
- D) `1`, `5`, `10`

**Answer:** B  
**Explanation:** Each 802.11 2.4 GHz channel spans `22 MHz` across `5 MHz`-spaced center frequencies, so only channels separated by at least 5 channel numbers (`1`, `6`, and `11`) do not overlap.

### Question 2
In Cisco's centralized WLC Split-MAC architecture, which UDP port carries the **CAPWAP Control Plane** (and which carries the **Data Plane**)?
- A) Control `UDP 67` / Data `UDP 68`
- B) Control `UDP 5246` / Data `UDP 5247`
- C) Control `TCP 22` / Data `TCP 443`
- D) Control `UDP 1812` / Data `UDP 1813`

**Answer:** B  
**Explanation:** CAPWAP uses `UDP 5246` for DTLS-secured management/control messages and `UDP 5247` for tunneled wireless client data traffic.

### Question 3
How does **WPA3-Personal (SAE)** improve security compared with **WPA2-Personal (PSK)** when someone captures the initial four-way authentication exchange off the air?
- A) WPA3 stops offline dictionary cracking by replacing the static PSK hash exchange with the interactive Dragonfly SAE handshake
- B) WPA3 transmits passwords in plaintext over HTTP
- C) WPA3 forces 2.4 GHz channels to bond at 160 MHz
- D) WPA3 disables AES encryption completely

**Answer:** A  
**Explanation:** WPA2-PSK leaks a hash during the 4-way handshake that attackers can brute-force offline. WPA3 Simultaneous Authentication of Equals (SAE) defends against offline guessing and protects management frames (PMF).

### Question 4
Why do wireless Ethernet clients use **CSMA/CA** rather than wired Ethernet's legacy **CSMA/CD**?
- A) Wireless NICs transmit full-duplex on 40 GHz fiber
- B) Half-duplex RF transceivers cannot reliably hear incoming collisions while simultaneously transmitting over the air
- C) CSMA/CA guarantees zero packet loss in crowded apartments
- D) Switches filter out all wireless CSMA/CA beacons

**Answer:** B  
**Explanation:** Because RF antennas cannot listen for colliding remote signals over their own stronger transmission, Wi-Fi uses Collision Avoidance (`CSMA/CA`) timers instead of Collision Detection (`CSMA/CD`).

### Question 5
What is the key deployment advantage of enabling **FlexConnect local switching** at a remote branch Lightweight AP when the WAN link back to the central headquarters WLC goes down temporarily?
- A) Connected branch wireless clients can still forward traffic locally onto branch VLANs instead of backhauling through HQ
- B) Every branch AP becomes a standalone OSPF ABR
- C) Clients automatically connect to 6 GHz without radios
- D) CAPWAP UDP 5246 turns into BGP

**Answer:** A  
**Explanation:** FlexConnect allows a branch LAP to switch client data locally onto wired branch VLANs and maintain connected sessions even if centralized WAN connectivity to the HQ WLC drops.

---

## 6. References
- [IEEE 802.11 Wireless LAN Standards](https://standards.ieee.org/)
- [RFC 5415 — Control And Provisioning of Wireless Access Points (CAPWAP)](https://www.rfc-editor.org/info/rfc5415/)
- [Wi-Fi Alliance — WPA3 Security Specification Overview](https://www.wi-fi.org/discover-wi-fi/security)
