# Encapsulation, Decapsulation, and Protocol Data Units (PDUs)

This lesson explains the mechanics of data transmission through the network stack: **Encapsulation**, **Decapsulation**, and the specific **Protocol Data Units (PDUs)** at each layer. This lesson aligns with **USTP IT222 Module 03** and **Cisco CCST Networking Domain 1.0**.

---

## 1. What is a Protocol Data Unit (PDU)?

As application data travels down the protocol stack during transmission, each layer prepends a specific control header (and occasionally appends a trailer). This encapsulated unit is termed a **Protocol Data Unit (PDU)**. Each layer assigns a distinct technical name to its PDU:

| Layer # | Layer Name | Protocol Data Unit (PDU) | Key Headers Added | Key Addressing Used |
|---|---|---|---|---|
| **Layer 7** | Application | **Data** (Payload) | Application-specific headers | Service request / command |
| **Layer 4** | Transport | **Segment** (TCP) / **Datagram** (UDP) | Source Port, Destination Port, Sequence Numbers | Port Numbers (16-bit) |
| **Layer 3** | Network | **Packet** | Source IP Address, Destination IP Address, TTL | IP Addresses (IPv4 32-bit / IPv6 128-bit) |
| **Layer 2** | Data Link | **Frame** | Source MAC, Destination MAC, EtherType, Frame Check Sequence (FCS) trailer | MAC Addresses (48-bit EUI-48) |
| **Layer 1** | Physical | **Bits** | Preamble / Start Frame Delimiter | Electrical voltage, light pulses, RF phase |

---

## 2. The Step-by-Step Encapsulation Process

When an end device transmits data (e.g., a web client requesting an HTML page from a web server), encapsulation proceeds top-to-bottom:

```
[ Application Data ]
         |
         v (Layer 4 Adds Transport Header)
[ TCP Header | Application Data ]                      ==> Segment
         |
         v (Layer 3 Adds IP Header)
[ IP Header | TCP Header | Application Data ]           ==> Packet
         |
         v (Layer 2 Adds Frame Header & FCS Trailer)
[ Frame Header | IP Header | TCP Header | Data | FCS ]  ==> Frame
         |
         v (Layer 1 Transmits Signals)
1 0 1 1 0 1 0 0 1 0 0 0 1 1 0 1 ...                     ==> Bits
```

1. **Application Layer (Data):** The browser creates an HTTP GET request message.
2. **Transport Layer (Segment):** TCP encapsulates the HTTP payload, adding a source port (e.g., dynamic port `51234`) and destination port (e.g., well-known port `80`), sequence and acknowledgment numbers for ordering and reliability.
3. **Network Layer (Packet):** The IP protocol adds the source IP address (client IP) and destination IP address (server IP), along with a Time-to-Live (TTL) counter and protocol identifier (`0x06` for TCP).
4. **Data Link Layer (Frame):** The Network Interface Card (NIC) adds Layer 2 framing:
   - *Preamble & SFD:* Synchronizes receiver clocking.
   - *Destination MAC:* Physical address of the next-hop default gateway router (resolved via ARP) or destination host.
   - *Source MAC:* Physical address of the sending device's NIC.
   - *EtherType:* Identifies the encapsulated Layer 3 protocol (`0x0800` for IPv4, `0x86DD` for IPv6).
   - *Frame Check Sequence (FCS) Trailer:* Cyclic Redundancy Check (CRC32) calculated over the frame to detect physical transmission bit errors.
5. **Physical Layer (Bits):** The transceiver converts digital bits into physical signals (voltages over copper, laser pulses over fiber, or radio frequencies over Wi-Fi).

---

## 3. The Decapsulation Process at the Receiver

Upon receiving physical signals, the destination host executes **decapsulation** bottom-up:

1. **Layer 1:** Detects physical signals and converts them into digital binary bits.
2. **Layer 2:** Reads the preamble, verifies the FCS/CRC calculation. If errors are detected, the frame is silently discarded. If valid, the NIC reads the destination MAC. If the MAC matches the local interface (or broadcast/multicast), the Layer 2 header and trailer are stripped off, and the encapsulated packet is passed up to Layer 3.
3. **Layer 3:** Reads the destination IP. If matching, the router/host decrements TTL, inspects the Protocol field, strips the IP header, and hands the segment to the designated transport protocol (TCP).
4. **Layer 4:** Reads the destination port number (`80`), verifies TCP checksum, reassembles segment sequences, strips the TCP header, and passes the pure payload to the web server process listening on port 80.
5. **Layer 7:** The web daemon parses the HTTP request and generates the HTTP response.

