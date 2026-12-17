# Lab Index — NetWaypoint

This index catalogs the educational Packet Tracer lab guides available in this repository.

---

## Foundation Guides
- [Getting Started](getting-started.md) — How to use this repository and navigate Packet Tracer.
- [Packet Tracer Installation](installation.md) — Official download and setup instructions.
- [Cisco IOS Cheatsheet](cisco-ios-cheatsheet.md) — Command modes, shortcuts, and core syntax.
- [Troubleshooting Guide](troubleshooting.md) — Layered diagnostic model and common error resolutions.
- [Provenance and Licensing](provenance-and-licensing.md) — Content taxonomy, rights boundaries, and simulation testing standards.
- [Migration Map](migration-map.md) — Mapping from legacy course folders to the topical library.

---

## Active Published and Reviewed Labs

### 1. Network Fundamentals (`network-fundamentals`)
- [PTL-0008: Cisco IOS Navigation and Initial Device Configuration](../labs/network-fundamentals/ios-navigation-and-initial-config/README.md) — CLI modes, shortcuts, password encryption, banners, and NVRAM saving (`reviewed`, `beginner`).
- [PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md) — Intra-subnet vs. inter-subnet delivery, host routing decisions, and systematic gateway troubleshooting (`reviewed`, `beginner`).
- [PTL-0016: MAC Address Learning and ARP Operation](../labs/network-fundamentals/mac-learning-and-arp/README.md) — Dynamic switch CAM table learning, ARP cache resolution, unknown unicast flooding, and table aging (`reviewed`, `beginner`).
- [PTL-0024: CDP Neighbor Discovery and Topology Audit](../labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit/README.md) — Layer 2 discovery protocol mechanics, neighbor mapping, TLV inspection, and edge port hardening (`reviewed`, `beginner`).
- [PTL-0058: LLDP Neighbor Discovery versus CDP](../labs/network-fundamentals/lldp-neighbor-discovery-versus-cdp/README.md) — IEEE 802.1AB LLDP configuration, TLV neighbor inspection, and CDP migration comparison (`reviewed`, `beginner`).

### 2. IP Addressing (`ip-addressing`)
- [PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md) — Dual-stack IPv4/IPv6 interface setup on Cisco ISR routers (`reviewed`, `beginner`).
- [PTL-0005: Verifying Directly Connected Networks](../labs/ip-addressing/verify-connected-networks/README.md) — Interpreting routing table `C` and `L` codes and interface states (`reviewed`, `beginner`).
- [PTL-0015: IPv4 Subnetting and VLSM Network Design](../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md) — Variable length subnet masking (/26, /27, /28, /30), addressing tables, and point-to-point routing (`reviewed`, `beginner`).
- [PTL-0047: VLSM Address Plan Fault Investigation](../labs/ip-addressing/vlsm-address-plan-fault-investigation/README.md) — Variable Length Subnet Masking audit, broadcast host assignment remediation, gateway capacity deficit resolution, and transit prefix optimization (`reviewed`, `intermediate`).
- [PTL-0026: IPv6 SLAAC and Neighbor Discovery](../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md) — Stateless address autoconfiguration, ICMPv6 router advertisements, host prefix derivation, and neighbor discovery table audit (`reviewed`, `intermediate`).

