# Access Port vs. Trunk Port (IEEE 802.1Q): Switchport Comparison Guide

Every switch interface on a managed Cisco Catalyst switch operates primarily as either a Layer 2 **Access Port** connecting end devices or an **IEEE 802.1Q Trunk Port** transporting multiple VLANs between switches, wireless access points, and routers.

---

## Operational Comparison

| Feature | Access Port | 802.1Q Trunk Port |
| --- | --- | --- |
| **Attached Devices** | PCs, printers, servers (or IP phone + PC via Voice VLAN) | Switches, multilayer core, ROAS router, multi-SSID AP |
| **Data VLANs Carried** | **1** untagged Data VLAN (`access vlan X`) | **Many** VLANs simultaneously (`allowed vlan`) |
| **802.1Q 4-Byte Tag** | Stripped on egress; untagged on ingress | Added (`EtherType 0x8100`) for all VLANs except Native |
| **Native VLAN** | Not applicable (access ports use untagged access VLAN) | Single untagged VLAN ID (`trunk native vlan 99`) |
| **DTP Hardening** | `switchport mode access` + `portfast` + `bpduguard enable` | `switchport mode trunk` + `switchport nonegotiate` |

---

## Avoiding the Top 3 Trunk Outages

1. **DTP Default `dynamic auto` Traps:** Connecting two 2960 switches left on default `dynamic auto` leaves both sides as **static access**, passing only VLAN 1. Explicitly set `switchport mode trunk` + `switchport nonegotiate` on all uplinks.
2. **Wiping Allowed VLANs Without `add`:** Entering `switchport trunk allowed vlan 50` replaces the entire allowed list instead of appending VLAN 50. Always type `switchport trunk allowed vlan add 50`.
3. **Native VLAN Mismatches & VLAN Hopping:** Move the Native VLAN off VLAN 1 onto an unused dedicated blackhole VLAN (such as `99` or `999`) identically on both sides of the trunk.

Review deeper frame tagging mechanics in [VLAN & 802.1Q Trunking](./vlan-and-8021q-trunking.md) and practice in [PTL-0009 VLAN Segmentation](../labs/switching/vlan-segmentation-and-access-ports/README.md) and [PTL-0044 Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md).
