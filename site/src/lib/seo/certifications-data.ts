import { BLUEPRINTS } from '../practice/blueprints';

export interface CertDomain {
  id: string;
  title: string;
  weight?: string;
  objectives: string[];
  docSlugs: string[];
  toolSlugs: string[];
  practiceSlugs: string[];
  labIds: string[];
}

export interface CertificationTrack {
  slug: string;
  name: string;
  examCode: string;
  seoTitle: string;
  description: string;
  summary: string;
  blueprintNote: string;
  practiceHubPath: string;
  projectSlugs: string[];
  domains: CertDomain[];
}

export const CERTIFICATION_TRACKS: CertificationTrack[] = [
  {
    slug: 'ccna-200-301',
    name: 'Cisco CCNA 200-301 v2.0 Study Tracker',
    examCode: '200-301 (v2.0 Blueprint)',
    seoTitle: 'CCNA 200-301 v2.0 Free Study Tracker & Packet Tracer Checklist | NetWaypoint',
    description:
      'Track CCNA 200-301 v2.0 exam domain readiness locally in your browser with mapped NetWaypoint guides, calculators, Practice Center mocks, and Packet Tracer labs.',
    summary: 'Five CCNA v2.0 domains plus mock exams mapped directly to labs, calculators, and browser checklists.',
    blueprintNote: 'Unofficial self-study alignment to Cisco CCNA 200-301 v2.0 exam domains (v1.1 mocks also stay available in Practice Center).',
    practiceHubPath: '/practice/ccna/',
    projectSlugs: [
      'small-office-network',
      'business-hq-branch-network',
      'enterprise-campus-wan-capstone',
      'healthcare-clinic-secure-network',
      'multi-branch-retail-gre-eigrp',
      'ipv6-dual-stack-enterprise-migration',
      'hospitality-hotel-wifi-vlan-network',
    ],
    domains: [
      {
        id: 'ccna-d1',
        title: 'Domain 1: Network infrastructure & connectivity',
        weight: `${BLUEPRINTS['ccna-v2.0'].domains[0].weight}%`,
        objectives: [
          'Compare TCP vs UDP transport, OSI encapsulation, copper/fiber media, and physical interface errors',
          'Calculate IPv4 VLSM/FLSM subnetting, private vs public spaces, and IPv6 GUA/ULA/Link-Local/SLAAC',
          'Plan non-overlapping 2.4/5 GHz wireless channels and interpret wired vs wireless client connectivity',
        ],
        docSlugs: ['osi-tcpip-models', 'binary-subnet-math', 'ipv6-address-types', 'wireless-rf-and-80211-guide'],
        toolSlugs: ['ipv4-subnet-calculator', 'vlsm-calculator', 'ipv6-cidr-calculator', 'wifi-channel-planner'],
        practiceSlugs: ['ccna-v2-0-domain-1', 'topic-ipv4-addressing', 'topic-ipv6-addressing'],
        labIds: ['PTL-0002', 'PTL-0015', 'PTL-0026', 'PTL-0057', 'PTL-0088'],
      },
      {
        id: 'ccna-d2',
        title: 'Domain 2: Switching & network access',
        weight: `${BLUEPRINTS['ccna-v2.0'].domains[1].weight}%`,
        objectives: [
          'Verify MAC learning tables, CDP/LLDP neighbor discovery, access VLANs, and Voice VLAN deployment',
          'Configure 802.1Q trunks, Native VLAN hygiene, Rapid PVST+ Root Bridge selection, PortFast/BPDU Guard',
          'Build static/LACP EtherChannel port-channels and diagnose trunk, VTP, or channel mismatches',
        ],
        docSlugs: ['vlan-and-8021q-trunking', 'spanning-tree-protocol-guide', 'mac-arp-forwarding'],
        toolSlugs: ['vlan-configuration-generator', 'stp-root-bridge-calculator', 'etherchannel-mismatch-checker'],
        practiceSlugs: ['ccna-v2-0-domain-2', 'topic-vlan-trunk', 'topic-stp-etherchannel'],
        labIds: ['PTL-0009', 'PTL-0010', 'PTL-0017', 'PTL-0078', 'PTL-0079', 'PTL-0080', 'PTL-0095'],
      },
      {
        id: 'ccna-d3',
        title: 'Domain 3: IP routing & redundancy',
        weight: `${BLUEPRINTS['ccna-v2.0'].domains[2].weight}%`,
        objectives: [
          'Interpret routing tables using Longest-Prefix Match, Administrative Distance, and floating static backups',
          'Configure single-area & multi-area OSPFv2/OSPFv3, cost reference bandwidth, DR/BDR, passive interfaces',
          'Verify first-hop gateway redundancy (HSRP/VRRP), EIGRP basics, GRE overlays, and inter-VLAN routing',
        ],
        docSlugs: ['routing-fundamentals-and-lpm', 'ospf-deep-dive', 'vpn-gre-and-ipsec-architecture'],
        toolSlugs: ['static-route-generator', 'ospf-configuration-generator', 'ospf-cost-calculator', 'hsrp-vrrp-generator'],
        practiceSlugs: ['ccna-v2-0-domain-3', 'topic-ospf', 'skills-ospf-fhrp'],
        labIds: ['PTL-0001', 'PTL-0011', 'PTL-0028', 'PTL-0034', 'PTL-0061', 'PTL-0082', 'PTL-0092', 'PTL-0098'],
      },
      {
        id: 'ccna-d4',
        title: 'Domain 4: Network services & security',
        weight: `${BLUEPRINTS['ccna-v2.0'].domains[3].weight}%`,
        objectives: [
          'Configure DHCPv4/v6 servers and relays, static NAT vs PAT overload, NTP sync, Syslog, and SNMPv3',
          'Harden SSHv2 management, AAA/RADIUS authentication, Port Security, DHCP Snooping, and Dynamic ARP Inspection',
          'Author Standard/Extended IPv4 & IPv6 ACLs and verify WPA2 Personal vs WPA2-Enterprise WLAN isolation',
        ],
        docSlugs: ['nat-pat-and-cgnat-guide', 'security-fundamentals', 'network-management-snmp-syslog-ntp'],
        toolSlugs: ['dhcp-configuration-generator', 'nat-pat-configuration-generator', 'cisco-acl-generator', 'switch-hardening-ssh-generator'],
        practiceSlugs: ['ccna-v2-0-domain-4', 'topic-nat-pat', 'topic-acl-security'],
        labIds: ['PTL-0003', 'PTL-0012', 'PTL-0013', 'PTL-0020', 'PTL-0038', 'PTL-0063', 'PTL-0083', 'PTL-0089', 'PTL-0099'],
      },
      {
        id: 'ccna-d5',
        title: 'Domain 5: AI, automation & NetOps management',
        weight: `${BLUEPRINTS['ccna-v2.0'].domains[4].weight}%`,
        objectives: [
          'Compare SDN control/data/management planes, JSON vs YAML syntax, HTTP REST CRUD verbs, and Ansible',
          'Distinguish predictive, generative, and agentic AI in NetOps and verify RAG grounding safely',
          'Sanitize secrets/credentials and audit generated CLI changes before staging topologies in Packet Tracer',
        ],
        docSlugs: ['ai-in-network-operations', 'network-automation-apis-and-ansible', 'ccna-v1-1-vs-v2-0-transition-guide'],
        toolSlugs: ['json-yaml-rest-inspector', 'ios-config-sanitizer-diff', 'syslog-ntp-snmp-generator'],
        practiceSlugs: ['ccna-v2-0-domain-5', 'ccna-v2-0-mock-3', 'ccna-v2-0-mock-4'],
        labIds: ['PTL-0023', 'PTL-0025', 'PTL-0053', 'PTL-0055', 'PTL-0101'],
      },
    ],
  },
  {
    slug: 'ccst-networking',
    name: 'Cisco CCST Networking (100-150) Tracker',
    examCode: '100-150 CCST Networking',
    seoTitle: 'CCST Networking 100-150 Free Study Tracker & Lab Checklist | NetWaypoint',
    description:
      'Entry-level Cisco CCST Networking 100-150 progress tracker mapping all six domains to guides, Wireshark basics, calculators, and Packet Tracer labs.',
    summary: 'Structured beginner readiness tracker for CCST Networking domains, Packet Tracer labs, and 6 CCST practice sets.',
    blueprintNote: 'Unofficial study checklist aligned to entry-level Cisco Certified Support Technician Networking concepts.',
    practiceHubPath: '/practice/ccst/',
    projectSlugs: ['networking-1-small-network', 'secure-home-small-office-network'],
    domains: [
      {
        id: 'ccst-d1',
        title: 'Domain 1: Standards & networking concepts',
        objectives: [
          'Understand OSI/TCP-IP encapsulation, PDUs, bandwidth/latency, and client-server services (DNS, DHCP, HTTP)',
        ],
        docSlugs: ['networking-today', 'osi-tcpip-models', 'encapsulation-and-pdus', 'application-protocols'],
        toolSlugs: ['tcp-udp-port-reference', 'packet-header-explorer', 'bandwidth-transfer-calculator'],
        practiceSlugs: ['ccst-networking-domain-1', 'itn-practice-1'],
        labIds: ['PTL-0008', 'PTL-0022', 'PTL-0060'],
      },
      {
        id: 'ccst-d2',
        title: 'Domain 2: Addressing & subnet formats',
        objectives: [
          'Convert binary/hex/decimal numbers, recognize private vs public IPv4 ranges, and read IPv6 formats',
        ],
        docSlugs: ['number-systems', 'ipv4-address-anatomy', 'binary-subnet-math', 'ipv6-address-types'],
        toolSlugs: ['number-base-converter', 'ipv4-subnet-calculator', 'ipv4-address-converter', 'ipv6-address-converter'],
        practiceSlugs: ['ccst-networking-domain-2', 'topic-binary-hex'],
        labIds: ['PTL-0002', 'PTL-0005', 'PTL-0026'],
      },
      {
        id: 'ccst-d3',
        title: 'Domain 3: Endpoints & physical media',
        objectives: [
          'Differentiate UTP Ethernet, fiber optics, Wi-Fi wireless access points, NIC settings, and speed/duplex checks',
        ],
        docSlugs: ['physical-layer-media', 'wireless-rf-and-80211-guide'],
        toolSlugs: ['wifi-channel-planner', 'mac-address-converter'],
        practiceSlugs: ['ccst-networking-domain-3'],
        labIds: ['PTL-0035', 'PTL-0057', 'PTL-0090'],
      },
      {
        id: 'ccst-d4',
        title: 'Domain 4: Switching & routing infrastructure',
        objectives: [
          'Trace ARP & switch CAM forwarding, identify VLAN segmentation, and read basic static/default routes',
        ],
        docSlugs: ['mac-arp-forwarding', 'vlan-and-8021q-trunking', 'cisco-ios-cheatsheet'],
        toolSlugs: ['router-on-a-stick-generator', 'ios-cli-command-practice'],
        practiceSlugs: ['ccst-networking-domain-4', 'itn-practice-2'],
        labIds: ['PTL-0009', 'PTL-0016', 'PTL-0024', 'PTL-0058'],
      },
      {
        id: 'ccst-d5',
        title: 'Domain 5: Diagnosing problems',
        objectives: [
          'Record a symptom, inspect a packet capture and compare ping, traceroute and neighbor information',
        ],
        docSlugs: ['icmp-diagnostics', 'network-troubleshooting-method', 'cisco-ios-cheatsheet'],
        toolSlugs: ['ip-address-classifier', 'password-generator'],
        practiceSlugs: ['ccst-networking-domain-5', 'ccst-networking-mock-1'],
        labIds: ['PTL-0056', 'PTL-0094', 'PTL-0096'],
      },
      {
        id: 'ccst-d6',
        title: 'Domain 6: Security',
        objectives: [
          'Explain a firewall decision and distinguish authentication from authorization',
          'Configure home Wi-Fi security and verify who can join the network',
        ],
        docSlugs: ['security-fundamentals', 'wireless-rf-and-80211-guide'],
        toolSlugs: ['acl-packet-evaluator', 'switch-hardening-ssh-generator'],
        practiceSlugs: ['ccst-networking-domain-5', 'ccst-networking-mock-1'],
        labIds: ['PTL-0003', 'PTL-0035', 'PTL-0090'],
      },
    ],
  },
  {
    slug: 'network-plus',
    name: 'CompTIA Network+ (N10-009) Study Tracker',
    examCode: 'N10-009 Blueprint',
    seoTitle: 'CompTIA Network+ N10-009 Free Study Tracker & Lab Checklist | NetWaypoint',
    description:
      'Vendor-neutral CompTIA Network+ (N10-009) readiness tracker connecting domains 1–5 to NetWaypoint architecture guides, calculators, mocks, and Packet Tracer labs.',
    summary: 'Complete vendor-neutral Network+ N10-009 checklist across cloud, media, operations, security, and diagnostics.',
    blueprintNote: 'Unofficial vendor-neutral study tracker aligned to CompTIA Network+ N10-009 functional networking domains.',
    practiceHubPath: '/practice/network-plus/',
    projectSlugs: [
      'school-computer-lab-network',
      'business-hq-branch-network',
      'multi-branch-retail-gre-eigrp',
      'hospitality-hotel-wifi-vlan-network',
    ],
    domains: [
      {
        id: 'np-d1',
        title: 'Domain 1: Networking concepts',
        weight: '23%',
        objectives: [
          'Explain OSI encapsulation, TCP/UDP ports, DNS/DHCP/HTTP/NAT protocols, cloud topologies, and IP subnetting',
        ],
        docSlugs: ['osi-tcpip-models', 'cloud-networking-fundamentals', 'application-protocols', 'tcp-handshake'],
        toolSlugs: ['tcp-udp-port-reference', 'mtu-mss-overhead-calculator', 'flsm-calculator'],
        practiceSlugs: ['network-plus-domain-1'],
        labIds: ['PTL-0001', 'PTL-0020', 'PTL-0022', 'PTL-0074'],
      },
      {
        id: 'np-d2',
        title: 'Domain 2: Network implementation',
        weight: '20%',
        objectives: [
          'Deploy VLANs, trunks, STP/RSTP, EtherChannel LACP, dynamic routing (OSPF/eBGP), and 802.11 Wi-Fi coverage',
        ],
        docSlugs: ['vlan-and-8021q-trunking', 'spanning-tree-protocol-guide', 'wireless-rf-and-80211-guide'],
        toolSlugs: ['stp-root-bridge-calculator', 'wifi-channel-planner', 'vlsm-calculator'],
        practiceSlugs: ['network-plus-domain-2'],
        labIds: ['PTL-0011', 'PTL-0017', 'PTL-0066', 'PTL-0077', 'PTL-0088'],
      },
      {
        id: 'np-d3',
        title: 'Domain 3: Network operations',
        weight: '19%',
        objectives: [
          'Configure NTP synchronization, centralized Syslog traps, SNMPv3 monitoring, QoS concepts, and config backups',
        ],
        docSlugs: ['network-management-snmp-syslog-ntp', 'qos-and-network-performance', 'wireshark-packet-analysis-guide'],
        toolSlugs: ['syslog-ntp-snmp-generator', 'ip-addressing-planner', 'bandwidth-transfer-calculator'],
        practiceSlugs: ['network-plus-domain-3'],
        labIds: ['PTL-0023', 'PTL-0025', 'PTL-0064', 'PTL-0085'],
      },
      {
        id: 'np-d4',
        title: 'Domain 4: Network security',
        weight: '14%',
        objectives: [
          'Apply AAA/RADIUS authentication, 802.1X WPA2-Enterprise, IPsec VPNs, ASA/ZBF firewalls, and ACL defense',
        ],
        docSlugs: ['security-fundamentals', 'vpn-gre-and-ipsec-architecture'],
        toolSlugs: ['cisco-acl-generator', 'password-generator', 'switch-hardening-ssh-generator'],
        practiceSlugs: ['network-plus-domain-4'],
        labIds: ['PTL-0038', 'PTL-0063', 'PTL-0076', 'PTL-0086', 'PTL-0089'],
      },
      {
        id: 'np-d5',
        title: 'Domain 5: Network troubleshooting',
        weight: '24%',
        objectives: [
          'Execute structured OSI troubleshooting using duplex/cable diagnostics, ping/traceroute, and ACL/routing triage',
        ],
        docSlugs: ['network-troubleshooting-method', 'icmp-diagnostics', 'troubleshooting'],
        toolSlugs: ['subnet-overlap-checker', 'acl-packet-evaluator', 'routing-table-lpm-simulator'],
        practiceSlugs: ['network-plus-domain-5', 'network-plus-mock-1'],
        labIds: ['PTL-0056', 'PTL-0057', 'PTL-0093', 'PTL-0095', 'PTL-0100'],
      },
    ],
  },
];

export function certificationBySlug(slug: string): CertificationTrack | undefined {
  return CERTIFICATION_TRACKS.find((c) => c.slug === slug);
}