### 3. Switching (`switching`)
- [PTL-0009: VLAN Segmentation and Access Port Configuration](../labs/switching/vlan-segmentation-and-access-ports/README.md) — Broadcast domain isolation, access port assignment, and VLAN verification (`reviewed`, `beginner`).
- [PTL-0006: Configuring Layer 2 EtherChannel with LACP](../labs/switching/etherchannel-lacp/README.md) — Link aggregation, IEEE 802.3ad LACP bundling, and trunking over Port-channel interfaces (`reviewed`, `intermediate`).
- [PTL-0017: Rapid Spanning Tree Protocol, PortFast, and BPDU Guard](../labs/switching/rapid-stp-portfast-bpduguard/README.md) — IEEE 802.1w Rapid PVST+ deployment, deterministic root bridge election, port role mapping, edge PortFast, and BPDU Guard protection (`reviewed`, `intermediate`).
- [PTL-0044: VLAN Trunk Allowed-List Troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md) — Multi-VLAN trunk pruning diagnosis, allowed list remediation with add modifier, and Native VLAN alignment (`reviewed`, `intermediate`).
- [PTL-0045: Spanning Tree Root and Blocked-Port Investigation](../labs/switching/spanning-tree-root-and-blocked-port-investigation/README.md) — Spanning tree root inversion diagnosis, deterministic bridge priority calculation, and core transit link unblocking (`reviewed`, `intermediate`).
- [PTL-0046: LACP EtherChannel Member Mismatch Diagnosis](../labs/switching/lacp-etherchannel-member-mismatch-diagnosis/README.md) — Link aggregation member parameter mismatch diagnosis, port suspension resolution, and multi-VLAN trunk aggregation (`reviewed`, `intermediate`).
- [PTL-0049: Campus Distribution and Access VLAN Design](../labs/switching/campus-distribution-and-access-vlan-design/README.md) — Multilayer campus distribution switching, 802.1Q trunking, SVI inter-VLAN routing, and end-to-end multi-VLAN service reachability (`reviewed`, `advanced`).
- [PTL-0065: IP Phone and Voice VLAN Deployment](../labs/switching/ip-phone-and-voice-vlan-deployment/README.md) — Catalyst 3560 Voice VLAN 20, DHCP Option 150 TFTP pointer, and 2811 CME SCCP phone registration (`reviewed`, `intermediate`).
- [PTL-0078: Layer 3 Routed EtherChannel on Multilayer Switches](../labs/switching/layer-3-routed-etherchannel-multilayer-switch/README.md) — Catalyst 3560 routed Port-channel1 (Po1 RU) LACP bundling and OSPF over L3 EtherChannel (`reviewed`, `intermediate`).
- [PTL-0079: PVST+ Per-VLAN Root Bridge Load Balancing](../labs/switching/pvst-per-vlan-root-bridge-load-balancing/README.md) — PVST+ dual-root bridge engineering (VLAN 10 -> Dist1, VLAN 20 -> Dist2) across redundant trunks (`reviewed`, `intermediate`).
- [PTL-0080: VTP Modes and Revision Number Recovery](../labs/switching/vtp-modes-and-revision-number-recovery/README.md) — VTP Server/Transparent/Client VLAN synchronization, revision reset discipline, and domain troubleshooting (`reviewed`, `intermediate`).

