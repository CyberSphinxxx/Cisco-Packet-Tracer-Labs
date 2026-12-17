# TCP Three-Way Handshake, Flow Control, and Reliable Delivery

The **Transmission Control Protocol (TCP, RFC 9293)** provides reliable, ordered, byte-stream delivery between applications across unreliable IP networks. Before a single HTTP request or SSH command flows, TCP negotiates session state using the **Three-Way Handshake**, tracks every byte with **Sequence and Acknowledgment numbers**, and throttles transmission with **Sliding Window Flow Control**. This guide aligns with **USTP IT222 Module 14** and **CCNA 200-301 Domain 1.0**.

---

## 1. Key TCP Segment Header Fields

Every TCP segment encapsulates application data behind a 20-byte minimum header containing port numbers, ordering counters, and state flags:

- **Source & Destination Ports (16 bits each):** Identify the sending ephemeral port (`49152–65535` per IANA) and listening application service (`80` HTTP, `443` HTTPS, `22` SSH).
- **Sequence Number (32 bits):** Tracks the byte offset of the first payload byte in this segment (starts from a randomized Initial Sequence Number, ISN).
- **Acknowledgment Number (32 bits):** Reports the **next sequence byte expected** from the peer (cumulative ACK: acknowledging byte `N` confirms receipt of all bytes up through `N - 1`).
- **Control Flags:** `SYN` (synchronize sequence numbers), `ACK` (acknowledgment field valid), `FIN` (graceful finish), `RST` (immediate abort/reset), `PSH` (deliver buffered data upward promptly).
- **Window Size (16 bits):** Advertises remaining receive buffer space in bytes for flow control (expanded via optional Window Scale option).

---

## 2. The TCP Three-Way Handshake (`SYN`, `SYN-ACK`, `ACK`)

Because TCP is bidirectional, both endpoints must synchronize independent initial sequence numbers (`ISN`) and confirm two-way reachability:

```text
Client (Port 51400)                            Server (Port 443)
   |                                                |
   |---- SYN (Seq = 1000) ------------------------->|  1. Client initiates; SYN=1
   |                                                |     Server enters SYN-RECEIVED
   |<--- SYN-ACK (Seq = 5000, Ack = 1001) ----------|  2. Server sends own ISN + ACKs Client (1000+1)
   |                                                |     (SYN consumes 1 virtual sequence number)
   |---- ACK (Seq = 1001, Ack = 5001) ------------->|  3. Client confirms Server ISN (5000+1)
   |                                                |     Both sides enter ESTABLISHED
```

**Why does `Ack` increment by `1` on an empty `SYN` packet?**  
Control flags `SYN` and `FIN` each consume **1 logical sequence number** so that the peer's `ACK` unambiguously proves the handshake or teardown flag itself arrived reliably.

Once `ESTABLISHED`, payload transfers increment sequence numbers by **actual payload byte length**. For example, if the client now sends a `200`-byte HTTP GET with `Seq = 1001`, the server acknowledges with `Ack = 1201`.

---

## 3. Graceful Teardown (`FIN`) vs. Abrupt Reset (`RST`)

- **Graceful Four-Way Close (`FIN`):** Either peer closes its half of the duplex connection independently (`FIN` -> `ACK`, then the other side sends `FIN` -> `ACK`). A closing host remains briefly in `TIME-WAIT` so delayed segments from the old socket are not confused with a new connection.
- **Abrupt Reset (`RST`):** Immediately tears down a socket with no waiting. Common causes include connecting to a closed server port (when not silently dropped by a firewall) or a stateful firewall rejecting out-of-state packets.

---

## 4. Reliability, Sliding Window Flow Control, and Congestion Control

