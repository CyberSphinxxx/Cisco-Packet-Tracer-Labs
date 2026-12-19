# Curriculum Coverage Matrix

This matrix tracks the coverage of networking competencies across the active curriculum in [docs/lab-index.md](lab-index.md) and [learning-paths/](../learning-paths/).

## How to use the matrix

Choose a skill and a test you can repeat. **Covered** identifies a guide. **Simulator Verified** means the project includes a Packet Tracer test record. Consult the individual verification guide for observed results and limits.

---

## Tier A: Essential Beginner Series

| Syllabus Outcome | Target Category | Lab ID / Location | Status | Notes |
|---|---|---|---|---|
| Packet Tracer installation & GUI overview | Documentation | `docs/installation.md`, `docs/getting-started.md` | Covered | Official download instructions & interface walkthrough |
| Physical cabling & interface mapping | `network-fundamentals` | `labs/ip-addressing/router-interface-configuration` (`PTL-0002`) | Simulator Verified | Cable types, interface status (up/up), descriptions |
| IOS modes, help & saving startup configuration | `network-fundamentals` | `labs/network-fundamentals/ios-navigation-and-initial-config` (`PTL-0008`) | Simulator Verified | CLI mode hierarchy, context-sensitive help, memory copy |
| Basic hostname, console, secret, banners, passwords | `network-fundamentals` | `labs/network-fundamentals/ios-navigation-and-initial-config` (`PTL-0008`) | Simulator Verified | Initial switch & router device baseline |
| IPv4 addressing, masks, gateway, local ping | `ip-addressing` | `labs/ip-addressing/router-interface-configuration` (`PTL-0002`) | Simulator Verified | Dual-stack host & gateway configuration |
| IPv4 subnetting & VLSM network design | `ip-addressing` | `labs/ip-addressing/ipv4-subnetting-and-vlsm` (`PTL-0015`) | Simulator Verified | /26, /28, /30 VLSM design, host ranges, route overlap rejection |
| VLSM Address Plan Fault Investigation | `ip-addressing` | `labs/ip-addressing/vlsm-address-plan-fault-investigation` (`PTL-0047`) | Simulator Verified | Diagnosis of broadcast host assignment, subnet capacity deficit, and WAN prefix mismatch |
| Basic IPv6, link-local & gateway | `ip-addressing` | `labs/ip-addressing/router-interface-configuration` (`PTL-0002`), `PTL-0001` | Simulator Verified | Global unicast & shared `fe80::1` link-local |
| IPv6 SLAAC & Neighbor Discovery | `ip-addressing` | `labs/ip-addressing/ipv6-slaac-and-neighbor-discovery` (`PTL-0026`) | Simulator Verified | Stateless address autoconfiguration, ICMPv6 router advertisements, neighbor cache |
| Default gateway vs static route, multi-router | `routing` | `labs/routing/dual-stack-static-routing` (`PTL-0001`), `PTL-0005` | Simulator Verified | Routing table entries (`C`, `L`), next-hop static routes |
| IPv6 static & default route troubleshooting | `routing` | `labs/routing/ipv6-static-and-default-routing-troubleshooting` (`PTL-0027`) | Simulator Verified | Recursive next-hop routing, default routes (::/0), asymmetric path debugging |
| Floating static routes & administrative distance | `routing` | `labs/routing/floating-static-routes-and-administrative-distance` (`PTL-0028`) | Simulator Verified | Elevated administrative distance, dynamic WAN failover, preemption & recovery |
| OSPFv2 DR and BDR elections | `routing` | `labs/routing/ospfv2-dr-bdr-elections` (`PTL-0029`) | Simulator Verified | Multi-access broadcast networks, interface priorities (0-255), DROTHER, failover & non-preemption |
| OSPFv2 passive interfaces & neighbor control | `routing` | `labs/routing/ospfv2-passive-interfaces-and-neighbor-control` (`PTL-0030`) | Simulator Verified | Hello packet suppression, passive-interface default, stub network advertising, WAN adjacency control |
| OSPFv2 neighbor adjacency troubleshooting | `routing` | `labs/routing/ospfv2-neighbor-adjacency-troubleshooting` (`PTL-0031`) | Simulator Verified | Hello/Dead timer mismatches, Area ID errors, missing network statements, spoke convergence |
| HSRP first-hop gateway failover & redundancy | `routing` | `labs/routing/hsrp-first-hop-gateway-failover` (`PTL-0032`) | Simulator Verified | HSRPv2 priority, preemption, VIP ARP resolution, hold timer failover, gateway recovery |
| Default gateway operation & troubleshooting | `network-fundamentals` | `labs/network-fundamentals/default-gateway-troubleshooting` (`PTL-0014`) | Simulator Verified | Intra vs. inter-subnet delivery, host routing decisions, fault injection |
| MAC address learning & ARP operation | `network-fundamentals` | `labs/network-fundamentals/mac-learning-and-arp` (`PTL-0016`) | Simulator Verified | Switch CAM table learning, ARP cache resolution, unknown unicast flooding |
| CDP neighbor discovery & topology mapping | `network-fundamentals` | `labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit` (`PTL-0024`) | Simulator Verified | Cisco Discovery Protocol, TLV inspection, topology mapping, edge port hardening |
| Basic switch management & end-host setup | `network-security` | `labs/network-security/secure-switch-ssh` (`PTL-0003`) | Simulator Verified | Switch SVI, gateway, and secure management |