### 4. Routing (`routing`)
- [PTL-0001: Dual-Stack IPv4 and IPv6 Static Routing](../labs/routing/dual-stack-static-routing/README.md) — End-to-end static routing with `ipv6 unicast-routing` across multi-router transit links (`reviewed`, `intermediate`).
- [PTL-0010: Router-on-a-Stick Inter-VLAN Routing](../labs/routing/inter-vlan-routing-router-on-a-stick/README.md) — 802.1Q trunking and subinterface gateway routing between VLANs (`reviewed`, `intermediate`).
- [PTL-0011: Single-Area OSPFv2 Configuration and Verification](../labs/routing/single-area-ospfv2/README.md) — Dynamic link-state routing in Area 0, wildcard masks, router IDs, and passive interfaces (`reviewed`, `intermediate`).
- [PTL-0019: Layer 3 Switch SVIs and Routed Ports](../labs/routing/layer-3-switch-svis-and-routed-ports/README.md) — Multilayer switching, hardware CEF inter-VLAN routing with SVIs, Layer 3 routed ports (`no switchport`), and default gateway routing (`reviewed`, `intermediate`).
- [PTL-0027: IPv6 Static and Default Route Troubleshooting](../labs/routing/ipv6-static-and-default-routing-troubleshooting/README.md) — Recursive and fully specified static routing, default routes (::/0), next-hop debugging, and return path validation across a multi-router topology (`reviewed`, `intermediate`).
- [PTL-0028: Floating Static Routes and Administrative Distance](../labs/routing/floating-static-routes-and-administrative-distance/README.md) — Primary and backup route configuration with elevated administrative distance, dynamic link failover, and automatic preemption (`reviewed`, `intermediate`).
- [PTL-0048: Multi-Site Routing with Branch Networks](../labs/routing/multi-site-routing-with-branch-networks/README.md) — Hub-and-spoke multi-site static routing, spoke default gateway egress, recursive next-hop debugging, and symmetric return route configuration (`reviewed`, `intermediate`).
- [PTL-0029: OSPFv2 DR and BDR Elections](../labs/routing/ospfv2-dr-bdr-elections/README.md) — Multi-access broadcast OSPF networks, interface priority configuration, DR/BDR election hierarchy, failover, and non-preemption (`reviewed`, `intermediate`).
- [PTL-0030: OSPFv2 Passive Interfaces and Neighbor Control](../labs/routing/ospfv2-passive-interfaces-and-neighbor-control/README.md) — OSPF Hello suppression on access LANs, selective and default passive configuration, stub network advertisement, and transit neighbor control (`reviewed`, `intermediate`).
- [PTL-0031: OSPFv2 Neighbor Adjacency Troubleshooting](../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md) — Diagnosis and remediation of OSPF Hello/Dead timer mismatches, Area ID errors, missing network statements, and passive interface placement (`reviewed`, `intermediate`).
- [PTL-0032: HSRP First-Hop Gateway Failover](../labs/routing/hsrp-first-hop-gateway-failover/README.md) — Configuration and verification of Cisco Hot Standby Router Protocol (HSRPv2) priority, preemption, VIP ARP resolution, and deliberate gateway failover (`reviewed`, `advanced`).
- [PTL-0034: Single-Area OSPFv3 for IPv6](../labs/routing/single-area-ospfv3-for-ipv6/README.md) — Single-area OSPFv3 for IPv6 configuration, 32-bit Router IDs, point-to-point transit networks, passive interfaces, and multi-hop route propagation (`reviewed`, `advanced`).
- [PTL-0054: Dual-Stack IPv4 and IPv6 Branch Network](../labs/routing/dual-stack-ipv4-and-ipv6-branch-network/README.md) — Dual-stack enterprise branch routing architecture, IPv4 and IPv6 static routes across hub-and-spoke transit links, loopback service reachability, and next-hop fault isolation (`reviewed`, `advanced`).
- [PTL-0055: Integrated Branch Network Troubleshooting Challenge](../labs/routing/integrated-branch-network-troubleshooting-challenge/README.md) — Diagnose and resolve multi-domain branch office faults spanning 802.1Q trunk allowed-VLAN pruning, DHCP relay, static return routing, and perimeter access control lists (`reviewed`, `advanced`).
- [PTL-0061: Multi-Area OSPFv2 Route Propagation and ABR](../labs/routing/multi-area-ospfv2-route-propagation-and-abr/README.md) — Multi-area OSPFv2 backbone design, Area Border Router `O IA` Type-3 LSA propagation, and Area mismatch diagnosis (`reviewed`, `intermediate`).
- [PTL-0068: OSPFv2 Cost Tuning and Default Route Propagation](../labs/routing/ospfv2-cost-tuning-and-default-route-propagation/README.md) — OSPFv2 interface cost path engineering, reference bandwidth scaling, and `O*E2` default route injection (`reviewed`, `intermediate`).
- [PTL-0069: OSPFv2 Multi-Area Summarization and Authentication](../labs/routing/ospfv2-multi-area-summarization-and-authentication/README.md) — ABR `area range` Type-3 LSA summarization, OSPF Area 0 MD5 authentication, and key mismatch debugging (`reviewed`, `advanced`).
- [PTL-0070: EIGRP for IPv4 Configuration and Summarization](../labs/routing/eigrp-for-ipv4-configuration-and-summarization/README.md) — EIGRP AS 100 DUAL convergence, `no auto-summary`, and manual interface summary routes (`reviewed`, `intermediate`).
- [PTL-0071: EIGRP for IPv6 Dynamic Routing](../labs/routing/eigrp-for-ipv6-dynamic-routing/README.md) — EIGRPv6 interface activation, link-local next-hop adjacencies, and process `no shutdown` recovery (`reviewed`, `intermediate`).
- [PTL-0073: Route Redistribution Between Static, OSPF, and EIGRP](../labs/routing/route-redistribution-static-ospf-eigrp/README.md) — Two-way redistribution between OSPF, EIGRP, and static routes with ASBR seed metrics (`reviewed`, `advanced`).
- [PTL-0075: OSPFv2 Dynamic Routing Over GRE Tunnel](../labs/routing/ospfv2-dynamic-routing-over-gre-tunnel/README.md) — OSPFv2 Area 0 neighbor formation over GRE Tunnel0 with MTU and recursive-loop prevention (`reviewed`, `advanced`).
- [PTL-0077: Single-Homed eBGP Peering and Prefix Advertisement](../labs/routing/single-homed-ebgp-peering-and-prefix-advertisement/README.md) — Single-homed eBGP peering (AS 65001 <-> AS 65100), prefix injection, and AS mismatch debugging (`reviewed`, `advanced`).
- [PTL-0082: HSRP Multi-Group Load Balancing and Tracking](../labs/routing/hsrp-multi-group-load-balancing-and-tracking/README.md) — HSRPv2 dual-group active/standby load balancing across VLANs 10 and 20 with WAN tracking (`reviewed`, `intermediate`).
- [PTL-0092: Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core](../labs/routing/dual-stack-multi-area-ospfv2-and-ospfv3-core/README.md) — Parallel multi-area OSPFv2/OSPFv3 ABR convergence and dual-stack end-to-end validation (`reviewed`, `advanced`).

