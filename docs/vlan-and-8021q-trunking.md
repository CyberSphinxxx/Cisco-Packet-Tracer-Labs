# VLANs and IEEE 802.1Q Trunking: Segmentation, Tagging, and Inter-VLAN Design

By default, every switchport on an unconfigured Cisco Catalyst switch sits in **VLAN 1**, placing all connected endpoints inside a single shared Layer 2 broadcast domain. **Virtual LANs (VLANs)** logically partition one physical switch fabric into isolated broadcast domains, while **IEEE 802.1Q trunks** multiplex frames from multiple VLANs across inter-switch and router uplinks.

---

## 1. Broadcast Domain Isolation and Access Switchports

Every VLAN corresponds to a separate **Layer 2 broadcast domain** and normally maps `1:1` to its own **Layer 3 IP subnet** (e.g., VLAN 10 = `192.168.10.0/24`, VLAN 20 = `192.168.20.0/24`):
- **Security Containment:** Guest Wi-Fi or IoT devices cannot see ARP broadcasts or Layer 2 discovery traffic from Finance or Management VLANs.
- **Performance & Fault Isolation:** Broadcast storms and DHCP traffic remain confined to their originating VLAN.
- **Access Port Rules:** An access port belongs to **one data VLAN** (plus an optional Voice VLAN for IP Phones) and strips tags before transmitting to standard PCs or printers:
  ```text
  Switch(config-if)# switchport mode access
  Switch(config-if)# switchport access vlan 10
  ```

---

## 2. Inside the IEEE 802.1Q 4-Byte Tag

Standard Ethernet II frames carry no VLAN identifier. When a frame enters a trunk port (except for the Native VLAN), the sending switch inserts a **4-byte 802.1Q header** between the Source MAC and EtherType/Length fields and recalculates the Ethernet FCS:

```text
+--------+--------+------------------+--------+------+---------+-----+
| DstMAC | SrcMAC | TPID: 0x8100 (2B)| TCI (2B)| Type | Payload | FCS |
+--------+--------+------------------+--------+------+---------+-----+
                    \____ 4-byte 802.1Q Tag ___/
                          |-- PCP (3 bits): QoS 802.1p priority
                          |-- DEI (1 bit):  Drop eligible indicator
                          |-- VID (12 bits): VLAN ID (0..4095; usable 1..4094)
```

---

## 3. Native VLAN Mechanics and DTP Hardening

- **Native VLAN Semantics:** Frames belonging to the configured Native VLAN traverse an 802.1Q trunk **untagged**. Both ends of a trunk link **must** match Native VLAN IDs; otherwise CDP and STP raise mismatch alerts and traffic leaks unpredictably between VLANs!
- **Disable Default VLAN 1 Native + DTP Negotiation:** Best practice changes the Native VLAN to a dedicated unused VLAN (e.g., `999`), disables Dynamic Trunking Protocol (`DTP`), and prunes `allowed vlan` lists:
  ```text
  Switch(config-if)# switchport trunk encapsulation dot1q   ! Required on Catalyst 3560/3750, omitted on 2960
  Switch(config-if)# switchport mode trunk
  Switch(config-if)# switchport nonegotiate
  Switch(config-if)# switchport trunk native vlan 999
  Switch(config-if)# switchport trunk allowed vlan 10,20,99
  ```
- **Allowed-List Safety Trap:** Always include `add` when appending a new VLAN to an existing trunk (`switchport trunk allowed vlan add 30`), otherwise IOS overwrites the entire list and cuts off active VLANs immediately.

---

## 4. Inter-VLAN Routing Options Compared

Because switches do not forward frames between separate VLANs at Layer 2, a Layer 3 device must route between subnets:

| Method | Architecture | Scalability | Typical Lab / Deployment |
|---|---|---|---|
| **Router-on-a-Stick (ROAS)** | Single trunk to physical router (`Gi0/0.10`, `Gi0/0.20` with `encapsulation dot1Q`) | Moderate (shares one physical uplink bandwidth) | Small branch offices ([PTL-0010](../labs/routing/inter-vlan-routing-router-on-a-stick/README.md)) |
| **Multilayer Switch SVIs** | `interface Vlan 10` on Catalyst 3560/9300 with `ip routing` | Wire-speed hardware ASIC/CEF forwarding | Enterprise campus distribution ([PTL-0019](../labs/routing/layer-3-switch-svis-and-routed-ports/README.md), [PTL-0049](../labs/switching/campus-distribution-and-access-vlan-design/README.md)) |

