# Ethernet Frame Anatomy and Frame Check Sequence (FCS)

This lesson explores the structure and mechanics of the **IEEE 802.3 Ethernet Frame**, including header fields, byte sizes, **EtherType values**, and **Cyclic Redundancy Check (CRC)** error detection. This lesson aligns with **USTP IT222 Module 06** and **CCNA 200-301 Domain 2.0**.

---

## 1. The Ethernet II (DIX) Frame Standard

The predominant data link layer framing standard used on modern IP local area networks is the **Ethernet II** frame (also known as DIX Ethernet, named after Digital, Intel, and Xerox):

```
+------------+--------+---------------+---------------+-----------+----------------+----------+
|  Preamble  |  SFD   | Dest MAC Addr | Src MAC Addr  | EtherType |    Payload     |   FCS    |
|  (7 Bytes) | (1 B)  |   (6 Bytes)   |   (6 Bytes)   | (2 Bytes) | (46-1500 Bytes)|(4 Bytes) |
+------------+--------+---------------+---------------+-----------+----------------+----------+
```

### Detailed Field Breakdown
1. **Preamble (7 Bytes):** An alternating pattern of binary ones and zeros (`10101010...`) used by receiving network interface card (NIC) hardware to synchronize its bit-timing clock with the incoming electrical or optical signal.
2. **Start of Frame Delimiter - SFD (1 Byte):** The byte `10101011`. The concluding sequence of two consecutive `1` bits signals to the receiver that the synchronization preamble has ended and the destination MAC address begins immediately on the next bit.
3. **Destination MAC Address (6 Bytes / 48 Bits):** The physical hardware address of the intended receiving device (unicast, multicast, or broadcast `FF:FF:FF:FF:FF:FF`).
4. **Source MAC Address (6 Bytes / 48 Bits):** The physical hardware address of the transmitting network interface card.
5. **EtherType (2 Bytes / 16 Bits):** Identifies the upper-layer network protocol encapsulated in the payload:
   - `0x0800`: IPv4 (Internet Protocol version 4)
   - `0x86DD`: IPv6 (Internet Protocol version 6)
   - `0x0806`: ARP (Address Resolution Protocol)
   - `0x8100`: IEEE 802.1Q VLAN Tagged Frame (inserts 4 additional bytes)
6. **Data Payload (46 to 1500 Bytes):** The encapsulated Layer 3 packet (e.g., IPv4 packet). The standard Ethernet **Maximum Transmission Unit (MTU)** is 1500 bytes. If a packet is smaller than 46 bytes, padding bytes (`0x00`) are appended to ensure the frame meets the minimum required length.
7. **Frame Check Sequence - FCS (4 Bytes / 32 Bits):** A 32-bit Cyclic Redundancy Check (CRC-32) hash computed over all fields from the Destination MAC through the end of the Payload.

---

## 2. Minimum and Maximum Frame Sizes: Giants and Runts

Standard Ethernet specifications mandate strict frame size boundaries:
- **Minimum Frame Size:** **64 Bytes** (Excluding the 8-byte Preamble and SFD: $6 + 6 + 2 + 46 + 4 = 64$ bytes).
  - *Why a minimum size?* On legacy half-duplex CSMA/CD networks, 64 bytes was the minimum duration required for an electrical signal to propagate across the maximum collision domain distance and back, ensuring that collisions were reliably detected before transmission finished.
  - *Runt Frame:* Any frame smaller than 64 bytes. Runts are typically caused by collisions or malfunctioning NIC transceivers and are automatically discarded by switches.
- **Maximum Frame Size:** **1518 Bytes** (Excluding Preamble/SFD: $6 + 6 + 2 + 1500 + 4 = 1518$ bytes; or 1522 bytes with 802.1Q VLAN tagging).
  - *Giant Frame:* Any standard Ethernet frame exceeding 1518 bytes (or 1522 bytes with VLAN tags).
  - *Jumbo Frames:* Non-standard Ethernet frames up to 9000 bytes commonly enabled in storage area networks (SANs) and datacenters to reduce CPU packet-processing overhead.

---

## 3. How the Frame Check Sequence (CRC-32) Works

The transmitting device treats all bits of the frame (Destination MAC through Payload) as a massive binary polynomial, divides it by a standardized 32-bit generator polynomial, and appends the 32-bit remainder as the **FCS** field.