### 5. Network Services (`network-services`)
- [PTL-0012: Configuring Cisco IOS DHCPv4 Server and Relay Agent](../labs/network-services/dhcp-server-and-relay/README.md) — Cisco IOS dynamic address allocation, pool exclusions, and IP helper-address relaying (`reviewed`, `intermediate`).
- [PTL-0020: IPv4 Dynamic PAT at the Edge](../labs/network-services/ipv4-dynamic-pat-at-the-edge/README.md) — Port Address Translation (NAT Overload), standard ACL matching, inside/outside boundaries, and dynamic translation verification (`reviewed`, `intermediate`).
- [PTL-0021: Static NAT and Inside Server Publishing](../labs/network-services/static-nat-and-inside-server-publishing/README.md) — One-to-one inside static NAT, public IP publishing, translation table analysis, and host security isolation (`reviewed`, `intermediate`).
- [PTL-0022: DNS Records and HTTP Web Services](../labs/network-services/dns-records-and-http-web-services/README.md) — Authoritative DNS server, A and CNAME records, HTTP portal hosting, and client name resolution (`reviewed`, `beginner`).
- [PTL-0023: NTP and Syslog Network Monitoring](../labs/network-services/ntp-and-syslog-network-monitoring/README.md) — Network Time Protocol (NTP) clock synchronization, millisecond log timestamping, centralized remote Syslog forwarding, and real-time fault notification (`reviewed`, `intermediate`).
- [PTL-0025: TFTP Configuration Backup and Restore](../labs/network-services/tftp-configuration-backup-and-restore/README.md) — Centralized configuration archiving over UDP port 69, simulated disaster alteration, and complete state restoration (`reviewed`, `intermediate`).
- [PTL-0033: Stateful DHCPv6 Address Assignment](../labs/network-services/stateful-dhcpv6-address-assignment/README.md) — Cisco IOS Stateful DHCPv6 server pools, ICMPv6 Router Advertisement Managed-config flags, client DUID lease tracking, and end-to-end IPv6 routing (`reviewed`, `advanced`).
- [PTL-0037: DNS Resolution Failure Troubleshooting](../labs/network-services/dns-resolution-failure-troubleshooting/README.md) — Diagnosis and remediation of client resolver misconfigurations, disabled DNS services, and missing A/CNAME records across routed subnets (`reviewed`, `beginner`).
- [PTL-0043: NAT and PAT Troubleshooting Challenge](../labs/network-services/nat-and-pat-troubleshooting-challenge/README.md) — Diagnosis and remediation of NAT inside/outside interface errors, translation ACL mismatches, and dynamic PAT overload verification (`reviewed`, `intermediate`).
- [PTL-0052: DHCP Helper-Address Multi-Subnet Troubleshooting](../labs/network-services/dhcp-relay-troubleshooting-across-vlans/README.md) — Multi-subnet DHCP helper-address forwarding diagnosis, subinterface helper-address misdirection remediation, and central server scope mismatch resolution (`reviewed`, `intermediate`).
- [PTL-0059: DHCP Scope Exhaustion and Lease Recovery](../labs/network-services/dhcp-scope-exhaustion-and-lease-recovery/README.md) — DHCPv4 address exhaustion, over-excluded scope remediation, and lease binding recovery (`reviewed`, `intermediate`).
- [PTL-0060: Email Services, DNS MX Records and SMTP/POP3](../labs/network-services/email-dns-mx-smtp-pop3-services/README.md) — DNS mail hostname resolution, SMTP domain configuration, POP3 activation, and email account provisioning (`reviewed`, `intermediate`).
- [PTL-0064: SNMP Monitoring and Event Observation](../labs/network-services/snmp-monitoring-and-event-observation/README.md) — SNMPv2c community configuration, trap target setup, and MIB monitoring readiness (`reviewed`, `intermediate`).
- [PTL-0083: Dynamic NAT Pool Versus Overload (PAT)](../labs/network-services/dynamic-nat-address-pool-versus-pat/README.md) — Dynamic NAT pool exhaustion vs PAT overload translation across multi-host LAN egress (`reviewed`, `intermediate`).
- [PTL-0084: Static PAT (Port Forwarding) for Internal Services](../labs/network-services/static-pat-port-forwarding-internal-services/README.md) — Static PAT TCP port forwarding exposing multiple internal HTTP servers via one public WAN IP (`reviewed`, `intermediate`).
- [PTL-0085: Syslog Severity, Authenticated NTP, and FTP Backup](../labs/network-services/syslog-severity-ntp-auth-and-ftp-backup/README.md) — MD5-authenticated NTP clock sync, Syslog severity trapping, and FTP backup readiness (`reviewed`, `intermediate`).
- [PTL-0091: Stateless DHCPv6, SLAAC, and DHCPv6 Relay](../labs/network-services/stateless-dhcpv6-slaac-and-dhcpv6-relay/README.md) — SLAAC + O-flag Stateless DHCPv6 and DHCPv6 relay agent configuration across routed IPv6 links (`reviewed`, `intermediate`).

