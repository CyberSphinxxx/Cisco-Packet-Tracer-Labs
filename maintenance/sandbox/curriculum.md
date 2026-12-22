# Lab-by-lab rollout

[Overview](README.md) · [Engineering](engineering.md) · [Product coverage](coverage.md)

**Planning snapshot, 19 December 2026.** These are proposed tests. No entry represents a working sandbox or a new Packet Tracer test. Use the row as a starting point for one discriminating test. Each lesson also needs a complete review of its tasks, objectives and positive and negative checks.

## What the repository gives us

| Source inspected | Labs | Capstones |
| --- | ---: | ---: |
| Folders with guides | 101 | 10 |
| Verification guides | 101 | 10 |
| Pairs of starter and completed Packet Tracer downloads | 101 | 10 |
| Text files under `configs/` | 261 | 35 |

The 101 lab metadata files list **441 learning objectives** across 14 beginner, 62 intermediate and 25 advanced labs. PTL-0001 through PTL-0055 specify `8.2+`. PTL-0056 through PTL-0101 specify `9.0.1`. These are catalog requirements and do not certify identical behavior on all builds. Projects have their own guides and use slugs. No lab IDs have been assigned to them.

**Migration finding.** Reading the first non-space characters of each configuration line without regard to case, 72 lab folders contain a line starting with `Current configuration` and six contain a line starting with `%`. These sets may overlap. Configuration files can contain display output, prompts, defaults and diagnostic messages. They also omit physical wiring, many host panels and intentional faults. Review them as references. Never replay a whole file as a command script or turn a completed configuration into a student's starter.

## How to use this list

