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
      'Printable IPv4 CIDR subnet mask cheat sheet covering /8 to /32 masks, wildcard masks, block sizes, usable host counts, and RFC 3021 /31 point-to-point rules.',
    summary: 'Quick-reference IPv4 CIDR prefix table, block sizes, wildcard inversions, and VLSM sizing rules.',
    audience: 'Students, CCNA candidates, and lab builders calculating subnet boundaries quickly.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Block size in the active octet equals 256 minus the subnet mask octet (or 2^(host bits in that octet)).',
      'Standard LAN prefixes (/0 to /30) reserve network + broadcast addresses: usable hosts = 2^(32 - prefix) - 2.',
      'RFC 3021 /31 links use both addresses as point-to-point endpoints; /32 identifies a single host route.',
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
      'Printable IPv6 addressing cheat sheet covering GUA, ULA, Link-Local, multicast scopes, RFC 5952 compression rules, /64 vs /127 prefixes, and EUI-64.',
    summary: 'IPv6 address scopes, multicast addresses, RFC 5952 shortening rules, and IOS verification commands.',
    audience: 'Learners configuring dual-stack networks, SLAAC, DHCPv6, and OSPFv3.',
    lastReviewed: '2026-12-09',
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
      'Printable Cisco IOS VLAN, access port, voice VLAN, 802.1Q trunking, native VLAN, and Router-on-a-Stick subinterface command reference.',
    summary: 'Switchport access/trunk commands, native VLAN safety notes, and Router-on-a-Stick syntax.',
    audience: 'Packet Tracer learners setting up Layer 2 segmentation and inter-VLAN routing.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Always turn off DTP negotiation on static access/trunk links (`switchport nonegotiate` on trunks).',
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
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Lowest Bridge ID (Priority + Extended System ID, then lowest MAC) elects the Root Bridge.',
      'PortFast skips listening/learning on edge host ports; always pair it with BPDU Guard to err-disable rogue switches.',
      'LACP forms a channel only when member ports match speed, duplex, VLANs, and at least one side is `active`.',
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
      'Printable Cisco OSPFv2/OSPFv3 reference: neighbor state machine, reference bandwidth cost formula, DR/BDR election, passive-interface, and verification.',
    summary: 'OSPF neighbor states, adjacency requirements, metric formula, and essential debug/show commands.',
    audience: 'Students configuring and troubleshooting single-area OSPFv2 and OSPFv3.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Adjacencies stall in EXSTART/EXCHANGE on MTU mismatches, or INIT/2-WAY if hello/dead timers, area IDs, or masks differ.',
      'DR/BDR election uses highest OSPF priority (default 1; 0 = never DR), then highest Router ID (manual > loopback > highest active IP).',
      'Configure `passive-interface default` and `no passive-interface <transit>` on hub routers to avoid sending Hellos onto user LANs.',
    ],
    tables: [
      {
        caption: 'OSPF Neighbor Adjacency States',
        headers: ['State', 'Meaning', 'Common Stuck Cause'],
        rows: [
          ['DOWN / INIT', 'No bidirectional Hello seen yet', 'ACL blocking 224.0.0.5, passive-interface, wrong area/timers'],
          ['2-WAY', 'Bidirectional Hellos seen; DR/BDR elected', 'Normal on DROTHER-to-DROTHER multi-access peers'],
          ['EXSTART / EXCHANGE', 'Master/slave negotiation & DBD exchange', 'Interface IP MTU mismatch or duplicate Router ID'],
          ['LOADING / FULL', 'LSR/LSU sync complete; SPF calculated', 'Healthy full adjacency'],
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
      'Printable DHCPv4 & DHCPv6 troubleshooting checklist covering DORA packet flow, excluded-address reservations, ip helper-address relays, and pool exhaustion.',
    summary: 'Step-by-step DORA diagnostic checklist for local pools, VLAN relays, and DHCP snooping.',
    audience: 'Learners fixing missing client IP leases (169.254.x.x APIPA) in multi-VLAN topologies.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'APIPA (169.254.0.0/16) means the host sent DHCPDISCOVER broadcasts and received no DHCPOFFER.',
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
      { label: 'Cisco IOS IP Access Lists Guide', href: 'https://www.cisco.com/c/en/us/support/index.html' },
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
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'SSHv2 requires a non-default hostname, `ip domain-name`, RSA key >=1024/2048 bits, local user + `login local`, and `transport input ssh`.',
      'Port Security defaults to `shutdown` (err-disabled) on violation; `restrict` drops frames and increments violation counters without disabling the port.',
      'Dynamic ARP Inspection relies on the binding table populated by DHCP Snooping (or static ARP ACLs for non-DHCP servers).',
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
      { label: 'Cisco Catalyst Security Configuration Guide', href: 'https://www.cisco.com/c/en/us/support/index.html' },
    ],
  },
  {
    slug: 'osi-model-and-binary-reference-chart',
    topicSlug: 'network-fundamentals',
    title: 'OSI model and binary reference chart',
    seoTitle: 'OSI Model, TCP/IP & 8-Bit Binary Reference Chart | NetWaypoint',
    description:
      'Printable OSI 7-layer vs TCP/IP 4-layer model comparison, PDU names, encapsulation order, and 8-bit binary/hexadecimal octet reference chart.',
    summary: 'OSI vs TCP/IP layers, PDUs, encapsulation flow, and 128-to-1 positional binary bit weights.',
    audience: 'Beginners building foundational mental models for packets, frames, and binary math.',
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Data -> Segment (L4) -> Packet (L3) -> Frame (L2) -> Bits (L1).',
      'IPv4 source/destination addresses stay constant across routed hops (without NAT), while Ethernet MACs change at every router.',
      'Eight bits with weights 128, 64, 32, 16, 8, 4, 2, 1 represent every decimal octet from 0 to 255.',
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
    lastReviewed: '2026-12-09',
    keyTakeaways: [
      'Connection-oriented services (SSH 22, HTTP 80, HTTPS 443, BGP 179) rely on TCP.',
      'Low-overhead or broadcast/timing protocols (DHCP 67/68, TFTP 69, NTP 123, SNMP 161, Syslog 514) rely on UDP.',
      'DNS uses UDP 53 for standard queries and TCP 53 for zone transfers or large responses.',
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
    ],
    sources: [
      { label: 'IANA Service Name & Port Registry', href: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml' },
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
      { label: 'Cisco IOS Troubleshooting Guide', href: 'https://www.cisco.com/c/en/us/support/index.html' },
    ],
  },
  {
    slug: 'nat-pat-configuration-cheat-sheet',
    topicSlug: 'nat-pat',
    title: 'NAT and PAT configuration cheat sheet',
    seoTitle: 'NAT & PAT Cheat Sheet — Terminology, Overload Syntax & Order of Operations | NetWaypoint',
    description:
      'Printable Cisco IOS NAT and PAT overload cheat sheet covering Inside/Outside Local/Global terminology, static NAT, port forwarding, CGNAT, and verification commands.',
    summary: 'Inside/Outside NAT definitions, Dynamic PAT overload templates, and Cisco IOS order of operations.',
    audience: 'Students and engineers configuring edge PAT, static NAT servers, and troubleshooting translations.',
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      'Always assign both `ip nat inside` (LAN) and `ip nat outside` (WAN) on interfaces before testing translations.',
      'Forgetting `overload` converts Dynamic PAT into 1:1 Dynamic NAT, stalling after the single WAN IP is leased.',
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
          'ip nat inside source list NAT_INSIDE interface GigabitEthernet0/1 overload',
          'ip nat inside source static 192.168.50.10 203.0.113.10',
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
      'Printable IEEE 802.11 wireless cheat sheet comparing 2.4/5/6 GHz channels, RSSI/SNR targets, CAPWAP UDP 5246/5247 ports, and WPA2 vs WPA3 security.',
    summary: 'Non-overlapping RF channels, RSSI/SNR benchmarks, CAPWAP control/data ports, and WPA2 vs WPA3.',
    audience: 'Learners building autonomous or WLC Wi-Fi topologies and preparing for CCNA wireless topics.',
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      'Use only channels `1`, `6`, and `11` at `20 MHz` width in `2.4 GHz` deployments.',
      'CAPWAP uses `UDP 5246` (DTLS Control) and `UDP 5247` (Data) between Lightweight APs and the WLC.',
      'WPA3 replaces static WPA2-PSK four-way hashes with SAE (Dragonfly) to stop offline dictionary cracking.',
    ],
    tables: [
      {
        caption: '802.11 Wi-Fi Standards & Security Comparison',
        headers: ['Property', '2.4 GHz (802.11b/g/n/ax)', '5 GHz (802.11a/n/ac/ax)'],
        rows: [
          ['Clean 20 MHz Channels', '3 (`1`, `6`, `11`)', 'Up to 25 (UNII-1/2/2e/3, some DFS)'],
          ['Range vs Speed', 'Longer penetration, lower capacity', 'Shorter range, high multi-channel capacity'],
          ['Media Access', 'CSMA/CA (Half-duplex)', 'CSMA/CA (Half-duplex)'],
        ],
      },
    ],
    sources: [
      { label: 'IEEE 802.11 Standards', href: 'https://standards.ieee.org/' },
      { label: 'RFC 5415 — CAPWAP Specification', href: 'https://www.rfc-editor.org/info/rfc5415/' },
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
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      'Default HSRP/VRRP priority is `100` (highest wins; tie broken by highest active interface IP).',
      'Always configure `standby <grp> preempt` on the primary router so it reclaims Active status after recovery.',
      'HSRPv1 uses `0000.0c07.acXX` (group 0–255); HSRPv2 uses `0000.0c9f.fXXX` (group 0–4095); VRRP uses `0000.5e00.01XX`.',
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
          'show standby brief',
        ],
      },
    ],
    sources: [
      { label: 'RFC 2281 — HSRP', href: 'https://www.rfc-editor.org/info/rfc2281/' },
      { label: 'RFC 5798 — VRRPv3', href: 'https://www.rfc-editor.org/info/rfc5798/' },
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
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      'GRE (`Protocol 47`) carries multicast dynamic routing (OSPF/EIGRP) cleanly but provides zero encryption.',
      'IPsec ESP (`Protocol 50`) provides both encryption and integrity (`UDP 4500` when traversing NAT).',
      'Standard IPv4 GRE leaves `1476` bytes MTU (`1500 - 24`) and requires adjusting TCP MSS (`1436` for GRE; `~1360` with IPsec).',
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
    sources: [
      { label: 'RFC 2784 — GRE', href: 'https://www.rfc-editor.org/info/rfc2784/' },
      { label: 'RFC 4301 — IPsec Architecture', href: 'https://www.rfc-editor.org/info/rfc4301/' },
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
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      '`logging trap warnings` (`4`) drops `5` (link up/down) and `6` (OSPF changes); prefer level `6` (`informational`).',
      'TACACS+ uses `TCP 49` (encrypts entire payload, separates A/A/A); RADIUS uses `UDP 1812/1813` (combines auth/authz).',
      'Always prefer SNMPv3 `authPriv` (hashed auth + AES encryption) over plaintext SNMPv2c community strings.',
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
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      'Always verify `ipv6 unicast-routing` first before configuring OSPFv3, SLAAC RAs, or static IPv6 forwarding.',
      'SLAAC vs DHCPv6 follows Router Advertisement flags: `M=0 O=0` (SLAAC), `M=0 O=1` (Stateless DHCPv6), `M=1` (Stateful DHCPv6).',
      'Packet Tracer IOS uses `show ipv6 route` (OSPFv3 routes show code `O`, Intra-area default `OI`, Static `S`).',
    ],
    tables: [
      {
        caption: 'IPv6 Host Autoconfiguration RA Flag Matrix',
        headers: ['M Flag (Managed)', 'O Flag (Other)', 'Mode', 'Address & DNS Source'],
        rows: [
          ['0', '0', 'Pure SLAAC', 'RA prefix /64 + host IID (RDNSS if configured)'],
          ['0', '1', 'Stateless DHCPv6', 'SLAAC for address; DHCPv6 server for DNS/domain options'],
          ['1', '1', 'Stateful DHCPv6', 'DHCPv6 server leases both address and DNS options'],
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
    lastReviewed: '2026-12-17',
    keyTakeaways: [
      'JSON enforces double quotes (`"key"`) and forbids trailing commas; YAML uses spaces (never tabs) and dashes (`-`) for lists.',
      'REST CRUD: `POST`=Create, `GET`=Read, `PUT`/`PATCH`=Update, `DELETE`=Delete.',
      'Ansible is agentless over SSH/NETCONF using YAML playbooks; idempotent modules leave compliant devices unchanged.',
    ],
    tables: [
      {
        caption: 'HTTP REST CRUD Mapping Reference',
        headers: ['CRUD Action', 'HTTP Method', 'Typical Success Code', 'Idempotent?'],
        rows: [
          ['Create', 'POST', '201 Created', 'No'],
          ['Read', 'GET', '200 OK', 'Yes'],
          ['Replace / Partial Update', 'PUT / PATCH', '200 OK / 204 No Content', 'Yes (PUT)'],
          ['Delete', 'DELETE', '200 OK / 204 No Content', 'Yes'],
        ],
      },
    ],
    sources: [
      { label: 'RFC 8259 — JSON', href: 'https://www.rfc-editor.org/info/rfc8259/' },
      { label: 'RFC 8040 — RESTCONF', href: 'https://www.rfc-editor.org/info/rfc8040/' },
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
    lastReviewed: '2026-12-17',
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
      'Save pre-change rollback configurations (`copy running-config startup-config` / TFTP backup) prior to cutover.',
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
    seoTitle: 'EIGRP Cheat Sheet — Classic/Named Mode, K-Values, FD/RD & Labs | NetWaypoint',
    description:
      'Printable EIGRP quick reference covering Autonomous System matching, K-values, Feasible Distance vs Reported Distance, Feasibility Condition, and IOS commands.',
    summary: 'EIGRP neighbor requirements, DUAL Feasibility Condition rules, summarization, and IPv6 EIGRPv6 CLI.',
    audience: 'Intermediate networking learners configuring EIGRPv4, EIGRPv6, and OSPF redistribution.',
    lastReviewed: '2026-12-18',
    keyTakeaways: [
      'EIGRP neighbors must match AS number, K-values (`k1-k5`), subnet membership, and optional authentication.',
      'Feasibility Condition: a neighbor qualifies as a loop-free Feasible Successor only if its Reported Distance (RD) is strictly less than the current Feasible Distance (FD).',
      'Always configure `no auto-summary` and verify `passive-interface` exceptions on transit links.',
    ],
    tables: [
      {
        caption: 'EIGRP Adjacency & Convergence Verification',
        headers: ['Check / Table', 'IOS Command', 'Healthy Result'],
        rows: [
          ['Neighbor table', 'show ip eigrp neighbors', 'Peer listed with non-zero Hold time and Q Cnt = 0'],
          ['Topology table', 'show ip eigrp topology', 'Routes marked P (Passive) with valid Successor + FS'],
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
    lastReviewed: '2026-12-18',
    keyTakeaways: [
      'Confirm forward and return routing paths separately before changing firewall or ACL policies.',
      'Isolate client/gateway issues locally (`ipconfig`, `arp -a`, gateway ping) before debugging remote protocols.',
      'Never declare an incident resolved until end-to-end negative and positive verification checks both pass.',
    ],
    tables: [
      {
        caption: 'Incident Symptom to Primary Command Triage',
        headers: ['Reported Symptom', 'First Inspection Command', 'Most Frequent Root Cause'],
        rows: [
          ['Host has 169.254.x.x APIPA IP', 'show ip interface brief / ip helper-address', 'Missing DHCP helper-address or exhausted pool'],
          ['VLANs fail across switch uplink', 'show interfaces trunk', 'Allowed VLAN list or native VLAN mismatch'],
          ['OSPF neighbor stuck INIT or EXSTART', 'show ip ospf interface', 'MTU mismatch or blocked multicast / passive link'],
          ['LAN hosts cannot browse internet', 'show ip nat translations / statistics', 'Missing inside/outside NAT markers or ACL mismatch'],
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
    summary: 'All must-know Cisco IOS verification commands organized by OSI layer and key status fields.',
    audience: 'CCST, CCNA, and BSIT networking learners verifying topologies inside Cisco Packet Tracer.',
    lastReviewed: '2026-12-18',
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
        ],
      },
    ],
    sources: [
      { label: 'NetWaypoint IOS CLI Practice', href: '/tools/ios-cli-command-practice/' },
    ],
  },
  {
    slug: 'ccna-ccst-network-plus-exam-cheat-sheet',
    topicSlug: 'exam-preparation',
    title: 'CCNA, CCST, and Network+ quick review cheat sheet',
    seoTitle: 'CCNA 200-301, CCST & Network+ Exam Review Cheat Sheet | NetWaypoint',
    description:
      'Printable last-mile certification formula sheet comparing Administrative Distances, subnet host counts, syslog severities, OSPF states, and IPv6 multicast scopes.',
    summary: 'Consolidated exam memory sheet: AD table, OSPF neighbor states, syslog 0–7, IPv6 scopes, and OSI/TCP ports.',
    audience: 'Candidates preparing for CCNA 200-301 v2.0, Cisco CCST 100-150, and CompTIA Network+ N10-009.',
    lastReviewed: '2026-12-18',
    keyTakeaways: [
      'Default Administrative Distances: Connected (0), Static (1), eBGP (20), Internal EIGRP (90), OSPF (110), IS-IS (115), RIP (120), External EIGRP (170), iBGP (200).',
      'OSPF Full Adjacency Progression: Down -> Attempt -> Init -> 2-Way -> ExStart -> Exchange -> Loading -> Full.',
      'Syslog Severities (0–7): Emergencies, Alerts, Critical, Errors, Warnings, Notifications, Informational, Debugging.',
    ],
    tables: [
      {
        caption: 'High-Yield Exam Reference Numbers',
        headers: ['Topic', 'Key Metric / Code', 'Exam Fact'],
        rows: [
          ['IPv4 AD Order', '0 / 1 / 20 / 90 / 110 / 120', 'Connected < Static < eBGP < EIGRP < OSPF < RIP'],
          ['IPv6 Multicast', 'ff02::1 / ::2 / ::5 / ::6', 'All-nodes / All-routers / All-OSPFv3 / OSPF DR'],
          ['802.11 2.4 GHz', 'Channels 1, 6, 11', 'Three non-overlapping 20 MHz channels in North America'],
          ['Syslog Levels', '0–7 (lower = more severe)', '`logging trap informational` captures levels 0 through 6'],
        ],
      },
    ],
    sources: [
      { label: 'NetWaypoint Practice Center', href: '/practice/' },
    ],
  },
];

export function referenceBySlug(slug: string): ReferenceSheet | undefined {
  return REFERENCE_SHEETS.find((r) => r.slug === slug);
}