### 6. Network Security (`network-security`)
- [PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md) — SSHv2 configuration, RSA key generation, and Telnet disabling on Catalyst switches (`reviewed`, `intermediate`).
- [PTL-0004: Implementing Switchport Port Security](../labs/network-security/port-security/README.md) — MAC limiting, dynamic sticky learning, violation modes, and err-disable recovery (`reviewed`, `intermediate`).
- [PTL-0007: Cisco Switch Security Hardening Best Practices](../labs/network-security/switch-hardening/README.md) — DTP disabling, blackhole parking-lot VLAN, native VLAN hopping defense, PortFast, and BPDU Guard (`reviewed`, `intermediate`).
- [PTL-0013: Configuring Standard and Extended IPv4 Access Control Lists](../labs/network-security/standard-and-extended-acls/README.md) — Numbered standard and named extended packet filtering with traffic matrices (`reviewed`, `intermediate`).
- [PTL-0018: Dynamic Trunking Protocol and Native VLAN Security](../labs/network-security/dtp-and-native-vlan-security/README.md) — DTP negotiation analysis, switchport nonegotiate, Native VLAN 999 isolation, and allowed VLAN pruning (`reviewed`, `intermediate`).
- [PTL-0038: DHCP Snooping and Rogue DHCP Detection](../labs/network-security/dhcp-snooping-and-rogue-dhcp-detection/README.md) — Layer 2 DHCP snooping configuration, Option 82 handling, trusted/untrusted port boundaries, rate limiting, and rogue DHCP containment (`reviewed`, `advanced`).
- [PTL-0039: Dynamic ARP Inspection and Spoofing Defense](../labs/network-security/dynamic-arp-inspection-and-spoofing-defense/README.md) — Dynamic ARP Inspection (DAI) deployment, trusted uplink boundaries, rate limiting, multi-attribute validation checks (src-mac, dst-mac, ip), and ARP spoofing defense (`reviewed`, `advanced`).
- [PTL-0040: Port Security Violation Troubleshooting](../labs/network-security/port-security-violation-troubleshooting/README.md) — Port security troubleshooting, stale sticky MAC conflict resolution, err-disabled administrative recovery without disabling security, and violation mode alignment (`reviewed`, `intermediate`).
- [PTL-0041: IPv4 ACL Troubleshooting with Traffic Matrix](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md) — IPv4 ACL troubleshooting, shadowed rule remediation, directional application corrections, and wildcard mask auditing across routed departmental subnets (`reviewed`, `intermediate`).
- [PTL-0042: Named Extended IPv4 ACL for Server Access](../labs/network-security/named-extended-ipv4-acl-for-server-access/README.md) — Named extended ACLs, DMZ server farm perimeter security, DNS and HTTP/HTTPS access control, and least privilege traffic filtering (`reviewed`, `intermediate`).
- [PTL-0050: Guest Network Segmentation with ACLs](../labs/network-security/guest-network-segmentation-with-acls/README.md) — Enterprise guest network perimeter isolation, named extended IPv4 ACLs, least privilege service access, and unauthorized internal subnet blocking (`reviewed`, `intermediate`).
- [PTL-0051: DMZ Services with Edge ACL Policy](../labs/network-security/dmz-services-with-edge-acl-policy/README.md) — Three-legged perimeter DMZ architecture, edge router extended ACLs, outside inbound service filtering, and strict DMZ-to-corporate isolation (`reviewed`, `advanced`).
- [PTL-0053: Secure Management Network Design](../labs/network-security/secure-management-network-design/README.md) — Dedicated management VLAN segmentation, cryptographic SSHv2 access, VTY access-class filtering, and data-plane boundary defense (`reviewed`, `advanced`).
- [PTL-0062: IPv6 ACL Policy and Diagnostic Matrix](../labs/network-security/ipv6-acl-policy-and-diagnostic-matrix/README.md) — Named IPv6 access-lists, inbound `ipv6 traffic-filter` enforcement, and multi-subnet matrix validation (`reviewed`, `intermediate`).
- [PTL-0063: Network Device AAA Authentication with RADIUS](../labs/network-security/network-device-aaa-with-radius-server/README.md) — Centralized AAA authentication with RADIUS server client registration and local fallback (`reviewed`, `advanced`).
- [PTL-0076: Site-to-Site IPsec VPN with IKEv1](../labs/network-security/site-to-site-ipsec-vpn-with-ikev1/README.md) — IKEv1 ISAKMP Phase 1, IPsec ESP Phase 2 crypto map encryption, and PSK troubleshooting (`reviewed`, `advanced`).
- [PTL-0081: STP Root Guard and Loop Guard Defense](../labs/network-security/stp-root-guard-and-loop-guard-defense/README.md) — STP Root Guard (ROOT_Inc enforcement against rogue priority 0) and PortFast/BPDU Guard hardening (`reviewed`, `advanced`).
- [PTL-0086: Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ](../labs/network-security/cisco-asa-perimeter-firewall-and-dmz/README.md) — ASA 5505 3-zone inside/dmz/outside security-level design, object NAT, and inbound ACLs (`reviewed`, `advanced`).
- [PTL-0087: Zone-Based Policy Firewall (ZBF) Fundamentals](../labs/network-security/zone-based-policy-firewall-fundamentals/README.md) — IOS ZBF class-map/policy-map stateful inspection (`INSIDE -> OUTSIDE` permit, reverse drop) (`reviewed`, `advanced`).