---

## Tier B: Switching and Routing

| Syllabus Outcome | Target Category | Lab ID / Location | Status | Notes |
|---|---|---|---|---|
| VLAN creation & access ports | `switching` | `labs/switching/vlan-segmentation-and-access-ports` (`PTL-0009`) | Simulator Verified | Local broadcast domains, access switchports |
| 802.1Q trunk, native VLAN & allowed VLANs | `network-security` | `labs/network-security/dtp-and-native-vlan-security` (`PTL-0018`), `PTL-0007` | Simulator Verified | DTP nonegotiate, Native VLAN 999, allowed list pruning |
| VLAN Trunk Allowed-List Troubleshooting | `switching` | `labs/switching/vlan-trunk-allowed-list-troubleshooting` (`PTL-0044`) | Simulator Verified | Diagnosis of trunk allowed-list omissions, Native VLAN mismatch remediation, and multi-VLAN trunk transport |
| Rapid STP (RSTP), PortFast & BPDU Guard | `switching` | `labs/switching/rapid-stp-portfast-bpduguard` (`PTL-0017`), `PTL-0007` | Simulator Verified | Rapid PVST+, root bridge election, edge port acceleration, BPDU Guard |
| Spanning Tree Root & Blocked-Port Investigation | `switching` | `labs/switching/spanning-tree-root-and-blocked-port-investigation` (`PTL-0045`) | Simulator Verified | Diagnosis of root bridge inversion, deterministic priority allocation, and core trunk unblocking |
| Multilayer Switching, SVIs & Routed Ports | `routing` | `labs/routing/layer-3-switch-svis-and-routed-ports` (`PTL-0019`) | Simulator Verified | Hardware CEF inter-VLAN routing, SVIs, routed ports (no switchport), default gateway |
| Router-on-a-stick inter-VLAN routing | `routing` | `labs/routing/inter-vlan-routing-router-on-a-stick` (`PTL-0010`) | Simulator Verified | Subinterface dot1q encapsulation |
| EtherChannel LACP & troubleshooting | `switching` | `labs/switching/etherchannel-lacp` (`PTL-0006`) | Simulator Verified | IEEE 802.3ad link bundling and flag verification |
| EtherChannel Member Mismatch Diagnosis | `switching` | `labs/switching/lacp-etherchannel-member-mismatch-diagnosis` (`PTL-0046`) | Simulator Verified | Troubleshooting LACP member parameter mismatches, port suspension, and degraded bundles |
| Campus Distribution and Access VLAN Design | `switching` | `labs/switching/campus-distribution-and-access-vlan-design` (`PTL-0049`) | Simulator Verified | Multilayer campus distribution switching, 802.1Q trunks, SVIs, and inter-VLAN routing |
| Static & default routes (IPv4 & IPv6) | `routing` | `labs/routing/dual-stack-static-routing` (`PTL-0001`) | Simulator Verified | Symmetrical dual-stack routing |
| Multi-Site Routing with Branch Networks | `routing` | `labs/routing/multi-site-routing-with-branch-networks` (`PTL-0048`) | Simulator Verified | Hub-and-spoke static routing, spoke default routes, and explicit return path design |
| Single-area OSPFv2 dynamic routing | `routing` | `labs/routing/single-area-ospfv2` (`PTL-0011`) | Simulator Verified | Wildcard masks, router-id, passive interfaces |
| Single-area OSPFv3 dynamic routing for IPv6 | `routing` | `labs/routing/single-area-ospfv3-for-ipv6` (`PTL-0034`) | Simulator Verified | OSPFv3 Area 0, 32-bit Router IDs, Point-to-Point WAN, passive interfaces |
| Dual-Stack IPv4 and IPv6 Branch Network | `routing` | `labs/routing/dual-stack-ipv4-and-ipv6-branch-network` (`PTL-0054`) | Simulator Verified | Dual-stack branch network architecture, simultaneous IPv4/IPv6 static routing, and path fault isolation |
| Integrated Branch Network Troubleshooting Challenge | `routing` | `labs/routing/integrated-branch-network-troubleshooting-challenge` (`PTL-0055`) | Simulator Verified | Multi-domain fault isolation across 802.1Q trunk pruning, DHCP relay, static return routes, and security ACLs |
| DHCP server & relay agent | `network-services` | `labs/network-services/dhcp-server-and-relay` (`PTL-0012`) | Simulator Verified | Cisco IOS DHCP pools, exclusions, helper-address |
| Stateful DHCPv6 address assignment | `network-services` | `labs/network-services/stateful-dhcpv6-address-assignment` (`PTL-0033`) | Simulator Verified | Stateful DHCPv6 server pools, RA managed-config flags, client DUID bindings, routed IPv6 |
| IPv4 Dynamic PAT (NAT Overload) | `network-services` | `labs/network-services/ipv4-dynamic-pat-at-the-edge` (`PTL-0020`) | Simulator Verified | Port Address Translation, standard ACL matching, inside/outside boundaries, concurrent translations |
| IPv4 Static NAT & Server Publishing | `network-services` | `labs/network-services/static-nat-and-inside-server-publishing` (`PTL-0021`) | Simulator Verified | One-to-one inside static NAT, public IP publishing, translation table analysis, host isolation |
| DNS Records & HTTP Web Services | `network-services` | `labs/network-services/dns-records-and-http-web-services` (`PTL-0022`) | Simulator Verified | Authoritative DNS server, A & CNAME records, HTTP portal hosting, client resolver verification |
| NTP & Syslog Network Monitoring | `network-services` | `labs/network-services/ntp-and-syslog-network-monitoring` (`PTL-0023`) | Simulator Verified | Network Time Protocol clock synchronization, millisecond logging timestamps, centralized remote Syslog forwarding |
| TFTP Configuration Backup & Restore | `network-services` | `labs/network-services/tftp-configuration-backup-and-restore` (`PTL-0025`) | Simulator Verified | Centralized TFTP archiving over UDP 69, disaster recovery configuration merge, and timeout/error handling |
| DNS Resolution Failure Troubleshooting | `network-services` | `labs/network-services/dns-resolution-failure-troubleshooting` (`PTL-0037`) | Simulator Verified | Client resolver configuration faults, disabled DNS services, missing A & CNAME records, nslookup diagnosis |
| NAT & PAT Troubleshooting Challenge | `network-services` | `labs/network-services/nat-and-pat-troubleshooting-challenge` (`PTL-0043`) | Simulator Verified | Diagnosis of NAT inside/outside interface roles, translation ACL subnet mismatches, and PAT verification |
| DHCP Helper-Address Multi-Subnet Troubleshooting | `network-services` | `labs/network-services/dhcp-relay-troubleshooting-across-vlans` (`PTL-0052`) | Simulator Verified | Diagnosis of multi-subnet DHCP helper-address misdirection and central server scope mismatches |
| WPA2 Wireless LAN Fundamentals | `wireless-wan` | `labs/wireless-wan/wpa2-wireless-lan-fundamentals` (`PTL-0035`) | Simulator Verified | Autonomous AP, WPA2-PSK AES encryption, Cisco IOS DHCP pool, authorized vs unauthorized client isolation |
| Wireless VLAN Separation & Guest Access | `wireless-wan` | `labs/wireless-wan/wireless-vlan-separation-and-guest-access` (`PTL-0036`) | Simulator Verified | Catalyst 3560 SVIs, native DHCP pools, guest wireless cell isolation, and Extended ACL traffic filtering |

