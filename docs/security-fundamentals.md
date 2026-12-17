# Network Security Fundamentals and Defense-in-Depth Controls

Modern network engineering treats security as an architectural layer built into every switch, router, and endpoint—never an afterthought bolted onto the perimeter. This guide introduces the **CIA Triad**, common **reconnaissance and Layer 2/Layer 3 threat vectors**, **AAA access governance**, and **Cisco IOS hardening primitives** aligned with **USTP IT222 Module 16** and **CCNA 200-301 Domain 5.0**.

---

## 1. Security Objectives: The CIA Triad and Core Risk Terms

Every defensive control maps to preserving one or more pillars of the **CIA Triad**:
- **Confidentiality:** Ensuring data and management credentials are readable only by authorized parties (enforced via **SSHv2**, **TLS/HTTPS**, **WPA2/WPA3 AES**, and **IPsec** instead of plaintext Telnet/HTTP/SNMPv2c).
- **Integrity:** Guaranteeing packets and configurations have not been altered in transit or at rest (enforced via cryptographic hashes, **HMAC/SHA-2**, **Dynamic ARP Inspection**, and **DHCP Snooping**).
- **Availability:** Keeping critical services reachable to legitimate users under normal load and attack (supported by **BPDU Guard**, **Port Security**, **rate-limiting**, **ACL filtering**, and **HSRP redundancy**).

| Risk Concept | Plain-Language Meaning |
|---|---|
| **Vulnerability** | A weakness in design, configuration, or software (e.g., leaving Telnet enabled or switches trunking with DTP `auto`). |
| **Threat** | Any actor or event capable of exploiting a vulnerability (rogue DHCP server, ARP spoofer, credential brute-forcer). |
| **Mitigation / Control** | A configuration or architectural measure that eliminates or reduces exposure (`switchport nonegotiate`, ACLs, MFA/AAA). |

---

## 2. Layered Threat Vectors and Defensive Controls

Effective networks apply **Defense-in-Depth** so compromising one layer does not expose the entire campus:

| Layer / Scope | Common Attack / Threat | Cisco IOS Defensive Control |
|---|---|---|
| **Control Plane / Device Management** | Eavesdropping on Telnet logins, brute-force password guessing, unauthorized VTY access | Encrypted **SSHv2** with `rsa` keys (`>=2048` bits), `transport input ssh`, `service password-encryption`, `enable secret`, VTY **`access-class`**, and centralized **AAA (RADIUS/TACACS+)**. |
| **Layer 2 Access Switchports** | CAM table flooding, rogue laptop swapping, VLAN hopping (DTP/double-tagging), rogue STP root switches | **Port Security** (`maximum`, `sticky`, `protect`/`restrict`/`shutdown`), unused ports in `shutdown` + parking VLAN, `switchport nonegotiate`, dedicated **Native VLAN 999**, **PortFast + BPDU Guard**. |
| **Layer 2 IP Services** | Rogue DHCP servers handing out attacker gateways, **ARP spoofing / Man-in-the-Middle** | **DHCP Snooping** (`ip dhcp snooping`, `trust` strictly on uplinks) + **Dynamic ARP Inspection (DAI)** (`ip arp inspection validate src-mac dst-mac ip`). |
| **Layer 3 Routing & Perimeter** | Unauthorized lateral movement between guest, DMZ, corporate, and management subnets | **Named Extended IPv4/IPv6 ACLs** applying least privilege (`permit` only required ports/protocols), **Three-Legged DMZ**, and management-plane isolation. |
| **Wireless Edge** | Rogue access points, weak legacy encryption (WEP/TKIP) | **WPA2-AES / WPA3**, separating guest SSIDs onto isolated VLANs with outbound-only ACLs, or **WPA2-Enterprise (802.1X)**. |

---

## 3. Authentication, Authorization, and Accounting (AAA) Concepts

Instead of storing identical passwords manually on 50 switches, **AAA** separates three administrative controls cleanly:
1. **Authentication (*Who are you?*):** Verifies identity via local credentials or centralized **RADIUS (UDP 1812/1813)** or **TACACS+ (TCP 49)**. Always configure a safe fallback (`local`) so administrators are not locked out if the AAA server becomes unreachable.
2. **Authorization (*What can you run?*):** Determines privilege level (`privilege 15` vs. read-only support) or permitted CLI commands.
3. **Accounting (*What did you do and when?*):** Logs login sessions, command execution, and disconnects to central audit servers alongside **Syslog** and synchronized **NTP** timestamps.

---

## 4. ACL Design Principles and Least Privilege

