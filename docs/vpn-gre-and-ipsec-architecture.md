# VPN, GRE Tunnels, and IPsec Architecture Explained

Enterprises routinely interconnect branch offices and remote users across untrusted public ISP backbones using **Virtual Private Networks (VPNs)**. Two foundational site-to-site technologies tested on **CCNA 200-301 (v1.1 & v2.0)** are **Generic Routing Encapsulation (GRE, RFC 2784)** and **IPsec (RFC 4301)**—often combined as **GRE over IPsec** to achieve both dynamic routing support and cryptographic security.

---

## 1. Site-to-Site Overlay Comparison: GRE vs. IPsec vs. GRE-over-IPsec

| Technology | Encryption / Integrity? | Carries Multicast / Dynamic Routing (OSPF, EIGRP, IPv6)? | Tunnel Overhead |
|---|---|---|---|
| **Plain GRE Tunnel** | **No (cleartext!)** | **Yes** — carries any Layer 3 protocol and multicast Hellos cleanly | `24` bytes (`20B` outer IPv4 + `4B` GRE header) |
| **Pure IPsec (ESP Tunnel Mode)** | **Yes (AES + SHA-2 HMAC)** | **No** natively for multicast routing protocols (unicast IP only) | `~50–74` bytes (outer IP + ESP header/IV/padding/ICV) |
| **GRE over IPsec** | **Yes** (IPsec encrypts the outer GRE packet) | **Yes** (OSPF/EIGRP run inside GRE; IPsec encrypts everything leaving WAN) | GRE + IPsec (`~76–98+` bytes -> adjust MTU/MSS!) |

### Remote Access vs. Site-to-Site VPNs
- **Site-to-Site VPN:** Persistent router-to-router or firewall-to-firewall tunnel linking entire branch/HQ subnets transparently (hosts are unaware of the tunnel).
- **Remote Access VPN (TLS/SSL VPN or IKEv2 client):** Individual laptops install VPN software (such as Cisco AnyConnect / Secure Client) using **TCP/UDP 443 (DTLS/TLS)** to reach corporate servers from hotels or coffee shops.

---

## 2. How IPsec Establishes Security Associations (`IKE Phase 1` & `Phase 2`)

IPsec is a modular framework built around two phases managed by **ISAKMP / IKEv1 (UDP 500, or UDP 4500 for NAT-T)** and **IKEv2 (RFC 7296)**:

1. **IKE Phase 1 (Control Channel):** Authenticates peers (Pre-Shared Key or X.509 Certificates), executes a **Diffie-Hellman** key exchange, and negotiates an encrypted bidirectional tunnel (**ISAKMP SA**) protecting Phase 2 negotiation.
2. **IKE Phase 2 (Data Channel):** Negotiates unidirectional **IPsec Security Associations (SAs)** (one inbound, one outbound) defining encryption (**AES**), integrity (**HMAC-SHA256**), and matching "interesting traffic" ACLs.
3. **AH vs. ESP Protocols:**
   - **AH (IP Protocol 51):** Provides integrity/authentication only (**no encryption**; breaks through NAT because it hashes the outer IP header).
   - **ESP (IP Protocol 50):** Standard production choice—provides **encryption + integrity + replay protection**, and works behind NAT via **NAT-Traversal (UDP 4500)**.
4. **Transport vs. Tunnel Mode:** **Tunnel Mode** (standard for site-to-site VPNs) adds an entire **new outer IP header** hiding the private RFC 1918 source/destination IPs across the Internet; **Transport Mode** encrypts only the IP payload while keeping the original IP header (often paired with GRE when tunnel endpoints already have outer headers).

---

## 3. GRE Recursive Routing Trap & MTU/MSS Calculation

Because GRE and IPsec prepend extra outer headers to every packet, the effective **Path MTU** shrinks inside a standard 1500-byte Ethernet link:
- **GRE (24 bytes):** Leaves **`1476` bytes** max IP packet (`ip mtu 1476`, **`ip tcp adjust-mss 1436`**).
- **GRE + IPsec:** Typical effective inner MTU drops near **`1400–1420` bytes** (`ip mtu 1400`, `ip tcp adjust-mss 1360`) so oversized web/TLS packets don't fragment or fail quietly when `DF` is set.
- **Recursive Routing Loop Pitfall:** Never advertise the **outer tunnel destination WAN IP** (`e.g., 203.0.113.2`) into the **same OSPF process running inside the GRE tunnel**! If the router learns it can reach the tunnel endpoint *through the tunnel itself*, the tunnel flaps continuously (`%TUN-5-RECURDOWN`). Keep WAN transit IPs out of the intra-tunnel IGP.

