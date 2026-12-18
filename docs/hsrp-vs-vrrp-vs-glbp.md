# HSRP vs. VRRP vs. GLBP: First-Hop Redundancy Comparison

Endpoints configured with a single static default gateway (`192.168.10.1`) lose all external reachability the instant that router reloads or drops its uplink. **First Hop Redundancy Protocols (FHRPs)** share one Virtual IP (VIP) and Virtual MAC across two or more gateways for transparent failover.

---

## FHRP Protocol Comparison Table

| Feature | HSRP (`standby`) | VRRP (`vrrp`) | GLBP (`glbp`) |
| --- | --- | --- | --- |
| **Ownership** | Cisco proprietary (RFC 2281 informational) | Open IETF standard (RFC 5798) | Cisco proprietary |
| **Active Forwarding** | Single Active + Standby (plus Listen) | Single Master + Backup(s) | Up to 4 simultaneous Forwarders (AVFs) |
| **Load Balancing** | Per-VLAN multi-group manual split | Per-VLAN multi-group manual split | Automatic round-robin / host-dependent |
| **Default Preemption** | **Disabled** (must add `preempt`) | **Enabled** by default | **Disabled** on AVG unless configured |
| **Virtual MAC Format** | `0000.0c07.acXX` (v1) / `0000.0c9f.fXXX` (v2) | `0000.5e00.01XX` | `0007.b400.XXYY` |
| **Default Timers** | `3s` Hello / `10s` Hold | `1s` Advertisement / ~`3s` Master Down | `3s` Hello / `10s` Hold |

---

## Design Pattern: Per-VLAN Load Balancing with HSRP

Even though HSRP uses a single Active router per group, dual multilayer switches achieve active/active load sharing by running **Group 10 Active on R1 / Standby on R2** (VLAN 10) alongside **Group 20 Active on R2 / Standby on R1** (VLAN 20). Pair `standby <grp> preempt` with `standby <grp> track <wan-if> decrement 20` so WAN uplink drops automatically shift ownership cleanly.

Practice live failover in [PTL-0032 HSRP First-Hop Redundancy](../labs/routing/hsrp-first-hop-gateway-failover/README.md) and [PTL-0082 HSRP Multi-Group Load Balancing](../labs/routing/hsrp-multi-group-load-balancing-and-tracking/README.md).