- **Principle of Least Privilege:** Explicitly `permit` only the exact source, destination, protocol, and port required for business operation; rely on the **implicit `deny any`** at the end of every ACL to drop everything else.
- **Placement Rule:** Place **Extended ACLs** closest to the **source** (dropping unwanted traffic before it consumes WAN/core bandwidth) and **Standard ACLs** closest to the **destination** (because standard ACLs filter solely on source IP).
- **Order Matters (Top-Down First Match):** Specific `host` or `deny` exceptions must precede broader `permit` rules—otherwise an earlier broad rule **shadows** later specific rules completely.

---

## 5. Hands-on Exploration in Packet Tracer

Practice implementing real defense-in-depth controls in the lab catalog:
- Harden switch management and unused ports in [PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md) and [PTL-0007: Cisco Switch Security Hardening](../labs/network-security/switch-hardening/README.md).
- Stop MAC flooding and spoofing in [PTL-0004: Port Security](../labs/network-security/port-security/README.md), [PTL-0038: DHCP Snooping](../labs/network-security/dhcp-snooping-and-rogue-dhcp-detection/README.md), and [PTL-0039: Dynamic ARP Inspection](../labs/network-security/dynamic-arp-inspection-and-spoofing-defense/README.md).
- Design perimeter DMZ and guest segmentation in [PTL-0050: Guest Network Segmentation with ACLs](../labs/network-security/guest-network-segmentation-with-acls/README.md) and [PTL-0051: DMZ Services with Edge ACL Policy](../labs/network-security/dmz-services-with-edge-acl-policy/README.md).

---

## 6. Knowledge Check

### Question 1
Which switch security feature prevents a malicious endpoint from forging ARP replies to impersonate the default gateway by validating Ethernet/ARP headers against the switch's DHCP Snooping binding table?
- A) PortFast
- B) Dynamic ARP Inspection (DAI)
- C) Rapid PVST+
- D) DTP (`switchport mode dynamic desirable`)

**Answer:** B  
**Explanation:** Dynamic ARP Inspection (DAI) intercepts ARP packets on untrusted switchports and drops replies whose IP-to-MAC mappings fail verification against the DHCP Snooping binding database (or static ARP ACLs).

### Question 2
Why should an **Extended IPv4 ACL** normally be placed inbound closest to the traffic's **source** rather than outbound near the destination?
- A) Extended ACLs cannot filter TCP port numbers unless applied inbound
- B) Dropping denied traffic near the source saves core and WAN link bandwidth
- C) Standard ACLs automatically override Extended ACLs on egress ports
- D) Inbound ACLs bypass the implicit `deny any`

**Answer:** B  
**Explanation:** Because Extended ACLs inspect both source and destination IP/ports, placing them near the source discards unwanted packets immediately instead of routing them across the entire network only to drop them at the far edge.

### Question 3
Which Layer 2 switchport violation mode drops unauthorized source MAC frames and increments syslog/SNMP security violation counters **without** placing the physical interface into `err-disabled` state?
- A) `shutdown`
- B) `protect`
- C) `restrict`
- D) `nonegotiate`

**Answer:** C  
**Explanation:** `restrict` silently drops offending frames while keeping the port up and generating syslog/counter notifications (`protect` drops without logging; `shutdown` disables the port).

### Question 4
Which VTY line configuration guarantees that switch management accepts encrypted SSH connections while blocking plaintext Telnet?
- A) `transport input all`
- B) `transport input ssh`
- C) `service password-encryption`
- D) `ip ssh version 1`

**Answer:** B  
**Explanation:** Setting `transport input ssh` under `line vty 0 15` explicitly allows only SSH sessions and rejects unencrypted Telnet logins.

### Question 5
An administrator appends `deny tcp any host 10.0.1.50 eq 80` to the very bottom of an ACL that already begins with `permit ip 192.168.10.0 0.0.0.255 any`. Why does traffic from `192.168.10.25` to `10.0.1.50:80` still succeed?
- A) ACLs are evaluated bottom-up on Cisco IOS
- B) Cisco IOS evaluates ACLs top-down and stops at the first matching entry (`permit ip`), shadowing the later rule
- C) Extended ACLs ignore TCP destination port `80`
- D) The `permit ip` statement only applies to UDP

**Answer:** B  
**Explanation:** Cisco IOS processes ACL entries sequentially top-down; once the broader `permit ip` rule matches, processing stops immediately before reaching the more specific `deny` below it.

---

## 7. References
- [NIST SP 800-123 — Guide to General Server & Network Security](https://csrc.nist.gov/publications)
- [Cisco Catalyst Security Configuration Guides](https://www.cisco.com/c/en/us/support/switches/index.html)
- [NetWaypoint Troubleshooting Guide](troubleshooting.md)
