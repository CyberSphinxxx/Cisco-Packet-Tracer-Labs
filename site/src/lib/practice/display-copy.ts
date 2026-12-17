import type { CatalogEntry, QuizBlueprintId } from './types';

/**
 * Presentation-only copy and grouping for Practice Center catalog cards.
 * Canonical set descriptions, IDs, questions, and content hashes remain untouched.
 */
export function formatBlueprintLabel(blueprint: QuizBlueprintId | null | undefined): string | null {
  if (blueprint === 'ccna-v1.1') return 'CCNA v1.1';
  if (blueprint === 'ccna-v2.0') return 'CCNA v2.0';
  return null;
}

export const SET_DISPLAY_SUMMARY: Record<string, string> = {
  'ccna-v1-1-mock-1': 'Full-length practice covering all six CCNA v1.1 domains with CLI and topology exhibits.',
  'ccna-v1-1-mock-2': 'Second independent full-length practice across all six CCNA v1.1 blueprint domains.',
  'ccna-v1-1-domain-1': 'Network roles, cabling, TCP/UDP, IPv4/IPv6 addressing, virtualization, and MAC learning.',
  'ccna-v1-1-domain-2': 'VLANs, 802.1Q trunking, CDP/LLDP, EtherChannel, Rapid PVST+, and Cisco wireless.',
  'ccna-v1-1-domain-3': 'Routing tables, longest prefix match, administrative distance, static routes, OSPFv2, and FHRP.',
  'ccna-v1-1-domain-4': 'NAT/PAT, NTP, DHCP, DNS, SNMP, syslog, QoS, SSH, and TFTP/FTP transfers.',
  'ccna-v1-1-domain-5': 'Security threats, AAA, ACLs, DHCP snooping, DAI, port security, VPNs, and WPA2/WPA3.',
  'ccna-v1-1-domain-6': 'Controller networking, underlay/overlay, Catalyst Center, REST/JSON, AI/ML, and Ansible/Terraform.',

  'ccna-v2-0-mock-1': 'Full-length practice matching the five CCNA v2.0 domains, including AI operations.',
  'ccna-v2-0-mock-2': 'Second full-length CCNA v2.0 practice across campus switching, routing, security, and AI ops.',
  'ccna-v2-0-domain-1': 'Physical cabling, duplex diagnostics, IPv4/IPv6 troubleshooting, RF wireless, client OS, and DHCP.',
  'ccna-v2-0-domain-2': 'Layer 2/3 switching, trunking, LACP, SVIs, PoE/voice/AP edges, CDP/LLDP, and Rapid PVST+.',
  'ccna-v2-0-domain-3': 'Routing table analysis, IPv4/IPv6 static routes, OSPFv2/OSPFv3, and HSRP/VRRP verification.',
  'ccna-v2-0-domain-4': 'AAA, SCP/SFTP, NAT/PAT, DNS, IPsec, ACLs, snooping, DAI, RA guard, and port security.',
  'ccna-v2-0-domain-5': 'Agentic AI ops, prompt/data classification, centralized management, SNMP, syslog, and Ansible.',

  'itn-practice-1': 'Network models, Ethernet framing, physical media, IOS CLI basics, and TCP/IP encapsulation.',
  'itn-practice-2': 'IPv4/IPv6 addressing, subnetting, ICMP, TCP/UDP transport, applications, and baseline security.',
  'srwe-practice-1': 'VLANs, 802.1Q trunks, inter-VLAN routing, Rapid STP, and EtherChannel bundling.',
  'srwe-practice-2': 'DHCPv4/v6, SLAAC, HSRP redundancy, static routing, WLAN basics, and Layer 2 security.',
  'ensa-practice-1': 'Single-area OSPFv2, standard and extended ACLs, NAT/PAT, WAN links, and VPN basics.',
  'ensa-practice-2': 'QoS, SNMP/syslog/NTP/CDP, campus design, troubleshooting methodology, and automation.',

  'topic-ipv4-addressing': 'CIDR boundaries, RFC 1918/special ranges, /31 point-to-point links, and usable host math.',
  'topic-ipv6-addressing': 'RFC 5952 compression, address types, nibble subnetting, EUI-64, and SLAAC.',
  'topic-flsm-vlsm': 'Fixed- and variable-length subnetting, block alignment, and overlap avoidance.',
  'topic-binary-hex': 'Binary octets, hexadecimal nibbles, MAC formatting, and prefix bit math.',
  'topic-vlan-trunk': '802.1Q tagging, native VLANs, DTP negotiation, SVIs, and voice VLAN operation.',
  'topic-stp-etherchannel': 'Rapid PVST+, root bridge and port roles, PortFast/BPDU Guard, and LACP/PAgP.',
  'topic-static-routing': 'Longest prefix match, administrative distance, floating statics, and IPv6 static routes.',
  'topic-ospf': 'Single-area OSPFv2 adjacencies, Router IDs, DR/BDR elections, cost, and timers.',
  'topic-dhcp-dns': 'DHCPv4 DORA, helper-address relay, snooping, SLAAC vs DHCPv6 flags, and DNS.',
  'topic-nat-pat': 'Inside/outside addressing, static NAT, dynamic pools, PAT overload, and translation checks.',
  'topic-acl-security': 'Standard/extended ACL wildcards and placement, port security, snooping, and DAI.',
  'topic-automation-wireless': 'REST APIs, JSON/YAML, Ansible/Terraform, SD-Access planes, CAPWAP, and WPA2/WPA3.',

  'skills-device-ssh': 'Configure switch hostname, management SVI, default gateway, SSHv2, and verification.',
  'skills-dual-stack': 'Plan dual-stack VLSM subnets, router interfaces, and IPv6 link-local gateways.',
  'skills-vlan-trunk': 'Create VLANs, assign access ports, configure static 802.1Q trunks, and harden native VLANs.',
  'skills-inter-vlan': 'Compare Router-on-a-Stick subinterfaces and Layer 3 switch SVIs with 802.1Q.',
  'skills-static-routing': 'Build IPv4/IPv6 next-hop, link-local, default, and floating static routes.',
  'skills-ospf': 'Configure OSPFv2 process/Router ID, wildcard statements, bandwidth, and passive interfaces.',
  'skills-dhcp-nat': 'Configure IOS DHCPv4 pools, exclusions, relay helpers, and dynamic PAT overload.',
  'skills-acl-l2': 'Author named extended ACLs, place rules safely, and verify port security and snooping.',

  'troubleshoot-gateway': 'Diagnose subnet mask mismatches, out-of-subnet gateways, and delivery failures.',
  'troubleshoot-vlan': 'Isolate access VLAN misassignments, trunk allowed-list omissions, and native mismatches.',
  'troubleshoot-stp-lacp': 'Resolve suboptimal STP root bridge placement and LACP EtherChannel mismatches.',
  'troubleshoot-route': 'Fix missing return routes, wrong next hops, routing loops, and IPv6 default faults.',
  'troubleshoot-ospf': 'Troubleshoot OSPFv2 timer/area mismatches, passive interfaces, and Router ID collisions.',
  'troubleshoot-dhcp': 'Diagnose DHCP relay misdirection, pool exhaustion, exclusions, and untrusted uplinks.',
  'troubleshoot-dns-nat': 'Isolate broken DNS records, missing client DNS settings, and NAT ACL/interface faults.',
  'troubleshoot-acl-port': 'Resolve ACL direction/wildcard errors, implicit deny traps, and port-security shutdowns.',
  'ccst-networking-domain-1': 'TCP/IP and OSI models, protocols, ports, packets vs frames, and LAN topologies.',
  'ccst-networking-domain-2': 'Public/private IPv4 addressing, subnet masks, IPv6 SLAAC/types, and basic subnet math.',
  'ccst-networking-domain-3': 'Copper/fiber cabling, Wi-Fi endpoints, OS network settings, ping, and traceroute.',
  'ccst-networking-domain-4': 'Switches, routers, NAT/PAT, VLAN trunks, DHCP/DNS, and cloud connectivity basics.',
  'ccst-networking-domain-5': 'Support tickets, Packet Tracer/WireShark triage, SSH/HTTPS basics, and endpoint security.',
  'ccst-networking-mock-1': 'Full 50-item CCST Networking (100-150) mock across all five entry-level exam domains.',
  'ccna-v2-0-mock-3': 'Third full 80-item CCNA 200-301 v2.0 exam covering switching, routing, security, and AI NetOps.',
  'ccna-v2-0-mock-4': 'Fourth independent 80-item CCNA v2.0 practice mock featuring dual-stack, wireless, and automation.',
  'topic-wireless-rf': '2.4/5/6 GHz channels, RSSI/SNR, CAPWAP tunnels, autonomous/WLC AP modes, and WPA3 security.',
  'topic-wan-vpn-qos': 'GRE vs IPsec transport/tunnel modes, IKE Phase 1/2, PMTUD/MSS clamping, and DSCP QoS queueing.',
  'skills-ospf-fhrp': 'Configure multi-router OSPFv2 areas/weights paired with HSRPv2 active/standby gateway tracking.',
  'troubleshoot-fhrp-wan': 'Isolate stalled HSRP preemption, asymmetric FHRP tracking, and GRE recursive routing flaps.',
  'network-plus-domain-1': 'OSI model, cloud topologies, modern ports, tunneling, and Ethernet/optical standards.',
  'network-plus-domain-2': 'Switching, routing, wireless RF/antenna patterns, PoE, and enterprise LAN implementation.',
  'network-plus-domain-3': 'Observability, SLAs, change control, disaster recovery, backups, and life-cycle docs.',
  'network-plus-domain-4': 'CIA triad, Zero Trust, IAM/MFA, Wi-Fi/port hardening, and common network attack mitigation.',
  'network-plus-domain-5': 'Systematic triage, cable/RF testing tools, show/CLI counters, and Layer 1–7 fault resolution.',
  'network-plus-mock-1': 'Full 60-item vendor-neutral CompTIA Network+ (N10-009) mock covering all five exam domains.',
};

