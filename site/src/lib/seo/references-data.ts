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
    seoTitle: 'IPv4 Subnet Mask Cheat Sheet — CIDR, Wildcard & /31 /32 Table | itnetworking',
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
    seoTitle: 'IPv6 Addressing Cheat Sheet — Prefixes, Scopes & RFC 5952 Rules | itnetworking',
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
    seoTitle: 'Cisco VLAN & 802.1Q Trunk Configuration Reference | itnetworking',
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
    seoTitle: 'STP & LACP EtherChannel Reference — Bridge ID, Roles & Modes | itnetworking',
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
    seoTitle: 'Cisco Static Routing Reference — AD Table, IPv4/IPv6 & Floating Routes | itnetworking',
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
    seoTitle: 'OSPF Configuration & Neighbor States Reference | itnetworking',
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
    seoTitle: 'DHCP Troubleshooting Checklist — DORA, Relay & Snooping | itnetworking',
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
    seoTitle: 'Cisco ACL & Wildcard Mask Cheat Sheet — Ordered Match & Examples | itnetworking',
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
    seoTitle: 'Cisco IOS Security Command Reference — SSHv2, Port Security & DAI | itnetworking',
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
    seoTitle: 'OSI Model, TCP/IP & 8-Bit Binary Reference Chart | itnetworking',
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
    seoTitle: 'Common TCP & UDP Ports Cheat Sheet — SSH, DNS, DHCP, HTTP, SNMP | itnetworking',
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
    seoTitle: 'Packet Tracer Troubleshooting Checklist — L1 to L7 Isolation | itnetworking',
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
];

export function referenceBySlug(slug: string): ReferenceSheet | undefined {
  return REFERENCE_SHEETS.find((r) => r.slug === slug);
}
