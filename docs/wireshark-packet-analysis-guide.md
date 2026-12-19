# Wireshark Packet Analysis Fundamentals: Filters, Captures, and Ethics

While Packet Tracer's Simulation Mode illustrates step-by-step PDU encapsulation cleanly for students, production engineers rely on **Wireshark** to inspect real byte-level captures (`.pcap`/`.pcapng`) off live network interfaces, SPAN/mirror ports, or packet brokers. Knowing essential **capture vs. display filters** and how real **ARP, DNS, TCP handshakes, and TLS** look on the wire turns vague guesswork into proof.

---

## 1. Capture Filters (BPF) vs. Display Filters (Wireshark Syntax)

Wireshark separates two completely different filter engines—confusing their syntax is a top beginner mistake:

| Filter Type | When Applied | Syntax Style | Common Examples |
|---|---|---|---|
| **Capture Filter** | **Before** writing packets to disk (reduces capture volume) | Berkeley Packet Filter (**BPF**, same as `tcpdump`) | `host 192.168.10.25`, `tcp port 443`, `udp port 53`, `not port 22` |
| **Display Filter** | **After** capture inside the GUI (non-destructive view) | Wireshark dot-expression syntax (`==`, `&&`, `\|\|`, `!`) | `ip.addr == 192.168.10.25`, `tcp.port == 443 && tls`, `icmp \|\| arp`, `dns.flags.rcode != 0` |

**Never use `=` in a Display Filter!** Use **`==`** (`ip.src == 10.0.1.5`) or `!=` (`!(arp || stp)`).

---

## 2. Reading Key Protocols in Real Captures

| Symptom to Diagnose | High-Signal Display Filter | What to Inspect in Packet Details |
|---|---|---|
| **Missing ARP / Gateway** | `arp` | Verify repeated `Who has 192.168.10.1? Tell ...` requests without a matching `is at <MAC>` reply. |
| **Slow or Failing DNS** | `dns` | Check `dns.qry.name` and Response Code (`No such name` = `NXDOMAIN`, `rcode == 3`, or silent UDP timeout). |
| **TCP Connection Drops / Refused** | `tcp.flags.syn == 1 \|\| tcp.flags.reset == 1` | Look for `SYN` without `SYN-ACK` (firewall drop/missing route) vs. `SYN` followed immediately by `RST, ACK` (closed port). |
| **Retransmissions & Lag** | `tcp.analysis.retransmission \|\| tcp.analysis.duplicate_ack` | Spikes in retransmissions indicate physical/WAN packet loss or congestion along the path. |
| **HTTPS / TLS Negotiation** | `tls.handshake` | Even with encrypted payloads, `Client Hello` (`SNI` server name) and `Server Hello` (X.509 cert + TLS 1.2/1.3 version) remain visible cleanly! |
| **DHCPv4 DORA Failures** | `dhcp` (legacy `bootp`) | Trace Discover -> Offer -> Request -> ACK timing and verify `Option 3 (Router)` / `Option 6 (DNS)`. |

---

## 3. Capturing on Switched Networks (`SPAN` / Port Mirroring)

Unlike legacy hubs, Ethernet switches **only forward unicast frames out the destination MAC's port**. Plugging a Wireshark laptop into Switch port `Fa0/10` will **not** show traffic passing between `Fa0/2` and `Gi0/1` unless you configure **SPAN (Switched Port Analyzer / Port Mirroring)**:
```text
Switch(config)# monitor session 1 source interface FastEthernet0/2 both
Switch(config)# monitor session 1 destination interface FastEthernet0/10
```

---

## 4. Authorized and Ethical Packet Capture Rules

Packet captures can expose plaintext protocols (HTTP, Telnet, FTP credentials, unencrypted internal traffic) and sensitive user behavior. **Only capture packets on networks and devices you own or hold explicit written administrative authorization to inspect.**

---

## 5. Knowledge Check

### Question 1
You already captured 200,000 frames into a `.pcapng` file and now want Wireshark to show **only packets involving IP `10.10.20.5` on TCP port `443`**. Which Display Filter syntax is valid?
- A) `host 10.10.20.5 and tcp port 443`
- B) `ip.addr == 10.10.20.5 && tcp.port == 443`
- C) `ip.addr = 10.10.20.5 & tcp.port = 443`
- D) `src 10.10.20.5 : 443`

**Answer:** B  
**Explanation:** Wireshark display filters use `==` and `&&` (`ip.addr == 10.10.20.5 && tcp.port == 443`), whereas `host ... and tcp port ...` is BPF capture-filter syntax.

### Question 2
In a capture taken from a workstation trying to reach an internal server on port `8443`, every `TCP SYN` sent by the client receives an immediate **`TCP RST, ACK`** back from the server IP. What does this prove?
- A) The cable is unplugged between client and switch
- B) Layer 3 IP routing reached the server host, and the server explicitly rejected the connection because no service is listening on TCP `8443`
- C) ARP failed to resolve the default gateway MAC
- D) Spanning Tree blocked the trunk port

**Answer:** B  
**Explanation:** Receiving `RST, ACK` directly from the destination IP proves bidirectional Layer 3 reachability exists, while the server's OS stack declined the closed port.

### Question 3
Why does plugging a Wireshark laptop into a normal switch access port fail to capture unicast conversations between two other hosts plugged into the same switch?
- A) Wireshark blocks all Layer 2 Ethernet frames by default
- B) Switches forward known unicast frames strictly out the target port rather than flooding them, requiring **SPAN / Port Mirroring** to copy frames to the analyzer
- C) Ethernet switches encrypt all local unicast payloads
- D) DHCP filters out unicast packets on access ports

**Answer:** B  
**Explanation:** Switches isolate unicast traffic by MAC table lookup; monitoring other ports requires configuring a `monitor session` (SPAN) mirror port (or an inline network TAP).

### Question 4
Which Wireshark display filter isolates DNS error replies where an authoritative server reports that the queried domain name does not exist (**NXDOMAIN**)?
- A) `dns.flags.rcode == 3`
- B) `http.response.code == 404`
- C) `icmp.type == 8`
- D) `arp.opcode == 1`

**Answer:** A  
**Explanation:** Standard DNS response code `3` corresponds to Name Error (`NXDOMAIN`).

### Question 5
When investigating an encrypted **HTTPS (TLS 1.3)** connection failure in Wireshark, which metadata **can** still be inspected without possessing server decryption keys?
- A) Decrypted HTTP passwords and JSON bodies
- B) `Client Hello` SNI hostname, cipher suite selection, certificate chain messages, and TCP handshake/retransmission health
- C) Exact server SQL queries
- D) Local Windows registry entries

**Answer:** B  
**Explanation:** TLS keeps handshake setup metadata (such as SNI and initial handshake state) and outer TCP/IP headers readable on the wire while protecting application payloads cleanly.

---

## 6. References
- [Wireshark Official User's Guide — Display Filters](https://www.wireshark.org/docs/wsug_html_chunked/)
- [Cisco Catalyst SPAN (Port Mirroring) Configuration Guide](https://www.cisco.com/c/en/us/support/switches/index.html)
