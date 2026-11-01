# MAC Addressing, Address Resolution Protocol (ARP), and Switch Forwarding

This lesson explores how Layer 2 and Layer 3 addressing coordinate on local networks: **MAC Address Structure (EUI-48)**, **ARP Request/Reply Operations**, **Switch MAC Address Tables**, and **Forwarding Logic**. This lesson aligns with **USTP IT222 Modules 06, 07 & 09** and **CCNA 200-301 Domain 2.0**.

---

## 1. MAC Address Anatomy (EUI-48)

A Media Access Control (MAC) address is a 48-bit (6-byte) physical identifier permanently burned into the read-only memory (ROM) of a Network Interface Card (NIC):

```
+-----------------------------+-----------------------------+
|    OUI (First 24 Bits)      | Vendor Assigned (Last 24 B) |
| Organizationally Unique ID  | Device Serial Identifier    |
+-----------------------------+-----------------------------+
 Example:  00 : 1A : A0       :       4F : 2B : 1C
```

1. **Organizationally Unique Identifier (OUI - 24 Bits / 3 Bytes):** Assigned directly by the IEEE to hardware manufacturers (e.g., Cisco, Intel, Apple) to guarantee global uniqueness.
2. **Device Serial Number (24 Bits / 3 Bytes):** Assigned uniquely by the manufacturer to each individual physical NIC.
3. **Unicast vs. Multicast Bit:** The least significant bit of the first byte indicates destination type:
   - `0`: Unicast frame destined for a single device.
   - `1`: Multicast frame destined for a group of subscribed endpoints.
4. **Broadcast MAC Address:** `FF:FF:FF:FF:FF:FF` (all 48 bits set to `1`).

---

## 2. Address Resolution Protocol (ARP) Operations

While applications communicate using Layer 3 IP addresses, physical Ethernet frames can only be delivered across local switchports using Layer 2 MAC addresses. The **Address Resolution Protocol (ARP)** dynamically maps known IPv4 addresses to physical MAC addresses.

### The ARP Workflow
Host A (`192.168.1.10`, MAC `AAAA.AAAA.AAAA`) wishes to send an IP packet to Host B (`192.168.1.20`, MAC unknown):

1. **ARP Cache Lookup:** Host A checks its local ARP table (`arp -a`). If a cached mapping exists, it immediately encapsulates the frame.
2. **ARP Request Broadcast:** If no mapping exists, Host A broadcasts an ARP Request:
   - *Layer 2 Destination MAC:* `FF:FF:FF:FF:FF:FF` (Broadcast to all switchports in the VLAN).
   - *ARP Message Content:* *"Who has IP 192.168.1.20? Tell 192.168.1.10."*
3. **Switch Flooding:** The switch floods the broadcast frame out all ports in the VLAN except the ingress port.
4. **Target Processing:** Every host on the subnet receives the frame. Hosts with non-matching IP addresses inspect the payload and silently discard the packet. Host B recognizes its own IP address.
5. **ARP Reply Unicast:** Host B adds Host A's mapping to its local ARP cache and sends an ARP Reply directly back to Host A:
   - *Layer 2 Destination MAC:* `AAAA.AAAA.AAAA` (Unicast).
   - *ARP Message Content:* *"I have 192.168.1.20, and my MAC is BBBB.BBBB.BBBB."*
6. **Cache Storage:** Host A receives the reply, caches the MAC address, and transmits the buffered application packet.

---

## 3. How Catalyst Switches Build and Maintain MAC Tables

A Layer 2 Ethernet switch makes forwarding decisions based solely on destination MAC addresses, using an internal content-addressable memory (CAM) table called the **MAC Address Table**.

