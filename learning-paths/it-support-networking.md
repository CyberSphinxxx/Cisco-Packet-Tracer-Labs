# IT Support and Help Desk Networking

Focused directly on the day-to-day tickets IT support specialists handle most: workstation IP/subnet mistakes, DHCP lease failures, broken DNS resolution, Wi-Fi onboarding problems, switchport lockouts, and clear incident escalation (`~14–16 hours` total).

- **Who This Serves:** Tier 1/Tier 2 Help Desk technicians, Desktop Support analysts, and CCST Networking candidates.

---

## Stage 1: Workstation Triage & Diagnostic Fundamentals

Master OS-level network tools (`ipconfig`, `arp`, `ping`, `tracert`, `nslookup`) and Layer 1–4 fundamentals so you never escalate a simple local DNS or gateway mistake.

1. **[Physical Layer Media and Connectors](../docs/physical-layer-media.md)**
   *Ticket Context:* Link lights, duplex concepts, straight-through cabling, and Wi-Fi standards.
2. **[IPv4 Address Anatomy and Gateway Decisions](../docs/ipv4-address-anatomy.md)**
   *Ticket Context:* Spot APIPA (`169.254.x.x`) immediately as a failed DHCP lease and verify RFC 1918 vs. public addressing.
3. **[ICMP Ping, Traceroute, and TTL Explained](../docs/icmp-diagnostics.md)** and **[Structured Network Troubleshooting Method](../docs/network-troubleshooting-method.md)**
   *Workflow:* Apply bottom-up and Divide-and-Conquer gateway isolation on every ticket.
4. **[PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md)**
   *Ticket Lab:* Resolve "can't reach anything outside my office" caused by missing or mistyped workstation gateways.

---

## Stage 2: Client Services — DHCP, DNS & Wireless Access

Solve the three most frequent user-facing outages: *no IP address*, *"website won't load"*, and *"can't join Wi-Fi"*.

5. **[Application Protocols: DNS, HTTP, DHCP & Email](../docs/application-protocols.md)**
   *Ticket Context:* Understand DORA leases, `A`/`CNAME`/`MX` DNS records, and HTTP status codes.
6. **[PTL-0012: DHCP Server and Relay](../labs/network-services/dhcp-server-and-relay/README.md)**
   *Ticket Lab:* Understand why PCs get `169.254.x.x` when a DHCP scope or relay helper is missing.
7. **[PTL-0052: DHCP Helper-Address Troubleshooting](../labs/network-services/dhcp-relay-troubleshooting-across-vlans/README.md)**
   *Ticket Lab:* Trace `ip helper-address` relays when PCs move across remote floor VLANs.
8. **[PTL-0037: DNS Resolution Failure Troubleshooting](../labs/network-services/dns-resolution-failure-troubleshooting/README.md)**
   *Ticket Lab:* Diagnose "Internet is down!" tickets where ping by IP works fine but domain lookups fail.
9. **[PTL-0035: WPA2 Wireless LAN Fundamentals](../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md)**
   *Ticket Lab:* Verify SSID/WPA2 passphrases and wireless client DHCP onboarding.
10. **[PTL-0036: Wireless VLAN Separation and Guest Access](../labs/wireless-wan/wireless-vlan-separation-and-guest-access/README.md)**
    *Ticket Lab:* Verify guest vs. corporate VLAN boundaries and expected ACL restrictions.

---

## Stage 3: Desk Moves, Port Lockouts & Escalation Documentation

Handle physical desk swaps cleanly when switchport security trips and gather crisp evidence before escalating core outages to NetOps.

11. **[PTL-0040: Port Security Violation Troubleshooting](../labs/network-security/port-security-violation-troubleshooting/README.md)**
    *Ticket Lab:* Diagnose why plugging a new PC or mini-switch into a wall jack killed the port (`err-disabled`).
12. **[PTL-0044: VLAN Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md)**
    *Ticket Lab:* Check VLAN assignment and trunk reachability when an entire classroom or desk row loses connectivity.
13. **[PTL-0024: CDP Neighbor Discovery and Topology Audit](../labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit/README.md)**
    *Escalation Skill:* Identify exact upstream switch hostnames and port numbers cleanly for Tier 3 escalation notes.
14. **[Wireshark Packet Analysis Guide](../docs/wireshark-packet-analysis-guide.md)**
    *Concept:* Know basic authorized display filters (`dns`, `arp`, `dhcp`, `tcp.flags.reset == 1`) when escalating stubborn application bugs.
