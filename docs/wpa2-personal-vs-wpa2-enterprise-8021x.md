# WPA2-Personal (PSK) vs. WPA2-Enterprise (802.1X): Wireless Security Guide

Deploying Wi-Fi across homes, schools, and offices requires matching encryption strength and identity control to user scale. **WPA2-Personal** and **WPA2-Enterprise** use strong AES-CCMP encryption on the wireless data path, but differ fundamentally in how users authenticate before keys are derived.

---

## Authentication & Operations Comparison

| Dimension | WPA2-Personal (`PSK`) | WPA2-Enterprise (`802.1X / RADIUS`) |
| --- | --- | --- |
| **Credential Type** | Single shared passphrase across every device | Individual username/password or TLS certificate per user |
| **Backend Requirement** | None (AP / router validates locally) | Central **RADIUS** server (UDP `1812/1813`) or AAA infrastructure |
| **Encryption Cipher** | AES-CCMP (128-bit) per session | AES-CCMP (128-bit) via dynamic PMK per user |
| **Offboarding Risk** | Leaving employee retains shared passphrase until entire fleet rotates | Disable 1 user account on RADIUS; other staff keep connecting unaffected |
| **Ideal Deployment** | SOHO networks, guest SSIDs, isolated IoT | Campus campuses, healthcare, enterprise corporate SSIDs |
| **Auditability** | MAC address only | Individual authenticated username linked cleanly to IP/logs |

---

## Wireless Design Best Practices in Packet Tracer

1. **Always Separate Corporate and Guest WLANs into Dedicated VLANs:** Never put guest laptops on the same Layer 2 broadcast domain as corporate workstations or printers; map the Guest SSID to its own VLAN (`VLAN 30`) and isolate internal RFC 1918 subnets via an Extended ACL (`PTL-0036`).
2. **Plan Non-Overlapping 2.4 GHz Channels (`1, 6, 11`):** Avoid placing adjacent Access Points on channels `2`, `3`, or the same channel so neighboring BSS cells do not suffer adjacent-channel interference (`PTL-0088`).

Practice both models in [PTL-0035 WPA2 Wireless LAN Fundamentals](../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md), [PTL-0066 WLC & CAPWAP AP](../labs/wireless-wan/wireless-lan-controller-and-managed-ap/README.md), and [PTL-0089 WPA2-Enterprise 802.1X with RADIUS](../labs/wireless-wan/wpa2-enterprise-8021x-with-radius/README.md).
