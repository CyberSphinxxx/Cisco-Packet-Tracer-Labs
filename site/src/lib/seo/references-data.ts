export interface ReferenceTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface ReferenceCommandBlock {
  title: string;
  commands: string[];
  note?: string;
}

export interface ReferenceSheet {
  slug: string;
  topicSlug: string;
  title: string;
  seoTitle: string;
  description: string;
  summary: string;
  audience: string;
  lastReviewed: string;
  keyTakeaways: string[];
  tables: ReferenceTable[];
  commandBlocks?: ReferenceCommandBlock[];
  checklist?: string[];
  sources: { label: string; href: string }[];
}

export const REFERENCE_SHEETS: ReferenceSheet[] = [
  {
    slug: 'ipv4-subnet-mask-cheat-sheet',
    topicSlug: 'subnetting',
    title: 'IPv4 subnet mask cheat sheet',
    seoTitle: 'IPv4 Subnet Mask Cheat Sheet — CIDR, Wildcard & /31 /32 Table | NetWaypoint',
    description:
      'Look up IPv4 masks, wildcard masks, block sizes and host counts for /16 through /32. Compare conventional LAN addressing with RFC 3021 links.',
    summary: 'Quick-reference IPv4 CIDR prefix table, block sizes, wildcard inversions, and VLSM sizing rules.',
    audience: 'Students, CCNA candidates, and lab builders calculating subnet boundaries quickly.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Block size in the active octet equals 256 minus the subnet mask octet (or 2^(host bits in that octet)).',
      'Standard LAN prefixes (/0 to /30) reserve network + broadcast addresses: usable hosts = 2^(32 - prefix) - 2.',
      'RFC 3021 /31 links use both addresses as point-to-point endpoints; /32 identifies a single host route.',
      'For 50 clients and a gateway, a /27 has only 30 usable addresses. A /26 has 62. Allocate the largest VLSM block first and start the next block on its own boundary.',
    ],
    tables: [
      {
        caption: 'IPv4 CIDR /24 to /32 Reference',
        headers: ['CIDR', 'Subnet mask', 'Wildcard mask', 'Block size', 'Usable hosts'],
        rows: [
          ['/24', '255.255.255.0', '0.0.0.255', '256', '254'],
          ['/25', '255.255.255.128', '0.0.0.127', '128', '126'],
          ['/26', '255.255.255.192', '0.0.0.63', '64', '62'],
          ['/27', '255.255.255.224', '0.0.0.31', '32', '30'],
          ['/28', '255.255.255.240', '0.0.0.15', '16', '14'],
          ['/29', '255.255.255.248', '0.0.0.7', '8', '6'],
          ['/30', '255.255.255.252', '0.0.0.3', '4', '2'],
          ['/31', '255.255.255.254', '0.0.0.1', '2', '2 (P2P)'],
          ['/32', '255.255.255.255', '0.0.0.0', '1', '1 (Host)'],
        ],
      },
      {
        caption: 'Third-Octet CIDR /16 to /23 Reference',
        headers: ['CIDR', 'Subnet mask', 'Wildcard mask', '3rd-octet step', 'Usable hosts'],
        rows: [
          ['/16', '255.255.0.0', '0.0.255.255', '256', '65,534'],
          ['/17', '255.255.128.0', '0.0.127.255', '128', '32,766'],
          ['/18', '255.255.192.0', '0.0.63.255', '64', '16,382'],
          ['/19', '255.255.224.0', '0.0.31.255', '32', '8,190'],
          ['/20', '255.255.240.0', '0.0.15.255', '16', '4,094'],
          ['/21', '255.255.248.0', '0.0.7.255', '8', '2,046'],
          ['/22', '255.255.252.0', '0.0.3.255', '4', '1,022'],
          ['/23', '255.255.254.0', '0.0.1.255', '2', '510'],
        ],
      },
    ],
    sources: [
      { label: 'RFC 4632 — CIDR Address Assignment', href: 'https://www.rfc-editor.org/info/rfc4632/' },
      { label: 'RFC 3021 — 31-Bit Prefixes', href: 'https://www.rfc-editor.org/info/rfc3021/' },
    ],
  },
  {
    slug: 'ipv6-addressing-cheat-sheet',
    topicSlug: 'ipv6',
    title: 'IPv6 addressing cheat sheet',
    seoTitle: 'IPv6 Addressing Cheat Sheet — Prefixes, Scopes & RFC 5952 Rules | NetWaypoint',
    description:
      'Identify IPv6 unicast and multicast scopes, apply RFC 5952 compression, compare /64 and /127 prefixes and verify addresses on IOS.',
    summary: 'IPv6 address scopes, multicast addresses, RFC 5952 shortening rules, and IOS verification commands.',
    audience: 'Learners configuring dual-stack networks, SLAAC, DHCPv6, and OSPFv3.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'RFC 5952: omit leading zeros per hextet, compress only the longest zero run (>=2 hextets), and pick leftmost on ties.',
      'IPv6 has no broadcast address; SLAAC LANs use /64 prefixes while router-to-router links may use /127 (RFC 6164).',
      'Always enable `ipv6 unicast-routing` before configuring Cisco IOS routers to forward IPv6 or send Router Advertisements.',
    ],
    tables: [
      {
        caption: 'Key IPv6 Address Prefixes & Scopes',
        headers: ['Prefix', 'Scope / Type', 'RFC / Standard', 'Typical Use'],
        rows: [
          ['2000::/3', 'Global Unicast (GUA)', 'RFC 4291 / 3587', 'Publicly routable internet addresses'],
          ['fc00::/7 (fd00::/8)', 'Unique Local (ULA)', 'RFC 4193', 'Private internal site addressing'],
          ['fe80::/10', 'Link-Local Unicast', 'RFC 4291', 'Single-link neighbor discovery & next-hops'],
          ['2001:db8::/32', 'Documentation', 'RFC 3849', 'Examples, guides, and lab documentation'],
          ['ff02::1 / ff02::2', 'Link-Local Multicast', 'RFC 4291', 'All-nodes / All-routers on local link'],
          ['ff02::5 / ff02::6', 'OSPFv3 Multicast', 'RFC 5340', 'AllSPFRouters / AllDRouters'],
          ['::1/128 / ::/128', 'Loopback / Unspecified', 'RFC 4291', 'Host loopback / unknown source'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'Cisco IOS IPv6 Verification',
        commands: [
          'show ipv6 interface brief',
          'show ipv6 route',
          'show ipv6 neighbors',
        ],
      },
    ],
    sources: [
      { label: 'RFC 4291 — IPv6 Addressing Architecture', href: 'https://www.rfc-editor.org/info/rfc4291/' },
      { label: 'RFC 5952 — IPv6 Text Representation', href: 'https://www.rfc-editor.org/info/rfc5952/' },
    ],
  },
  {
    slug: 'vlan-configuration-reference',
    topicSlug: 'vlan',
    title: 'VLAN configuration reference',
    seoTitle: 'Cisco VLAN & 802.1Q Trunk Configuration Reference | NetWaypoint',
    description:
      'Trace a VLAN 10 frame from a switch access port across a tagged 802.1Q trunk to its router subinterface. Verify the native VLAN and allowed list.',
    summary: 'Switchport access/trunk commands, native VLAN safety notes, and Router-on-a-Stick syntax.',
    audience: 'Packet Tracer learners setting up Layer 2 segmentation and inter-VLAN routing.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Create each VLAN on both switches before testing the trunk. The example assumes VLANs 20 and 99 already exist on the switch.',
      'Native VLAN IDs must match on both ends of an 802.1Q trunk; avoid using VLAN 1 for user traffic.',
      'Use `switchport trunk allowed vlan add <id>` when appending to avoid overwriting existing allowed VLANs.',
    ],
    tables: [
      {
        caption: 'Access vs 802.1Q Trunk Comparison',
        headers: ['Mode', 'Tagging behavior', 'Core IOS command', 'Verification'],
        rows: [
          ['Access port', 'Untagged frames in one data VLAN (+ optional voice VLAN)', 'switchport mode access / switchport access vlan 10', 'show vlan brief'],
          ['802.1Q Trunk', '4-byte 802.1Q tag for all allowed VLANs except native VLAN', 'switchport mode trunk / switchport trunk native vlan 99', 'show interfaces trunk'],
          ['ROAS Subinterface', 'Router strips/tags 802.1Q per VLAN on parent port', 'encapsulation dot1Q 10', 'show ip interface brief'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'Access & Trunk IOS Template',
        commands: [
          'vlan 10',
          ' name STAFF',
          'interface FastEthernet0/1',
          ' switchport mode access',
          ' switchport access vlan 10',
          'interface GigabitEthernet0/1',
          ' switchport mode trunk',
          ' switchport trunk native vlan 99',
          ' switchport trunk allowed vlan 10,20,99',
          ' switchport nonegotiate',
          'exit',
          'end',
          'show interfaces trunk',
        ],
      },
      {
        title: 'Router side of VLAN 10 on the same trunk',
        commands: [
          'interface GigabitEthernet0/0',
          ' no shutdown',
          'interface GigabitEthernet0/0.10',
          ' encapsulation dot1Q 10',
          ' ip address 192.168.10.1 255.255.255.0',
          'end',
          'show ip interface brief',
        ],
      },
    ],
    sources: [
      { label: 'IEEE 802.1Q Standard', href: 'https://standards.ieee.org/' },
    ],
  },
  {
    slug: 'stp-and-etherchannel-reference',
    topicSlug: 'switching',
    title: 'STP and EtherChannel reference',
    seoTitle: 'STP & LACP EtherChannel Reference — Bridge ID, Roles & Modes | NetWaypoint',
    description:
      'Printable Spanning Tree Protocol (RSTP/PVST+) and LACP EtherChannel cheat sheet with port roles, Bridge ID tie-breakers, and compatibility matrix.',
    summary: 'Root election rules, Rapid PVST+ port states, PortFast/BPDU Guard, and LACP/PAgP pairing matrix.',
    audience: 'Students building loop-free redundant switch topologies.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Lowest Bridge ID (Priority + Extended System ID, then lowest MAC) elects the Root Bridge.',
      'PortFast skips listening/learning on edge host ports; always pair it with BPDU Guard to err-disable rogue switches.',
      'LACP forms a channel only when member ports match speed, duplex, VLANs, and at least one side is `active`.',
      'In Rapid STP, discarding ports neither learn nor forward. Learning ports populate the MAC table. Forwarding ports also carry user traffic.',
      'On a non-root switch, trace the root port toward the root bridge. A designated port provides the best path on its segment. An alternate can stay discarding even when its link is up.',
    ],
    tables: [
      {
        caption: 'EtherChannel Mode Compatibility Matrix',
        headers: ['Switch A Mode', 'Switch B Mode', 'Protocol', 'Forms Bundle?'],
        rows: [
          ['active', 'active', 'LACP (802.3ad / 802.1AX)', 'Yes'],
          ['active', 'passive', 'LACP (802.3ad / 802.1AX)', 'Yes'],
          ['passive', 'passive', 'LACP', 'No (both wait)'],
          ['desirable', 'auto', 'PAgP (Cisco)', 'Yes'],
          ['on', 'on', 'Static (no negotiation)', 'Yes (if identical)'],
          ['active', 'on', 'Mismatch', 'No'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'RSTP & LACP Verification',
        commands: [
          'show spanning-tree vlan 10',
          'show etherchannel summary',
          'show interfaces port-channel 1',
        ],
      },
    ],
    sources: [
      { label: 'IEEE 802.1Q / 802.1AX Standards', href: 'https://standards.ieee.org/' },
    ],
  },
  {
    slug: 'static-routing-reference',
    topicSlug: 'routing',
    title: 'Static routing reference',
    seoTitle: 'Cisco Static Routing Reference — AD Table, IPv4/IPv6 & Floating Routes | NetWaypoint',
    description:
      'Printable IP routing reference covering longest-prefix match, default Administrative Distance table, IPv4/IPv6 static routes, and floating backup syntax.',
    summary: 'Administrative Distance values, longest-prefix selection, and static/default route templates.',
    audience: 'Learners configuring branch static routing, default gateways, and failover links.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Longest prefix match (/28 before /24 before /16) always takes precedence before Administrative Distance is compared.',
      'Lower Administrative Distance wins when two routing sources advertise the exact same prefix.',
      'IPv6 static routes pointing to a link-local next hop (fe80::...) must include the outbound exit interface.',
    ],
    tables: [
      {
        caption: 'Default Cisco IOS Administrative Distance (AD)',
        headers: ['Route Source', 'Default AD', 'Notes'],
        rows: [
          ['Connected interface', '0', 'Directly attached subnet'],
          ['Static route', '1', 'Raise AD (e.g. 5 or 200) for floating backup'],
          ['OSPF', '110', 'Intra-area, inter-area, external'],
          ['RIP', '120', 'Legacy hop-count protocol'],
          ['External BGP / Internal BGP', '20 / 200', 'Inter-domain vs intra-AS BGP'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'IPv4, IPv6 & Floating Static Templates',
        commands: [
          'ip route 10.20.0.0 255.255.0.0 172.16.1.2',
          'ip route 10.20.0.0 255.255.0.0 172.16.2.2 5',
          'ipv6 unicast-routing',
          'ipv6 route ::/0 GigabitEthernet0/0 fe80::1',
          'show ip route static',
        ],
      },
    ],
    sources: [
      { label: 'RFC 1812 — IPv4 Router Requirements', href: 'https://www.rfc-editor.org/info/rfc1812/' },
    ],
  },
  {
    slug: 'ospf-configuration-reference',
    topicSlug: 'ospf',
    title: 'OSPF configuration reference',
    seoTitle: 'OSPF Configuration & Neighbor States Reference | NetWaypoint',
    description:
      'Diagnose OSPFv2 neighbor states, Hello compatibility, DR elections and MTU problems. Calculate interface cost and check a single-area configuration.',
    summary: 'Interpret OSPF neighbor states and interface costs, then verify the transit link with IOS show commands.',
    audience: 'Students troubleshooting a single OSPFv2 area on Cisco IOS.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Compare area IDs, Hello and dead intervals, and authentication on both ends. An incompatible Hello can be discarded before the routers become neighbors. Check the network mask on broadcast links too.',
      'During a DR election the highest eligible interface priority wins. The higher router ID breaks a tie. Priority zero prevents election. A higher-priority newcomer does not displace an existing DR.',
      'Configure `passive-interface default` and `no passive-interface <transit>` on hub routers to avoid sending Hellos onto user LANs.',
      'For an automatic IOS cost, divide reference bandwidth by interface bandwidth in the same units, discard the fraction and use at least 1. A 1000 Mbps reference gives cost 10 on a 100 Mbps link and 1 on a 1 Gbps link. An explicit interface cost overrides this calculation.',
      'Keep the reference bandwidth consistent across the area. Check the actual cost on each outgoing interface before adding the costs along a path.',
    ],
    tables: [
      {
        caption: 'OSPF Neighbor Adjacency States',
        headers: ['State', 'Meaning', 'What to check'],
        rows: [
          ['Down', 'No valid Hello is currently being received', 'Check the link, passive interfaces, area and Hello parameters on each end.'],
          ['Attempt', 'An NBMA router is trying to reach a configured neighbor', 'Applies only to non-broadcast multi-access networks. Check unicast reachability.'],
          ['Init', 'A Hello arrived but it does not list the local router ID', 'Trace the return path and check for one-way filtering.'],
          ['2-Way', 'Each neighbor sees its own router ID in the other Hello', 'Two DROTHER routers on the same broadcast LAN can stay here. Check their adjacencies with the DR and BDR.'],
          ['ExStart / Exchange', 'Neighbors negotiate and exchange database descriptions', 'Compare interface MTUs and check for duplicate router IDs.'],
          ['Loading', 'The router still needs link-state advertisements from its neighbor', 'If requests persist, check loss, retransmissions and missing advertisements.'],
          ['Full', 'The adjacent routers have synchronized their databases', 'Check the expected prefixes in the routing table separately.'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'OSPFv2 Single-Area & Verification',
        commands: [
          'router ospf 1',
          ' router-id 1.1.1.1',
          ' auto-cost reference-bandwidth 1000',
          ' passive-interface GigabitEthernet0/1',
          ' network 10.0.0.0 0.0.0.3 area 0',
          'end',
          'show ip ospf neighbor',
          'show ip ospf interface brief',
        ],
      },
    ],
    sources: [
      { label: 'RFC 2328 — OSPF Version 2', href: 'https://www.rfc-editor.org/info/rfc2328/' },
    ],
  },
  {
    slug: 'dhcp-troubleshooting-checklist',
    topicSlug: 'dhcp',
    title: 'DHCP troubleshooting checklist',
    seoTitle: 'DHCP Troubleshooting Checklist — DORA, Relay & Snooping | NetWaypoint',
    description:
      'Follow DHCPv4 DORA across a VLAN relay. Check the client port, excluded addresses, remaining leases, helper address and DHCP snooping trust boundary.',
    summary: 'Step-by-step DORA diagnostic checklist for local pools, VLAN relays, and DHCP snooping.',
    audience: 'Learners fixing missing client IP leases (169.254.x.x APIPA) in multi-VLAN topologies.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'A self-assigned 169.254.x.x address is a clue that the host has no usable lease. Trace Discover, Offer, Request and ACK before deciding which exchange failed.',
      'When the DHCP server sits in another VLAN/subnet, `ip helper-address` belongs on the client-facing L3 gateway interface.',
      'Check `ip dhcp excluded-address` so router gateways and static servers are never leased out.',
    ],
    tables: [
      {
        caption: 'DHCPv4 DORA Message Flow',
        headers: ['Step', 'Message', 'Direction & Transport', 'Purpose'],
        rows: [
          ['1', 'DHCPDISCOVER', 'Client -> 255.255.255.255 (UDP 68 -> 67)', 'Locate available DHCP servers'],
          ['2', 'DHCPOFFER', 'Server -> Client (unicast/broadcast)', 'Propose IP, mask, gateway, DNS, lease'],
          ['3', 'DHCPREQUEST', 'Client -> Broadcast (UDP 68 -> 67)', 'Accept one offer and inform others'],
          ['4', 'DHCPACK', 'Server -> Client (UDP 67 -> 68)', 'Confirm lease binding'],
        ],
      },
    ],
    checklist: [
      'Confirm client switchport is in the intended access VLAN and PortFast is enabled so STP delay does not time out DHCPDISCOVER.',
      'Run `show ip dhcp pool` to check available addresses vs leased count and confirm no pool exhaustion.',
      'Run `show ip interface <client-gw>` to verify `Helper address` points to the active DHCP server IP.',
      'If DHCP Snooping is active, verify uplink trunks toward the server are configured with `ip dhcp snooping trust`.',
    ],
    sources: [
      { label: 'RFC 2131 — DHCP', href: 'https://www.rfc-editor.org/info/rfc2131/' },
    ],
  },
  {
    slug: 'acl-wildcard-mask-cheat-sheet',
    topicSlug: 'access-control-lists',
    title: 'ACL wildcard mask cheat sheet',
    seoTitle: 'Cisco ACL & Wildcard Mask Cheat Sheet — Ordered Match & Examples | NetWaypoint',
    description:
      'Printable Cisco IOS ACL cheat sheet: standard vs extended placement, wildcard bitmask rules, host/any shortcuts, and top-down troubleshooting.',
    summary: 'Wildcard mask shortcuts, standard vs extended ACL ranges, and first-match verification.',
    audience: 'CCNA learners writing and debugging Cisco IOS IPv4 access lists.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'In a wildcard mask, bit 0 means "must match" and bit 1 means "ignore".',
      'Standard ACLs (1–99, 1300–1999) filter source IP only -> place near destination. Extended (100–199, 2000–2699) filter src/dst/port -> place near source.',
      'Every ACL ends with an invisible `deny any` (or `deny ip any any`) — include an explicit `permit` if other traffic should pass.',
    ],
    tables: [
      {
        caption: 'Common Wildcard Keywords & Masks',
        headers: ['Target', 'Address + Wildcard', 'Shorthand Keyword'],
        rows: [
          ['Single host 10.0.0.5', '10.0.0.5 0.0.0.0', 'host 10.0.0.5'],
          ['All IPv4 addresses', '0.0.0.0 255.255.255.255', 'any'],
          ['/24 subnet 192.168.10.0/24', '192.168.10.0 0.0.0.255', '—'],
          ['/26 subnet 192.168.10.64/26', '192.168.10.64 0.0.0.63', '—'],
          ['All 10.x.x.x addresses', '10.0.0.0 0.255.255.255', '—'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'Verify Hit Counters & Interface Direction',
        commands: [
          'show access-lists',
          'show ip interface GigabitEthernet0/0 | include access list',
        ],
      },
    ],
    sources: [
      { label: 'Cisco IP access lists', href: 'https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/security-vpn/security-vpn/m_sec-access-list-ov-0.html' },
    ],
  },
  {
    slug: 'cisco-ios-security-command-reference',
    topicSlug: 'network-security',
    title: 'Cisco IOS security command reference',
    seoTitle: 'Cisco IOS Security Command Reference — SSHv2, Port Security & DAI | NetWaypoint',
    description:
      'Printable Cisco IOS hardening checklist and command reference for SSHv2 management, switchport port security, DHCP snooping, and Dynamic ARP Inspection.',
    summary: 'Hardening commands for SSH management, edge port security, DHCP snooping, and DAI.',
    audience: 'Students securing Catalyst switches and routers in Packet Tracer labs.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'For the IOS SSH example, provision a local administrator through your lab access policy before enabling login local. Check the device hostname, domain, host key and VTY transport.',
      'Port Security defaults to `shutdown` (err-disabled) on violation; `restrict` drops frames and increments violation counters without disabling the port.',
      'Dynamic ARP Inspection relies on the binding table populated by DHCP Snooping (or static ARP ACLs for non-DHCP servers).',
      'Compare show ip dhcp snooping binding with show ip arp inspection statistics. Check the VLAN and client address before interpreting an inspection drop.',
    ],
    tables: [
      {
        caption: 'Port Security Violation Modes',
        headers: ['Mode', 'Drops offending frames?', 'Logs / increments counter?', 'Port state after violation'],
        rows: [
          ['protect', 'Yes', 'No', 'Up (silent drop)'],
          ['restrict', 'Yes', 'Yes (Syslog/SNMP + counter)', 'Up'],
          ['shutdown (default)', 'Yes', 'Yes', 'err-disabled (requires shut / no shut)'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'SSHv2 & Port Security Baseline',
        commands: [
          'hostname S1',
          'ip domain-name lab.local',
          'crypto key generate rsa modulus 2048',
          'ip ssh version 2',
          'line vty 0 4',
          ' login local',
          ' transport input ssh',
          'show ip ssh',
          'show port-security interface FastEthernet0/1',
        ],
      },
    ],
    sources: [
      { label: 'Cisco Catalyst Secure Shell configuration', href: 'https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960x/software/15-2_3_e/consolidated_guide/b_1523e_consolidated_2960x_cg/b_consolidated_152ex_2960-X_cg_chapter_0100110.pdf' },
    ],
  },
  {
    slug: 'osi-model-and-binary-reference-chart',
    topicSlug: 'network-fundamentals',
    title: 'OSI model and binary reference chart',
    seoTitle: 'OSI Model, TCP/IP & 8-Bit Binary Reference Chart | NetWaypoint',
    description:
      'Match OSI layers to TCP/IP functions and packet names. Convert an octet between binary, hexadecimal and decimal using bit weights.',
    summary: 'OSI vs TCP/IP layers, PDUs, encapsulation flow, and 128-to-1 positional binary bit weights.',
    audience: 'Beginners building foundational mental models for packets, frames, and binary math.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Data -> Segment (L4) -> Packet (L3) -> Frame (L2) -> Bits (L1).',
      'IPv4 source/destination addresses stay constant across routed hops (without NAT), while Ethernet MACs change at every router.',
      'Eight bits with weights 128, 64, 32, 16, 8, 4, 2, 1 represent every decimal octet from 0 to 255.',
      'Split 11000000 into 1100 and 0000. Those nibbles are C and 0, so the octet is hexadecimal C0. The two set bits also give 128 + 64 = 192.',
    ],
    tables: [
      {
        caption: 'OSI 7-Layer vs TCP/IP Model & PDUs',
        headers: ['OSI Layer', 'TCP/IP Layer', 'PDU', 'Key Protocols / Addressing'],
        rows: [
          ['7 Application / 6 Presentation / 5 Session', 'Application', 'Data', 'HTTP, HTTPS, DNS, DHCP, SSH'],
          ['4 Transport', 'Transport', 'Segment / Datagram', 'TCP & UDP (Port numbers)'],
          ['3 Network', 'Internet', 'Packet', 'IPv4, IPv6, ICMP, OSPF (IP addresses)'],
          ['2 Data Link', 'Network Access', 'Frame', 'Ethernet 802.3, 802.11, ARP (MAC addresses)'],
          ['1 Physical', 'Network Access', 'Bits', 'Copper, fiber, RF signals'],
        ],
      },
    ],
    sources: [
      { label: 'RFC 1122 — Internet Host Layers', href: 'https://www.rfc-editor.org/info/rfc1122/' },
    ],
  },
  {
    slug: 'tcp-udp-ports-cheat-sheet',
    topicSlug: 'ip-services',
    title: 'TCP/UDP ports cheat sheet',
    seoTitle: 'Common TCP & UDP Ports Cheat Sheet — SSH, DNS, DHCP, HTTP, SNMP | NetWaypoint',
    description:
      'Printable cheat sheet of essential TCP and UDP service ports (FTP, SSH, Telnet, SMTP, DNS, DHCP, TFTP, HTTP, HTTPS, NTP, SNMP, Syslog) from IANA.',
    summary: 'Core well-known TCP and UDP port numbers, transport roles, and Cisco ACL keywords.',
    audience: 'Learners memorizing standard application ports and writing extended ACLs.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'SSH uses TCP 22 and BGP uses TCP 179. For web traffic, distinguish HTTPS over TCP 443 from HTTP/3 over QUIC on UDP 443.',
      'Check which endpoint owns the service port. A resolver usually sends its DNS request from a temporary client port to destination port 53.',
      'DNS can use UDP or TCP 53. An answer marked truncated over UDP can trigger a TCP retry. Allowing only UDP can leave some lookups working while others fail.',
    ],
    tables: [
      {
        caption: 'Essential CCNA & Networking Service Ports',
        headers: ['Port', 'Transport', 'Protocol', 'Primary Role'],
        rows: [
          ['20 / 21', 'TCP', 'FTP', 'File Transfer Protocol (data / control)'],
          ['22', 'TCP', 'SSH', 'Encrypted remote CLI & SCP'],
          ['23', 'TCP', 'Telnet', 'Unencrypted remote terminal (avoid in production)'],
          ['25', 'TCP', 'SMTP', 'Email transfer between mail servers'],
          ['53', 'UDP / TCP', 'DNS', 'Domain name resolution & zone transfers'],
          ['67 / 68', 'UDP', 'DHCP', 'Server (67) and client (68) IP lease assignment'],
          ['69', 'UDP', 'TFTP', 'Simple unauthenticated IOS/config file transfer'],
          ['80 / 443', 'TCP (443 UDP QUIC)', 'HTTP / HTTPS', 'Web traffic (cleartext / TLS encrypted)'],
          ['123', 'UDP', 'NTP', 'Network clock synchronization'],
          ['161 / 162', 'UDP', 'SNMP', 'Polling/management (161) and traps (162)'],
          ['514', 'UDP', 'Syslog', 'Centralized network event logging'],
        ],
      },
      {
        caption: 'Reading extended IOS ACL port expressions',
        headers: ['Expression', 'Interpretation', 'Example check'],
        rows: [
          ['eq 53', 'Exactly one port', 'After the destination address it matches the DNS service port. Check TCP and UDP separately.'],
          ['range 8000 8002', 'Includes both endpoints', '8001 matches, but 8003 does not.'],
          ['gt 1023', 'Strictly greater than 1023', '1024 matches. 1023 does not.'],
          ['lt 1024', 'Strictly less than 1024', '1023 matches. 1024 does not.'],
        ],
      },
    ],
    sources: [
      { label: 'IANA Service Name & Port Registry', href: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml' },
      { label: 'Cisco — Configure IP Access Lists', href: 'https://www.cisco.com/c/en/us/support/docs/security/ios-firewall/23602-confaccesslists.html' },
    ],
  },
  {
    slug: 'packet-tracer-troubleshooting-checklist',
    topicSlug: 'troubleshooting',
    title: 'Packet Tracer troubleshooting checklist',
    seoTitle: 'Packet Tracer Troubleshooting Checklist — L1 to L7 Isolation | NetWaypoint',
    description:
      'Printable systematic Packet Tracer & Cisco IOS troubleshooting checklist mapping symptoms from Layer 1 links to VLANs, STP, routing, NAT, and ACLs.',
    summary: 'Repeatable L1-to-L7 diagnostic checklist with exact Cisco IOS verification commands.',
    audience: 'Students solving broken Packet Tracer labs and troubleshooting cases.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Always test bottom-up or divide-and-conquer (ping local loopback -> local gateway -> remote gateway -> target host).',
      'Check both forward and return paths: a router with no return route drops replies silently.',
      'Never change multiple interfaces blindly — verify one root cause with `show` commands first.',
    ],
    tables: [
      {
        caption: 'Symptom-to-Command Diagnostic Matrix',
        headers: ['Layer / Domain', 'Common Fault', 'First Verification Command'],
        rows: [
          ['L1 / Interface', 'Shutdown port, wrong cable, speed/duplex mismatch', 'show ip interface brief / show interfaces status'],
          ['L2 / VLAN & Trunk', 'Wrong access VLAN, missing allowed VLAN, native mismatch', 'show vlan brief / show interfaces trunk'],
          ['L2 / STP & LACP', 'Port blocked by STP, err-disabled BPDU/port-sec, LACP mismatch', 'show spanning-tree / show etherchannel summary'],
          ['L3 / Addressing & Routing', 'Wrong mask/gateway, missing static/OSPF route, passive transit', 'show ip route / show ip ospf neighbor'],
          ['Services / Policy', 'Missing ip helper-address, missing NAT inside/outside, ACL drop', 'show ip nat translations / show access-lists'],
        ],
      },
    ],
    checklist: [
      'Verify physical link lights / up-up status before inspecting routing protocols.',
      'Confirm host IP, subnet mask, and default gateway belong to the same subnet.',
      'Verify every switch along the path knows the VLAN and passes it on trunks.',
      'Check bidirectional routes on every router between source and destination.',
    ],
    sources: [
      { label: 'Cisco IOS command line basics', href: 'https://www.cisco.com/en/US/docs/ios-xml/ios/fundamentals/configuration/15-2s/cf-cli-basics.pdf' },
    ],
  },
  {
    slug: 'nat-pat-configuration-cheat-sheet',
    topicSlug: 'nat-pat',
    title: 'NAT and PAT configuration cheat sheet',
    seoTitle: 'NAT & PAT Cheat Sheet — Addresses, Overload and Verification | NetWaypoint',
    description:
      'Compare the four Cisco NAT address terms and trace an inside host through a PAT overload example. Inspect static mappings and active translations.',
    summary: 'Read an IOS translation table, distinguish NAT from PAT and verify which side of a router owns each address.',
    audience: 'Students and engineers configuring edge PAT, static NAT servers, and troubleshooting translations.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Always assign both `ip nat inside` (LAN) and `ip nat outside` (WAN) on interfaces before testing translations.',
      'With overload, several inside hosts can share one outside address. Generate traffic from two clients and compare the inside global ports in show ip nat translations.',
      'CGNAT (RFC 6598) uses `100.64.0.0/10` between subscriber gateways and ISP core NAT.',
    ],
    tables: [
      {
        caption: 'Cisco NAT Address Terminology Matrix',
        headers: ['Term', 'Address Location', 'Packet Perspective'],
        rows: [
          ['Inside Local', 'Internal host private IP', 'Viewed from inside LAN (RFC 1918)'],
          ['Inside Global', 'Public IP representing internal host', 'Viewed from outside Internet'],
          ['Outside Local', 'Remote server IP as seen inside', 'Viewed from inside LAN (normally equals Outside Global)'],
          ['Outside Global', 'Remote server real public IP', 'Viewed from outside Internet'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'Dynamic PAT Overload & Static NAT Templates',
        commands: [
          'ip access-list standard NAT_INSIDE',
          ' permit 192.168.10.0 0.0.0.255',
          'exit',
          'ip nat inside source list NAT_INSIDE interface GigabitEthernet0/1 overload',
          'ip nat inside source static 192.168.50.10 203.0.113.10',
          'end',
          'show ip nat translations',
          'show ip nat statistics',
        ],
      },
    ],
    sources: [
      { label: 'RFC 3022 — Traditional NAT', href: 'https://www.rfc-editor.org/info/rfc3022/' },
      { label: 'RFC 6598 — CGNAT Shared Space', href: 'https://www.rfc-editor.org/info/rfc6598/' },
    ],
  },
  {
    slug: 'wireless-80211-channel-security-cheat-sheet',
    topicSlug: 'wireless',
    title: 'Wireless 802.11 and security cheat sheet',
    seoTitle: 'Wi-Fi 802.11 Cheat Sheet — Channels 1/6/11, CAPWAP & WPA2/WPA3 | NetWaypoint',
    description:
      'Compare 2.4, 5 and 6 GHz Wi-Fi planning concerns, work through an RSSI and SNR survey example, and check CAPWAP ports and personal security modes.',
    summary: 'Non-overlapping RF channels, RSSI/SNR benchmarks, CAPWAP control/data ports, and WPA2 vs WPA3.',
    audience: 'Learners building autonomous or WLC Wi-Fi topologies and preparing for CCNA wireless topics.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'In a US 2.4 GHz plan using 20 MHz channels, start with 1, 6 and 11. Check the local regulatory domain and survey adjacent access points before assigning channels.',
      'CAPWAP uses `UDP 5246` (DTLS Control) and `UDP 5247` (Data) between Lightweight APs and the WLC.',
      'WPA2-Personal uses a pre-shared key. WPA3-Personal uses SAE. Check client support and the selected security mode when a client sees an SSID but cannot join.',
      'For a voice survey, Cisco gives example minimums of −67 dBm signal and 25 dB signal-to-noise ratio. Determine the actual requirements of the application and client before judging coverage.',
      'At a classroom desk the signal is −65 dBm and noise is −86 dBm. Subtract the noise reading to get 21 dB. The signal meets that voice target but the noise margin falls 4 dB short. Check for interference before adding transmit power.',
    ],
    tables: [
      {
        caption: 'Choosing a wireless band',
        headers: ['Band', 'Channel planning', 'Check at the client'],
        rows: [
          ['2.4 GHz', 'Limited non-overlapping channels at 20 MHz', 'Check neighboring Wi-Fi and other sources of interference.'],
          ['5 GHz', 'More channel choices, some subject to radar avoidance rules', 'Check DFS support and whether a channel change coincides with the interruption.'],
          ['6 GHz', 'Availability and permitted channels vary by country', 'Check for a 6 GHz capable client such as Wi-Fi 6E or Wi-Fi 7. Survey coverage at the actual desk.'],
        ],
      },
    ],
    sources: [
      { label: 'IEEE 802.11 Standards', href: 'https://standards.ieee.org/' },
      { label: 'RFC 5415 — CAPWAP Specification', href: 'https://www.rfc-editor.org/info/rfc5415/' },
      { label: 'Cisco — WLAN site survey guidelines', href: 'https://www.cisco.com/c/en/us/support/docs/wireless/5500-series-wireless-controllers/116057-site-survey-guidelines-wlan-00.html' },
      { label: 'Cisco — Wi-Fi 6, 6E and 7', href: 'https://www.cisco.com/site/us/en/learn/topics/networking/what-is-wifi-6-vs-wifi-6e.html' },
    ],
  },
  {
    slug: 'hsrp-vrrp-reference',
    topicSlug: 'fhrp-redundancy',
    title: 'HSRP and VRRP redundancy reference',
    seoTitle: 'HSRP & VRRP Reference Sheet — Virtual MACs, Priorities & IOS Commands | NetWaypoint',
    description:
      'Printable First Hop Redundancy Protocol (FHRP) reference comparing HSRPv1, HSRPv2, VRRP, virtual MAC formats, preemption, and object tracking.',
    summary: 'HSRPv1/v2 vs VRRP default priorities, virtual MAC prefixes, preemption, and interface tracking.',
    audience: 'Students configuring redundant default gateways in enterprise campus topologies.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'HSRP and a VRRP backup commonly start at priority 100. A VRRP router that owns the virtual IP address uses priority 255.',
      'Enable preemption when the preferred HSRP router should regain the active role. Allow upstream routing to recover before it takes traffic back.',
      'For decimal group 10 (hexadecimal 0A), the IPv4 virtual MAC is 0000.0c07.ac0a for HSRPv1, 0000.0c9f.f00a for HSRPv2 and 0000.5e00.010a for VRRP.',
      'Tracking example for HSRP group 10. A router at priority 110 loses 20 points with its uplink, leaving 90. A healthy peer at 100 can take over if preemption is enabled on that peer.',
    ],
    tables: [
      {
        caption: 'HSRP vs VRRP Quick Comparison',
        headers: ['Feature', 'HSRPv2 (Cisco)', 'VRRPv2 / VRRPv3 (RFC 5798)'],
        rows: [
          ['Role Names', 'Active / Standby', 'Master / Backup'],
          ['Virtual MAC Prefix', '0000.0c9f.fXXX (IPv4)', '0000.5e00.01XX (IPv4)'],
          ['Multicast Address', '224.0.0.102 (`FF02::66` IPv6)', '224.0.0.18 (`FF02::12` IPv6)'],
          ['Preemption Default', 'Disabled (must enable manually)', 'Enabled by default'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'HSRPv2 Primary Gateway Snippet',
        commands: [
          'interface GigabitEthernet0/0',
          ' standby version 2',
          ' standby 10 ip 192.168.10.1',
          ' standby 10 priority 150',
          ' standby 10 preempt',
          'end',
          'show standby brief',
        ],
      },
    ],
    sources: [
      { label: 'RFC 2281 — HSRP', href: 'https://www.rfc-editor.org/info/rfc2281/' },
      { label: 'RFC 9568 — VRRPv3', href: 'https://www.rfc-editor.org/rfc/rfc9568.html' },
    ],
  },
  {
    slug: 'gre-ipsec-vpn-reference',
    topicSlug: 'wan-vpn',
    title: 'GRE and IPsec VPN reference',
    seoTitle: 'GRE & IPsec VPN Reference Sheet — Overhead, ESP vs AH & IKE Phases | NetWaypoint',
    description:
      'Printable site-to-site VPN reference comparing plain GRE, IPsec ESP vs AH, IKE Phase 1/2, NAT-T UDP 4500, and GRE MTU/MSS calculations.',
    summary: 'GRE vs IPsec protocols, header overhead math, IKE Phase 1/2 checks, and recursive routing avoidance.',
    audience: 'Learners building site-to-site WAN tunnels and studying CCNA v2.0 Security & VPNs.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'GRE (`Protocol 47`) carries multicast dynamic routing (OSPF/EIGRP) cleanly but provides zero encryption.',
      'IPsec ESP uses IP protocol 50. NAT traversal can carry ESP inside UDP 4500. Check the negotiated protection and packet counters on both peers.',
      'For a 1500-byte IPv4 path with a 20-byte outer IPv4 header and 4-byte GRE header, the inner MTU is 1476. Subtract another 40 bytes for basic inner IPv4 and TCP headers to get an MSS of 1436. IPsec or extra headers change this budget.',
    ],
    tables: [
      {
        caption: 'Tunnel Protocols & Port Reference',
        headers: ['Protocol / Phase', 'Port / IP Protocol', 'Primary Function'],
        rows: [
          ['GRE', 'IP Protocol 47', 'Encapsulates unicast/multicast L3 packets (no encryption)'],
          ['IKE Phase 1 / NAT-T', 'UDP 500 / UDP 4500', 'ISAKMP SA setup & NAT-Traversal ESP wrapping'],
          ['IPsec ESP', 'IP Protocol 50', 'Encryption + Integrity + Anti-Replay'],
          ['IPsec AH', 'IP Protocol 51', 'Integrity/Auth only (breaks behind NAT)'],
        ],
      },
    ],
    checklist: [
      'For a GRE destination of 198.51.100.2, run `show ip route 198.51.100.2`. Follow its next hop to a physical path. If it resolves back through Tunnel0 itself, the tunnel may repeatedly go down.',
      'Restore an independent route to the outer endpoint. Check that learning remote LAN routes through the tunnel no longer changes that endpoint path.',
      'For an IKEv1 lab, check `show crypto isakmp sa` for the peer association, then send traffic matching the VPN policy. Compare `show crypto ipsec sa` encapsulation and decapsulation counters on both peers before and after the test.',
    ],
    sources: [
      { label: 'RFC 2784 — GRE', href: 'https://www.rfc-editor.org/info/rfc2784/' },
      { label: 'RFC 4301 — IPsec Architecture', href: 'https://www.rfc-editor.org/info/rfc4301/' },
      { label: 'Cisco — Recursive routing on a GRE tunnel', href: 'https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/22327-gre-flap.html' },
    ],
  },
  {
    slug: 'snmp-syslog-ntp-aaa-cheat-sheet',
    topicSlug: 'network-management',
    title: 'SNMP, Syslog, NTP, and AAA cheat sheet',
    seoTitle: 'SNMPv3, Syslog 0–7, NTP & AAA Reference Sheet | NetWaypoint',
    description:
      'Printable Cisco IOS management cheat sheet listing RFC 5424 Syslog severities (0–7), NTP stratum rules, SNMPv3 levels, and RADIUS/TACACS+ port comparison.',
    summary: 'Syslog severity table 0–7, NTP stratum hierarchy, SNMPv3 authPriv, and RADIUS vs TACACS+.',
    audience: 'NOC engineers, sysadmins, and CCNA v2.0 candidates verifying centralized monitoring.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'The syslog threshold includes all numerically lower levels. `logging trap warnings` selects 0 through 4. A level 5 event can appear locally yet be absent from that remote feed.',
      'TACACS+ uses TCP 49 and separates authentication, authorization and accounting. RADIUS typically uses UDP 1812 for access and UDP 1813 for accounting.',
      'Always prefer SNMPv3 `authPriv` (hashed auth + AES encryption) over plaintext SNMPv2c community strings.',
      'An NTP server directly synchronized to a reference clock advertises stratum 1. A client synchronized to it normally reports 2. Check `show ntp associations` and `show ntp status` together. Stratum 16 indicates an unsynchronized clock.',
    ],
    tables: [
      {
        caption: 'RFC 5424 Syslog Severity Levels',
        headers: ['Level', 'Name', 'Operational Meaning'],
        rows: [
          ['0', 'emergencies', 'System unusable'],
          ['1', 'alerts', 'Immediate action required'],
          ['2', 'critical', 'Critical hardware/software condition'],
          ['3', 'errors', 'Error condition'],
          ['4', 'warnings', 'Warning threshold'],
          ['5', 'notifications', 'Normal but significant (interface up/down)'],
          ['6', 'informational', 'Informational operational events'],
          ['7', 'debugging', 'Detailed debug output (avoid keeping active in prod)'],
        ],
      },
    ],
    sources: [
      { label: 'RFC 5424 — The Syslog Protocol', href: 'https://www.rfc-editor.org/info/rfc5424/' },
      { label: 'RFC 3414 — SNMPv3 USM', href: 'https://www.rfc-editor.org/info/rfc3414/' },
      { label: 'RFC 5905 — Network Time Protocol', href: 'https://www.rfc-editor.org/info/rfc5905/' },
    ],
  },
  {
    slug: 'ipv6-routing-services-reference',
    topicSlug: 'ipv6-routing',
    title: 'IPv6 routing and services reference',
    seoTitle: 'IPv6 Routing & Services Cheat Sheet — OSPFv3, DHCPv6 Flags & Static Syntax | NetWaypoint',
    description:
      'Printable IPv6 routing reference covering OSPFv3 interface activation, static link-local next-hop syntax, SLAAC vs stateless/stateful DHCPv6 RA flags.',
    summary: 'OSPFv3 CLI syntax, link-local static routes, and SLAAC vs DHCPv6 M/O flag combinations.',
    audience: 'Learners building routed IPv6 backbones and debugging dual-stack networks.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Always verify `ipv6 unicast-routing` first before configuring OSPFv3, SLAAC RAs, or static IPv6 forwarding.',
      'The M and O flags advertise DHCPv6 services. The prefix A flag independently allows autonomous addressing. A host may use SLAAC and DHCPv6 together. Check the router lifetime for the default gateway.',
      'A link-local next hop needs a link. For example, `ipv6 route 2001:db8:20::/64 GigabitEthernet0/0 fe80::2` identifies both the interface and the neighbor. Verify the neighbor entry on that interface.',
    ],
    tables: [
      {
        caption: 'Reading RA flags when the prefix permits SLAAC',
        headers: ['M Flag (Managed)', 'O Flag (Other)', 'Mode', 'Address & DNS Source'],
        rows: [
          ['0', '0', 'Pure SLAAC', 'RA prefix /64 + host IID (RDNSS if configured)'],
          ['0', '1', 'Stateless DHCPv6', 'SLAAC for address; DHCPv6 server for DNS/domain options'],
          ['1', '0 or 1', 'Managed addressing available', 'Check DHCPv6 address and option delivery. The O flag is redundant when M is set.'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'OSPFv3 Area 0 Interface Setup',
        commands: [
          'ipv6 unicast-routing',
          'ipv6 router ospf 1',
          ' router-id 1.1.1.1',
          'interface GigabitEthernet0/0',
          ' ipv6 ospf 1 area 0',
          'end',
          'show ipv6 ospf neighbor',
          'show ipv6 route',
        ],
      },
    ],
    sources: [
      { label: 'RFC 5340 — OSPFv3', href: 'https://www.rfc-editor.org/info/rfc5340/' },
      { label: 'RFC 4861 — IPv6 Neighbor Discovery', href: 'https://www.rfc-editor.org/info/rfc4861/' },
    ],
  },
  {
    slug: 'network-automation-json-yaml-rest-cheat-sheet',
    topicSlug: 'network-automation',
    title: 'Network automation: JSON, YAML, and REST cheat sheet',
    seoTitle: 'Network Automation Cheat Sheet — JSON, YAML, REST CRUD & Ansible | NetWaypoint',
    description:
      'Printable automation quick reference comparing JSON vs YAML rules, HTTP CRUD REST methods and status codes, SDN planes, and Ansible vs Terraform.',
    summary: 'JSON vs YAML syntax traps, REST HTTP CRUD table, SDN plane split, and Ansible/Terraform comparison.',
    audience: 'Candidates preparing for CCNA automation objectives and modern programmable NetOps.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'JSON uses double quotes around keys and forbids trailing commas. YAML uses spaces for indentation. Compare `{"vlan": 20}` with the YAML mapping `vlan: 20`.',
      'In a resource API, read the current interface with GET before choosing PUT for a complete replacement or PATCH for a supported partial change. Check the API contract and read back the result.',
      'For a classroom VLAN rollout, decide which tool owns the configuration. Changing one object through two independent tools can produce conflicting changes on the next run.',
    ],
    tables: [
      {
        caption: 'HTTP REST CRUD Mapping Reference',
        headers: ['CRUD Action', 'HTTP Method', 'Typical Success Code', 'Idempotent?'],
        rows: [
          ['Create', 'POST', '201 Created', 'No'],
          ['Read', 'GET', '200 OK', 'Yes'],
          ['Replace', 'PUT', '200 OK / 204 No Content', 'Yes'],
          ['Partial update', 'PATCH', '200 OK / 204 No Content', 'Depends on the operation'],
          ['Delete', 'DELETE', '200 OK / 204 No Content', 'Yes'],
        ],
      },
      {
        caption: 'Trace one SDN change through three planes',
        headers: ['Plane', 'Role', 'VLAN 20 example'],
        rows: [
          ['Management', 'Express intent and read status', 'An operator requests the classroom segment and checks its deployment status.'],
          ['Control', 'Derive forwarding behavior', 'The controller selects which ports and paths may carry classroom traffic.'],
          ['Data', 'Apply rules to frames and packets', 'The switch forwards a frame only to eligible ports. Confirm this with interface counters.'],
        ],
      },
      {
        caption: 'Ansible and Terraform in the same lab',
        headers: ['Tool', 'How a change is described', 'What to inspect'],
        rows: [
          ['Ansible', 'A YAML playbook runs tasks on the selected hosts through modules.', 'Inspect the inventory and task results. Idempotent tasks should report no change on a second run.'],
          ['Terraform', 'Resource definitions express desired infrastructure. State maps configured resources to managed objects.', 'Inspect the plan for unexpected replacements or deletions before applying a change.'],
        ],
      },
    ],
    sources: [
      { label: 'RFC 8259 — JSON', href: 'https://www.rfc-editor.org/info/rfc8259/' },
      { label: 'RFC 8040 — RESTCONF', href: 'https://www.rfc-editor.org/info/rfc8040/' },
      { label: 'RFC 7426 — SDN architecture', href: 'https://www.rfc-editor.org/rfc/rfc7426' },
      { label: 'Ansible — Playbooks', href: 'https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_intro.html' },
      { label: 'HashiCorp — Terraform workflow', href: 'https://developer.hashicorp.com/terraform/cli/run' },
    ],
  },
  {
    slug: 'ai-network-operations-governance-checklist',
    topicSlug: 'ai-netops',
    title: 'AI network operations governance checklist',
    seoTitle: 'AI in NetOps Governance Checklist — CCNA v2.0 Domain 5 Safety | NetWaypoint',
    description:
      'Printable CCNA 200-301 v2.0 Domain 5 safety checklist covering RAG telemetry grounding, secret redaction before prompting, blast-radius audits, and lab staging.',
    summary: 'Practical human-in-the-loop safety, secret sanitization, and RAG verification checklist for AI NetOps.',
    audience: 'Network engineers and CCNA 200-301 v2.0 candidates evaluating AI-assisted troubleshooting.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Sanitize passwords, SNMP community strings, RADIUS secrets, and PSKs before sending configs to external AI systems.',
      'Check every AI-proposed IOS command for missing safety keywords (e.g., `add` on trunk allowed lists or management VTY locks).',
      'Separate read-only investigation from approved production change execution via staging tests and rollback backups.',
    ],
    tables: [
      {
        caption: 'AI NetOps Pre-Change Safety Gate',
        headers: ['Gate Step', 'Question to Confirm', 'Failure Consequence Prevented'],
        rows: [
          ['1. Sanitize Prompt', 'Were all secrets, hashes, and keys redacted?', 'Credential exposure outside policy'],
          ['2. Verify Platform', 'Do commands match exact IOS/IOS-XE model syntax?', 'Rejected or silently altered syntax'],
          ['3. Audit Blast Radius', 'Could any line wipe active VLANs or lock SSH VTYs?', 'Widespread campus management outage'],
          ['4. Stage & Backup', 'Was startup-config backed up and tested in lab first?', 'Unrecoverable production downtime'],
        ],
      },
    ],
    checklist: [
      'Keep agentic AI tools scoped to read-only GET/show access by default.',
      'Verify NTP synchronization across logs before feeding telemetry to correlation pipelines.',
      'Inspect generated wildcard masks (`0` vs `1` bits) and ACL rule top-down ordering by hand.',
      'Preserve both the running and startup configurations in an approved backup location. Document how to restore them before changing a device.',
    ],
    sources: [
      { label: 'CCNA 200-301 v2.0 Exam Topics (Domain 5)', href: 'https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf' },
      { label: 'NIST AI RMF', href: 'https://www.nist.gov/itl/ai-risk-management-framework' },
    ],
  },
  {
    slug: 'eigrp-configuration-and-troubleshooting-cheat-sheet',
    topicSlug: 'eigrp',
    title: 'EIGRP configuration and troubleshooting cheat sheet',
    seoTitle: 'EIGRP Cheat Sheet — Neighbors, K-Values and Feasibility | NetWaypoint',
    description:
      'Printable EIGRP quick reference covering Autonomous System matching, K-values, Feasible Distance vs Reported Distance, Feasibility Condition, and IOS commands.',
    summary: 'Check IPv4 EIGRP neighbors, evaluate a backup path with the feasibility condition and verify a manual summary.',
    audience: 'Intermediate learners checking IPv4 EIGRP adjacencies and alternate routes.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'EIGRP neighbors must match AS number, K-values (`k1-k5`), subnet membership, and optional authentication.',
      'Feasibility Condition: a neighbor qualifies as a loop-free Feasible Successor only if its Reported Distance (RD) is strictly less than the current Feasible Distance (FD).',
      'If the feasible distance is 30, a neighbor advertising distance 24 passes the strict test. A reported distance of 30 does not. A stable route can have no feasible successor.',
    ],
    tables: [
      {
        caption: 'EIGRP Adjacency & Convergence Verification',
        headers: ['Check / Table', 'IOS Command', 'Healthy Result'],
        rows: [
          ['Neighbor table', 'show ip eigrp neighbors', 'Peer listed with non-zero Hold time and Q Cnt = 0'],
          ['Topology table', 'show ip eigrp topology', 'A stable learned route is passive with a successor. A feasible backup is optional.'],
          ['Routing table', 'show ip route eigrp', 'Internal routes shown as D (AD 90), external as D EX (AD 170)'],
          ['Interface timers', 'show ip eigrp interfaces detail', 'Active interfaces only; passive LAN ports excluded cleanly'],
        ],
      },
    ],
    commandBlocks: [
      {
        title: 'IPv4 EIGRP Configuration & Manual Summary',
        commands: [
          'router eigrp 100',
          ' eigrp router-id 1.1.1.1',
          ' no auto-summary',
          ' passive-interface GigabitEthernet0/0',
          ' network 10.1.0.0 0.0.255.255',
          'interface Serial0/0/0',
          ' ip summary-address eigrp 100 10.1.0.0 255.255.252.0',
        ],
      },
    ],
    sources: [
      { label: 'RFC 7868 — Cisco EIGRP', href: 'https://www.rfc-editor.org/info/rfc7868/' },
    ],
  },
  {
    slug: 'network-incident-troubleshooting-cheat-sheet',
    topicSlug: 'troubleshooting-tickets',
    title: 'Network incident ticket troubleshooting cheat sheet',
    seoTitle: 'Network Troubleshooting Tickets Cheat Sheet — Symptom to Root Cause | NetWaypoint',
    description:
      'Printable NOC incident triage cheat sheet mapping common Packet Tracer and enterprise symptoms across L1–L7 to exact verification commands and fixes.',
    summary: 'Rapid symptom-to-command triage matrix for workstation, STP, NAT, DHCP relay, OSPF, ACL, and IPv6 tickets.',
    audience: 'Students solving Ticket 101–108 labs and technicians triaging production faults.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Confirm forward and return routing paths separately before changing firewall or ACL policies.',
      'Isolate client/gateway issues locally (`ipconfig`, `arp -a`, gateway ping) before debugging remote protocols.',
      'Never declare an incident resolved until end-to-end negative and positive verification checks both pass.',
    ],
    tables: [
      {
        caption: 'Incident Symptom to Primary Command Triage',
        headers: ['Reported symptom', 'First check', 'What to test next'],
        rows: [
          ['Host has a 169.254.x.x address', 'show ip interface vlan 10', 'For a client in VLAN 10, compare the helper address with the DHCP server and inspect available leases.'],
          ['VLANs fail across switch uplink', 'show interfaces trunk', 'Allowed VLAN list or native VLAN mismatch'],
          ['OSPF neighbor stays in Init', 'show ip ospf neighbor', 'Check for a one-way Hello path. If the state is ExStart instead, compare link MTUs.'],
          ['LAN cannot reach a public service', 'show ip nat translations', 'Create a new connection and check for the inside local address. Verify routes and NAT interface roles.'],
          ['Redundant switch link appears blocked', 'show spanning-tree vlan 10', 'Identify the root and forwarding path. An alternate can be discarding by design.'],
          ['One application fails across a router', 'show access-lists', 'Compare matching counters before and after a single test. Verify the interface and direction.'],
          ['IPv6 host has no default route', 'show ipv6 interface', 'Check the client-facing interface for router advertisements and a nonzero router lifetime.'],
        ],
      },
    ],
    sources: [
      { label: 'NetWaypoint Ticket Labs PTL-0094–PTL-0101', href: '/labs/troubleshooting/' },
    ],
  },
  {
    slug: 'cisco-ios-show-commands-cheat-sheet',
    topicSlug: 'ios-show-commands',
    title: 'Cisco IOS show commands cheat sheet',
    seoTitle: 'Cisco IOS Show Commands Cheat Sheet — Switching, Routing & Services | NetWaypoint',
    description:
      'Printable reference of the essential Cisco IOS show commands across Layer 1/2 switching, OSPF/EIGRP routing, NAT/DHCP services, ACLs, and IPv6.',
    summary: 'Choose a Cisco IOS verification command by symptom and identify the field that should change after a repair.',
    audience: 'CCST, CCNA, and BSIT networking learners verifying topologies inside Cisco Packet Tracer.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Check `Status` vs `Protocol` together: `up/down` points to Layer 2 mismatch or encapsulation; `administratively down` means `no shutdown` is missing.',
      'Append `| include`, `| section`, or `| begin` on long outputs like `show running-config` to isolate stanzas rapidly.',
      'Prefer `show protocols` / `show interface` counters alongside routing tables when hunting silent drops.',
    ],
    tables: [
      {
        caption: 'Essential Cisco IOS Show Commands by Layer',
        headers: ['Layer / Domain', 'Command', 'What It Confirms'],
        rows: [
          ['L1/L3 Interfaces', 'show ip interface brief', 'IP assignments and L1/L2 up/up interface states'],
          ['L2 Switching', 'show vlan brief / show interfaces trunk', 'Port-to-VLAN mapping and active 802.1Q allowed VLANs'],
          ['Spanning Tree', 'show spanning-tree', 'Root bridge election, port roles (Root/Desg/Altn), costs'],
          ['L3 Routing', 'show ip route / show ipv6 route', 'Installed routes, AD/metrics, next hops, gateway of last resort'],
          ['Services & Security', 'show ip nat translations / show access-lists', 'Active PAT translations and ACL ACE hit counters'],
          ['OSPF', 'show ip ospf neighbor', 'Check the expected state for the network type and neighbor role.'],
          ['EIGRP', 'show ip eigrp neighbors', 'Check the interface, remaining hold time and queue count.'],
          ['DHCP server', 'show ip dhcp binding', 'Compare the client identifier with the leased address on an IOS DHCP server.'],
        ],
      },
    ],
    sources: [
      { label: 'NetWaypoint IOS Command Explorer', href: '/commands/' },
    ],
  },
  {
    slug: 'ccna-ccst-network-plus-exam-cheat-sheet',
    topicSlug: 'exam-preparation',
    title: 'CCNA, CCST, and Network+ quick review cheat sheet',
    seoTitle: 'CCNA 200-301, CCST & Network+ Exam Review Cheat Sheet | NetWaypoint',
    description:
      'Printable last-mile certification formula sheet comparing Administrative Distances, subnet host counts, syslog severities, OSPF states, and IPv6 multicast scopes.',
    summary: 'Review subnet capacity, routing preference, OSPF states, syslog thresholds, IPv6 multicast groups and service ports.',
    audience: 'Candidates preparing for CCNA 200-301 v2.0, Cisco CCST 100-150, and CompTIA Network+ N10-009.',
    lastReviewed: '2026-12-19',
    keyTakeaways: [
      'Default Administrative Distances: Connected (0), Static (1), eBGP (20), Internal EIGRP (90), OSPF (110), IS-IS (115), RIP (120), External EIGRP (170), iBGP (200).',
      'A typical point-to-point OSPF adjacency moves from Down through Init, 2-Way, ExStart and Exchange. Loading is needed only for missing advertisements. Full means synchronization is complete. Attempt is specific to NBMA neighbors.',
      'Syslog Severities (0–7): Emergencies, Alerts, Critical, Errors, Warnings, Notifications, Informational, Debugging.',
    ],
    tables: [
      {
        caption: 'High-Yield Exam Reference Numbers',
        headers: ['Topic', 'Key Metric / Code', 'Exam Fact'],
        rows: [
          ['IPv4 AD Order', '0 / 1 / 20 / 90 / 110 / 120', 'Connected < Static < eBGP < EIGRP < OSPF < RIP'],
          ['IPv6 multicast', 'ff02::1, ff02::2, ff02::5, ff02::6', 'Link-local groups for all nodes, all routers, all OSPF routers, and the OSPF DR and BDR respectively.'],
          ['802.11 2.4 GHz', 'Channels 1, 6, 11', 'Three non-overlapping 20 MHz channels in North America'],
          ['Syslog Levels', '0–7 (lower = more severe)', '`logging trap informational` captures levels 0 through 6'],
          ['IPv4 LAN sizing', '/27 or /26 for 31 endpoints?', 'A /27 yields 32 − 2 = 30 usable addresses. A /26 yields 64 − 2 = 62. Include the gateway when budgeting.'],
          ['Point-to-point IPv4', '/31 under RFC 3021', 'Both addresses can be endpoints. A /32 identifies one address.'],
          ['OSI layers', 'L2 frame, L3 packet, L4 transport', 'A MAC belongs to the frame, an IP address to the packet and a TCP or UDP port to transport.'],
          ['Service ports', 'SSH 22, DNS 53, HTTPS 443', 'SSH uses TCP. DNS supports UDP and TCP. HTTPS can use TCP or HTTP/3 over QUIC.'],
        ],
      },
    ],
    sources: [
      { label: 'NetWaypoint Certification Trackers', href: '/certifications/' },
      { label: 'RFC 2328 — OSPF neighbor states', href: 'https://www.rfc-editor.org/info/rfc2328/' },
      { label: 'RFC 3021 — Point-to-point addressing', href: 'https://www.rfc-editor.org/info/rfc3021/' },
    ],
  },
];

export function referenceBySlug(slug: string): ReferenceSheet | undefined {
  return REFERENCE_SHEETS.find((r) => r.slug === slug);
}