---

## Tier C: Security & Capstone Projects

| Syllabus Outcome | Target Category | Lab ID / Location | Status | Notes |
|---|---|---|---|---|
| Secure switch management via SSH | `network-security` | `labs/network-security/secure-switch-ssh` (`PTL-0003`) | Simulator Verified | SSHv2, RSA crypto keys, Telnet lockout |
| Port security sticky & violation modes | `network-security` | `labs/network-security/port-security` (`PTL-0004`) | Simulator Verified | Dynamic sticky MACs, err-disable recovery |
| Standard & extended ACLs | `network-security` | `labs/network-security/standard-and-extended-acls` (`PTL-0013`) | Simulator Verified | Packet filtering, placement rules, traffic matrix |
| Comprehensive switch hardening | `network-security` | `labs/network-security/switch-hardening` (`PTL-0007`) | Simulator Verified | Unused ports blackholing, DTP disabling |
| DHCP Snooping & Rogue DHCP Mitigation | `network-security` | `labs/network-security/dhcp-snooping-and-rogue-dhcp-detection` (`PTL-0038`) | Simulator Verified | Layer 2 DHCP snooping, Option 82 handling, trusted uplinks, rate limiting, and binding table verification |
| Dynamic ARP Inspection & Spoofing Defense | `network-security` | `labs/network-security/dynamic-arp-inspection-and-spoofing-defense` (`PTL-0039`) | Simulator Verified | DAI configuration, trusted interfaces, rate limiting, multi-attribute validation checks (src-mac, dst-mac, ip), and legitimate host resolution |
| Port Security Violation Troubleshooting | `network-security` | `labs/network-security/port-security-violation-troubleshooting` (`PTL-0040`) | Simulator Verified | Port security diagnostics, sticky MAC conflict resolution, err-disabled recovery, and violation modes |
| IPv4 ACL Troubleshooting with Traffic Matrix | `network-security` | `labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix` (`PTL-0041`) | Simulator Verified | ACL troubleshooting, shadowed rule remediation, directional placement, and wildcard mask corrections |
| Named Extended IPv4 ACL for Server Access | `network-security` | `labs/network-security/named-extended-ipv4-acl-for-server-access` (`PTL-0042`) | Simulator Verified | Named extended ACLs, DMZ server access control, DNS/HTTP filtering, least privilege |
| Guest Network Segmentation with ACLs | `network-security` | `labs/network-security/guest-network-segmentation-with-acls` (`PTL-0050`) | Simulator Verified | Inbound edge ACL placement, public DNS/web least privilege permitting, and corporate subnet isolation |
| DMZ Services with Edge ACL Policy | `network-security` | `labs/network-security/dmz-services-with-edge-acl-policy` (`PTL-0051`) | Simulator Verified | Three-legged perimeter DMZ firewall design, outside inbound ACL filtering, and strict DMZ-to-Internal isolation |
| Secure Management Network Design | `network-security` | `labs/network-security/secure-management-network-design` (`PTL-0053`) | Simulator Verified | Dedicated management VLAN segmentation, cryptographic SSHv2 access, VTY access-class filtering, and data-plane isolation |
| Capstone multi-VLAN small office | `projects` | `projects/small-office-network/` | Simulator Verified | Integrated multi-VLAN, ROAS, DHCP, Port Security & ACLs |

