# QoS and Network Performance: Latency, Jitter, Markings, and Queuing

Not all traffic tolerates network congestion equally. A `500`-millisecond delay while transferring a software backup is barely noticeable, yet `50` milliseconds of jitter breaks a live voice call completely. **Quality of Service (QoS)** gives engineers deterministic tools—**classification, marking (DSCP/CoS), queuing, policing, and shaping**—to protect delay-sensitive traffic when links saturate.

> [!NOTE]
> Cisco Packet Tracer simulates logical topology links, interface bandwidth metrics (e.g., OSPF cost), and voice VLAN assignments—but **it does not simulate real hardware packet buffer congestion, microsecond jitter, or live queuing drops**. Treat QoS tuning and performance measurement as architectural concepts verified in production or physical/virtual lab hardware.

---

## 1. Core Network Performance Metrics

| Metric | Definition | Impact on Interactive Voice/Video |
|---|---|---|
| **Bandwidth (Throughput)** | Rated capacity (bps) vs. actual sustained goodput | Starvation if big downloads monopolize WAN pipes |
| **Latency (Delay)** | One-way or Round-Trip Time (**RTT**) in ms (`serialization + propagation + queuing + processing`) | Target `< 150 ms` one-way for natural voice conversations |
| **Jitter** | **Variation** in packet arrival delay over time | Causes robotic audio or video stalls; smoothed slightly by de-jitter buffers at the cost of added latency |
| **Packet Loss** | Percentage of transmitted packets dropped before arrival | Target `< 1%` for VoIP (retransmitting lost UDP audio is futile) |

---

## 2. How QoS Works Only During Congestion

When an interface is idle at 20% utilization, packets leave strictly First-In, First-Out (**FIFO**) with zero queuing. **QoS queuing only activates when demand exceeds link speed** and software output queues begin filling.

### The Four Core QoS Building Blocks
1. **Classification:** Matching traffic using ACLs, NBAR2 application recognition, incoming interface, VLAN, or existing markings (`class-map`).
2. **Marking (Trust Boundaries):** Stamping Layer 2 **802.1p CoS** (3 bits inside the 802.1Q tag, `0–7`; `5` for Voice) or Layer 3 **IP DSCP** (top 6 bits of the 8-bit IPv4 ToS / IPv6 Traffic Class field, `0–63`; **EF `46`** Expedited Forwarding for Voice, **AF `11–43`** Assured Forwarding, **CS `0–7`** Class Selector).
   - **Trust Boundary Rule:** Never blindly trust DSCP/CoS markings arriving from untrusted user PCs (anyone could mark BitTorrent as EF `46`!). Re-mark untrusted traffic at the **access switchport** (`mls qos trust cos` only for verified IP Phones, or reset PC traffic to `0`).
3. **Congestion Management (Queuing):**
   - **LLQ (Low Latency Queuing):** Pairs a **strict Priority Queue (`priority` command)** for Voice (EF) directly alongside **CBWFQ** (Class-Based Weighted Fair Queuing) bandwidth guarantees for signaling/business apps—capping the priority queue so voice cannot starve OSPF/BGP control traffic!
4. **Policing vs. Shaping (Traffic Conditioning):**
   - **Policing:** Measures rate; immediately **drops** (or remarks down) excess traffic above a threshold (`CIR`). Creates spiky saw-tooth TCP drops; used on **inbound or outbound** WAN edges by ISPs.
   - **Shaping:** Buffers excess packets in memory and meters them out smoothly over time (`shaping` works **outbound only** on customer edge routers so you match your ISP's contracted CIR without triggering drops).

---

## 3. Common PHB Markings Reference (RFC 2474 / RFC 4594)

| Traffic Class | DSCP Name | DSCP Decimal | Layer 2 CoS (802.1p) |
|---|---|---|---|
| **Best Effort (Default)** | `DF` (`CS0`) | `0` | `0` |
| **Voice Bearer (RTP)** | `EF` | `46` | `5` |
| **Interactive Video** | `AF41` | `34` | `4` |
| **Call Signaling** | `CS3` | `24` | `3` |
| **Network Control (OSPF/Routing)** | `CS6` | `48` | `6` |

---

## 4. Knowledge Check

### Question 1
What is the critical difference between **Traffic Shaping** and **Traffic Policing** when outgoing traffic exceeds a configured bandwidth rate?
- A) Shaping buffers excess packets to smooth bursts (outbound only), while policing immediately drops or remarks excess packets
- B) Policing buffers packets indefinitely, while shaping drops every packet
- C) Shaping applies only inbound on Layer 2 access ports
- D) Both protocols encrypt frames using AES-256

**Answer:** A  
**Explanation:** Shaping holds excess packets in a buffer to flatten bursts (`outbound`), whereas policing enforces hard rate limits by dropping or marking down exceeding traffic immediately.

### Question 2
In Cisco's Modular QoS CLI (**MQC**), which queuing mechanism adds a strict **Priority Queue** for delay-sensitive Voice traffic alongside guaranteed **CBWFQ** queues for other classes?
- A) FIFO (First-In, First-Out)
- B) Low Latency Queuing (LLQ)
- C) Random Early Detection without weights
- D) PortFast

**Answer:** B  
**Explanation:** LLQ combines strict priority servicing (`priority`) for real-time audio with weighted minimum bandwidth guarantees (`bandwidth`) for other critical applications.

### Question 3
Where should a campus network place the QoS **Trust Boundary** for user workstations plugged into an access switch without a managed IP Phone?
- A) At the Internet ISP peering router
- B) Directly on the **access switchport** (ignoring/resetting untrusted workstation DSCP tags)
- C) Inside the core router's BGP process
- D) On client web browsers

**Answer:** B  
**Explanation:** Markings from unmanaged endpoints cannot be trusted. Classification and re-marking belong as close to the source as practical—on the edge access switchport.

### Question 4
Which DSCP marking (`6`-bit value `46`) is defined in RFC 3246 for ultra-low-latency Voice media (**EF**)?
- A) `CS0` (`0`)
- B) `AF11` (`10`)
- C) `EF` (`46`)
- D) `CS7` (`56`)

**Answer:** C  
**Explanation:** Expedited Forwarding (`EF`, DSCP `46`) designates low-loss, low-latency, low-jitter real-time traffic such as VoIP RTP streams.

### Question 5
What does **Jitter** measure across a stream of real-time packets?
- A) Total physical cable length in meters
- B) Variation in arrival latency between consecutive packets
- C) Total bytes stored inside NVRAM
- D) Difference between TCP and UDP port numbers

**Answer:** B  
**Explanation:** Jitter is the inconsistency in packet delay—caused when some packets sit longer in variable queues than earlier packets.

---

## 5. References
- [RFC 2474 — Definition of the Differentiated Services Field (DS Field)](https://www.rfc-editor.org/info/rfc2474/)
- [RFC 3246 — An Expedited Forwarding PHB (Per-Hop Behavior)](https://www.rfc-editor.org/info/rfc3246/)
- [RFC 4594 — Configuration Guidelines for DiffServ Service Classes](https://www.rfc-editor.org/info/rfc4594/)