---

## 4. Router and Switch Behavior During Transit

Understanding encapsulation highlights why routers and switches operate at different layers:

- **Layer 2 Switch:** Reads *only* the Layer 2 frame header. It inspects destination MAC to forward the frame. It *never* strips the frame header or inspects the IP/TCP contents.
- **Layer 3 Router:** Receives a Layer 2 frame, strips the Layer 2 header/trailer, inspects the Layer 3 destination IP, checks its routing table, decrements TTL, recomputes the IP checksum, and *re-encapsulates* the packet into a brand-new Layer 2 frame with the next-hop MAC before transmitting it out the egress interface.

---

## 5. Hands-on Exploration in Packet Tracer

Observe encapsulation in action using Packet Tracer Simulation Mode:
- See ARP resolution and Layer 2 frame construction in [PTL-0016: MAC Learning and ARP](../labs/network-fundamentals/mac-learning-and-arp/README.md).
- Follow packet traversal across routed boundaries in [PTL-0014: Default Gateway Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md).

---

## 6. Knowledge Check

### Question 1
What is the specific name of the Protocol Data Unit (PDU) at Layer 3 (Network Layer)?
- A) Frame
- B) Datagram
- C) Packet
- D) Segment

**Answer:** C  
**Explanation:** The PDU at Layer 3 (Network layer) is called a **Packet**. At Layer 4 it is a Segment (or Datagram), at Layer 2 it is a Frame, and at Layer 1 it is Bits.

### Question 2
Which component of an Ethernet frame is located in the trailer rather than the header, and what is its purpose?
- A) Preamble, used for clock synchronization
- B) EtherType, used to specify IPv4 or IPv6
- C) Frame Check Sequence (FCS), used to detect bit errors via CRC
- D) Destination MAC address, used for switch forwarding

**Answer:** C  
**Explanation:** The Frame Check Sequence (FCS) is appended as a trailer at the end of the Layer 2 Ethernet frame. It contains a 32-bit Cyclic Redundancy Check (CRC) value that allows the receiving interface to verify that no bits were corrupted during transit.

### Question 3
When a router receives an Ethernet frame on one interface and forwards it out another interface toward the destination, how are the Layer 2 and Layer 3 headers handled?
- A) The router preserves both the Layer 2 and Layer 3 headers unchanged.
- B) The router strips the incoming Layer 2 frame, inspects and modifies the Layer 3 packet (decrementing TTL), and encapsulates the packet in a new Layer 2 frame with new MAC addresses.
- C) The router changes the source and destination IP addresses, but preserves the original MAC addresses.
- D) The router converts the packet into an application data stream and re-encapsulates it from Layer 7.

**Answer:** B  
**Explanation:** Routers de-encapsulate the Layer 2 frame, read the Layer 3 destination IP address, decrement the TTL, and re-encapsulate the packet into a new Layer 2 frame suitable for the next physical link (updating source MAC to its own interface and destination MAC to the next hop).

### Question 4
At which layer of the protocol stack does port-based multiplexing occur, directing payloads to specific software processes?
- A) Layer 2 - Data Link Layer
- B) Layer 3 - Network Layer
- C) Layer 4 - Transport Layer
- D) Layer 1 - Physical Layer

**Answer:** C  
**Explanation:** Layer 4 (Transport layer) utilizes 16-bit port numbers (in TCP and UDP headers) to multiplex and demultiplex concurrent communication streams to the correct application processes running on the host.

### Question 5
What happens at the receiving host's Data Link layer if the calculated CRC does not match the FCS value stored in the frame trailer?
- A) The host requests an immediate retransmission using ICMP.
- B) The frame is silently dropped by the Network Interface Card.
- C) The frame is forwarded to Layer 3 for software error correction.
- D) The switch modifies the frame to repair the corrupted bits.

**Answer:** B  
**Explanation:** Ethernet provides error detection, not error correction. If the receiving NIC computes a CRC that does not match the transmitted FCS, it assumes data corruption occurred and immediately discards the frame. Reliable transport protocols like TCP at Layer 4 manage retransmissions if needed.

---

## 7. Official References

- IETF RFC 791: [Internet Protocol - DARPA Internet Program Protocol Specification](https://datatracker.ietf.org/doc/html/rfc791)
- IEEE 802.3: [Standard for Ethernet - MAC Parameters, Physical Layer and Management](https://standards.ieee.org/)
- Cisco Systems: [Ethernet Framing and Encapsulation Fundamentals](https://www.cisco.com/c/en/us/support/docs/lan-switching/8021q/17056-741-4.html)