## Extended practice and help desk tickets

| Activity | Focus | What to investigate |
|---|---|---|
| [PTL-0056](../labs/troubleshooting/icmp-ping-traceroute-ttl-investigation/README.md) | ICMP, Extended Ping, Traceroute and TTL Fault Investigation | Locate the last useful reply |
| [PTL-0057](../labs/troubleshooting/physical-interface-duplex-link-diagnostics/README.md) | Physical Interface, Duplex and Link Diagnostics | Separate two independent faults |
| [PTL-0058](../labs/network-fundamentals/lldp-neighbor-discovery-versus-cdp/README.md) | LLDP Neighbor Discovery versus CDP | Build a two-sided neighbor map |
| [PTL-0059](../labs/network-services/dhcp-scope-exhaustion-and-lease-recovery/README.md) | DHCP Scope Exhaustion and Lease Recovery | Count the available leases |
| [PTL-0060](../labs/network-services/email-dns-mx-smtp-pop3-services/README.md) | Email Services with DNS Address Records and SMTP/POP3 | Test the mail transaction in stages |
| [PTL-0061](../labs/routing/multi-area-ospfv2-route-propagation-and-abr/README.md) | Multi-Area OSPFv2 Route Propagation and ABR | Map the area boundary |
| [PTL-0062](../labs/network-security/ipv6-acl-policy-and-diagnostic-matrix/README.md) | IPv6 ACL Policy and Diagnostic Matrix | Write an IPv6 policy matrix |
| [PTL-0063](../labs/network-security/network-device-aaa-with-radius-server/README.md) | Network Device AAA Authentication with RADIUS | Distinguish rejection from unavailability |
| [PTL-0064](../labs/network-services/snmp-monitoring-and-event-observation/README.md) | SNMP Monitoring and Event Observation | Separate polling from notifications |
| [PTL-0065](../labs/switching/ip-phone-and-voice-vlan-deployment/README.md) | IP Phone and Voice VLAN Deployment | Follow the phone through startup |
| [PTL-0066](../labs/wireless-wan/wireless-lan-controller-and-managed-ap/README.md) | Wireless LAN Controller and Managed AP | Separate controller access from AP discovery |
| [PTL-0067](../labs/wireless-wan/isolated-smart-office-iot-networking/README.md) | Isolated Smart Office IoT Networking | Separate local membership from routed isolation |
| [PTL-0068](../labs/routing/ospfv2-cost-tuning-and-default-route-propagation/README.md) | OSPFv2 Cost Tuning and Default Route Propagation | Predict the next hop twice |
| [PTL-0069](../labs/routing/ospfv2-multi-area-summarization-and-authentication/README.md) | OSPFv2 Multi-Area Summarization and Authentication | Prove adjacency before aggregation |
| [PTL-0070](../labs/routing/eigrp-for-ipv4-configuration-and-summarization/README.md) | EIGRP for IPv4 Configuration and Summarization | Trace the summary toward the branch |
| [PTL-0071](../labs/routing/eigrp-for-ipv6-dynamic-routing/README.md) | EIGRP for IPv6 Dynamic Routing | Read an IPv6 neighbor table |
| [PTL-0072](../labs/troubleshooting/eigrp-neighbor-and-metric-troubleshooting/README.md) | EIGRP Neighbor and Metric Troubleshooting | Build a fault ledger |
| [PTL-0073](../labs/routing/route-redistribution-static-ospf-eigrp/README.md) | Route Redistribution Between Static, OSPF, and EIGRP | Follow a prefix across protocol boundaries |
| [PTL-0074](../labs/wireless-wan/gre-point-to-point-tunnel-over-wan/README.md) | GRE Point-to-Point Tunnel Over WAN | Trace the outer and inner packets |
| [PTL-0075](../labs/routing/ospfv2-dynamic-routing-over-gre-tunnel/README.md) | OSPFv2 Dynamic Routing Over GRE Tunnel | Find the missing layer |
| [PTL-0076](../labs/network-security/site-to-site-ipsec-vpn-with-ikev1/README.md) | Site-to-Site IPsec VPN with IKEv1 | Separate transport from tunnel protection |
| [PTL-0077](../labs/routing/single-homed-ebgp-peering-and-prefix-advertisement/README.md) | Single-Homed eBGP Peering and Prefix Advertisement | Read the peer state before the prefixes |
| [PTL-0078](../labs/switching/layer-3-routed-etherchannel-multilayer-switch/README.md) | Layer 3 Routed EtherChannel on Multilayer Switches | Distinguish the bundle from its members |
| [PTL-0079](../labs/switching/pvst-per-vlan-root-bridge-load-balancing/README.md) | PVST+ Per-VLAN Root Bridge Load Balancing | Draw separate trees |
| [PTL-0080](../labs/switching/vtp-modes-and-revision-number-recovery/README.md) | VTP Modes and Revision Number Recovery | Inspect before joining a domain |
| [PTL-0081](../labs/network-security/stp-root-guard-and-loop-guard-defense/README.md) | STP Root Guard and Loop Guard Defense | Locate the trust boundary |
| [PTL-0082](../labs/routing/hsrp-multi-group-load-balancing-and-tracking/README.md) | HSRP Multi-Group Load Balancing and Tracking | Compute the election margin |
| [PTL-0083](../labs/network-services/dynamic-nat-address-pool-versus-pat/README.md) | Dynamic NAT Pool Versus Overload (PAT) | Measure how many flows fit |
| [PTL-0084](../labs/network-services/static-pat-port-forwarding-internal-services/README.md) | Static PAT (Port Forwarding) for Internal Services | Trace two requests to one IP |
| [PTL-0085](../labs/network-services/syslog-severity-ntp-auth-and-ftp-backup/README.md) | Syslog Severity, Authenticated NTP, and FTP Backup | Correlate three independent services |
| [PTL-0086](../labs/network-security/cisco-asa-perimeter-firewall-and-dmz/README.md) | Cisco ASA 5505 Perimeter Firewall and 3-Zone DMZ | Separate outbound and inbound policy |
| [PTL-0087](../labs/network-security/zone-based-policy-firewall-fundamentals/README.md) | Zone-Based Policy Firewall (ZBF) Fundamentals | Distinguish replies from new sessions |
| [PTL-0088](../labs/wireless-wan/multi-ap-wifi-channel-planning-and-roaming/README.md) | Multi-AP Wi-Fi Channel Planning and Roaming | Separate association from airtime |
| [PTL-0089](../labs/wireless-wan/wpa2-enterprise-8021x-with-radius/README.md) | WPA2-Enterprise (802.1X) with RADIUS Server | Identify the authentication participants |
| [PTL-0090](../labs/wireless-wan/soho-wireless-router-nat-and-port-forwarding/README.md) | SOHO Wireless Router NAT and Port Forwarding | Evaluate each side of the home router |
| [PTL-0091](../labs/network-services/stateless-dhcpv6-slaac-and-dhcpv6-relay/README.md) | Stateless DHCPv6, SLAAC, and DHCPv6 Relay | Identify the source of each setting |
| [PTL-0092](../labs/routing/dual-stack-multi-area-ospfv2-and-ospfv3-core/README.md) | Dual-Stack Multi-Area OSPFv2 and OSPFv3 Core | Keep two parallel route maps |
| [PTL-0093](../labs/troubleshooting/ipv6-ndp-link-local-and-ra-troubleshooting/README.md) | IPv6 NDP, Link-Local, and RA Troubleshooting | Track three IPv6 decisions |
| [PTL-0094](../labs/troubleshooting/ticket-101-workstation-intranet-outage/README.md) | Troubleshooting Ticket 101: Workstation Intranet Outage | Locate the first failed boundary |
| [PTL-0095](../labs/troubleshooting/ticket-102-floor-switch-stp-trunk-degradation/README.md) | Troubleshooting Ticket 102: Floor Switch STP and Trunk Degradation | Follow each floor VLAN |
| [PTL-0096](../labs/troubleshooting/ticket-103-branch-nat-and-dns-outage/README.md) | Troubleshooting Ticket 103: Branch NAT and DNS Outage | Test numeric and named access |
| [PTL-0097](../labs/troubleshooting/ticket-104-multi-vlan-dhcp-and-svi-outage/README.md) | Troubleshooting Ticket 104: Multi-VLAN DHCP and SVI Outage | Compare the two client segments |
| [PTL-0098](../labs/troubleshooting/ticket-105-multi-site-ospf-convergence-failure/README.md) | Troubleshooting Ticket 105: Multi-Site OSPF Convergence Failure | Separate missing neighbors from missing LANs |
| [PTL-0099](../labs/troubleshooting/ticket-106-security-policy-lockdown-outage/README.md) | Troubleshooting Ticket 106: Security Policy Lockdown Outage | Restore only approved access |
| [PTL-0100](../labs/troubleshooting/ticket-107-dual-stack-ipv6-migration-failure/README.md) | Troubleshooting Ticket 107: Dual-Stack IPv6 Migration Failure | Use IPv4 as a control |
| [PTL-0101](../labs/troubleshooting/ticket-108-enterprise-noc-multi-domain-outage/README.md) | Troubleshooting Ticket 108: Enterprise NOC Multi-Domain Outage | Isolate the partner outage |

## Capstone practice

- [Business HQ-to-Branch Routed WAN & NAT](../projects/business-hq-branch-network/README.md)
- [Enterprise Campus & WAN Core Network](../projects/enterprise-campus-wan-capstone/README.md)
- [Secure Healthcare Clinic VLAN, Wi-Fi & PAT Network](../projects/healthcare-clinic-secure-network/README.md)
- [Hospitality Multi-Floor Wi-Fi, LACP & Multilayer SVI Network](../projects/hospitality-hotel-wifi-vlan-network/README.md)
- [IPv6 Dual-Stack Enterprise Migration (HSRP & OSPFv2/v3)](../projects/ipv6-dual-stack-enterprise-migration/README.md)
- [Multi-Branch Retail WAN over GRE, EIGRP & Syslog/NTP](../projects/multi-branch-retail-gre-eigrp/README.md)
- [USTP IT222 Networking 1 Small Enterprise Network](../projects/networking-1-small-network/README.md)
- [School Computer Lab Multi-VLAN Network](../projects/school-computer-lab-network/README.md)
- [Secure Home & Small Office Network](../projects/secure-home-small-office-network/README.md)
- [Small Office Multi-VLAN Network Design](../projects/small-office-network/README.md)