### 7. Wireless and WAN Technologies (`wireless-wan`)
- [PTL-0035: WPA2 Wireless LAN Fundamentals](../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md) — Autonomous access point deployment, WPA2-Personal (Pre-Shared Key with AES encryption), Cisco IOS DHCP services, and client association verification (`reviewed`, `beginner`).
- [PTL-0036: Wireless VLAN Separation and Guest Access](../labs/wireless-wan/wireless-vlan-separation-and-guest-access/README.md) — Multilayer switch SVIs, corporate vs guest VLAN isolation, multi-pool DHCP, WPA2-PSK security, and Extended ACL traffic restriction (`reviewed`, `intermediate`).
- [PTL-0066: Wireless LAN Controller and Managed AP](../labs/wireless-wan/wireless-lan-controller-and-managed-ap/README.md) — Centralized WLC-PT management connectivity, PoE LAP-PT provisioning, and DHCP Option 43 CAPWAP discovery (`reviewed`, `advanced`).
- [PTL-0067: Isolated Smart Office IoT Networking](../labs/wireless-wan/isolated-smart-office-iot-networking/README.md) — IoT VLAN 30 segmentation, smart device onboarding, and extended ACL isolation from Corporate LAN (`reviewed`, `intermediate`).
- [PTL-0074: GRE Point-to-Point Tunnel Over WAN](../labs/wireless-wan/gre-point-to-point-tunnel-over-wan/README.md) — GRE Tunnel0 encapsulation, underlay/overlay routing separation, and destination troubleshooting (`reviewed`, `intermediate`).
- [PTL-0088: Multi-AP Wi-Fi Channel Planning and Roaming](../labs/wireless-wan/multi-ap-wifi-channel-planning-and-roaming/README.md) — 2.4 GHz Channel 1/11 non-overlapping ESS planning and uniform WPA2-PSK roaming verification (`reviewed`, `intermediate`).
- [PTL-0089: WPA2-Enterprise (802.1X) with RADIUS Server](../labs/wireless-wan/wpa2-enterprise-8021x-with-radius/README.md) — WLC RADIUS client integration, AAA server client/user mapping, and CAPWAP VLAN segmentation (`reviewed`, `advanced`).
- [PTL-0090: SOHO Wireless Router NAT and Port Forwarding](../labs/wireless-wan/soho-wireless-router-nat-and-port-forwarding/README.md) — SOHO Wireless Router static WAN, automatic LAN PAT, WPA2-PSK Wi-Fi, and TCP port forwarding (`reviewed`, `beginner`).

