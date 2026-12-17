# Application Layer Protocols: DNS, HTTP/HTTPS, DHCP, and Email Services

The **Application Layer** (TCP/IP Application Layer, corresponding to OSI Layers 5–7: Session, Presentation, and Application) defines the formats and rules software processes use to request, format, and exchange data across the network. This guide compares **Client-Server** vs. **Peer-to-Peer (P2P)** interactions and explains **DNS**, **HTTP/HTTPS**, **DHCP**, **Email (SMTP/POP3/IMAP)**, and **File Transfer (FTP/TFTP)**. Aligned with **USTP IT222 Module 15** and **CCNA 200-301 Domains 1.0 & 4.0**.

---

## 1. Client-Server vs. Peer-to-Peer Communication

- **Client-Server Model:** Dedicated always-on servers host centralized resources and wait passively for incoming connections on known ports (e.g., HTTPS port `443`, DNS port `53`), while clients initiate requests cleanly on demand. Supports centralized authentication, backups, and access control.
- **Peer-to-Peer (P2P) Model:** Any participating endpoint acts simultaneously as client and server for other peers without requiring a central coordinator. Useful for lightweight local sharing, though harder to audit and enforce centralized policy upon.

---

## 2. Domain Name System (DNS — Port 53 UDP/TCP)

**DNS (RFC 1034 / RFC 1035)** translates human-readable domain names (such as `portal.netwaypoint.example`) into numeric IPv4/IPv6 addresses using a distributed hierarchical tree:

```text
Root (.) -> Top-Level Domain (.com, .org, .edu) -> Authoritative Domain (example.com) -> Host Record
```

| DNS Record Type | Function | Example |
|---|---|---|
| **`A`** | Maps a hostname to a **32-bit IPv4** address | `web.corp.local -> 10.0.1.50` |
| **`AAAA`** | Maps a hostname to a **128-bit IPv6** address | `web.corp.local -> 2001:db8:1::50` |
| **`CNAME`** | Canonical Name alias pointing one hostname to another | `www.corp.local -> web.corp.local` |
| **`MX`** | Mail Exchanger specifying the domain's SMTP server priority | `corp.local -> mail.corp.local (Pref 10)` |
| **`NS`** | Identifies an authoritative Name Server for a DNS zone | `corp.local -> ns1.corp.local` |

If a user can `ping 10.0.1.50` successfully by IP address yet fails to load `http://web.corp.local`, Layer 1–3 routing is healthy and the fault lies in **DNS resolver configuration, DNS UDP/TCP port 53 filtering, or missing DNS records**.

---

## 3. Web Transport: HTTP vs. HTTPS (TCP 80 / TCP 443)

- **HTTP (TCP 80):** Plaintext request/response application protocol (`GET`, `POST`, `PUT`, `DELETE`). Common status families: `2xx` Success (`200 OK`), `3xx` Redirect (`301`/`302`), `4xx` Client Error (`403 Forbidden`, `404 Not Found`), `5xx` Server Error (`500`/`503`).
- **HTTPS (TCP 443):** Wraps HTTP inside **TLS (Transport Layer Security)**, providing **Confidentiality** (encryption), **Integrity** (message authentication), and **Server Authentication** (X.509 digital certificates). *(HTTP/3 additionally supports QUIC over UDP 443).*

---

## 4. Dynamic Host Configuration Protocol (DHCPv4 DORA)

**DHCPv4 (RFC 2131)** dynamically leases IP addresses, subnet masks, default gateways (`Option 3`), and DNS servers (`Option 6`) via UDP ports **67 (Server)** and **68 (Client)**:

1. **Discover (Client -> Server):** Broadcast `0.0.0.0 -> 255.255.255.255` looking for any DHCP server (`Src Port 68 -> Dst Port 67`).
2. **Offer (Server -> Client):** Server proposes an available IPv4 address from its pool and reserves it temporarily.
3. **Request (Client -> Server):** Client formally accepts one offered lease (broadcast so other servers release unused offers).
4. **Acknowledgment (`ACK`, Server -> Client):** Server finalizes the lease binding and timer.

When clients and the DHCP server sit on **different subnets**, routers block local broadcasts unless `ip helper-address <dhcp-server-ip>` is configured on the client gateway interface to relay requests cleanly as **unicast** packets.

---

## 5. Email and File Transfer Protocols