export function getSetDisplaySummary(set: Pick<CatalogEntry, 'slug' | 'description'>): string {
  return SET_DISPLAY_SUMMARY[set.slug] ?? set.description;
}

export interface PracticeCatalogGroup {
  id: string;
  title: string;
  subtitle: string;
  sets: CatalogEntry[];
}

export function groupCatalogSets(sets: CatalogEntry[]): PracticeCatalogGroup[] {
  const groups: PracticeCatalogGroup[] = [
    {
      id: 'ccna-v1-1',
      title: 'CCNA 200-301 v1.1',
      subtitle: 'Active exam blueprint through 2027-02-02 — two 80-item mocks and six domain tests.',
      sets: sets.filter((s) => s.track === 'ccna' && s.blueprint === 'ccna-v1.1'),
    },
    {
      id: 'ccna-v2-0',
      title: 'CCNA 200-301 v2.0',
      subtitle: 'Upcoming exam blueprint effective 2027-02-03 — four 80-item mocks and five domain tests.',
      sets: sets.filter((s) => s.track === 'ccna' && s.blueprint === 'ccna-v2.0'),
    },
    {
      id: 'ccst',
      title: 'CCST Networking (100-150)',
      subtitle: 'Entry-level five-domain certification drills and a 50-item mock exam.',
      sets: sets.filter((s) => s.track === 'ccst'),
    },
    {
      id: 'network-plus',
      title: 'CompTIA Network+ (N10-009)',
      subtitle: 'Vendor-neutral five-domain assessments and a 60-item mock exam.',
      sets: sets.filter((s) => s.track === 'network-plus'),
    },
    {
      id: 'course',
      title: 'Course tracks',
      subtitle: 'Unofficial milestone sets aligned with ITN, SRWE, and ENSA topics.',
      sets: sets.filter((s) => s.track === 'course'),
    },
    {
      id: 'topic',
      title: 'Topic drills',
      subtitle: 'Focused 15-item recall drills for core addressing, switching, routing, and security topics.',
      sets: sets.filter((s) => s.track === 'topic'),
    },
    {
      id: 'skills',
      title: 'Skills assessments',
      subtitle: 'Multi-field configuration and addressing tasks with partial credit and lab pairings.',
      sets: sets.filter((s) => s.track === 'skills'),
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting cases',
      subtitle: 'Incident diagnosis scenarios using CLI exhibits, routing tables, and topologies.',
      sets: sets.filter((s) => s.track === 'troubleshooting'),
    },
  ];
  return groups.filter((g) => g.sets.length > 0);
}