### 8. Troubleshooting (`troubleshooting`)
- [PTL-0056: ICMP, Extended Ping, Traceroute and TTL Fault Investigation](../labs/troubleshooting/icmp-ping-traceroute-ttl-investigation/README.md) — Extended ping source verification, traceroute hop-by-hop TTL analysis, and asymmetric return-route isolation (`reviewed`, `intermediate`).
- [PTL-0057: Physical Interface, Duplex and Link Diagnostics](../labs/troubleshooting/physical-interface-duplex-link-diagnostics/README.md) — Layer 1/2 link status, administratively down uplinks, and speed/duplex interface diagnostics (`reviewed`, `beginner`).
- [PTL-0072: EIGRP Neighbor and Metric Troubleshooting](../labs/troubleshooting/eigrp-neighbor-and-metric-troubleshooting/README.md) — Multi-fault EIGRP diagnosis covering passive transit uplinks, K-value mismatches, and AS mismatches (`reviewed`, `intermediate`).
- [PTL-0093: IPv6 NDP, Link-Local, and RA Troubleshooting](../labs/troubleshooting/ipv6-ndp-link-local-and-ra-troubleshooting/README.md) — IPv6 unicast-routing restoration, NDP neighbor verification, and link-local static next-hop repair (`reviewed`, `intermediate`).
- [PTL-0094: Troubleshooting Ticket 101: Workstation Intranet Outage](../labs/troubleshooting/ticket-101-workstation-intranet-outage/README.md) — Ticket 101 helpdesk troubleshooting across L2 access VLAN mismatch and core ACL deny rules (`reviewed`, `intermediate`).
- [PTL-0095: Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation](../labs/troubleshooting/ticket-102-floor-switch-stp-trunk-degradation/README.md) — Ticket 102 trunk allowed-VLAN pruning, native VLAN mismatch, and STP root-bridge recovery (`reviewed`, `intermediate`).
- [PTL-0096: Troubleshooting Ticket 103: Branch NAT and DNS Outage](../labs/troubleshooting/ticket-103-branch-nat-and-dns-outage/README.md) — Ticket 103 edge router NAT ACL subnet mismatch, outside tag, and default-route recovery (`reviewed`, `intermediate`).
- [PTL-0097: Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage](../labs/troubleshooting/ticket-104-multi-vlan-dhcp-and-svi-outage/README.md) — Ticket 104 DHCP relay helper-address, shut SVI, and disabled MLS ip routing recovery (`reviewed`, `intermediate`).
- [PTL-0098: Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure](../labs/troubleshooting/ticket-105-multi-site-ospf-convergence-failure/README.md) — Ticket 105 OSPF Hello-timer mismatch, Area 0/1 mismatch, and missing LAN network repair (`reviewed`, `intermediate`).
- [PTL-0099: Troubleshooting Ticket 106: Security Policy Lockdown Outage](../labs/troubleshooting/ticket-106-security-policy-lockdown-outage/README.md) — Ticket 106 quarantine VLAN, inverted ACL ACE order, and SSH VTY lockout remediation (`reviewed`, `advanced`).
- [PTL-0100: Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure](../labs/troubleshooting/ticket-107-dual-stack-ipv6-migration-failure/README.md) — Ticket 107 IPv4-working / IPv6-broken dual-stack isolation across OSPFv3 and IPv6 ACLs (`reviewed`, `advanced`).
- [PTL-0101: Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage](../labs/troubleshooting/ticket-108-enterprise-noc-multi-domain-outage/README.md) — Ticket 108 capstone NOC troubleshooting spanning 802.1Q trunks, OSPF transit, PAT, and external DNS (`reviewed`, `advanced`).