| Mechanism | Problem Solved | How It Works |
|---|---|---|
| **Retransmission & Timeout / Fast Retransmit** | Lost or corrupted packets | Unacknowledged bytes are retransmitted when an adaptive Retransmission Timeout (RTO) expires or upon receiving 3 duplicate ACKs. |
| **Sequence Reordering** | Packets arriving out of order | Receiver buffers out-of-order segments and reassembles them sequentially using the 32-bit Sequence Number. |
| **Sliding Window (Flow Control)** | Fast sender overwhelming a slow receiver | Receiver advertises its available buffer in the TCP `Window` field (`WIN`); sender limits unacknowledged bytes in flight accordingly. |
| **Congestion Control (Slow Start / Congestion Avoidance)** | Router link saturation and queue drops | Sender maintains a private congestion window (`cwnd`) that ramps up during clean ACKs and backs off when packet loss occurs. |

---

## 5. Hands-on Exploration in Packet Tracer

Observe TCP-reliant management and application protocols in the lab catalog:
- Configure encrypted TCP port 22 management access in [PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md).
- Inspect DNS resolution alongside HTTP web retrieval in [PTL-0022: DNS Records and HTTP Web Services](../labs/network-services/dns-records-and-http-web-services/README.md).
- Restrict specific TCP destination ports (`80`, `443`) using extended ACLs in [PTL-0042: Named Extended IPv4 ACL for Server Access](../labs/network-security/named-extended-ipv4-acl-for-server-access/README.md).

---

## 6. Knowledge Check

### Question 1
A client sends a TCP `SYN` segment with `Seq = 2400`. What sequence and acknowledgment values should the server return in its `SYN-ACK` response if the server selects an Initial Sequence Number of `9000`?
- A) `Seq = 2401`, `Ack = 9001`
- B) `Seq = 9000`, `Ack = 2401`
- C) `Seq = 9001`, `Ack = 2400`
- D) `Seq = 9000`, `Ack = 2400`

**Answer:** B  
**Explanation:** The server announces its own ISN (`Seq = 9000`) and acknowledges the client's `SYN` flag (which consumes 1 sequence number) by setting `Ack = 2400 + 1 = 2401`.

### Question 2
Which TCP mechanism prevents a fast sending server from overflowing the memory buffer of a slower client workstation?
- A) Default gateway ARP caching
- B) Sliding window flow control (`Window Size` field)
- C) Three-way handshake `FIN` flag
- D) Round-robin DNS load balancing

**Answer:** B  
**Explanation:** The receiver advertises its remaining buffer space in the TCP header's Window field, limiting how many unacknowledged bytes the sender may have in flight.

### Question 3
During an active session, a host sends a `450`-byte TCP payload starting at `Seq = 5001`. Assuming the entire segment arrives intact, what `Ack` value should the receiver send?
- A) `5001`
- B) `5450`
- C) `5451`
- D) `451`

**Answer:** C  
**Explanation:** The acknowledgment number identifies the next expected byte: `5001 + 450 = 5451`.

### Question 4
Which TCP flag indicates an immediate, ungraceful termination of a connection—such as attempting to connect to an unblocked port where no server process is listening?
- A) `SYN`
- B) `FIN`
- C) `PSH`
- D) `RST`

**Answer:** D  
**Explanation:** `RST` (Reset) immediately aborts a TCP socket without waiting for the normal `FIN` four-way handshake.

### Question 5
Why do `SYN` and `FIN` control flags each consume one virtual sequence number even when carrying zero bytes of application data?
- A) To double the Ethernet frame payload size
- B) So the peer's cumulative `ACK` confirms reliable receipt of connection setup and teardown
- C) To align the IPv4 header on a 64-byte boundary
- D) To disable retransmissions during connection startup

**Answer:** B  
**Explanation:** Consuming 1 sequence number allows the receiving peer to increment its acknowledgment number by `1`, explicitly confirming receipt of the `SYN` or `FIN` state transition.

---

## 7. References
- [RFC 9293 — Transmission Control Protocol (TCP)](https://www.rfc-editor.org/info/rfc9293/)
- [RFC 6335 — IANA Procedures for Transport Protocol Port Numbers](https://www.rfc-editor.org/info/rfc6335/)
- [NetWaypoint OSI & TCP/IP Protocol Models Guide](osi-tcpip-models.md)