| Protocol | Default Port | Transport Role |
|---|---|---|
| **SMTP** | `TCP 25` / `587` | Pushes outbound email from client MUA to server and **relays mail server-to-server**. |
| **POP3** | `TCP 110` / `995` (TLS) | Downloads mail from the inbox to a single client (historically removes copies from the server unless configured otherwise). |
| **IMAP** | `TCP 143` / `993` (TLS) | Synchronizes mail folders on the server across multiple client devices. |
| **FTP** | `TCP 21` (Control), `20` (Data) | Connection-oriented directory/file management with user credentials (plaintext unless FTPS). |
| **TFTP / SFTP** | `UDP 69` / `TCP 22` | TFTP uses lightweight UDP lock-step blocks for local IOS config/image staging; **SFTP** runs encrypted inside SSH (TCP 22). |

---

## 6. Hands-on Exploration in Packet Tracer

Practice configuring and debugging real application services in the lab catalog:
- Build DNS `A`/`CNAME` records and HTTP portals in [PTL-0022: DNS Records and HTTP Web Services](../labs/network-services/dns-records-and-http-web-services/README.md).
- Diagnose broken DNS resolvers and missing records in [PTL-0037: DNS Resolution Failure Troubleshooting](../labs/network-services/dns-resolution-failure-troubleshooting/README.md).
- Configure DHCP pools and `ip helper-address` forwarding in [PTL-0012: DHCP Server and Relay](../labs/network-services/dhcp-server-and-relay/README.md) and [PTL-0052: DHCP Helper-Address Multi-Subnet Troubleshooting](../labs/network-services/dhcp-relay-troubleshooting-across-vlans/README.md).
- Back up and restore router configs via TFTP in [PTL-0025: TFTP Configuration Backup and Restore](../labs/network-services/tftp-configuration-backup-and-restore/README.md).

---

## 7. Knowledge Check

### Question 1
A workstation successfully pings `192.168.50.10`, receives no errors from `tracert 192.168.50.10`, yet `ping web.intranet.local` fails with `"Ping request could not find host"`. Which protocol or service should you investigate first?
- A) Spanning Tree Protocol
- B) Domain Name System (DNS) client configuration or A record
- C) Static NAT overload
- D) TFTP block acknowledgments

**Answer:** B  
**Explanation:** Because IP reachability to `192.168.50.10` already works, routing is healthy; failing to resolve `web.intranet.local` points directly to DNS client settings or missing authoritative `A`/`CNAME` records.

### Question 2
In the DHCPv4 **DORA** sequence, which message is sent when a client formally accepts one specific DHCP server's proposed IP address while signaling competing servers to reclaim their offers?
- A) `DHCPDiscover`
- B) `DHCPOffer`
- C) `DHCPRequest`
- D) `DHCPAck`

**Answer:** C  
**Explanation:** `DHCPRequest` broadcasts the client's selection of a specific offered lease and server identifier so unselected DHCP servers can return unchosen addresses to their pools.

### Question 3
Which email protocol is specifically designed to leave mailboxes synchronized on the server so a user reads consistent folders across both a laptop and a phone?
- A) SMTP
- B) POP3
- C) IMAP
- D) SNMP

**Answer:** C  
**Explanation:** IMAP (TCP 143 / 993) synchronizes folders and message state centrally on the server across multiple client devices, whereas SMTP transmits mail and POP3 downloads messages locally.

### Question 4
Which DNS record type creates an alias mapping `www.netwaypoint.example` to the canonical hostname `web-prod-01.netwaypoint.example`?
- A) `A`
- B) `AAAA`
- C) `CNAME`
- D) `MX`

**Answer:** C  
**Explanation:** `CNAME` (Canonical Name) maps one alias domain name to another hostname, avoiding duplicate `A` records when a server's IP changes.

### Question 5
A router acts as default gateway (`Gi0/0: 10.10.20.1/24`) for VLAN 20 clients while the central DHCP server resides at `10.10.99.50`. Which interface command allows client DHCP broadcasts to reach the central server?
- A) `ip address dhcp`
- B) `ip helper-address 10.10.99.50`
- C) `ip dhcp excluded-address 10.10.99.50`
- D) `switchport mode trunk`

**Answer:** B  
**Explanation:** Configured on the client gateway interface (`Gi0/0` or SVI), `ip helper-address` converts local UDP port 67/68 broadcasts into unicast packets addressed to the remote DHCP server.

---

## 8. References
- [RFC 1034 / RFC 1035 — Domain Names (DNS)](https://www.rfc-editor.org/info/rfc1034/)
- [RFC 2131 — Dynamic Host Configuration Protocol (DHCP)](https://www.rfc-editor.org/info/rfc2131/)
- [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/info/rfc9110/)
