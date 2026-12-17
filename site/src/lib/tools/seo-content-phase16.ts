import type { ToolSeoContent } from './seo-content';

export const PHASE16_TOOL_SEO: Record<string, ToolSeoContent> = {
  'ospf-configuration-generator': {
    slug: 'ospf-configuration-generator',
    seoTitle: 'Cisco OSPFv2 & OSPFv3 Configuration Generator — Wildcards & Areas',
    metaDescription:
      'Generate Cisco IOS OSPFv2 and OSPFv3 router configurations with automatic CIDR-to-wildcard conversion, passive-interface rules, reference bandwidth, and MD5 auth.',
    whenToUse:
      'Use when building multi-subnet OSPFv2 or IPv6 OSPFv3 router templates and you want wildcard masks, Router IDs, and passive-interface statements checked before lab deployment.',
    howToSteps: [
      'Choose OSPFv2 (IPv4) or OSPFv3 (IPv6) and enter the process ID, 32-bit Router ID, and reference bandwidth in Mbps.',
      'Add each router interface with its subnet CIDR and OSPF area ID, marking LAN ports passive and WAN links point-to-point.',
      'Generate the template, review warnings (such as missing Area 0), and verify adjacencies with the listed show commands.',
    ],
    workedExample: {
      scenario: 'Configure OSPFv2 process 1 (RID 1.1.1.1, ref-bw 1000 Mbps) on passive LAN Gi0/0 (192.168.10.0/24) and WAN Gi0/1 (10.1.12.0/30) in Area 0.',
      inputs: [
        { label: 'Process / RID / Ref BW', value: 'PID 1 · 1.1.1.1 · 1000 Mbps' },
        { label: 'Interfaces', value: 'Gi0/0 192.168.10.0/24 (passive), Gi0/1 10.1.12.0/30 (P2P)' },
      ],
      steps: [
        'Invert /24 (255.255.255.0) to wildcard 0.0.0.255 and /30 (255.255.255.252) to 0.0.0.3.',
        'Enable passive-interface default and selectively exempt transit Gi0/1 with no passive-interface.',
      ],
      expectedOutputs: [
        { label: 'Network statements', value: 'network 192.168.10.0 0.0.0.255 area 0 & network 10.1.12.0 0.0.0.3 area 0' },
        { label: 'Verification', value: 'show ip ospf neighbor / show ip route ospf' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Reference bandwidth (auto-cost reference-bandwidth) must match consistently across every router in the OSPF domain.',
      'OSPFv3 binds areas per interface instead of IPv4 network statements and requires ipv6 unicast-routing enabled.',
    ],
    faqs: [
      {
        q: 'Why does passive-interface default make multi-LAN OSPF safer?',
        a: 'It suppresses unnecessary OSPF Hellos on every access port by default while letting you un-passive only real router-to-router transit links.',
      },
    ],
    relatedPracticeSlugs: ['topic-ospf', 'skills-ospf', 'troubleshoot-ospf'],
    topicClusterSlug: 'ospf',
  },
  'nat-pat-configuration-generator': {
    slug: 'nat-pat-configuration-generator',
    seoTitle: 'Cisco NAT & PAT Overload Generator — Static NAT & Port Forwarding',
    metaDescription:
      'Generate Cisco IOS Dynamic PAT overload, NAT pools, Static 1:1 NAT, and Static PAT port forwarding commands with inside/outside interface role validation.',
    whenToUse:
      'Use when translating RFC 1918 LANs to public WAN IPv4 addresses or publishing internal web/application servers without confusing inside/outside roles or forgetting overload.',
    howToSteps: [
      'Select Dynamic PAT Overload, Dynamic Pool, Static 1:1 NAT, or Static PAT port forwarding.',
      'Specify your LAN-facing inside interface(s) and WAN exit outside interface (they must never overlap).',
      'Provide the inside CIDR or server IP/port details and inspect generated ACL, NAT rule, and verification commands.',
    ],
    workedExample: {
      scenario: 'Configure PAT overload on edge router Gi0/0 (inside LAN 192.168.10.0/24) exiting WAN interface Gi0/1.',
      inputs: [
        { label: 'Mode & Interfaces', value: 'PAT Overload · Inside Gi0/0 · Outside Gi0/1' },
        { label: 'Inside CIDR / ACL', value: '192.168.10.0/24 · NAT_INSIDE_LAN' },
      ],
      steps: [
        'Assign ip nat inside on Gi0/0 and ip nat outside on Gi0/1.',
        'Generate standard ACL permit 192.168.10.0 0.0.0.255 and bind ip nat inside source list NAT_INSIDE_LAN interface Gi0/1 overload.',
      ],
      expectedOutputs: [
        { label: 'NAT rule', value: 'ip nat inside source list NAT_INSIDE_LAN interface GigabitEthernet0/1 overload' },
        { label: 'Verification', value: 'show ip nat translations / show ip nat statistics' },
      ],
    },
    assumptionsAndEdgeCases: [
      'If an outside interface has an inbound ACL, remember IOS runs input ACLs before Outside-to-Inside NAT (match the Inside Global IP).',
      'Dynamic pools without overload run out once concurrent hosts equal pool IP count.',
    ],
    relatedPracticeSlugs: ['topic-nat-pat', 'skills-dhcp-nat', 'troubleshoot-dns-nat'],
    topicClusterSlug: 'nat-pat',
  },
  'acl-packet-evaluator': {
    slug: 'acl-packet-evaluator',
    seoTitle: 'Cisco IPv4 ACL Packet Evaluator & Shadow-Rule Detector',
    metaDescription:
      'Test TCP, UDP, and ICMP packets top-down against Cisco IOS standard or extended IPv4 ACLs locally and spot shadowed or unreachable rules automatically.',
    whenToUse:
      'Use when debugging why a Cisco ACL permits or blocks unexpected traffic, or auditing an access list to catch broad earlier lines shadowing specific deny rules below.',
    howToSteps: [
      'Paste or edit permit/deny IPv4 ACL statements in exact top-down IOS sequence.',
      'Enter the test packet protocol (TCP, UDP, ICMP), source IP, destination IP, and optional destination port.',
      'Review the line-by-line evaluation trace to see the first match (or implicit deny) alongside any detected shadowed rules.',
    ],
    workedExample: {
      scenario: 'Evaluate TCP traffic from 192.168.10.25 to 10.0.1.50:22 against an ACL containing permit ip 192.168.10.0 0.0.0.255 any before deny tcp host 192.168.10.25 any eq 22.',
      inputs: [
        { label: 'Test packet', value: 'TCP 192.168.10.25 -> 10.0.1.50 port 22' },
        { label: 'Rule #3 vs #4', value: '#3 permit ip 192.168.10.0 0.0.0.255 any precedes #4 deny tcp host 192.168.10.25 any eq 22' },
      ],
      steps: [
        'Process ACEs strictly top-down on first-match semantics.',
        'Flag Rule #4 as shadowed because Rule #3 matches all protocols and destinations from 192.168.10.0/24.',
      ],
      expectedOutputs: [
        { label: 'Verdict', value: 'PERMIT (matched Rule #3; Rule #4 shadowed)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Supports standard and extended IPv4 ACEs with any, host <ip>, <ip> <wildcard>, and eq <port|name>.',
      'Always reminds that Cisco ACLs append an invisible implicit deny any at the end.',
    ],
    relatedPracticeSlugs: ['topic-acl-security', 'skills-acl-l2', 'troubleshoot-acl-port'],
    topicClusterSlug: 'access-control-lists',
  },
  'routing-table-lpm-simulator': {
    slug: 'routing-table-lpm-simulator',
    seoTitle: 'IPv4 Routing Table LPM & Administrative Distance Simulator',
    metaDescription:
      'Simulate Cisco router RIB forwarding decisions step-by-step using Longest-Prefix Match (LPM), Administrative Distance tie-breaking, metrics, and ECMP paths.',
    whenToUse:
      'Use when verifying which route wins for a destination IP inside complex routing tables containing static defaults, floating statics, OSPF, EIGRP, and overlapping summaries.',
    howToSteps: [
      'Enter the destination IPv4 address the router needs to forward.',
      'Add or edit candidate routes with their source code, CIDR prefix, Administrative Distance, metric, and next hop.',
      'Simulate the lookup to see exact matching prefixes sorted cleanly by prefix length, AD, and metric.',
    ],
    workedExample: {
      scenario: 'Route packet 192.168.10.55 given S* 0.0.0.0/0 (AD 1), O 192.168.0.0/16 (AD 110), D 192.168.10.0/24 (AD 90), and O 192.168.10.32/27 (AD 110).',
      inputs: [
        { label: 'Target IP', value: '192.168.10.55' },
        { label: 'Candidates', value: '/0 (AD 1), /16 (AD 110), /24 (AD 90), /27 (AD 110)' },
      ],
      steps: [
        'Check which prefixes contain 192.168.10.55.',
        'Select longest matching bit length (/27 beats /24, /16, and /0 regardless of AD).',
      ],
      expectedOutputs: [
        { label: 'Winning Route', value: 'O 192.168.10.32/27 -> 10.1.14.2' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Routes with Administrative Distance 255 are treated as untrusted and never selected.',
      'Exact ties on prefix length, AD, and metric report Equal-Cost Multipath (ECMP) forwarding.',
    ],
    relatedPracticeSlugs: ['topic-static-routing', 'skills-static-routing', 'troubleshoot-route'],
    topicClusterSlug: 'routing',
  },
  'etherchannel-mismatch-checker': {
    slug: 'etherchannel-mismatch-checker',
    seoTitle: 'Cisco EtherChannel (LACP/PAgP) Config & Mismatch Checker',
    metaDescription:
      'Build Layer 2/Layer 3 LACP and PAgP EtherChannel configurations for two switches and predict bundled SU, standalone I, or suspended member mismatches before labbing.',
    whenToUse:
      'Use when diagnosing why a Cisco Port-channel fails to bundle (`I` or `s` flags in show etherchannel summary) or generating clean matched configurations across access/distribution switches.',
    howToSteps: [
      'Pick Port-channel group ID, L2 vs L3 mode, and member interface range.',
      'Configure negotiation mode, speed, duplex, port mode, and VLAN parameters independently on Switch A and Switch B.',
      'Inspect any protocol or attribute mismatch alerts alongside side-by-side Switch A and Switch B IOS commands.',
    ],
    workedExample: {
      scenario: 'Verify Switch A (LACP active, trunk Native 999, allowed 10,20,99) paired with Switch B (LACP passive, trunk Native 999, allowed 10,20,99).',
      inputs: [
        { label: 'Switch A', value: 'active · 1000/full · trunk native 999 · allowed 10,20,99' },
        { label: 'Switch B', value: 'passive · 1000/full · trunk native 999 · allowed 10,20,99' },
      ],
      steps: [
        'Verify LACP active + passive negotiates cleanly.',
        'Confirm identical speed, duplex, trunk mode, native VLAN, and allowed VLAN lists.',
      ],
      expectedOutputs: [
        { label: 'Verdict', value: 'Bundled Up — Port-channel1 forms SU (L2) cleanly' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Detects LACP passive+passive and PAgP auto+auto negotiation stalls where no frames are initiated.',
      'Mixed LACP + PAgP or mismatched trunk native/allowed VLANs flag explicit suspension causes.',
    ],
    relatedPracticeSlugs: ['topic-stp-etherchannel', 'troubleshoot-stp-lacp', 'srwe-practice-1'],
    topicClusterSlug: 'switching',
  },
  'hsrp-vrrp-generator': {
    slug: 'hsrp-vrrp-generator',
    seoTitle: 'Cisco HSRP & VRRP Election Calculator & Config Generator',
    metaDescription:
      'Calculate HSRPv1, HSRPv2, and VRRP active/standby gateway elections, deterministic virtual MAC addresses, preemption, and WAN tracking IOS configs.',
    whenToUse:
      'Use when deploying redundant default gateways across dual campus distribution routers/SVIs and checking virtual MAC addresses, priority tie-breakers, and WAN decrement math.',
    howToSteps: [
      'Select HSRPv2, HSRPv1, or VRRP and enter the group ID, LAN subnet CIDR, and shared virtual IP.',
      'Enter Router-A and Router-B real interface IPs, priorities, preempt flags, and optional WAN track settings.',
      'Compute the virtual MAC address, predicted Active/Master router, and copy both router templates.',
    ],
    workedExample: {
      scenario: 'Configure HSRPv2 Group 10 on 192.168.10.0/24 with VIP 192.168.10.1, Router-A .2 (pri 150, preempt), and Router-B .3 (pri 100).',
      inputs: [
        { label: 'Protocol & Group', value: 'HSRPv2 Group 10 · VIP 192.168.10.1' },
        { label: 'Routers', value: 'A: .2 pri 150 (preempt) · B: .3 pri 100' },
      ],
      steps: [
        'Validate all IPs reside inside 192.168.10.0/24 without duplicates.',
        'Compute HSRPv2 virtual MAC 0000.0c9f.f00a (group 10 = 0x00a) and elect Router-A Active.',
      ],
      expectedOutputs: [
        { label: 'Active Router / vMAC', value: 'Router-A · 0000.0c9f.f00a' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Group IDs span 0–255 in HSRPv1/VRRP and 0–4095 in HSRPv2.',
      'Warns if WAN track decrement leaves priority higher than the standby router.',
    ],
    relatedPracticeSlugs: ['srwe-practice-2', 'ccna-v1-1-domain-3', 'ccna-v2-0-domain-3'],
    topicClusterSlug: 'fhrp-redundancy',
  },
  'mtu-mss-overhead-calculator': {
    slug: 'mtu-mss-overhead-calculator',
    seoTitle: 'MTU, TCP MSS & Tunnel Overhead Calculator — GRE & IPsec | NetWaypoint',
    metaDescription:
      'Calculate exact GRE, IPsec ESP, 802.1Q, and VXLAN tunnel header overhead, effective IP MTU, and safe TCP MSS clamping values for Cisco WAN interfaces.',
    whenToUse:
      'Use when deploying GRE, IPsec, VXLAN, or PPPoE links so fragmented packets and PMTUD blackholes do not stall TCP applications.',
    howToSteps: [
      'Enter the underlying physical link MTU (typically 1500 bytes for Ethernet).',
      'Select encapsulation layers such as 802.1Q, PPPoE, GRE, IPsec AES-GCM/CBC, or VXLAN.',
      'Apply the generated ip mtu and ip tcp adjust-mss commands to the Cisco Tunnel interface.',
    ],
    workedExample: {
      scenario: 'Determine effective IP MTU and TCP MSS for GRE over IPsec AES-128-CBC (HMAC-SHA256) on a 1500-byte Ethernet WAN link.',
      inputs: [
        { label: 'Physical MTU', value: '1500 bytes' },
        { label: 'Encapsulation', value: 'GRE (24 B) + IPsec ESP AES-CBC/SHA256 (~56 B)' },
      ],
      steps: [
        'Subtract GRE + IPsec worst-case overhead (80 bytes) from the 1500-byte underlay MTU.',
        'Subtract 40 bytes (20 B IPv4 + 20 B TCP header) to derive safe TCP MSS clamping.',
      ],
      expectedOutputs: [
        { label: 'Effective IP MTU / TCP MSS', value: '1420 bytes / 1380 bytes' },
      ],
    },
    assumptionsAndEdgeCases: [
      'IPsec ESP padding depends on payload length modulo block size (16 bytes for AES-CBC, 4 bytes for AES-GCM).',
      'Always clamp MSS ~40 bytes (IPv4) below effective tunnel IP MTU to avoid Path MTU Discovery silent drops.',
    ],
    relatedPracticeSlugs: ['ensa-practice-1', 'ccna-v2-0-domain-4', 'ccna-v1-1-domain-5'],
    topicClusterSlug: 'wan-vpn',
  },
  'packet-header-explorer': {
    slug: 'packet-header-explorer',
    seoTitle: 'Interactive Packet Header Explorer — Ethernet, IPv4, IPv6, TCP & UDP | NetWaypoint',
    metaDescription:
      'Inspect Ethernet II, 802.1Q, IPv4, IPv6, TCP, UDP, and ICMP protocol header bit layouts, RFC byte offsets, field sizes, and encapsulation roles interactively.',
    whenToUse:
      'Use while studying OSI encapsulation, Wireshark captures, or CCNA header field offset and flag bit questions.',
    howToSteps: [
      'Choose Ethernet II, 802.1Q Tag, IPv4, IPv6, TCP, UDP, or ICMPv4 from the protocol selector.',
      'Click any header field in the bit-aligned diagram to inspect its exact bit width, offset, and RFC purpose.',
      'Compare fixed-length IPv6 (40-byte) vs variable IPv4/TCP header overhead directly.',
    ],
    workedExample: {
      scenario: 'Compare the minimum IPv4 + TCP header sizes before application data begins.',
      inputs: [
        { label: 'Layers Inspected', value: 'IPv4 (IHL = 5) + TCP (Data Offset = 5)' },
      ],
      steps: [
        'Inspect IPv4 minimum size (5 x 32-bit words = 20 bytes) with TTL, Protocol, and Checksum fields.',
        'Inspect TCP minimum size (5 x 32-bit words = 20 bytes) including SYN/ACK/FIN/RST control bits.',
      ],
      expectedOutputs: [
        { label: 'Combined L3+L4 Header', value: '40 bytes fixed before payload' },
      ],
    },
    assumptionsAndEdgeCases: [
      'IPv4 IHL and TCP Data Offset count 32-bit (4-byte) words, so value 5 equals 20 bytes.',
      'IPv6 removes header checksums and fragmentation fields from routers, shifting extension parsing to endpoints.',
    ],
    relatedPracticeSlugs: ['itn-practice-1', 'topic-binary-hex', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'network-fundamentals',
  },
  'wifi-channel-planner': {
    slug: 'wifi-channel-planner',
    seoTitle: '802.11 Wi-Fi Channel Planner — 2.4 & 5 GHz Reuse Matrix | NetWaypoint',
    metaDescription:
      'Design non-overlapping 2.4 GHz (1/6/11) and 5 GHz UNII channels with 20/40/80 MHz bonding checks, EIRP limits, and co-channel interference flags.',
    whenToUse:
      'Use when assigning Wi-Fi channels across multi-AP offices or verifying why 40 MHz bonding on 2.4 GHz causes adjacent-channel interference.',
    howToSteps: [
      'Select the 2.4 GHz or 5 GHz frequency band and regulatory domain (FCC or ETSI).',
      'Pick channel width (20, 40, or 80 MHz) and assign channels to nearby APs.',
      'Review overlap and DFS warnings before applying radio settings on your WLC or APs.',
    ],
    workedExample: {
      scenario: 'Evaluate a 3-AP floor plan on 2.4 GHz FCC using 20 MHz channels 1, 6, and 11 vs channel 3.',
      inputs: [
        { label: 'Band / Width', value: '2.4 GHz (FCC) · 20 MHz' },
        { label: 'AP Channels', value: '1, 6, 11' },
      ],
      steps: [
        'Verify 25 MHz center-frequency separation between channels 1 (2412 MHz), 6 (2437 MHz), and 11 (2462 MHz).',
        'Flag channel 3 as partially overlapping both channels 1 and 6, worsening contention.',
      ],
      expectedOutputs: [
        { label: 'Plan Verdict', value: 'Zero adjacent overlap with channels 1, 6, and 11' },
      ],
    },
    assumptionsAndEdgeCases: [
      '40 MHz bonding on 2.4 GHz consumes nearly two-thirds of the entire band and breaks 3-channel reuse.',
      '5 GHz UNII-2 and UNII-2e channels (52–144) require Dynamic Frequency Selection (DFS) radar detection.',
    ],
    relatedPracticeSlugs: ['topic-automation-wireless', 'srwe-practice-2', 'ccna-v2-0-domain-1'],
    topicClusterSlug: 'wireless',
  },
  'json-yaml-rest-inspector': {
    slug: 'json-yaml-rest-inspector',
    seoTitle: 'JSON / YAML Inspector & RESTCONF Payload Checker | NetWaypoint',
    metaDescription:
      'Inspect, validate, and convert network automation JSON and YAML payloads cleanly while generating RESTCONF and curl request skeletons for CCNA Automation.',
    whenToUse:
      'Use when verifying RESTCONF payloads, converting Ansible YAML variables to JSON, or practicing structured data syntax.',
    howToSteps: [
      'Paste a JSON object or clean key-value/list YAML payload into the editor.',
      'Inspect parsed hierarchy types, syntax validation feedback, and formatted JSON output.',
      'Generate a matching RESTCONF HTTPS curl command template for Cisco IOS-XE.',
    ],
    workedExample: {
      scenario: 'Validate an IETF interface VLAN payload and format its RESTCONF PATCH request.',
      inputs: [
        { label: 'Mode', value: 'JSON/YAML Validation + RESTCONF Skeleton' },
        { label: 'Target URI', value: '/restconf/data/ietf-interfaces:interfaces/interface=Loopback10' },
      ],
      steps: [
        'Parse key-value fields cleanly into normalized JSON arrays and objects.',
        'Bind Accept and Content-Type headers to application/yang-data+json.',
      ],
      expectedOutputs: [
        { label: 'Validation / Request', value: 'Valid YANG JSON + HTTPS PATCH command' },
      ],
    },
    assumptionsAndEdgeCases: [
      'JSON strictly prohibits trailing commas, single quotes, and comments.',
      'YAML relies on exact two-space indentation consistency; tabs cause parser errors.',
    ],
    relatedPracticeSlugs: ['topic-automation-wireless', 'ccna-v1-1-domain-6', 'ensa-practice-2'],
    topicClusterSlug: 'network-automation',
  },
  'syslog-ntp-snmp-generator': {
    slug: 'syslog-ntp-snmp-generator',
    seoTitle: 'Syslog, NTP & SNMPv3 Config Generator — Cisco IOS | NetWaypoint',
    metaDescription:
      'Generate RFC 5424 Syslog severity logging traps, NTP server and authentication associations, and SNMPv3 authPriv configurations for Cisco IOS switches.',
    whenToUse:
      'Use when standardizing switch management telemetry, NTP time sync, Syslog severity levels, and encrypted SNMPv3 polling.',
    howToSteps: [
      'Set your NTP server IP, timezone offset, and optional NTP MD5 authentication key.',
      'Choose Syslog collector IP and minimum severity level (0–7) with millisecond timestamps.',
      'Enter SNMPv3 group, auth/priv protocols (SHA/AES-128), and source interface.',
    ],
    workedExample: {
      scenario: 'Generate baseline telemetry config with NTP 10.10.0.5, Syslog Informational (6), and SNMPv3 authPriv.',
      inputs: [
        { label: 'NTP & Syslog', value: '10.10.0.5 · Trap Level 6 (informational)' },
        { label: 'SNMPv3 Security', value: 'authPriv · SHA + AES-128' },
      ],
      steps: [
        'Emit service timestamps log datetime msec and logging trap informational.',
        'Create snmp-server group NETOPS v3 priv with read/write view and snmp-server user credentials.',
      ],
      expectedOutputs: [
        { label: 'IOS Config Lines', value: '12+ validated telemetry CLI statements' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Severity level 5 (notifications) or 6 (informational) is needed to capture %LINEPROTO-5-UPDOWN traps.',
      'Never use SNMPv1/v2c clear-text community strings in production when SNMPv3 authPriv is supported.',
    ],
    relatedPracticeSlugs: ['ensa-practice-2', 'ccna-v2-0-domain-5', 'ccna-v1-1-domain-4'],
    topicClusterSlug: 'network-management',
  },
  'ipv6-acl-generator': {
    slug: 'ipv6-acl-generator',
    seoTitle: 'Cisco IOS IPv6 ACL Generator & NDP Safety Checker | NetWaypoint',
    metaDescription:
      'Build syntax-checked Cisco IOS IPv6 traffic-filter access lists with exact protocol, source/destination prefix, port, and ICMPv6 NDP safety guidance.',
    whenToUse:
      'Use when creating ipv6 access-list rules for IOS interfaces without accidentally breaking Neighbor Discovery Protocol (NDP).',
    howToSteps: [
      'Enter the ACL name, target interface, and traffic direction (in or out).',
      'Add ordered permit or deny rules specifying protocol (tcp, udp, icmp, ipv6), prefixes, and ports.',
      'Review automatic implicit-rule notices including Neighbor Solicitation/Advertisement visibility.',
    ],
    workedExample: {
      scenario: 'Permit HTTPS from 2001:db8:10::/64 to 2001:db8:50::10/128 while allowing NDP and denying other traffic.',
      inputs: [
        { label: 'ACL Name & Interface', value: 'EDGE_V6_IN · Gi0/0 in' },
        { label: 'Rule 1', value: 'permit tcp 2001:db8:10::/64 host 2001:db8:50::10 eq 443' },
      ],
      steps: [
        'Validate IPv6 prefixes and emit Cisco IOS ipv6 access-list syntax without wildcard masks.',
        'Include IOS implicit permits (nd-na / nd-ns) note alongside explicit deny ipv6 any any log.',
      ],
      expectedOutputs: [
        { label: 'CLI Output', value: 'ipv6 access-list EDGE_V6_IN + ipv6 traffic-filter Gi0/0 in' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Cisco IOS IPv6 ACLs automatically include implicit permit icmp any any nd-na and nd-ns before the final implicit deny ipv6 any any.',
      'Apply IPv6 ACLs with ipv6 traffic-filter <NAME> <in|out>, not ip access-group.',
    ],
    relatedPracticeSlugs: ['skills-dual-stack', 'topic-ipv6-addressing', 'ccna-v2-0-domain-3'],
    topicClusterSlug: 'ipv6-routing',
  },
};