### The Learning and Forwarding Process
1. **Learning (Source MAC):** Whenever a frame enters a physical port, the switch reads the **Source MAC** address. If not already in the table, it records the MAC address, the ingress port number, and the VLAN ID, resetting an aging timer (default 300 seconds / 5 minutes).
2. **Forwarding (Destination MAC):** The switch inspects the **Destination MAC** address:
   - *Known Unicast:* If the MAC is listed in the MAC table, the switch forwards the frame *strictly* out the specified egress port.
   - *Unknown Unicast:* If the destination MAC is not in the table, the switch treats it like a broadcast and **floods** the frame out all ports in that VLAN except the incoming port.
   - *Broadcast / Multicast:* Flooded out all ports in that VLAN except the incoming port.
3. **Aging:** If no frames arrive from a recorded MAC address within 300 seconds, the entry is automatically aged out to free memory and accommodate device relocations.

---

## 4. Hands-on Exploration in Packet Tracer

Observe ARP broadcasts and switch MAC table population:
- Follow frame transmission step-by-step in [PTL-0016: MAC Learning and ARP](../labs/network-fundamentals/mac-learning-and-arp/README.md).
- Practice restricting switchport MAC addresses in [PTL-0004: Port Security](../labs/network-security/port-security/README.md).

---

## 5. Knowledge Check

### Question 1
What does the first 24 bits (3 bytes) of a 48-bit MAC address represent?
- A) The device serial number
- B) The IP network prefix
- C) The Organizationally Unique Identifier (OUI) assigned by IEEE
- D) The default gateway identifier

**Answer:** C  
**Explanation:** The first 24 bits of a MAC address constitute the Organizationally Unique Identifier (OUI), which is assigned by the IEEE to the hardware manufacturer to ensure global uniqueness.

### Question 2
What Layer 2 destination MAC address is specified in an ARP Request frame sent over an Ethernet network?
- A) `00:00:00:00:00:00`
- B) `FF:FF:FF:FF:FF:FF`
- C) `01:00:5E:00:00:01`
- D) The MAC address of the default gateway router

**Answer:** B  
**Explanation:** An ARP Request must reach all hosts on the local broadcast domain because the sender does not know which host owns the target IP. Therefore, it is sent to the Layer 2 broadcast address `FF:FF:FF:FF:FF:FF`.

### Question 3
How does a Layer 2 switch forward an Ethernet frame with an "unknown unicast" destination MAC address?
- A) It silently drops the frame.
- B) It forwards the frame out all ports in the same VLAN except the port on which it was received.
- C) It forwards the frame directly to the default gateway router.
- D) It sends an ICMP Host Unreachable message back to the sender.

**Answer:** B  
**Explanation:** When a switch receives a frame destined for a unicast MAC address that does not yet exist in its MAC address table, it performs unknown unicast flooding: transmitting the frame out every port belonging to that VLAN except the ingress port.

### Question 4
How does an Ethernet switch learn which MAC addresses are connected to which physical ports?
- A) By inspecting the destination MAC address of incoming frames.
- B) By inspecting the source MAC address of incoming frames.
- C) By querying the local DHCP server.
- D) By running dynamic routing protocols like OSPF.

**Answer:** B  
**Explanation:** Switches populate their MAC address table dynamically by inspecting the **Source MAC** address of every incoming frame and associating that hardware address with the physical switchport on which it arrived.

### Question 5
Why does an ARP Reply use a unicast destination MAC address instead of a broadcast address?
- A) Because routers block broadcast ARP replies.
- B) Because the answering host already learned the sender's MAC address from the initial ARP Request.
- C) Because Ethernet switches cannot process broadcast replies.
- D) Because unicast replies bypass the physical layer.

**Answer:** B  
**Explanation:** When the target host receives the incoming ARP Request, it reads the sender's source MAC and IP addresses. Having learned the requester's physical address, it sends its ARP Reply directly as a unicast frame to that specific MAC address.

---

## 6. Official References

- IETF RFC 826: [An Ethernet Address Resolution Protocol (ARP)](https://datatracker.ietf.org/doc/html/rfc826)
- IEEE 802.3: [Media Access Control (MAC) Parameters](https://standards.ieee.org/)
- Cisco Systems: [Configuring the MAC Address Table on Catalyst Switches](https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960/software/release/12-2_55_se/configuration/guide/scg_2960/swmacadd.html)