---

## Comprehensive Capstone Projects

- [PTL Capstone: Small Office Multi-VLAN Network Design](../projects/small-office-network/README.md) — Comprehensive network integration combining VLANs, 802.1Q trunking, Router-on-a-Stick, OSPF routing, DHCP relay, SSH hardening, and ACL perimeter security (`reviewed`, `intermediate`).
- [PRJ-IT222: USTP IT222 Networking 1 Small Enterprise Network](../projects/networking-1-small-network/README.md) — Multi-VLAN Access/Router-on-a-Stick topology with native VLAN `99`, IOS DHCP pools, DNS/HTTP portal, and Student-to-Admin ACL isolation (`reviewed`, `intermediate`).
- [PRJ-HOME: Secure Home & Small Office Network](../projects/secure-home-small-office-network/README.md) — `DLC100` SOHO router + bridged WPA2-PSK AES `AP-Home` (`HOME-SECURE`), static ISP routing, PAT, NAS TCP `:8080 -> :80` forwarding, and external DNS (`reviewed`, `beginner`).
- [PRJ-SCHOOL: School Computer Lab Multi-VLAN Network](../projects/school-computer-lab-network/README.md) — LACP EtherChannel (`Po1(SU)`), Catalyst 3560 SVI routing, centralized `ip helper-address` DHCP, and Exam portal HTTP/DNS services (`reviewed`, `intermediate`).
- [PRJ-BRANCH: Business HQ-to-Branch Routed WAN & NAT](../projects/business-hq-branch-network/README.md) — HQ-to-Branch GRE `Tunnel0` OSPFv2 overlay paired with local dual-site PAT overload across an ISP core (`reviewed`, `advanced`).
- [PRJ-CAMPUS: Enterprise Campus & WAN Core Network](../projects/enterprise-campus-wan-capstone/README.md) — HSRPv2 Active/Standby gateway redundancy with WAN tracking, OSPFv2 Area 0 default-route injection, edge BPDU Guard, and perimeter PAT (`reviewed`, `advanced`).

---

## Lab Expansion Roadmap
Additional capstone labs (including enterprise multi-area OSPF and WLAN controller topologies) are planned for future curriculum expansion — see [CONTRIBUTING.md](../CONTRIBUTING.md) and [docs/coverage-matrix.md](coverage-matrix.md).