- Each stage is the earliest suggested review point. Test prerequisites may move a lab later. The sequence inside a stage groups related work and does not change the site's learning paths.
- Follow the ID to the canonical lesson. Read its sibling `metadata.json`, `verification.md` and `configs/`. For projects use the guide and verification matrix. Record disagreements and resolve the starter, expected behavior and supported device before authoring.
- Give each objective a stable internal check ID, source reference and assessment type. Use observed state, an action, a traffic test or a reflection prompt. A knowledge question needs evidence of understanding. A working network alone cannot answer it.
- First reproduce the starting behavior. Then prove a valid solution, an alternative solution where appropriate and at least one likely mistake. Include interactions outside the guide. Test save, reopen, reset and accessibility. Publish only after the [release checks](engineering.md#release-checks) pass.
- Counts come from repository metadata and immediate `configs/*.txt` files. We checked for the presence of binary pairs without parsing them. Recount when the catalog changes. This document is a planning record and must never drive live availability flags.

## Proposed sequence

| Stage | New labs | Cumulative labs | New objectives | New capstones |
| --- | ---: | ---: | ---: | ---: |
| 1. First classroom pilot | 4 | 4 | 21 | 0 |
| 2. Connected networks | 17 | 21 | 82 | 0 |
| 3. Services and policy | 30 | 51 | 130 | 0 |
| 4. Networks that adapt | 39 | 90 | 169 | 7 |
| 5. Specialist labs | 11 | 101 | 39 | 3 |
| **Total** | **101** | **101** | **441** | **10** |

## 1. First classroom pilot

| Lab | Focus | Objectives | One proposed acceptance test |
| --- | --- | ---: | --- |
| [PTL-0009](../../labs/switching/vlan-segmentation-and-access-ports/README.md) | VLANs and access ports | 6 | Compare the broadcast recipients before and after moving Fa0/11. Check both correct PC pairs and all range members. |
| [PTL-0008](../../labs/network-fundamentals/ios-navigation-and-initial-config/README.md) | Console and startup settings | 5 | Enter through the console, use help and abbreviated commands, save, change the hostname again and reload. Only the saved name should return. |
| [PTL-0016](../../labs/network-fundamentals/mac-learning-and-arp/README.md) | MAC learning and ARP | 5 | Keep the host ARP entry but clear the switch table. Contrast the next unknown unicast with subsequent learned forwarding, then age it out. |
| [PTL-0014](../../labs/network-fundamentals/default-gateway-troubleshooting/README.md) | Default gateway repair | 5 | Compare an absent gateway, a wrong address and a down gateway link. Preserve local ping during each remote failure. |

## 2. Connected networks

| Lab | Focus | Objectives | One proposed acceptance test |
| --- | --- | ---: | --- |
| [PTL-0057](../../labs/troubleshooting/physical-interface-duplex-link-diagnostics/README.md) | Speed, duplex and link state | 3 | Distinguish a working degraded link from a disabled uplink. Restore both and inspect negotiated state. |
| [PTL-0024](../../labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit/README.md) | CDP discovery | 6 | Derive actual remote ports from received announcements. Disable one interface and let only its entry expire. |
| [PTL-0058](../../labs/network-fundamentals/lldp-neighbor-discovery-versus-cdp/README.md) | LLDP versus CDP | 3 | Change discovery protocols and compare ID, capability and port information after the old entries expire. |
| [PTL-0010](../../labs/routing/inter-vlan-routing-router-on-a-stick/README.md) | VLAN router subinterfaces | 5 | Break one VLAN tag on a trunk. Preserve same-VLAN traffic while inter-VLAN delivery fails. |
| [PTL-0019](../../labs/routing/layer-3-switch-svis-and-routed-ports/README.md) | Multilayer switching | 7 | Move an uplink from switching to routing, change an active VLAN port and verify the SVI and route consequences. |
| [PTL-0015](../../labs/ip-addressing/ipv4-subnetting-and-vlsm/README.md) | Variable subnet sizes | 5 | Check that allocations fit, do not overlap and work bidirectionally across the transit link. |
| [PTL-0047](../../labs/ip-addressing/vlsm-address-plan-fault-investigation/README.md) | Addressing faults | 5 | Reject a broadcast address, repair a transit mask and verify the default gateway separately. |
| [PTL-0048](../../labs/routing/multi-site-routing-with-branch-networks/README.md) | Branch static routing | 5 | Remove a hub return route and trace the asymmetric failure. Restore it without changing the spokes. |
| [PTL-0028](../../labs/routing/floating-static-routes-and-administrative-distance/README.md) | Floating static routes | 7 | Withdraw the primary link, observe the higher-distance backup become active, then restore the primary. |
| [PTL-0056](../../labs/troubleshooting/icmp-ping-traceroute-ttl-investigation/README.md) | Extended ping and traceroute | 4 | Change the probe source and follow TTL expiration. Separate a missing reply path from a broken outgoing link. |
| [PTL-0026](../../labs/ip-addressing/ipv6-slaac-and-neighbor-discovery/README.md) | SLAAC and neighbor discovery | 6 | Observe a router advertisement, address formation, duplicate address checks and neighbor resolution on the right link. |
| [PTL-0002](../../labs/ip-addressing/router-interface-configuration/README.md) | Dual-stack router interfaces | 4 | Bring each configured interface up and down. Check addresses and reachability independently for both families. |
| [PTL-0005](../../labs/ip-addressing/verify-connected-networks/README.md) | Connected and local routes | 4 | Predict and check which local and connected routes disappear on link loss in both families. |
| [PTL-0001](../../labs/routing/dual-stack-static-routing/README.md) | Dual-stack static routes | 4 | Remove only the IPv6 return route. IPv4 still works. Restore the route and retest both directions. |
| [PTL-0027](../../labs/routing/ipv6-static-and-default-routing-troubleshooting/README.md) | IPv6 static faults | 6 | Repair an incorrect next hop and missing default independently. Verify the selected outbound interface. |
| [PTL-0054](../../labs/routing/dual-stack-ipv4-and-ipv6-branch-network/README.md) | Dual-stack branch routing | 5 | Verify both branches in both directions and detect a faulty route affecting only one family. |
| [PTL-0093](../../labs/troubleshooting/ipv6-ndp-link-local-and-ra-troubleshooting/README.md) | IPv6 forwarding faults | 3 | Distinguish a suppressed advertisement, disabled forwarding and an incorrectly scoped link-local next hop. |

## 3. Services and policy

| Lab | Focus | Objectives | One proposed acceptance test |
| --- | --- | ---: | --- |
| [PTL-0012](../../labs/network-services/dhcp-server-and-relay/README.md) | DHCPv4 server and relay | 5 | Deliver separate pools through the relay, honor exclusions and prove that removing the helper affects remote clients. |
| [PTL-0059](../../labs/network-services/dhcp-scope-exhaustion-and-lease-recovery/README.md) | DHCP exhaustion | 3 | Use the last lease, fail a new request, restore capacity and renew without assigning a duplicate. |
| [PTL-0052](../../labs/network-services/dhcp-relay-troubleshooting-across-vlans/README.md) | DHCP relay faults | 5 | Follow a client broadcast and the relay reply across each subnet, including the return path. |
| [PTL-0097](../../labs/troubleshooting/ticket-104-multi-vlan-dhcp-and-svi-outage/README.md) | Departmental lease outage | 3 | Check two departments after every repair. A lease on one side cannot satisfy the other. |
| [PTL-0033](../../labs/network-services/stateful-dhcpv6-address-assignment/README.md) | Stateful DHCPv6 | 6 | Change advertisement flags and verify the lease, DNS information and router source independently. |
| [PTL-0091](../../labs/network-services/stateless-dhcpv6-slaac-and-dhcpv6-relay/README.md) | Stateless DHCPv6 relay | 3 | Derive the address from SLAAC and obtain other configuration through the relay. Remove the relay and compare. |
| [PTL-0022](../../labs/network-services/dns-records-and-http-web-services/README.md) | DNS and web services | 6 | Resolve an alias to an address and open a page. Disable name service and compare direct IP access. |
| [PTL-0037](../../labs/network-services/dns-resolution-failure-troubleshooting/README.md) | Name resolution repair | 6 | Distinguish a wrong client resolver, missing record and stopped service using fresh queries. |
| [PTL-0060](../../labs/network-services/email-dns-mx-smtp-pop3-services/README.md) | Mail delivery | 3 | Send mail through the correct domain and retrieve it from the intended mailbox. Fail a bad account without losing mail. |
| [PTL-0023](../../labs/network-services/ntp-and-syslog-network-monitoring/README.md) | Clock and logs | 6 | Synchronize time, trigger a link event and check that the remote log has the correct device and time. |
| [PTL-0025](../../labs/network-services/tftp-configuration-backup-and-restore/README.md) | TFTP recovery | 6 | Back up, change a setting, restore and reload. A failed transfer must leave existing files intact. |
| [PTL-0003](../../labs/network-security/secure-switch-ssh/README.md) | Remote switch management | 4 | Confirm the allowed management session, reject invalid credentials and verify Telnet is disabled. |
| [PTL-0013](../../labs/network-security/standard-and-extended-acls/README.md) | IPv4 access lists | 5 | Exercise rule order, placement and implicit deny with different protocols and sources. |
| [PTL-0041](../../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md) | ACL troubleshooting | 5 | Run each allowed and denied flow before and after repair. An allow-all rule must fail. |
| [PTL-0042](../../labs/network-security/named-extended-ipv4-acl-for-server-access/README.md) | Named service ACL | 5 | Permit the intended service and keep a second port on the same server blocked. |
| [PTL-0050](../../labs/network-security/guest-network-segmentation-with-acls/README.md) | Guest isolation | 5 | Test intended guest services and protected internal addresses from both guest and staff sources. |
| [PTL-0051](../../labs/network-security/dmz-services-with-edge-acl-policy/README.md) | DMZ policy | 5 | Test outside-to-server, outside-to-inside and inside-to-server paths including responses. |
| [PTL-0053](../../labs/network-security/secure-management-network-design/README.md) | Management access policy | 5 | Allow administration from the approved management subnet. Reject the same login from an ordinary user VLAN. |
| [PTL-0062](../../labs/network-security/ipv6-acl-policy-and-diagnostic-matrix/README.md) | IPv6 ACLs | 3 | Block the specified application while preserving the neighbor discovery needed for allowed IPv6 traffic. |
| [PTL-0063](../../labs/network-security/network-device-aaa-with-radius-server/README.md) | Central login service | 3 | Distinguish an unavailable authentication server from an explicit rejection before allowing local fallback. |
| [PTL-0064](../../labs/network-services/snmp-monitoring-and-event-observation/README.md) | SNMP management | 3 | Read the correct device fields, distinguish read-only from read-write access and inspect the configured notification target. |
| [PTL-0085](../../labs/network-services/syslog-severity-ntp-auth-and-ftp-backup/README.md) | Time, severity and backup | 3 | Mismatched time credentials fail. Filter log levels and verify authenticated transfer into the virtual file store. |
| [PTL-0020](../../labs/network-services/ipv4-dynamic-pat-at-the-edge/README.md) | Address overload | 5 | Originate simultaneous flows, inspect distinct translations and map replies back to the right hosts. |
| [PTL-0021](../../labs/network-services/static-nat-and-inside-server-publishing/README.md) | Static translation | 5 | Reach the published server by its public address and check the translated return source. |
| [PTL-0043](../../labs/network-services/nat-and-pat-troubleshooting-challenge/README.md) | PAT repair | 5 | Diagnose a missing translation separately from a routing failure. Verify a fresh flow after correction. |
| [PTL-0083](../../labs/network-services/dynamic-nat-address-pool-versus-pat/README.md) | Pool versus overload | 3 | Use two hosts and one pool address. Compare exhaustion with separate port mappings under overload. |
| [PTL-0084](../../labs/network-services/static-pat-port-forwarding-internal-services/README.md) | Port forwarding | 3 | Reach two different internal sites through the same outside address and different ports. Reject an unmapped port. |
| [PTL-0055](../../labs/routing/integrated-branch-network-troubleshooting-challenge/README.md) | Integrated branch repair | 5 | Remove trunk, helper, return-route and policy faults one at a time. Retest all services after each change. |
| [PTL-0096](../../labs/troubleshooting/ticket-103-branch-nat-and-dns-outage/README.md) | Branch portal ticket | 3 | Prove resolver reachability before name lookup, then inspect translations and the return route. |
| [PTL-0099](../../labs/troubleshooting/ticket-106-security-policy-lockdown-outage/README.md) | Management lockdown ticket | 3 | Restore the authorized service and SSH paths while retesting every restriction that should remain. |

## 4. Networks that adapt

| Lab | Focus | Objectives | One proposed acceptance test |
| --- | --- | ---: | --- |
| [PTL-0004](../../labs/network-security/port-security/README.md) | Port security | 5 | Learn an allowed MAC, move a different host to that port and verify violation state, counters and recovery. |
| [PTL-0040](../../labs/network-security/port-security-violation-troubleshooting/README.md) | Sticky MAC repair | 5 | Distinguish a stale learned address from an administratively disabled port. Recover without removing protection. |
| [PTL-0017](../../labs/switching/rapid-stp-portfast-bpduguard/README.md) | Rapid spanning tree | 7 | Change the root and test a guarded edge port. Verify reconvergence without duplicate data delivery. |
| [PTL-0045](../../labs/switching/spanning-tree-root-and-blocked-port-investigation/README.md) | Blocked-port investigation | 6 | Change a path cost and check actual port roles and forwarding on the resulting tree. |
| [PTL-0079](../../labs/switching/pvst-per-vlan-root-bridge-load-balancing/README.md) | Per-VLAN root selection | 3 | Elect different roots for two VLANs and prove their data paths differ on the same links. |
| [PTL-0081](../../labs/network-security/stp-root-guard-and-loop-guard-defense/README.md) | Tree safeguards | 3 | Exercise root, loop and edge protection separately. Check the distinct states and recovery triggers. |
| [PTL-0018](../../labs/network-security/dtp-and-native-vlan-security/README.md) | Trunk negotiation | 6 | Vary each peer's negotiation mode, disable negotiation and verify untagged traffic on the native VLAN. |
| [PTL-0007](../../labs/network-security/switch-hardening/README.md) | Switch hardening | 4 | Test unused ports, an edge port and the intended trunk. Authorized traffic must survive the hardening. |
| [PTL-0080](../../labs/switching/vtp-modes-and-revision-number-recovery/README.md) | VLAN distribution | 3 | Compare server, transparent and client behavior. Check domain and revision effects across a transparent hop. |
| [PTL-0006](../../labs/switching/etherchannel-lacp/README.md) | LACP bundles | 4 | Negotiate one logical link, remove a member and maintain traffic over the surviving member. |
| [PTL-0046](../../labs/switching/lacp-etherchannel-member-mismatch-diagnosis/README.md) | Bundle mismatch | 5 | Give one member incompatible trunk settings. Show why it cannot join and verify a consistent repair. |
| [PTL-0038](../../labs/network-security/dhcp-snooping-and-rogue-dhcp-detection/README.md) | DHCP snooping | 7 | Accept offers from the trusted path only, verify relay information handling and inspect the resulting bindings. |
| [PTL-0039](../../labs/network-security/dynamic-arp-inspection-and-spoofing-defense/README.md) | ARP inspection | 7 | Compare a valid binding and a conflicting simulated claim, then inspect trust boundaries and counters. |
| [PTL-0044](../../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md) | Trunk repair | 5 | Repair an allowed-list omission without removing working VLANs. Separately expose a native VLAN mismatch. |
| [PTL-0049](../../labs/switching/campus-distribution-and-access-vlan-design/README.md) | Campus access and distribution | 5 | Prune one access VLAN, then distinguish the resulting outage from disabled routing at the distribution switch. |
| [PTL-0095](../../labs/troubleshooting/ticket-102-floor-switch-stp-trunk-degradation/README.md) | Floor uplink ticket | 3 | Test the affected VLAN across trunks and verify the root and alternate port after the link change. |
| [PTL-0032](../../labs/routing/hsrp-first-hop-gateway-failover/README.md) | Gateway redundancy | 7 | Fail the active gateway, measure takeover in simulated time and verify preemption on restoration. |
| [PTL-0082](../../labs/routing/hsrp-multi-group-load-balancing-and-tracking/README.md) | Gateway groups and tracking | 3 | Move only the affected group's forwarding role when the tracked upstream path fails. |
| [PTL-0011](../../labs/routing/single-area-ospfv2/README.md) | Single-area OSPF | 6 | Form adjacencies and learn a remote LAN. Withdraw the LAN and watch the route change. |
| [PTL-0029](../../labs/routing/ospfv2-dr-bdr-elections/README.md) | OSPF elections | 7 | Vary startup order and priority, include an ineligible router and check behavior after the elected router fails. |
| [PTL-0030](../../labs/routing/ospfv2-passive-interfaces-and-neighbor-control/README.md) | Passive OSPF interfaces | 7 | Retain the advertised LAN while suppressing hellos on it. Verify transit adjacency remains. |
| [PTL-0031](../../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md) | Neighbor faults | 6 | Separate timer mismatch, wrong area and missing advertisement by checking neighbor and route state. |
| [PTL-0068](../../labs/routing/ospfv2-cost-tuning-and-default-route-propagation/README.md) | OSPF path costs | 3 | Change path cost, inspect next hop and verify default origination conditions separately. |
| [PTL-0061](../../labs/routing/multi-area-ospfv2-route-propagation-and-abr/README.md) | Multiple OSPF areas | 3 | Remove an area boundary connection and check the effect on inter-area reachability. |
| [PTL-0069](../../labs/routing/ospfv2-multi-area-summarization-and-authentication/README.md) | Summaries and authentication | 3 | Compare summarized routes across an area boundary and isolate incompatible neighbor settings. |
| [PTL-0034](../../labs/routing/single-area-ospfv3-for-ipv6/README.md) | OSPFv3 | 7 | Use link-local neighbors, router IDs and interface activation. Verify an IPv6 prefix disappears on withdrawal. |
| [PTL-0092](../../labs/routing/dual-stack-multi-area-ospfv2-and-ospfv3-core/README.md) | Two routing families | 3 | Break one family across an area boundary and verify that the other still converges. |
| [PTL-0094](../../labs/troubleshooting/ticket-101-workstation-intranet-outage/README.md) | Intranet ticket | 3 | Separate name lookup, VLAN membership, routing and service policy. Prove the page loads by name. |
| [PTL-0098](../../labs/troubleshooting/ticket-105-multi-site-ospf-convergence-failure/README.md) | Multi-site convergence ticket | 3 | Trace neighbor state and the branch prefix one router at a time before and after repair. |
| [PTL-0100](../../labs/troubleshooting/ticket-107-dual-stack-ipv6-migration-failure/README.md) | Migration ticket | 3 | Keep IPv4 working while restoring IPv6 end to end and proving both routing tables agree with the tests. |
| [PTL-0070](../../labs/routing/eigrp-for-ipv4-configuration-and-summarization/README.md) | IPv4 EIGRP | 3 | Check adjacency, route metrics, a summary boundary and fallback when a preferred path is lost. |
| [PTL-0071](../../labs/routing/eigrp-for-ipv6-dynamic-routing/README.md) | IPv6 EIGRP | 3 | Test the process state, router ID and interface participation independently of IPv4. |
| [PTL-0072](../../labs/troubleshooting/eigrp-neighbor-and-metric-troubleshooting/README.md) | EIGRP repair | 3 | Separate passive interface, metric parameter and autonomous system mismatches before checking learned routes. |
| [PTL-0073](../../labs/routing/route-redistribution-static-ospf-eigrp/README.md) | Redistribution | 3 | Move routes across protocol boundaries, validate metrics and verify withdrawal without a persistent forwarding loop. |
| [PTL-0074](../../labs/wireless-wan/gre-point-to-point-tunnel-over-wan/README.md) | GRE | 3 | Carry a private flow over the underlay, inspect outer and inner headers and confirm the provider needs no private route. |
| [PTL-0075](../../labs/routing/ospfv2-dynamic-routing-over-gre-tunnel/README.md) | OSPF over GRE | 3 | Lose the tunnel endpoint route and observe the overlay adjacency and routes withdraw, then recover. |
| [PTL-0077](../../labs/routing/single-homed-ebgp-peering-and-prefix-advertisement/README.md) | External BGP | 3 | Establish the peer, require the exact advertised prefix, withdraw it and verify the peer's table changes. |
| [PTL-0078](../../labs/switching/layer-3-routed-etherchannel-multilayer-switch/README.md) | Routed aggregation | 3 | Advertise the routed port channel and keep the adjacency through a single member failure. |
| [PTL-0101](../../labs/troubleshooting/ticket-108-enterprise-noc-multi-domain-outage/README.md) | Combined NOC ticket | 3 | Repair trunking, dynamic routing, translation and name lookup. Retain a before-and-after explanation for each symptom. |

## 5. Specialist labs

| Lab | Focus | Objectives | One proposed acceptance test |
| --- | --- | ---: | --- |
| [PTL-0035](../../labs/wireless-wan/wpa2-wireless-lan-fundamentals/README.md) | Standalone Wi-Fi | 6 | Associate a station, obtain a lease and reach the gateway. Failed association must prevent a new lease. |
| [PTL-0036](../../labs/wireless-wan/wireless-vlan-separation-and-guest-access/README.md) | Wireless segmentation | 6 | Connect staff and guest clients, verify VLAN selection and permit only intended guest destinations. |
| [PTL-0088](../../labs/wireless-wan/multi-ap-wifi-channel-planning-and-roaming/README.md) | Channel planning and roaming | 3 | Move between coverage areas and verify association changes, channel settings and recovery of traffic. |
| [PTL-0066](../../labs/wireless-wan/wireless-lan-controller-and-managed-ap/README.md) | Managed access point | 3 | Supply power and discovery information, join the controller and check that a client can use its WLAN. |
| [PTL-0089](../../labs/wireless-wan/wpa2-enterprise-8021x-with-radius/README.md) | Enterprise Wi-Fi | 3 | Check the controller, authentication service and client policy together. Deny an invalid identity. |
| [PTL-0090](../../labs/wireless-wan/soho-wireless-router-nat-and-port-forwarding/README.md) | Home router | 3 | Verify outbound sharing and one approved inbound service through the home gateway. Test an unrelated port. |
| [PTL-0065](../../labs/switching/ip-phone-and-voice-vlan-deployment/README.md) | Voice network | 3 | Power and register phones using the correct voice VLAN and provisioning option, then complete a call. |
| [PTL-0067](../../labs/wireless-wan/isolated-smart-office-iot-networking/README.md) | Smart office | 3 | Reach the IoT controller from its segment and verify that the corporate server remains isolated. |
| [PTL-0076](../../labs/network-security/site-to-site-ipsec-vpn-with-ikev1/README.md) | Site VPN | 3 | Model peer and policy agreement, selected traffic and counters. A mismatch prevents the simulated protected path. |
| [PTL-0086](../../labs/network-security/cisco-asa-perimeter-firewall-and-dmz/README.md) | Three-zone firewall | 3 | Verify zone policy, translated addresses and stateful return handling for three distinct zones. |
| [PTL-0087](../../labs/network-security/zone-based-policy-firewall-fundamentals/README.md) | Zone-based inspection | 3 | Allow a session and its response while denying a new unsolicited reverse connection. |

## Capstone reviews

Introduce each only when all its features work together. Recheck the entire project after every fix. A student can solve one symptom by disabling a required safeguard.

| Stage | Project | Integrated test |
| ---: | --- | --- |
| 4 | [networking-1-small-network](../../projects/networking-1-small-network/README.md) | Test static and leased clients, the named service, a guarded edge port and the restriction on student-to-admin traffic. |
| 4 | [school-computer-lab-network](../../projects/school-computer-lab-network/README.md) | Renew both PCs across the bundled uplink, check the exam page by address and name, then lose one member. |
| 4 | [small-office-network](../../projects/small-office-network/README.md) | Check routing, leases, management and access restrictions together. Replace a secured endpoint and test recovery. |
| 4 | [business-hq-branch-network](../../projects/business-hq-branch-network/README.md) | Verify private traffic through the overlay and public traffic through PAT. Fail only the overlay and compare. |
| 4 | [enterprise-campus-wan-capstone](../../projects/enterprise-campus-wan-capstone/README.md) | Lose the tracked WAN link and verify gateway takeover, default route changes, edge protection and translation. |
| 4 | [ipv6-dual-stack-enterprise-migration](../../projects/ipv6-dual-stack-enterprise-migration/README.md) | Exercise both routing families and gateway redundancy on each path, then lose one uplink. |
| 4 | [multi-branch-retail-gre-eigrp](../../projects/multi-branch-retail-gre-eigrp/README.md) | Isolate one tunnel and keep the other store working. Verify leases, learned prefixes, clock and remote logs. |
| 5 | [secure-home-small-office-network](../../projects/secure-home-small-office-network/README.md) | Test wired and wireless clients, the extra access point, name resolution and the translated edge. |
| 5 | [healthcare-clinic-secure-network](../../projects/healthcare-clinic-secure-network/README.md) | Protect the records server from guest devices while clinical access and guest internet still work. |
| 5 | [hospitality-hotel-wifi-vlan-network](../../projects/hospitality-hotel-wifi-vlan-network/README.md) | Test both floors, guest isolation, DNS and external access after losing one bundled link. |