Upon receiving the frame:
1. The destination NIC executes the exact same polynomial division across the received bits.
2. If the calculated remainder matches the received FCS, the frame is accepted as mathematically intact.
3. If the remainder does not match, the frame was corrupted by electrical noise, attenuation, or interference. The NIC silently discards the corrupted frame and increments its interface error counter (`show interfaces` Input Errors / CRC).

---

## 4. Hands-on Exploration in Packet Tracer

Inspect frame processing and VLAN encapsulation:
- Observe Layer 2 frame inspection and MAC table population in [PTL-0016: MAC Learning and ARP](../labs/network-fundamentals/mac-learning-and-arp/README.md).
- Explore 802.1Q 4-byte VLAN tagging on switch trunks in [PTL-0009: VLAN Segmentation and Access Ports](../labs/switching/vlan-segmentation-and-access-ports/README.md).

---

## 5. Knowledge Check

### Question 1
What is the minimum allowable size of a valid standard Ethernet II frame (excluding the preamble and SFD)?
- A) 32 bytes
- B) 46 bytes
- C) 64 bytes
- D) 128 bytes

**Answer:** C  
**Explanation:** The minimum length of an Ethernet frame is 64 bytes ($6 	ext{ Dest MAC} + 6 	ext{ Src MAC} + 2 	ext{ EtherType} + 46 	ext{ Payload} + 4 	ext{ FCS} = 64$). Frames shorter than 64 bytes are classified as 'runts' and discarded.

### Question 2
Which EtherType hexadecimal value designates that an Ethernet frame encapsulates an IPv6 packet?
- A) `0x0800`
- B) `0x0806`
- C) `0x8100`
- D) `0x86DD`

**Answer:** D  
**Explanation:** `0x86DD` indicates an IPv6 payload. In contrast, `0x0800` identifies IPv4, `0x0806` identifies ARP, and `0x8100` indicates an 802.1Q VLAN tagged frame.

### Question 3
What is the function of the 1-byte Start of Frame Delimiter (SFD) field immediately following the preamble?
- A) It specifies the QoS traffic priority of the payload.
- B) Its final two consecutive binary `1` bits (`10101011`) signal that the destination MAC address begins on the next bit.
- C) It contains the CRC error-detection checksum.
- D) It identifies whether the frame is unicast or multicast.

**Answer:** B  
**Explanation:** The SFD byte ends with the bit pattern `11`, which tells the receiving hardware that synchronization has finished and the actual frame content (starting with the destination MAC address) begins immediately.

### Question 4
What action does an enterprise Ethernet switch take when it receives a frame whose calculated CRC does not match the Frame Check Sequence (FCS)?
- A) It broadcasts the frame to all ports except the arrival port.
- B) It requests the sending device to retransmit the frame.
- C) It discards the frame immediately and increments the interface error counter.
- D) It repairs the corrupted bit using parity checking.

**Answer:** C  
**Explanation:** Ethernet hardware provides error detection but not error correction. If the CRC check fails, the frame is corrupted and is silently dropped. Retransmissions, if required, are handled by upper-layer reliable protocols like TCP.

### Question 5
What is the purpose of adding padding bytes to an Ethernet frame payload?
- A) To encrypt the payload data from unauthorized eavesdropping.
- B) To ensure the frame meets the mandatory 64-byte minimum length when the Layer 3 payload is smaller than 46 bytes.
- C) To allow the frame to traverse WAN serial links.
- D) To prevent MAC address spoofing attacks.

**Answer:** B  
**Explanation:** If an application payload (such as a tiny ARP request or TCP ACK) is smaller than 46 bytes, the transmitting NIC adds zero-padding bytes to bring the total frame size up to the mandatory 64-byte minimum.

---

## 6. Official References

- IEEE 802.3: [Standard for Ethernet - MAC Frame Structure and Parameters](https://standards.ieee.org/)
- IANA: [IEEE 802 Numbers and EtherType Protocol Assignments](https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml)
- Cisco Systems: [Troubleshooting Ethernet Collisions, Runts, and CRC Errors](https://www.cisco.com/c/en/us/support/docs/switches/catalyst-6500-series-switches/12027-53.html)