---

## 4. Hands-on Verification Commands (Cisco IOS)

```text
show interface Tunnel0         ! Confirm Tunnel line protocol up/up and source/destination IPs
show crypto isakmp sa          ! Verify Phase 1 status = QM_IDLE (IKEv1)
show crypto ipsec sa           ! Confirm #pkts encaps / #pkts decaps increment during traffic
```

Try [building a GRE tunnel](../labs/wireless-wan/gre-point-to-point-tunnel-over-wan/README.md) and then [checking an IPsec association](../labs/network-security/site-to-site-ipsec-vpn-with-ikev1/README.md). A working GRE ping proves forwarding. To test protection, send traffic that matches the IPsec policy and compare the encryption and decryption counters on both peers.

---

## 5. Knowledge Check

### Question 1
Which IPsec protocol provides **confidentiality (encryption)** in addition to integrity and origin authentication, and runs as IP protocol **50**?
- A) GRE (`Protocol 47`)
- B) AH (`Protocol 51`)
- C) ESP (`Protocol 50`)
- D) ISAKMP (`UDP 500`)

**Answer:** C  
**Explanation:** Encapsulating Security Payload (**ESP**, IP protocol 50) encrypts packet payloads (as well as the inner IP header in Tunnel mode) and validates integrity, whereas AH provides authentication without encryption.

### Question 2
Why do enterprises frequently encapsulate **GRE inside IPsec** instead of deploying plain GRE or pure IPsec Tunnel Mode alone between two OSPF sites?
- A) Plain GRE sends data unencrypted, while pure IPsec does not natively pass multicast OSPF Hello packets—combining both encrypts traffic *and* supports OSPF
- B) GRE increases Ethernet MTU from 1500 to 9000 bytes automatically
- C) IPsec disables Diffie-Hellman when GRE is present
- D) GRE replaces the need for default gateways on PCs

**Answer:** A  
**Explanation:** GRE supports Layer 3 multicast packets required by dynamic routing protocols like OSPF/EIGRP, while IPsec provides strong encryption/authentication that GRE lacks.

### Question 3
A router's `Tunnel0` interface logs `%TUN-5-RECURDOWN: Tunnel0 temporarily disabled due to recursive routing` seconds after OSPF forms over the tunnel. What caused this?
- A) AES-256 key mismatch in Phase 2
- B) The router learned a better route to the GRE outer **tunnel destination IP** *via the GRE tunnel itself*
- C) The PC's default gateway MAC expired
- D) UDP 500 was permitted on the edge ACL

**Answer:** B  
**Explanation:** If the dynamic routing protocol running inside `Tunnel0` advertises the outer WAN endpoint IP of `Tunnel0`, the router tries to route the tunnel's own encapsulated packets back down `Tunnel0`, triggering recursive loop protection.

### Question 4
Adding a standard **24-byte** IPv4 GRE header to an Ethernet interface with `MTU = 1500` lowers the maximum inner IP packet size without fragmentation (`ip mtu`) to what value?
- A) `1524` bytes
- B) `1500` bytes
- C) `1476` bytes
- D) `1280` bytes

**Answer:** C  
**Explanation:** `1500 - 20 (outer IP) - 4 (GRE) = 1476` bytes for the inner IP packet (`ip tcp adjust-mss 1436` accounts for the extra 40-byte TCP/IPv4 headers).

### Question 5
During IKEv1 Phase 1/2 behind a NAT device, which UDP port does **NAT-Traversal (NAT-T)** switch IPsec ESP encapsulation onto?
- A) `UDP 69`
- B) `UDP 4500`
- C) `TCP 22`
- D) `UDP 5246`

**Answer:** B  
**Explanation:** Because standard ESP (`Protocol 50`) lacks Layer 4 port numbers for PAT multiplexing, NAT-T detects NAT in Phase 1 (`UDP 500`) and wraps ESP packets inside **`UDP 4500`**.

---

## 6. References
- [RFC 2784 — Generic Routing Encapsulation (GRE)](https://www.rfc-editor.org/info/rfc2784/)
- [RFC 4301 — Security Architecture for the Internet Protocol (IPsec)](https://www.rfc-editor.org/info/rfc4301/)
- [RFC 7296 — Internet Key Exchange Protocol Version 2 (IKEv2)](https://www.rfc-editor.org/info/rfc7296/)
