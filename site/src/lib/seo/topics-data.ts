export interface TopicLinkSource {
  label: string;
  href: string;
}

export interface TopicHub {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  summary: string;
  definition: string;
  learningSequence: { stage: 'Learn' | 'Calculate' | 'Practice' | 'Lab'; detail: string }[];
  workedConcept: {
    title: string;
    scenario: string;
    steps: string[];
    outcome: string;
  };
  referenceSlug: string;
  toolSlugs: string[];
  practiceSlugs: string[];
  labIds: string[];
  docSlugs: string[];
  sources: TopicLinkSource[];
}

export const TOPIC_HUBS: TopicHub[] = [
  {
    slug: 'subnetting',
    title: 'IPv4 subnetting',
    seoTitle: 'IPv4 Subnetting Hub — Calculators, VLSM, Drills & Packet Tracer Labs | NetWaypoint',
    description:
      'Master IPv4 CIDR boundaries, FLSM, VLSM, and wildcard masks with calculators, worked examples, topic quizzes, cheat sheets, and Packet Tracer labs.',
    summary: 'Divide IPv4 networks cleanly using CIDR, FLSM, and largest-first VLSM without address collisions.',
    definition:
      'IPv4 subnetting splits a 32-bit network prefix into smaller logical subnets by borrowing host bits, matching address block sizes to real LAN and point-to-point link requirements.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review bit weights and CIDR boundaries in the Binary & Subnet Math guide and IPv4 Subnet Mask Cheat Sheet.' },
      { stage: 'Calculate', detail: 'Verify network IDs, broadcast addresses, and VLSM allocations with the IPv4 Subnet and VLSM Calculators.' },
      { stage: 'Practice', detail: 'Build speed with the unlimited IPv4/VLSM drills, then test accuracy in the 15-item IPv4 and FLSM/VLSM quizzes.' },
      { stage: 'Lab', detail: 'Apply your addressing table on routers and switches in PTL-0015 and PTL-0047 inside Packet Tracer.' },
    ],
    workedConcept: {
      title: 'Splitting 192.168.10.0/24 for 50, 25, and 2 hosts',
      scenario: 'Allocate three subnets largest-first from 192.168.10.0/24 using RFC 3021 /31 for the router link.',
      steps: [
        '50 hosts -> /26 (62 usable): 192.168.10.0/26 (.1–.62, broadcast .63).',
        '25 hosts -> /27 (30 usable): 192.168.10.64/27 (.65–.94, broadcast .95).',
        '2 endpoints (/31 P2P) -> 192.168.10.96/31 (.96 and .97 usable, no broadcast).',
      ],
      outcome: '98 of 256 addresses allocated with zero overlap and 158 free addresses left for future growth.',
    },
    referenceSlug: 'ipv4-subnet-mask-cheat-sheet',
    toolSlugs: [
      'ipv4-subnet-calculator', 'vlsm-calculator', 'flsm-calculator', 'subnet-overlap-checker',
      'ipv4-address-converter', 'ipv4-subnetting-practice', 'vlsm-practice', 'visual-subnet-tree-splitter',
      'cloud-vpc-designer', 'binary-to-dotted-decimal', 'ip-range-to-cidr', 'ip-address-classifier',
      'ip-addressing-planner',
    ],
    practiceSlugs: ['topic-ipv4-addressing', 'topic-flsm-vlsm', 'skills-dual-stack', 'ccst-networking-domain-2'],
    labIds: ['PTL-0002', 'PTL-0005', 'PTL-0015', 'PTL-0047'],
    docSlugs: ['binary-subnet-math', 'ipv4-address-anatomy'],
    sources: [
      { label: 'RFC 4632 — Classless Inter-domain Routing (CIDR)', href: 'https://www.rfc-editor.org/info/rfc4632/' },
      { label: 'RFC 3021 — 31-Bit Prefixes on Point-to-Point Links', href: 'https://www.rfc-editor.org/info/rfc3021/' },
    ],
  },
  {
    slug: 'ipv6',
    title: 'IPv6 addressing',
    seoTitle: 'IPv6 Addressing Hub — CIDR, RFC 5952, SLAAC, EUI-64 & Labs | NetWaypoint',
    description:
      'Learn 128-bit IPv6 prefix planning, RFC 5952 address compression, modified EUI-64, SLAAC, and dual-stack routing with tools, quizzes, and Packet Tracer labs.',
    summary: 'Plan /48 and /64 IPv6 allocations, normalize RFC 5952 addresses, and verify SLAAC and OSPFv3 topologies.',
    definition:
      'IPv6 expands network addressing to 128 bits, eliminating broadcast traffic in favor of multicast scopes while enabling stateless autoconfiguration (SLAAC) on /64 subnets.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study IPv6 address scopes (GUA, ULA, Link-Local) and RFC 5952 compression rules on the IPv6 Cheat Sheet.' },
      { stage: 'Calculate', detail: 'Use the IPv6 CIDR, Subnet, Address Converter, and EUI-64 generators to check exact 128-bit boundaries.' },
      { stage: 'Practice', detail: 'Complete the 15-item IPv6 Addressing drill and the IPv4/IPv6 Dual-Stack skills assessment.' },
      { stage: 'Lab', detail: 'Configure SLAAC, stateful DHCPv6, static routing, and OSPFv3 across PTL-0026, PTL-0033, PTL-0034, and PTL-0054.' },
    ],
    workedConcept: {
      title: 'Compressing and subnetting 2001:0db8:abcd:0000::/48',
      scenario: 'Compress 2001:0db8:0000:0000:0001:0000:0000:0001 and count /64 LANs under a /48 site block.',
      steps: [
        'Strip leading zeros per hextet: 2001:db8:0:0:1:0:0:1; compress the leftmost tied zero run -> 2001:db8::1:0:0:1.',
        'Borrow 64 - 48 = 16 bits (4th hextet) -> 2^16 = 65,536 /64 subnets.',
      ],
      outcome: 'Each /64 LAN holds 2^64 (18,446,744,073,709,551,616) addresses with no broadcast address.',
    },
    referenceSlug: 'ipv6-addressing-cheat-sheet',
    toolSlugs: ['ipv6-cidr-calculator', 'ipv6-address-converter', 'ipv6-subnet-calculator', 'ipv6-eui-64-generator'],
    practiceSlugs: ['topic-ipv6-addressing', 'skills-dual-stack', 'ccna-v1-1-domain-1'],
    labIds: ['PTL-0026', 'PTL-0001', 'PTL-0027', 'PTL-0033', 'PTL-0034', 'PTL-0054'],
    docSlugs: ['ipv6-address-types', 'cisco-ios-cheatsheet', 'slaac-vs-stateless-vs-stateful-dhcpv6'],
    sources: [
      { label: 'RFC 4291 — IPv6 Addressing Architecture', href: 'https://www.rfc-editor.org/info/rfc4291/' },
      { label: 'RFC 5952 — IPv6 Address Text Representation', href: 'https://www.rfc-editor.org/info/rfc5952/' },
    ],
  },
  {
    slug: 'vlan',
    title: 'VLAN and trunking',
    seoTitle: 'VLAN & 802.1Q Trunking Hub — Generators, Quizzes & Switching Labs | NetWaypoint',
    description:
      'Build and troubleshoot IEEE 802.1Q VLANs, access ports, native VLANs, and router-on-a-stick inter-VLAN routing with generators, labs, and assessments.',
    summary: 'Segment broadcast domains with VLANs, configure 802.1Q trunks safely, and route between VLANs.',
    definition:
      'Virtual LANs (VLANs) partition a physical switch into isolated Layer 2 broadcast domains, while IEEE 802.1Q trunks carry tagged traffic for multiple VLANs across inter-switch and router links.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review access vs trunk modes, native VLAN tagging, and DTP risks in the VLAN Configuration Reference.' },
      { stage: 'Calculate', detail: 'Prototype switchport blocks and router subinterfaces with the VLAN and Router-on-a-Stick generators.' },
      { stage: 'Practice', detail: 'Take the VLAN & Trunking topic quiz, Skills assessments, and VLAN mismatch troubleshooting case.' },
      { stage: 'Lab', detail: 'Configure access ports, trunks, ROAS, and Layer 3 SVIs in PTL-0009, PTL-0010, PTL-0019, and PTL-0044.' },
    ],
    workedConcept: {
      title: 'Why an allowed-VLAN mismatch breaks inter-VLAN traffic',
      scenario: 'PCs in VLAN 20 reach local peers on Switch-1 but fail to ping their Router-on-a-Stick gateway on Switch-2.',
      steps: [
        'Run show interfaces trunk on both switches to compare allowed VLAN lists and native VLAN IDs.',
        'Verify VLAN 20 exists in show vlan brief on every transit switch along the trunk path.',
      ],
      outcome: 'Adding VLAN 20 to the trunk allowed list and database restores end-to-end ARP and gateway reachability.',
    },
    referenceSlug: 'vlan-configuration-reference',
    toolSlugs: ['vlan-configuration-generator', 'router-on-a-stick-generator', 'ip-addressing-planner', 'vlan-architecture-planner', 'vxlan-encapsulation-visualizer'],
    practiceSlugs: ['topic-vlan-trunk', 'skills-vlan-trunk', 'skills-inter-vlan', 'troubleshoot-vlan', 'ccna-v1-1-domain-2', 'ccna-v2-0-domain-2'],
    labIds: ['PTL-0009', 'PTL-0010', 'PTL-0018', 'PTL-0019', 'PTL-0044', 'PTL-0065', 'PTL-0080', 'PTL-0097'],
    docSlugs: ['vlan-and-8021q-trunking', 'cisco-ios-cheatsheet', 'ethernet-frames', 'access-port-vs-trunk-port-8021q', 'layer2-switch-vs-layer3-switch-vs-router'],
    sources: [
      { label: 'IEEE 802.1Q — Bridges and Bridged Networks', href: 'https://standards.ieee.org/' },
    ],
  },
  {
    slug: 'switching',
    title: 'Ethernet switching',
    seoTitle: 'Ethernet Switching Hub — STP Root Bridge, LACP & Layer 2 Labs | NetWaypoint',
    description:
      'Master MAC address learning, Rapid STP root bridge election, PortFast, BPDU Guard, and LACP EtherChannel with calculators, quizzes, and Packet Tracer labs.',
    summary: 'Design loop-free, redundant Layer 2 topologies using Rapid PVST+, PortFast/BPDU Guard, and LACP.',
    definition:
      'Ethernet switching forwards frames by learning source MAC addresses per port and VLAN while relying on Spanning Tree Protocol (STP/RSTP) and EtherChannel (LACP) to prevent loops and bundle uplinks.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review MAC learning, Bridge ID tie-breakers, and LACP modes in the STP & EtherChannel Reference.' },
      { stage: 'Calculate', detail: 'Predict root elections with the STP Root Bridge Calculator and convert MAC notations with the MAC Converter.' },
      { stage: 'Practice', detail: 'Test root-port selection and LACP troubleshooting in the STP & EtherChannel quiz and fault case.' },
      { stage: 'Lab', detail: 'Build and troubleshoot L2 switching topologies in PTL-0016, PTL-0006, PTL-0017, PTL-0045, and PTL-0046.' },
    ],
    workedConcept: {
      title: 'PVST+ Root Election with Extended System ID',
      scenario: 'Compare SW1 (priority 24576, MAC 0011.2233.4455) and SW2 (default 32768, MAC 0000.1111.2222) in VLAN 10.',
      steps: [
        'Effective Bridge ID priority = configured priority + VLAN ID.',
        'SW1 has 24576 + 10 = 24586; SW2 has 32768 + 10 = 32778.',
      ],
      outcome: 'SW1 becomes Root Bridge for VLAN 10 because 24586 < 32778 before MAC tie-breaking is ever reached.',
    },
    referenceSlug: 'stp-and-etherchannel-reference',
    toolSlugs: ['etherchannel-mismatch-checker', 'stp-root-bridge-calculator', 'stp-topology-simulator', 'mac-address-converter', 'vlan-configuration-generator'],
    practiceSlugs: ['topic-stp-etherchannel', 'troubleshoot-stp-lacp', 'srwe-practice-1', 'ccna-v1-1-domain-2', 'ccna-v2-0-domain-2'],
    labIds: ['PTL-0016', 'PTL-0006', 'PTL-0017', 'PTL-0045', 'PTL-0046', 'PTL-0049', 'PTL-0078', 'PTL-0079', 'PTL-0080', 'PTL-0081', 'PTL-0095'],
    docSlugs: ['spanning-tree-protocol-guide', 'mac-arp-forwarding', 'ethernet-frames'],
    sources: [
      { label: 'IEEE 802.1Q / 802.1AX Standards', href: 'https://standards.ieee.org/' },
    ],
  },
  {
    slug: 'routing',
    title: 'IP routing',
    seoTitle: 'IP Routing Hub — Static Routes, Summarization, AD & Packet Tracer Labs | NetWaypoint',
    description:
      'Understand longest-prefix matching, administrative distance, IPv4/IPv6 static and floating routes, and CIDR summarization with tools, quizzes, and labs.',
    summary: 'Forward packets across multi-hop networks using longest-prefix match, static routes, and route summaries.',
    definition:
      'IP routing selects the best path to each destination prefix by preferring the longest matching prefix length first, then comparing administrative distance and protocol metric across routing sources.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study longest-prefix matching, AD defaults, and IPv6 link-local next hops in the Static Routing Reference.' },
      { stage: 'Calculate', detail: 'Generate static/floating routes and check exact vs covering summaries with our Routing tools.' },
      { stage: 'Practice', detail: 'Complete the Static Routing quiz, Skills assessment, and Missing/Incorrect Route case.' },
      { stage: 'Lab', detail: 'Configure dual-stack static routes, floating backups, and multi-site routing in PTL-0001, PTL-0027, PTL-0028, and PTL-0048.' },
    ],
    workedConcept: {
      title: 'Floating static route failover using Administrative Distance',
      scenario: 'Keep traffic on primary ISP link (AD 1) unless it goes down, failing over automatically to backup (AD 5).',
      steps: [
        'Configure primary `ip route 0.0.0.0 0.0.0.0 203.0.113.1` (default AD 1).',
        'Configure backup `ip route 0.0.0.0 0.0.0.0 198.51.100.1 5` (higher AD 5 stays hidden while primary interface is up).',
      ],
      outcome: 'If the primary exit interface drops, IOS removes the AD 1 route and immediately installs the AD 5 route.',
    },
    referenceSlug: 'static-routing-reference',
    toolSlugs: ['route-lookup-practice', 'routing-table-lpm-simulator', 'static-route-generator', 'ip-route-summarization', 'ipv4-subnet-calculator', 'bgp-best-path-simulator', 'route-redistribution-visualizer', 'bgp-community-explorer'],
    practiceSlugs: ['topic-static-routing', 'skills-static-routing', 'troubleshoot-route'],
    labIds: ['PTL-0001', 'PTL-0014', 'PTL-0027', 'PTL-0028', 'PTL-0032', 'PTL-0048', 'PTL-0070', 'PTL-0071', 'PTL-0073', 'PTL-0077'],
    docSlugs: ['routing-fundamentals-and-lpm', 'cisco-ios-cheatsheet', 'ospf-vs-eigrp-vs-static-routing'],
    sources: [
      { label: 'RFC 1812 — Requirements for IP Version 4 Routers', href: 'https://www.rfc-editor.org/info/rfc1812/' },
    ],
  },
  {
    slug: 'ospf',
    title: 'OSPF routing',
    seoTitle: 'OSPF Routing Hub — Cost Calculator, Adjacency Troubleshooting & Labs | NetWaypoint',
    description:
      'Configure and troubleshoot OSPFv2 and OSPFv3: reference bandwidth costs, DR/BDR elections, passive interfaces, and neighbor states with Packet Tracer labs.',
    summary: 'Master single-area OSPFv2/v3 metric tuning, DR/BDR election, passive interfaces, and adjacency debugging.',
    definition:
      'Open Shortest Path First (OSPF) is a link-state interior gateway protocol using Dijkstra SPF trees and bandwidth-based costs to converge rapidly across IPv4 (OSPFv2) and IPv6 (OSPFv3) topologies.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review OSPF neighbor states, DR/BDR rules, and cost formulas in the OSPF Configuration Reference.' },
      { stage: 'Calculate', detail: 'Tune `auto-cost reference-bandwidth` and verify multi-hop costs in the OSPF Cost Calculator.' },
      { stage: 'Practice', detail: 'Run the 15-item OSPF quiz, OSPF Skills assessment, and OSPF Adjacency Failure case.' },
      { stage: 'Lab', detail: 'Build and fix OSPF topologies in PTL-0011, PTL-0029, PTL-0030, PTL-0031, and PTL-0034.' },
    ],
    workedConcept: {
      title: 'Why 100 Mbps and 1000 Mbps links tie under default OSPF cost',
      scenario: 'Both FastEthernet (100 Mbps) and GigabitEthernet (1000 Mbps) calculate cost 1 when reference bandwidth stays at 100 Mbps.',
      steps: [
        'Formula: cost = max(1, floor(reference_Mbps / interface_Mbps)).',
        'Raising `auto-cost reference-bandwidth 1000` (or `10000`) on every router gives Gi0/0 cost 1 (or 10) and Fa0/1 cost 10 (or 100).',
      ],
      outcome: 'OSPF now prefers Gigabit uplinks cleanly over FastEthernet backup paths.',
    },
    referenceSlug: 'ospf-configuration-reference',
    toolSlugs: ['ospf-configuration-generator', 'ospf-cost-calculator', 'subnet-wildcard-mask-calculator', 'static-route-generator', 'ospf-dijkstra-visualizer', 'ospf-lsdb-explorer'],
    practiceSlugs: ['topic-ospf', 'skills-ospf', 'skills-ospf-fhrp', 'troubleshoot-ospf'],
    labIds: ['PTL-0011', 'PTL-0029', 'PTL-0030', 'PTL-0031', 'PTL-0034', 'PTL-0061', 'PTL-0068', 'PTL-0069', 'PTL-0075', 'PTL-0092', 'PTL-0098'],
    docSlugs: ['ospf-deep-dive', 'cisco-ios-cheatsheet'],
    sources: [
      { label: 'RFC 2328 — OSPF Version 2', href: 'https://www.rfc-editor.org/info/rfc2328/' },
      { label: 'RFC 5340 — OSPF for IPv6', href: 'https://www.rfc-editor.org/info/rfc5340/' },
    ],
  },
  {
    slug: 'dhcp',
    title: 'DHCP',
    seoTitle: 'DHCP Hub — DORA Flow, IOS Pool Generator, Helper Relay & Labs | NetWaypoint',
    description:
      'Learn DHCPv4 DORA lease negotiation, excluded-address reservations, ip helper-address relays, DHCPv6, and DHCP Snooping with tools, explorer, and labs.',
    summary: 'Automate host IP assignment with IOS DHCP pools, relay agents across VLANs, and DHCP snooping defense.',
    definition:
      'Dynamic Host Configuration Protocol (DHCP) automates IPv4/IPv6 address, mask, gateway, and DNS assignment using a four-step Discover-Offer-Request-Acknowledge (DORA) exchange.',
    learningSequence: [
      { stage: 'Learn', detail: 'Watch DHCP DORA and relay packets in Network Explorer and review the DHCP Troubleshooting Checklist.' },
      { stage: 'Calculate', detail: 'Generate validated IOS DHCP pools, exclusions, and `ip helper-address` relays with the DHCP Generator.' },
      { stage: 'Practice', detail: 'Test DHCP & DNS concepts, DHCP/NAT skills, and the DHCP Relay/Exhaustion troubleshooting case.' },
      { stage: 'Lab', detail: 'Configure DHCP servers, multi-VLAN relays, stateful DHCPv6, and DHCP snooping in PTL-0012, PTL-0033, PTL-0038, and PTL-0052.' },
    ],
    workedConcept: {
      title: 'Why clients on VLAN 20 fail to reach a DHCP server on VLAN 10',
      scenario: 'Broadcast DHCPDISCOVER frames do not cross the Layer 3 router/SVI boundary by default.',
      steps: [
        'Configure `ip helper-address <dhcp-server-ip>` on the client-facing VLAN 20 gateway interface (SVI or router subinterface).',
        'Verify the server has a matching pool for VLAN 20 subnet and a return route to VLAN 20.',
      ],
      outcome: 'The relay converts the client broadcast into a unicast packet to UDP port 67 and delivers the lease back.',
    },
    referenceSlug: 'dhcp-troubleshooting-checklist',
    toolSlugs: ['dhcp-configuration-generator', 'ipv4-subnet-calculator', 'tcp-udp-port-reference'],
    practiceSlugs: ['topic-dhcp-dns', 'skills-dhcp-nat', 'troubleshoot-dhcp'],
    labIds: ['PTL-0012', 'PTL-0033', 'PTL-0038', 'PTL-0052', 'PTL-0059', 'PTL-0091', 'PTL-0097'],
    docSlugs: ['cisco-ios-cheatsheet', 'troubleshooting'],
    sources: [
      { label: 'RFC 2131 — Dynamic Host Configuration Protocol', href: 'https://www.rfc-editor.org/info/rfc2131/' },
    ],
  },
  {
    slug: 'access-control-lists',
    title: 'Access control lists',
    seoTitle: 'Cisco ACL Hub — Wildcard Masks, Extended ACL Generator & Labs | NetWaypoint',
    description:
      'Build and troubleshoot Cisco IOS standard and extended IPv4 ACLs with wildcard mask calculators, traffic-matrix labs, and security quizzes.',
    summary: 'Filter IPv4 traffic precisely using top-down first-match ACE ordering, wildcard masks, and interface placement.',
    definition:
      'Cisco IOS Access Control Lists (ACLs) evaluate packet headers sequentially against permit/deny entries using wildcard bitmasks (0 = match, 1 = ignore) and end with an implicit deny all rule.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review standard vs extended placement rules and wildcard inversion in the ACL Wildcard Mask Cheat Sheet.' },
      { stage: 'Calculate', detail: 'Convert masks with the Wildcard Mask Calculator and prototype rules in the Cisco ACL Generator.' },
      { stage: 'Practice', detail: 'Test ACL ordering and L2 security in the ACL topic quiz, Skills set, and ACL fault case.' },
      { stage: 'Lab', detail: 'Implement and debug real traffic matrices in PTL-0013, PTL-0041, PTL-0042, PTL-0050, and PTL-0051.' },
    ],
    workedConcept: {
      title: 'Standard vs Extended ACL placement',
      scenario: 'Block HTTP traffic from Workstation VLAN 10 to Server 10.0.50.10 without breaking other server access.',
      steps: [
        'Use an Extended ACL (`ip access-list extended`) because standard ACLs cannot filter destination IP or TCP port 80.',
        'Place the Extended ACL close to the source (VLAN 10 inbound gateway) to drop unwanted traffic early.',
      ],
      outcome: 'Standard ACLs go near the destination (source-only filter); Extended ACLs go near the source.',
    },
    referenceSlug: 'acl-wildcard-mask-cheat-sheet',
    toolSlugs: ['wildcard-acl-practice', 'cisco-acl-generator', 'ipv6-acl-generator', 'acl-packet-evaluator', 'subnet-wildcard-mask-calculator', 'ip-range-to-cidr', 'tcp-udp-port-reference'],
    practiceSlugs: ['topic-acl-security', 'skills-acl-l2', 'troubleshoot-acl-port'],
    labIds: ['PTL-0013', 'PTL-0041', 'PTL-0042', 'PTL-0050', 'PTL-0051', 'PTL-0062', 'PTL-0099'],
    docSlugs: ['cisco-ios-cheatsheet', 'standard-acl-vs-extended-acl'],
    sources: [
      { label: 'Cisco IP access lists', href: 'https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/security-vpn/security-vpn/m_sec-access-list-ov-0.html' },
    ],
  },
  {
    slug: 'network-security',
    title: 'Network security',
    seoTitle: 'Network Security Hub — SSH, Port Security, DAI, DHCP Snooping & Labs | NetWaypoint',
    description:
      'Harden Cisco switches and management planes with SSHv2, Port Security, DHCP Snooping, Dynamic ARP Inspection, and ACLs using guides, quizzes, and Packet Tracer labs.',
    summary: 'Secure management access and Layer 2 edge ports against spoofing, rogue DHCP, and unauthorized MACs.',
    definition:
      'Campus network security combines encrypted device administration (SSHv2), Layer 2 access controls (Port Security, DHCP Snooping, DAI), and Layer 3 traffic filtering.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review SSH, port-security violation modes, and DAI trust rules in the Cisco IOS Security Reference.' },
      { stage: 'Calculate', detail: 'Generate strong lab secrets locally with the Web Crypto Password Generator and prototype ACLs.' },
      { stage: 'Practice', detail: 'Complete the Device Setup & SSH and ACL/L2 Security skills assessments plus CCNA Security Domain 5.' },
      { stage: 'Lab', detail: 'Harden switches and troubleshoot security violations in PTL-0003, PTL-0004, PTL-0007, PTL-0038, PTL-0039, PTL-0040, and PTL-0053.' },
    ],
    workedConcept: {
      title: 'Layer 2 defense chain: DHCP Snooping feeds Dynamic ARP Inspection',
      scenario: 'Prevent rogue DHCP servers and ARP spoofing on access VLAN 10.',
      steps: [
        'Enable `ip dhcp snooping` and `ip dhcp snooping vlan 10`, marking only legitimate uplink trunks `ip dhcp snooping trust`.',
        'Enable `ip arp inspection vlan 10` so the switch checks ARP packets against the DHCP snooping binding table.',
      ],
      outcome: 'Untrusted access ports cannot spoof gateway MACs or hand out unauthorized IP leases.',
    },
    referenceSlug: 'cisco-ios-security-command-reference',
    toolSlugs: ['switch-hardening-ssh-generator', 'password-generator', 'cisco-acl-generator', 'mac-address-converter', 'network-config-compliance-checker'],
    practiceSlugs: ['skills-device-ssh', 'skills-acl-l2', 'ccna-v1-1-domain-5', 'network-plus-domain-4', 'ccst-networking-domain-5'],
    labIds: ['PTL-0003', 'PTL-0004', 'PTL-0007', 'PTL-0038', 'PTL-0039', 'PTL-0040', 'PTL-0053', 'PTL-0063', 'PTL-0081', 'PTL-0086', 'PTL-0087', 'PTL-0089', 'PTL-0099'],
    docSlugs: ['security-fundamentals', 'cisco-ios-cheatsheet'],
    sources: [
      { label: 'CCNA Security Fundamentals Objectives', href: 'https://learningnetwork.cisco.com/s/ccna-exam-topics' },
    ],
  },
  {
    slug: 'network-fundamentals',
    title: 'Network fundamentals',
    seoTitle: 'Network Fundamentals Hub — OSI Model, Binary Math, ARP & Beginner Labs | NetWaypoint',
    description:
      'Start networking with the OSI and TCP/IP models, encapsulation, MAC/ARP forwarding, binary/hex math, and beginner Cisco Packet Tracer labs.',
    summary: 'Build core intuition for OSI/TCP-IP layers, Ethernet framing, ARP resolution, and Cisco IOS CLI basics.',
    definition:
      'Network fundamentals explain how application data is encapsulated into segments, packets, frames, and signals across Ethernet links using MAC addresses, ARP, and IP addressing.',
    learningSequence: [
      { stage: 'Learn', detail: 'Read OSI/TCP-IP Models, Encapsulation & PDUs, and the OSI & Binary Reference Chart.' },
      { stage: 'Calculate', detail: 'Practice binary/hex conversion and MAC formats using the Number Base and MAC Converters.' },
      { stage: 'Practice', detail: 'Test your foundation in the Binary & Hex drill and Introduction to Networks (ITN) course exams.' },
      { stage: 'Lab', detail: 'Start with PTL-0008 (first IOS commands), PTL-0016 (MAC & ARP), and PTL-0024 (CDP discovery).' },
    ],
    workedConcept: {
      title: 'How ARP and default gateway forwarding work together',
      scenario: 'Host A (192.168.1.10/24) sends an HTTP packet to web server 198.51.100.20.',
      steps: [
        'Host A compares 198.51.100.20 against its /24 subnet, sees it is remote, and selects its default gateway (192.168.1.1).',
        'Host A uses ARP to resolve the gateway MAC address—not the remote server MAC—and encapsulates the IP packet in an Ethernet frame.',
      ],
      outcome: 'The Layer 3 IP destination stays 198.51.100.20 end-to-end while Layer 2 MAC addresses change at every routed hop.',
    },
    referenceSlug: 'osi-model-and-binary-reference-chart',
    toolSlugs: ['number-base-converter', 'binary-to-dotted-decimal', 'binary-conversion-practice', 'mac-address-converter', 'bandwidth-transfer-calculator', 'packet-header-explorer', 'tcp-sliding-window-visualizer', 'tcp-congestion-control-simulator'],
    practiceSlugs: ['topic-binary-hex', 'itn-practice-1', 'itn-practice-2', 'ccna-v1-1-domain-1', 'ccst-networking-domain-1', 'network-plus-domain-1'],
    labIds: ['PTL-0008', 'PTL-0016', 'PTL-0014', 'PTL-0024', 'PTL-0058'],
    docSlugs: ['networking-today', 'osi-tcpip-models', 'encapsulation-and-pdus', 'physical-layer-media', 'mac-arp-forwarding', 'number-systems', 'tcp-handshake', 'tcp-vs-udp-comparison', 'getting-started', 'installation', 'provenance-and-licensing'],
    sources: [
      { label: 'RFC 826 — Address Resolution Protocol (ARP)', href: 'https://www.rfc-editor.org/info/rfc826/' },
      { label: 'RFC 1122 — Requirements for Internet Hosts', href: 'https://www.rfc-editor.org/info/rfc1122/' },
    ],
  },
  {
    slug: 'ip-services',
    title: 'IP services',
    seoTitle: 'IP Services Hub — NAT/PAT, DNS, NTP, Syslog, Ports & Packet Tracer Labs | NetWaypoint',
    description:
      'Configure and verify essential network services: NAT/PAT translation, DNS records, NTP time sync, Syslog monitoring, TFTP backups, and TCP/UDP ports.',
    summary: 'Master edge NAT/PAT, DNS resolution, NTP/Syslog management, and standard TCP/UDP port assignments.',
    definition:
      'IP services provide address translation (NAT/PAT), name resolution (DNS), lease assignment (DHCP), time synchronization (NTP), centralized logging (Syslog), and gateway redundancy (FHRP).',
    learningSequence: [
      { stage: 'Learn', detail: 'Explore DNS, HTTPS, NAT, NTP, and Syslog flows in Network Explorer and check the TCP/UDP Ports Cheat Sheet.' },
      { stage: 'Calculate', detail: 'Look up transport protocols in the TCP/UDP Port Reference and calculate file transfer times.' },
      { stage: 'Practice', detail: 'Complete the NAT & PAT quiz, DHCP & DNS quiz, and DNS/NAT troubleshooting case.' },
      { stage: 'Lab', detail: 'Configure PAT, static NAT, DNS/HTTP, NTP/Syslog, HSRP, and TFTP in PTL-0020–PTL-0023, PTL-0025, PTL-0032, and PTL-0043.' },
    ],
    workedConcept: {
      title: 'Why inside/outside NAT interfaces matter for PAT overload',
      scenario: 'Internal RFC 1918 hosts fail to reach the internet even though `ip nat inside source list 1 interface Gi0/1 overload` is present.',
      steps: [
        'Inspect `show ip nat translations` and `show ip nat statistics`.',
        'Confirm `ip nat inside` is applied on the LAN gateway interface and `ip nat outside` on the WAN exit interface.',
      ],
      outcome: 'Without both interface roles assigned, IOS never triggers address translation.',
    },
    referenceSlug: 'tcp-udp-ports-cheat-sheet',
    toolSlugs: ['tcp-udp-port-reference', 'dhcp-configuration-generator', 'bandwidth-transfer-calculator'],
    practiceSlugs: ['topic-nat-pat', 'topic-dhcp-dns', 'topic-wan-vpn-qos', 'troubleshoot-dns-nat', 'ccna-v1-1-domain-4'],
    labIds: ['PTL-0020', 'PTL-0021', 'PTL-0022', 'PTL-0023', 'PTL-0025', 'PTL-0032', 'PTL-0037', 'PTL-0043', 'PTL-0060', 'PTL-0064', 'PTL-0083', 'PTL-0084', 'PTL-0085'],
    docSlugs: ['udp-port-numbers', 'application-protocols', 'qos-and-network-performance', 'cisco-ios-cheatsheet'],
    sources: [
      { label: 'IANA Service Name & Port Number Registry', href: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml' },
      { label: 'RFC 3022 — Traditional IP Network Address Translator (NAT)', href: 'https://www.rfc-editor.org/info/rfc3022/' },
    ],
  },
  {
    slug: 'troubleshooting',
    title: 'Network troubleshooting',
    seoTitle: 'Network Troubleshooting Hub — Structured Workflow, Cases & Labs | NetWaypoint',
    description:
      'Diagnose gateway, VLAN, STP, LACP, routing, OSPF, DHCP, NAT, and ACL faults systematically with interactive troubleshooting cases and Packet Tracer labs.',
    summary: 'Isolate Layer 1–7 faults faster using repeatable OSI isolation, Cisco show commands, and diagnostic cases.',
    definition:
      'Structured network troubleshooting maps user symptoms to exact OSI layers, verifies interface state and control-plane tables (`show ip interface brief`, `show vlan`, `show ip route`), and isolates a single root cause before editing config.',
    learningSequence: [
      { stage: 'Learn', detail: 'Read the Troubleshooting Guide and keep the Packet Tracer Troubleshooting Checklist handy.' },
      { stage: 'Calculate', detail: 'Rule out subnet boundary, mask mismatch, and overlap faults using the IPv4 Subnet and Overlap tools.' },
      { stage: 'Practice', detail: 'Solve all 8 interactive Troubleshooting Cases in Practice Center to diagnose realistic CLI exhibits.' },
      { stage: 'Lab', detail: 'Debug live broken topologies in PTL-0037 through PTL-0055 including the integrated capstone challenge PTL-0055.' },
    ],
    workedConcept: {
      title: 'Four-command isolation sequence when a host cannot reach a remote server',
      scenario: 'A workstation receives no reply when pinging a server across two routers.',
      steps: [
        '1. Host IP/Mask/Gateway: check local subnet math and ping default gateway.',
        '2. Layer 2 path: check `show vlan brief`, `show interfaces trunk`, and `show spanning-tree` for blocked or mismatched VLANs.',
        '3. Layer 3 routing: run `show ip route` on every hop in both forward and return directions.',
        '4. Policy & NAT: inspect `show access-lists` hit counters and `show ip nat translations`.',
      ],
      outcome: 'Checking both forward and return paths pinpoints asymmetric routing, missing relays, or silent ACL drops.',
    },
    referenceSlug: 'packet-tracer-troubleshooting-checklist',
    toolSlugs: ['ios-cli-command-practice', 'ipv4-subnet-calculator', 'subnet-overlap-checker', 'ip-address-classifier', 'packet-capture-analyzer'],
    practiceSlugs: ['troubleshoot-gateway', 'troubleshoot-vlan', 'troubleshoot-route', 'troubleshoot-ospf', 'network-plus-domain-5'],
    labIds: ['PTL-0014', 'PTL-0031', 'PTL-0041', 'PTL-0043', 'PTL-0044', 'PTL-0047', 'PTL-0055', 'PTL-0056', 'PTL-0057', 'PTL-0072', 'PTL-0093'],
    docSlugs: ['troubleshooting', 'network-troubleshooting-method', 'icmp-diagnostics', 'wireshark-packet-analysis-guide', 'cisco-ios-cheatsheet'],
    sources: [
      { label: 'Cisco IOS command line basics', href: 'https://www.cisco.com/en/US/docs/ios-xml/ios/fundamentals/configuration/15-2s/cf-cli-basics.pdf' },
    ],
  },
  {
    slug: 'nat-pat',
    title: 'NAT and PAT',
    seoTitle: 'NAT & PAT Hub — Static NAT, PAT Overload, CGNAT & Packet Tracer Labs | NetWaypoint',
    description:
      'Master IPv4 Network Address Translation (NAT), Port Address Translation (PAT overload), inside/outside roles, static NAT publishing, and troubleshooting labs.',
    summary: 'Translate RFC 1918 private addresses cleanly with Static NAT, Dynamic PAT overload, and CGNAT concepts.',
    definition:
      'Network Address Translation (NAT, RFC 3022) rewrites private IPv4 source or destination addresses across inside/outside router boundaries, while PAT (NAT Overload) multiplexes many inside hosts onto a single public WAN IP via unique TCP/UDP ports.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study Inside/Outside Local/Global terminology and Cisco IOS NAT order of operations in the NAT & PAT Guide.' },
      { stage: 'Calculate', detail: 'Verify inside private ranges and ACL wildcards using the Subnet & Wildcard Mask and IP Address Classifier tools.' },
      { stage: 'Practice', detail: 'Drill address translation scenarios in the NAT & PAT topic quiz and DNS/NAT troubleshooting case.' },
      { stage: 'Lab', detail: 'Configure PAT overload, inside server publishing, and fault fixes in PTL-0020, PTL-0021, and PTL-0043.' },
    ],
    workedConcept: {
      title: 'Fixing missing NAT translations in PAT overload',
      scenario: 'Internal 192.168.10.0/24 clients cannot reach external web servers even though an edge PAT rule is configured.',
      steps: [
        'Verify `ip nat inside` is configured on the LAN/subinterface and `ip nat outside` is configured on the WAN interface.',
        'Confirm the translation ACL permits `192.168.10.0 0.0.0.255` and the edge router holds a valid default route out the WAN interface.',
      ],
      outcome: 'Active `tcp` and `icmp` entries populate inside `show ip nat translations` with translated Inside Global addresses.',
    },
    referenceSlug: 'nat-pat-configuration-cheat-sheet',
    toolSlugs: ['nat-pat-configuration-generator', 'subnet-wildcard-mask-calculator', 'ip-address-classifier', 'ipv4-subnet-calculator'],
    practiceSlugs: ['topic-nat-pat', 'skills-dhcp-nat', 'troubleshoot-dns-nat'],
    labIds: ['PTL-0020', 'PTL-0021', 'PTL-0043', 'PTL-0083', 'PTL-0084', 'PTL-0086', 'PTL-0090', 'PTL-0096'],
    docSlugs: ['nat-pat-and-cgnat-guide', 'ipv4-address-anatomy'],
    sources: [
      { label: 'RFC 3022 — Traditional IP Network Address Translator (NAT)', href: 'https://www.rfc-editor.org/info/rfc3022/' },
      { label: 'RFC 6598 — IANA CGNAT Shared Space', href: 'https://www.rfc-editor.org/info/rfc6598/' },
    ],
  },
  {
    slug: 'wireless',
    title: 'Wireless and RF networking',
    seoTitle: 'Wireless & 802.11 Wi-Fi Hub — RF Channels, WPA2/WPA3, WLC & Labs | NetWaypoint',
    description:
      'Learn 2.4/5/6 GHz Wi-Fi frequency bands, non-overlapping 1/6/11 channel plans, CAPWAP controllers, guest VLAN isolation, and WPA2/WPA3 security.',
    summary: 'Design non-overlapping RF cells, separate corporate and guest wireless VLANs, and secure WLANs cleanly.',
    definition:
      'Enterprise wireless LANs (IEEE 802.11) carry Ethernet traffic over shared half-duplex radio spectrum using CSMA/CA contention, non-overlapping channels, WPA2/WPA3 encryption, and autonomous or CAPWAP controller management.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study 2.4/5/6 GHz channels, RSSI/SNR, CAPWAP, and WPA2/WPA3 in the Wireless RF & 802.11 Guide.' },
      { stage: 'Calculate', detail: 'Plan non-overlapping VLANs and DHCP scopes with the IP Addressing Planner and DHCP Config Generator.' },
      { stage: 'Practice', detail: 'Complete the Automation & Wireless Fundamentals drill and CCNA v2.0 Domain 1 & 2 assessments.' },
      { stage: 'Lab', detail: 'Configure WPA2-PSK APs and multi-VLAN guest ACL isolation in PTL-0035 and PTL-0036.' },
    ],
    workedConcept: {
      title: 'Preventing guest Wi-Fi clients from pivoting onto internal corporate servers',
      scenario: 'A shared branch AP broadcasts Staff (VLAN 10) and Guest (VLAN 20) SSIDs.',
      steps: [
        'Map each SSID to its dedicated VLAN over an 802.1Q trunk to the multilayer switch or router.',
        'Apply an inbound Extended ACL on the Guest VLAN gateway blocking RFC 1918 internal subnets before permitting internet egress.',
      ],
      outcome: 'Guest clients obtain DHCP leases and reach external web resources without accessing internal LANs.',
    },
    referenceSlug: 'wireless-80211-channel-security-cheat-sheet',
    toolSlugs: ['wifi-channel-planner', 'dhcp-configuration-generator', 'vlan-configuration-generator', 'ip-addressing-planner', 'wifi-coverage-heatmap-designer'],
    practiceSlugs: ['topic-wireless-rf', 'topic-automation-wireless', 'srwe-practice-2', 'ccna-v2-0-domain-1'],
    labIds: ['PTL-0035', 'PTL-0036', 'PTL-0066', 'PTL-0067', 'PTL-0088', 'PTL-0089', 'PTL-0090'],
    docSlugs: ['wireless-rf-and-80211-guide', 'physical-layer-media', 'wpa2-personal-vs-wpa2-enterprise-8021x'],
    sources: [
      { label: 'IEEE 802.11 Wireless LAN Standards', href: 'https://standards.ieee.org/' },
      { label: 'RFC 5415 — CAPWAP Protocol Specification', href: 'https://www.rfc-editor.org/info/rfc5415/' },
    ],
  },
  {
    slug: 'fhrp-redundancy',
    title: 'First-hop redundancy (HSRP/VRRP)',
    seoTitle: 'FHRP Redundancy Hub — HSRP, VRRP, Virtual MACs & Failover Labs | NetWaypoint',
    description:
      'Eliminate single-router gateway outages using HSRP and VRRP virtual IPs, priority preemption, interface tracking, and Packet Tracer failover labs.',
    summary: 'Eliminate single-point gateway failures with shared HSRP/VRRP virtual IPs, priorities, and deterministic failover.',
    definition:
      'First Hop Redundancy Protocols (FHRPs) such as Cisco HSRP and standards-based VRRP present a shared virtual IP and virtual MAC address to LAN hosts so a standby router transparently takes over forwarding if the active gateway fails.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review Active/Standby priorities, preemption, and virtual MAC addressing in the HSRP & VRRP Reference.' },
      { stage: 'Calculate', detail: 'Plan dual-router interface addressing and backup route AD behavior with the Static Route Generator.' },
      { stage: 'Practice', detail: 'Test FHRP gateway failover questions in CCNA Domain 3 and SRWE Practice 2.' },
      { stage: 'Lab', detail: 'Simulate live Active-to-Standby failover and recovery in PTL-0032 and PTL-0028.' },
    ],
    workedConcept: {
      title: 'Why preemption is needed to return traffic to a recovered primary gateway',
      scenario: 'R1 (priority 150) reloads and R2 (priority 100) takes the Active HSRP role for VLAN 10.',
      steps: [
        'Without `standby 10 preempt`, R1 remains Standby even after booting back up cleanly.',
        'Enabling `standby 10 preempt` restores R1 to Active automatically once its LAN/WAN path recovers.',
      ],
      outcome: 'Traffic stays pinned to the preferred primary router cleanly without changing client default gateways.',
    },
    referenceSlug: 'hsrp-vrrp-reference',
    toolSlugs: ['hsrp-vrrp-generator', 'static-route-generator', 'ipv4-subnet-calculator', 'ip-addressing-planner', 'hsrp-vrrp-failover-simulator', 'network-redundancy-planner', 'network-availability-calculator'],
    practiceSlugs: ['skills-ospf-fhrp', 'troubleshoot-fhrp-wan', 'srwe-practice-2', 'ccna-v1-1-domain-3', 'ccna-v2-0-domain-3'],
    labIds: ['PTL-0032', 'PTL-0028', 'PTL-0019', 'PTL-0082'],
    docSlugs: ['routing-fundamentals-and-lpm', 'cisco-ios-cheatsheet', 'hsrp-vs-vrrp-vs-glbp'],
    sources: [
      { label: 'RFC 2281 — Cisco Hot Standby Router Protocol (HSRP)', href: 'https://www.rfc-editor.org/info/rfc2281/' },
      { label: 'RFC 5798 — Virtual Router Redundancy Protocol (VRRPv3)', href: 'https://www.rfc-editor.org/info/rfc5798/' },
    ],
  },
  {
    slug: 'wan-vpn',
    title: 'WAN and VPN tunneling (GRE/IPsec)',
    seoTitle: 'WAN & VPN Hub — GRE Tunnels, IPsec IKEv1/IKEv2, MTU & Security Labs | NetWaypoint',
    description:
      'Design site-to-site GRE and IPsec VPN tunnels, compare AH vs ESP, calculate inner tunnel MTU/MSS, and connect multi-site enterprise branches safely.',
    summary: 'Interconnect remote branches over untrusted WANs with GRE overlays, IPsec ESP encryption, and clean MTU math.',
    definition:
      'Site-to-site VPN and overlay architectures encapsulate internal enterprise packets across public WAN backbones using GRE (supporting multicast dynamic routing) and cryptographic IPsec ESP security associations.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study GRE vs IPsec vs GRE-over-IPsec and Phase 1/2 IKE in the VPN, GRE & IPsec Architecture Guide.' },
      { stage: 'Calculate', detail: 'Compute WAN point-to-point prefixes and transfer rates using the VLSM and Bandwidth calculators.' },
      { stage: 'Practice', detail: 'Assess WAN and VPN readiness in ENSA Practice 1 and CCNA v2.0 Domain 4.' },
      { stage: 'Lab', detail: 'Reinforce multi-site branch routing and perimeter DMZ isolation in PTL-0048, PTL-0054, and PTL-0051.' },
    ],
    workedConcept: {
      title: 'Preventing GRE recursive routing loops (%TUN-5-RECURDOWN)',
      scenario: 'OSPF running inside `Tunnel0` advertises the WAN exit subnet where the GRE tunnel destination IP resides.',
      steps: [
        'Remove the outer WAN link IP from the OSPF `network` statement carried over `Tunnel0`.',
        'Keep a distinct underlay static/ISP route solely for the GRE tunnel source/destination endpoints.',
      ],
      outcome: 'The GRE tunnel remains stably `up/up` while dynamic OSPF routes branch LANs over the overlay.',
    },
    referenceSlug: 'gre-ipsec-vpn-reference',
    toolSlugs: ['mtu-mss-overhead-calculator', 'static-route-generator', 'vlsm-calculator', 'bandwidth-transfer-calculator', 'qos-queue-simulator', 'fiber-link-budget-calculator', 'network-capacity-planner'],
    practiceSlugs: ['topic-wan-vpn-qos', 'troubleshoot-fhrp-wan', 'ensa-practice-1', 'ccna-v2-0-domain-4', 'ccna-v1-1-domain-5'],
    labIds: ['PTL-0048', 'PTL-0054', 'PTL-0051', 'PTL-0074', 'PTL-0075', 'PTL-0076', 'PTL-0077'],
    docSlugs: ['vpn-gre-and-ipsec-architecture', 'cloud-networking-fundamentals'],
    sources: [
      { label: 'RFC 2784 — Generic Routing Encapsulation (GRE)', href: 'https://www.rfc-editor.org/info/rfc2784/' },
      { label: 'RFC 4301 — Security Architecture for IP (IPsec)', href: 'https://www.rfc-editor.org/info/rfc4301/' },
    ],
  },
  {
    slug: 'network-management',
    title: 'Network monitoring and management',
    seoTitle: 'Network Management Hub — NTP, Syslog Severities, SNMPv3, CDP & TFTP | NetWaypoint',
    description:
      'Centralize operational visibility with NTP clock sync, RFC 5424 Syslog severity traps, SNMPv3 authPriv, CDP neighbor discovery, and TFTP backups.',
    summary: 'Operate switches and routers reliably using NTP timestamps, Syslog traps, SNMPv3 monitoring, and config backups.',
    definition:
      'Network management protocols separate monitoring and change control from user traffic, ensuring synchronized event logs (NTP + Syslog), structured telemetry (SNMPv3), neighbor inventories (CDP/LLDP), and recoverable configuration backups (TFTP/SCP).',
    learningSequence: [
      { stage: 'Learn', detail: 'Master Syslog 0–7 severity numbers, NTP strata, and SNMPv3 security levels in the Network Management Guide.' },
      { stage: 'Calculate', detail: 'Check standard UDP management ports (123, 161/162, 514, 69) in the TCP/UDP Port Reference.' },
      { stage: 'Practice', detail: 'Verify monitoring and management scenarios in ENSA Practice 2 and CCNA v2.0 Domain 5.' },
      { stage: 'Lab', detail: 'Configure NTP/Syslog, TFTP disaster recovery, CDP audits, and management VLANs in PTL-0023, PTL-0024, PTL-0025, and PTL-0053.' },
    ],
    workedConcept: {
      title: 'Capturing interface UP/DOWN transitions (`%LINEPROTO-5-UPDOWN`) cleanly',
      scenario: 'A switch configured with `logging trap warnings` (`4`) is missing interface up/down alerts on the Syslog server.',
      steps: [
        'Recognize `%LINEPROTO-5-UPDOWN` carries severity level `5` (`notifications`).',
        'Raise logging threshold to `logging trap informational` (`6`) and enable `service timestamps log datetime msec`.',
      ],
      outcome: 'The Syslog collector receives timestamped link state events aligned to synchronized NTP time.',
    },
    referenceSlug: 'snmp-syslog-ntp-aaa-cheat-sheet',
    toolSlugs: ['syslog-ntp-snmp-generator', 'tcp-udp-port-reference', 'bandwidth-transfer-calculator', 'password-generator', 'network-rack-designer', 'syslog-timeline-analyzer'],
    practiceSlugs: ['ensa-practice-2', 'ccna-v2-0-domain-5', 'ccna-v1-1-domain-4', 'network-plus-domain-3'],
    labIds: ['PTL-0023', 'PTL-0024', 'PTL-0025', 'PTL-0053', 'PTL-0058', 'PTL-0064', 'PTL-0085'],
    docSlugs: ['network-management-snmp-syslog-ntp', 'cisco-ios-cheatsheet'],
    sources: [
      { label: 'RFC 5424 — The Syslog Protocol', href: 'https://www.rfc-editor.org/info/rfc5424/' },
      { label: 'RFC 5905 — Network Time Protocol v4', href: 'https://www.rfc-editor.org/info/rfc5905/' },
    ],
  },
  {
    slug: 'ipv6-routing',
    title: 'IPv6 routing and services',
    seoTitle: 'IPv6 Routing & Services Hub — Static Routes, OSPFv3, DHCPv6 & SLAAC | NetWaypoint',
    description:
      'Build end-to-end routed IPv6 and dual-stack networks covering link-local next hops, OSPFv3 Area 0, stateful DHCPv6, and neighbor troubleshooting.',
    summary: 'Route 128-bit prefixes across enterprise WANs using link-local next hops, OSPFv3, SLAAC, and DHCPv6.',
    definition:
      'IPv6 Layer 3 routing replaces IPv4 broadcast adjacencies with multicast link-local communications (`ff02::5` for OSPFv3, `fe80::` next-hops) and pairs SLAAC or stateful DHCPv6 for automated endpoint configuration.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review GUA, Link-Local, M/O flags, and OSPFv3 principles in the IPv6 Types & OSPFv3 guides.' },
      { stage: 'Calculate', detail: 'Normalize prefixes and generate IPv6 static routes with the IPv6 CIDR and Static Route tools.' },
      { stage: 'Practice', detail: 'Complete the Dual-Stack skills assessment and CCNA v2.0 Domain 3 routing exam.' },
      { stage: 'Lab', detail: 'Deploy OSPFv3, stateful DHCPv6, dual-stack branches, and static IPv6 debugging in PTL-0027, PTL-0033, PTL-0034, and PTL-0054.' },
    ],
    workedConcept: {
      title: 'Why an IPv6 link-local static route requires an exit interface',
      scenario: 'Configuring `ipv6 route 2001:db8:20::/64 fe80::2` fails or is rejected by Cisco IOS.',
      steps: [
        'Every active router interface shares the same `fe80::/10` link-local scope prefix.',
        'Specify both exit interface and neighbor link-local IP: `ipv6 route 2001:db8:20::/64 Gi0/1 fe80::2`.',
      ],
      outcome: 'The router resolves Neighbor Discovery on `Gi0/1` immediately and installs the static route.',
    },
    referenceSlug: 'ipv6-routing-services-reference',
    toolSlugs: ['ipv6-addressing-practice', 'ipv6-acl-generator', 'static-route-generator', 'ipv6-cidr-calculator', 'ipv6-subnet-calculator', 'ipv6-migration-planner'],
    practiceSlugs: ['skills-dual-stack', 'topic-ipv6-addressing', 'ccna-v2-0-domain-3'],
    labIds: ['PTL-0027', 'PTL-0033', 'PTL-0034', 'PTL-0054', 'PTL-0062', 'PTL-0071', 'PTL-0091', 'PTL-0092', 'PTL-0093', 'PTL-0100'],
    docSlugs: ['ipv6-address-types', 'ospf-deep-dive'],
    sources: [
      { label: 'RFC 5340 — OSPF for IPv6 (OSPFv3)', href: 'https://www.rfc-editor.org/info/rfc5340/' },
      { label: 'RFC 8415 — Dynamic Host Configuration Protocol for IPv6 (DHCPv6)', href: 'https://www.rfc-editor.org/info/rfc8415/' },
    ],
  },
  {
    slug: 'network-automation',
    title: 'Network automation and programmability',
    seoTitle: 'Network Automation Hub — JSON, YAML, REST APIs, SDN & Ansible | NetWaypoint',
    description:
      'Learn controller-based SDN planes, JSON and YAML data serialization, HTTP CRUD REST APIs, idempotent Ansible playbooks, and CCNA automation concepts.',
    summary: 'Master SDN architectures, JSON/YAML payloads, REST CRUD verbs, and idempotent automation workflows.',
    definition:
      'Network automation replaces manual switch-by-switch CLI changes with structured data models (JSON, YAML), programmable RESTCONF/NETCONF/REST APIs, and agentless configuration tools like Ansible and Terraform.',
    learningSequence: [
      { stage: 'Learn', detail: 'Read Network Automation, REST APIs & Ansible alongside the CCNA v1.1 vs v2.0 Transition Guide.' },
      { stage: 'Calculate', detail: 'Practice clean structured IP planning and CSV/JSON exports in the IP Addressing Planner.' },
      { stage: 'Practice', detail: 'Test JSON, YAML, REST CRUD, and Ansible questions in Topic Automation & CCNA v1.1 Domain 6.' },
      { stage: 'Lab', detail: 'Pair automation readiness with consistent TFTP config baselines and SSHv2 management in PTL-0025 and PTL-0053.' },
    ],
    workedConcept: {
      title: 'Separating SDN Control, Data, and Management Planes',
      scenario: 'An enterprise moves from standalone campus switches to a controller-managed fabric.',
      steps: [
        'Northbound HTTPS/REST APIs accept high-level business policy intents from scripts or portals.',
        'The SDN controller translates policy over Southbound APIs (NETCONF/RESTCONF) without altering hardware Data Plane ASIC forwarding.',
      ],
      outcome: 'Operators gain centralized visibility and repeatable configuration compliance across hundreds of switches.',
    },
    referenceSlug: 'network-automation-json-yaml-rest-cheat-sheet',
    toolSlugs: ['json-yaml-rest-inspector', 'ip-addressing-planner', 'number-base-converter'],
    practiceSlugs: ['topic-automation-wireless', 'ccna-v1-1-domain-6', 'ensa-practice-2'],
    labIds: ['PTL-0025', 'PTL-0053'],
    docSlugs: ['network-automation-apis-and-ansible', 'ccna-v1-1-vs-v2-0-transition-guide'],
    sources: [
      { label: 'RFC 8259 — JSON Data Interchange Format', href: 'https://www.rfc-editor.org/info/rfc8259/' },
      { label: 'RFC 8040 — RESTCONF Protocol', href: 'https://www.rfc-editor.org/info/rfc8040/' },
    ],
  },
  {
    slug: 'ai-netops',
    title: 'AI in network operations',
    seoTitle: 'AI in Network Operations Hub — CCNA v2.0 Domain 5, RAG & Safety | NetWaypoint',
    description:
      'Prepare for CCNA 200-301 v2.0 Domain 5 covering agentic AI workflows, telemetry grounding (RAG), secret sanitization, and human-in-the-loop change validation.',
    summary: 'Apply AI assistants safely to telemetry triage, config drafting, and CCNA v2.0 Domain 5 governance.',
    definition:
      'AI-assisted NetOps combines predictive telemetry anomaly detection with LLM/agentic summarization grounded via RAG—subject strictly to secret redaction, data classification rules, and human verification before any network change.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study Predictive vs Generative vs Agentic AI and prompt hygiene in the AI in Network Operations Guide.' },
      { stage: 'Calculate', detail: 'Verify AI-proposed OSPF, wildcard, or VLSM math independently using NetWaypoint browser calculators.' },
      { stage: 'Practice', detail: 'Pass the dedicated CCNA 200-301 v2.0 Domain 5 (AI & NetOps Management) assessment set.' },
      { stage: 'Lab', detail: 'Validate proposed config changes safely in offline Packet Tracer topologies like PTL-0055 before live rollouts.' },
    ],
    workedConcept: {
      title: 'Why human validation prevents high-blast-radius AI CLI mistakes',
      scenario: 'An AI assistant generates `switchport trunk allowed vlan 50` to add VLAN 50 to an uplink.',
      steps: [
        'Inspect the command during human review and notice the missing `add` keyword.',
        'Stage the corrected `switchport trunk allowed vlan add 50` command inside Packet Tracer first to confirm existing VLANs stay intact.',
      ],
      outcome: 'Human-in-the-loop review and offline lab validation stop an accidental multi-VLAN outage cleanly.',
    },
    referenceSlug: 'ai-network-operations-governance-checklist',
    toolSlugs: ['ios-config-sanitizer-diff', 'ipv4-subnet-calculator', 'ospf-cost-calculator', 'vlan-configuration-generator'],
    practiceSlugs: ['ccna-v2-0-domain-5', 'ccna-v2-0-mock-1', 'ccna-v2-0-mock-2'],
    labIds: ['PTL-0023', 'PTL-0053', 'PTL-0055'],
    docSlugs: ['ai-in-network-operations', 'network-management-snmp-syslog-ntp', 'ccna-v1-1-vs-v2-0-transition-guide'],
    sources: [
      { label: 'Cisco CCNA 200-301 v2.0 Exam Topics', href: 'https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf' },
      { label: 'NIST AI Risk Management Framework', href: 'https://www.nist.gov/itl/ai-risk-management-framework' },
    ],
  },
  {
    slug: 'eigrp',
    title: 'EIGRP routing',
    seoTitle: 'EIGRP Routing Hub — DUAL, K-Values, Summarization & Labs | NetWaypoint',
    description:
      'Configure and troubleshoot Cisco EIGRP for IPv4 and IPv6, manual summarization, DUAL Feasibility Condition, passive interfaces, and redistribution.',
    summary: 'Master EIGRP for IPv4/IPv6, manual prefix summarization, metric weights, and OSPF redistribution.',
    definition:
      'Enhanced Interior Gateway Routing Protocol (EIGRP) is an advanced distance-vector protocol powered by the Diffusing Update Algorithm (DUAL) for loop-free rapid convergence via precomputed Feasible Successors.',
    learningSequence: [
      { stage: 'Learn', detail: 'Study EIGRP K-value requirements and the DUAL Feasibility Condition on the EIGRP Cheat Sheet.' },
      { stage: 'Calculate', detail: 'Plan summarized branch prefixes cleanly with the IP Route Summarization and Wildcard tools.' },
      { stage: 'Practice', detail: 'Reinforce multi-protocol routing and redistribution decisions in ENSA Practice 1.' },
      { stage: 'Lab', detail: 'Build and troubleshoot EIGRPv4, EIGRPv6, and redistribution in PTL-0070–PTL-0073.' },
    ],
    workedConcept: {
      title: 'Manual EIGRP interface summarization and Null0 loop prevention',
      scenario: 'Summarize 10.1.0.0/24 through 10.1.3.0/24 out `Serial0/0/0` without creating routing loops.',
      steps: [
        'Calculate covering summary `10.1.0.0/22` (`255.255.252.0`) and apply `ip summary-address eigrp 100 10.1.0.0 255.255.252.0`.',
        'IOS installs an automatic `D 10.1.0.0/22 ... Null0` AD 5 discard route locally so packets for unused subnets drop cleanly.',
      ],
      outcome: 'Upstream routers receive a single compact `/22` summary while invalid blackhole packets drop immediately.',
    },
    referenceSlug: 'eigrp-configuration-and-troubleshooting-cheat-sheet',
    toolSlugs: ['ip-route-summarization', 'subnet-wildcard-mask-calculator', 'static-route-generator', 'routing-table-lpm-simulator', 'eigrp-dual-simulator'],
    practiceSlugs: ['ensa-practice-1', 'ccna-v2-0-domain-3'],
    labIds: ['PTL-0070', 'PTL-0071', 'PTL-0072', 'PTL-0073'],
    docSlugs: ['routing-fundamentals-and-lpm', 'cisco-ios-cheatsheet'],
    sources: [
      { label: 'RFC 7868 — Cisco EIGRP', href: 'https://www.rfc-editor.org/info/rfc7868/' },
    ],
  },
  {
    slug: 'troubleshooting-tickets',
    title: 'Troubleshooting tickets and incident response',
    seoTitle: 'NOC Troubleshooting Tickets Hub — Ticket 101–108 Packet Tracer Labs | NetWaypoint',
    description:
      'Practice real-world incident triage across Ticket 101–108 Packet Tracer fault scenarios covering DNS, STP trunks, NAT/PAT, DHCP relay, OSPF, ACLs, and IPv6.',
    summary: 'Isolate and resolve multi-domain Packet Tracer outages modeled on Tier 1–3 NOC support tickets.',
    definition:
      'Structured ticket triage pairs symptom scoping with targeted verification commands and root-cause isolation across workstation addressing, switching, routing, security policies, and dual-stack services.',
    learningSequence: [
      { stage: 'Learn', detail: 'Follow the six-step Network Troubleshooting Methodology and Incident Ticket Cheat Sheet.' },
      { stage: 'Calculate', detail: 'Validate user configs against reference baselines using Subnet Overlap and Wildcard checks.' },
      { stage: 'Practice', detail: 'Complete the Practice Center Troubleshooting cases and Network+ Domain 5 diagnostics.' },
      { stage: 'Lab', detail: 'Resolve all 8 live Packet Tracer incident tickets from PTL-0094 through PTL-0101.' },
    ],
    workedConcept: {
      title: 'Separating access-layer drops from Layer 3 routing drops in Ticket 104–108',
      scenario: 'Users in a branch VLAN cannot reach centralized intranet services after a maintenance window.',
      steps: [
        'Test whether the host receives a valid DHCP IP and can ping its own VLAN SVI gateway (`Layer 1/2` boundary check).',
        'Verify `show interfaces trunk` for missing VLANs, then inspect `show ip ospf neighbor` and `show access-lists` upstream.',
      ],
      outcome: 'Gateway reachability immediately splits every multi-domain outage in half.',
    },
    referenceSlug: 'network-incident-troubleshooting-cheat-sheet',
    toolSlugs: ['ios-cli-command-practice', 'ios-config-fault-linter', 'ipv4-subnet-calculator', 'acl-packet-evaluator', 'subnet-overlap-checker'],
    practiceSlugs: ['troubleshoot-gateway', 'troubleshoot-vlan', 'troubleshoot-route', 'troubleshoot-ospf', 'troubleshoot-fhrp-wan', 'network-plus-domain-5'],
    labIds: ['PTL-0094', 'PTL-0095', 'PTL-0096', 'PTL-0097', 'PTL-0098', 'PTL-0099', 'PTL-0100', 'PTL-0101'],
    docSlugs: ['network-troubleshooting-method', 'troubleshooting', 'icmp-diagnostics'],
    sources: [
      { label: 'NetWaypoint Ticket Series PTL-0094–PTL-0101', href: '/labs/troubleshooting/' },
    ],
  },
  {
    slug: 'ios-show-commands',
    title: 'Cisco IOS CLI and show commands',
    seoTitle: 'Cisco IOS Show Commands Hub — CLI Verification, Filters & Labs | NetWaypoint',
    description:
      'Master Cisco IOS exec modes, show command interpretation, pipe filters (include/section/begin), CDP/LLDP neighbor verification, and diagnostic output reading.',
    summary: 'Read `show ip interface brief`, `show ip route`, `show spanning-tree`, and CDP/LLDP outputs fluently.',
    definition:
      'Cisco IOS verification (`show`) commands inspect live control-plane tables, physical/line-protocol status, VLAN memberships, and hardware forwarding state without altering device configuration.',
    learningSequence: [
      { stage: 'Learn', detail: 'Review exec/config modes and output filters in the Cisco IOS Cheatsheet and Show Commands Reference.' },
      { stage: 'Calculate', detail: 'Drill exact command syntax interactively with the IOS CLI Command Practice tool.' },
      { stage: 'Practice', detail: 'Test interface diagnostics and CLI interpretation in CCST Domain 4 & 5 assessments.' },
      { stage: 'Lab', detail: 'Practice live IOS CLI verification in PTL-0008, PTL-0024, PTL-0056, PTL-0057, and PTL-0058.' },
    ],
    workedConcept: {
      title: 'Interpreting `up/down` vs `administratively down/down` in `show ip interface brief`',
      scenario: 'An interface shows `Status: up, Protocol: down` on a router WAN serial or trunk link.',
      steps: [
        '`Status` reflects Layer 1 carrier signal; `administratively down` means `no shutdown` has not been issued.',
        '`up / down` indicates physical link is active but Layer 2 keepalive/encapsulation or duplex/clock mismatch prevents line protocol up.',
      ],
      outcome: 'Checking both columns immediately separates Layer 1 cabling faults from Layer 2 negotiation mismatches.',
    },
    referenceSlug: 'cisco-ios-show-commands-cheat-sheet',
    toolSlugs: ['ios-cli-command-practice', 'ios-config-sanitizer-diff', 'switch-hardening-ssh-generator', 'multi-vendor-command-translator'],
    practiceSlugs: ['skills-device-ssh', 'ccst-networking-domain-4', 'ccst-networking-domain-5'],
    labIds: ['PTL-0008', 'PTL-0024', 'PTL-0056', 'PTL-0057', 'PTL-0058', 'PTL-0072', 'PTL-0093'],
    docSlugs: ['cisco-ios-cheatsheet', 'troubleshooting', 'wireshark-packet-analysis-guide'],
    sources: [
      { label: 'NetWaypoint Command Explorer', href: '/commands/' },
    ],
  },
  {
    slug: 'exam-preparation',
    title: 'Certification and exam readiness (CCNA, CCST, Network+)',
    seoTitle: 'Certification Readiness Hub — CCNA 200-301, CCST 100-150 & Network+ | NetWaypoint',
    description:
      'Align hands-on Packet Tracer labs, mock exams, printable review sheets, and exam blueprints for Cisco CCNA 200-301 v2.0, CCST 100-150, and CompTIA Network+ N10-009.',
    summary: 'Combine blueprint-mapped mocks, formula drills, and Packet Tracer labs for CCNA, CCST, and Network+.',
    definition:
      'Effective certification readiness pairs conceptual domain study with timed mock diagnostics, fast mental subnetting, and live simulator configuration practice across all exam blueprint objectives.',
    learningSequence: [
      { stage: 'Learn', detail: 'Check the CCNA v1.1 vs v2.0 Transition Guide, Coverage Matrix, and Migration Map.' },
      { stage: 'Calculate', detail: 'Build speed on timed binary, VLSM, wildcard, and route lookup browser drills.' },
      { stage: 'Practice', detail: 'Take full-length mock exams across CCNA v1.1/v2.0, CCST 100-150, and CompTIA Network+ N10-009.' },
      { stage: 'Lab', detail: 'Verify end-to-end readiness with PTL-0055, Ticket 108 (PTL-0101), and the Capstone Projects.' },
    ],
    workedConcept: {
      title: 'How to pace timed subnetting and CLI questions on exam day',
      scenario: 'Multi-part subnetting and routing table questions threaten to consume excess mock-exam time.',
      steps: [
        'Pre-write key magic numbers (`/24`–`/30` block sizes `128, 64, 32, 16, 8, 4`) and AD values during scratch-sheet setup.',
        'Check prefix length (LPM) before Administrative Distance when reading routing tables—saves 30+ seconds per item.',
      ],
      outcome: 'Consistent formula recall leaves ample time for multi-exhibit troubleshooting scenarios.',
    },
    referenceSlug: 'ccna-ccst-network-plus-exam-cheat-sheet',
    toolSlugs: ['ipv4-subnetting-practice', 'vlsm-practice', 'wildcard-acl-practice', 'route-lookup-practice', 'ipv6-addressing-practice'],
    practiceSlugs: [
      'ccna-v1-1-domain-2',
      'ccna-v1-1-mock-1',
      'ccna-v1-1-mock-2',
      'ccna-v2-0-domain-2',
      'ccna-v2-0-mock-3',
      'ccna-v2-0-mock-4',
      'ccst-networking-domain-1',
      'ccst-networking-domain-2',
      'ccst-networking-domain-3',
      'ccst-networking-domain-4',
      'ccst-networking-domain-5',
      'ccst-networking-mock-1',
      'network-plus-domain-1',
      'network-plus-domain-2',
      'network-plus-domain-3',
      'network-plus-domain-4',
      'network-plus-domain-5',
      'network-plus-mock-1',
    ],
    labIds: ['PTL-0001', 'PTL-0011', 'PTL-0015', 'PTL-0055', 'PTL-0101'],
    docSlugs: ['ccna-v1-1-vs-v2-0-transition-guide', 'coverage-matrix', 'lab-index', 'migration-map', 'getting-started'],
    sources: [
      { label: 'NetWaypoint Practice Center', href: '/practice/' },
    ],
  },
];

export function topicHubBySlug(slug: string): TopicHub | undefined {
  return TOPIC_HUBS.find((t) => t.slug === slug);
}