---

## 5. Hands-on Exploration in Packet Tracer

- Start with basic VLANs in [PTL-0009: VLAN Segmentation and Access Ports](../labs/switching/vlan-segmentation-and-access-ports/README.md).
- Harden trunks against DTP and VLAN hopping in [PTL-0018: DTP and Native VLAN Security](../labs/network-security/dtp-and-native-vlan-security/README.md).
- Practice fixing pruned allowed-VLAN trunks in [PTL-0044: VLAN Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md).

---

## 6. Knowledge Check

### Question 1
How many bits are allocated to the VLAN Identifier (**VID**) field inside an IEEE 802.1Q tag, giving a theoretical address range of `0–4095`?
- A) 8 bits
- B) 12 bits
- C) 16 bits
- D) 32 bits

**Answer:** B  
**Explanation:** Inside the 4-byte 802.1Q tag (`0x8100` TPID + 2-byte TCI), 12 bits encode the VLAN ID (`1–4094` usable; `0` and `4095` reserved).

### Question 2
On an IEEE 802.1Q trunk between `SW1` and `SW2`, how does `SW1` transmit Ethernet frames belonging to the configured **Native VLAN**?
- A) Tagged with `VLAN ID = 0`
- B) Tagged twice (Q-in-Q)
- C) Untagged across the trunk link
- D) Broadcast out all access ports instead of the trunk

**Answer:** C  
**Explanation:** Native VLAN frames cross an 802.1Q trunk without inserting an 802.1Q header, so both switches must agree on the same Native VLAN ID.

### Question 3
A trunk interface currently permits VLANs `10,20,30`. An engineer enters `switchport trunk allowed vlan 40`. What is the immediate effect?
- A) VLAN `40` is appended alongside `10,20,30`
- B) VLANs `10`, `20`, and `30` are removed, leaving only VLAN `40` permitted
- C) The port shuts down due to DTP mismatch
- D) Native VLAN automatically switches to `40`

**Answer:** B  
**Explanation:** Without the `add` keyword (`switchport trunk allowed vlan add 40`), IOS replaces the allowed-VLAN list completely.

### Question 4
Why do Catalyst 2960 switches reject `switchport trunk encapsulation dot1q` while Catalyst 3560 switches require it before `switchport mode trunk`?
- A) Catalyst 2960 switches only support 802.1Q trunking (no legacy ISL option)
- B) Catalyst 2960 switches do not support trunks
- C) Catalyst 3560 defaults to Router-on-a-Stick
- D) Catalyst 2960 uses DTP to replace 802.1Q

**Answer:** A  
**Explanation:** Fixed-encapsulation 2960 switches only speak 802.1Q, whereas older multilayer platforms supporting both ISL and dot1Q require explicit encapsulation selection before switching to static trunk mode.

### Question 5
What advantage do Switch Virtual Interfaces (**SVIs**) on a multilayer switch offer over Router-on-a-Stick for high-volume campus VLAN traffic?
- A) SVIs eliminate the need for IP addresses on client PCs
- B) Inter-VLAN traffic switches at hardware ASIC/CEF speed across the backplane instead of hairpinning across a single external trunk cable
- C) SVIs automatically disable Spanning Tree Protocol
- D) SVIs replace DHCP relays without configuration

**Answer:** B  
**Explanation:** Multilayer switches route between SVIs internally using dedicated hardware forwarding tables without hair-pinning every inter-VLAN packet out and back over one trunk link.

---

## 7. References
- [IEEE 802.1Q — Bridges and Bridged Networks](https://standards.ieee.org/)
- [Cisco Catalyst VLAN & Trunk Configuration Guide](https://www.cisco.com/c/en/us/support/switches/index.html)
