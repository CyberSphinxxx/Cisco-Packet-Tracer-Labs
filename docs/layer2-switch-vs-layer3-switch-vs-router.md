# Layer 2 Switch vs. Layer 3 Switch vs. Router: Architecture Comparison

Understanding where to terminate VLAN gateways, ACLs, NAT, and WAN uplinks requires knowing the hardware and Packet Tracer differences among **Layer 2 access switches** (`2960`), **Layer 3 multilayer switches** (`3560`/`3650`), and **dedicated routers** (`2911`/`4321`).

---

## Hardware & Protocol Comparison

| Capability | Layer 2 Switch (`2960`) | Layer 3 Switch (`3560` / `3650`) | Enterprise Router (`2911` / `4321`) |
| --- | --- | --- | --- |
| **Primary Plane** | ASIC MAC table forwarding | Hardware CEF / SVI routing + L2 switching | General CPU / WAN & security services |
| **VLAN Interfaces (SVIs)** | One management SVI only | Multiple active routed SVIs (`ip routing`) | Subinterfaces (ROAS) + routed LAN ports |
| **Inter-VLAN Routing** | Cannot route across VLANs | Wire-speed internal SVI routing | Shares physical trunk bandwidth (`ROAS`) |
| **NAT / PAT Overload** | Not supported | Generally unsupported on campus L3 switches | Full inside/outside Static NAT & PAT |
| **GRE / IPsec VPN** | Not supported | Not used as WAN crypto edge | Native GRE tunneling & IPsec encryption |
| **High Port Density** | 24–48 Ethernet ports | 24–48 Ethernet + PoE + SFP uplinks | 2–4 built-in GigabitEthernet + WAN slots |

---

## Choosing Between ROAS and Multilayer SVIs

1. **Small Branch / Lab Budget:** Pair a `2960` Layer 2 switch with Router-on-a-Stick (`PTL-0010`) when WAN NAT and edge firewalling already live on the branch router. Practice in [PTL-0010 Inter-VLAN Routing (Router-on-a-Stick)](../labs/routing/inter-vlan-routing-router-on-a-stick/README.md).
2. **Campus Core / High East-West Traffic:** Place **Switch Virtual Interfaces (SVIs)** on a `3560` multilayer switch with `ip routing` enabled so inter-VLAN workstation-to-server traffic forwards at wire speed without hairpinning up to a WAN router. Link the multilayer switch to the edge router over a `/30` or `/31` routed uplink (`no switchport`). Practice in [PTL-0044 Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md) and [PTL-0078 Layer 3 Routed EtherChannel](../labs/switching/layer-3-routed-etherchannel-multilayer-switch/README.md).
