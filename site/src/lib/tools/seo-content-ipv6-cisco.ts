import type { ToolSeoContent } from './seo-content';

export const IPV6_CISCO_TOOL_SEO: Record<string, ToolSeoContent> = {
  'ipv6-cidr-calculator': {
    slug: 'ipv6-cidr-calculator',
    seoTitle: 'IPv6 CIDR Calculator — 128-Bit Prefix Range & Exact Counts | itnetworking',
    metaDescription:
      'Calculate IPv6 network boundaries, RFC 5952 compressed and expanded forms, and exact 128-bit BigInt address counts without IPv4 broadcast subtraction.',
    whenToUse:
      'Use this calculator to inspect the full 128-bit start and end boundaries of an IPv6 prefix, verify canonical compression, or count addresses across /48, /56, /64, and /127 prefixes.',
    howToSteps: [
      'Enter an IPv6 address and /prefix length (for example 2001:db8:0:10::1/64).',
      'Inspect the normalized network prefix, RFC 5952 compressed form, and full 32-hex expansion.',
      'Read the exact decimal address count computed with 128-bit BigInt math.',
    ],
    workedExample: {
      scenario: 'Inspect 2001:0db8:0000:0010::1/64.',
      inputs: [{ label: 'IPv6 CIDR', value: '2001:0db8:0000:0010::1/64' }],
      steps: [
        'Keep the leading 64 bits (first 4 hextets) and zero the interface identifier bits.',
        'Apply RFC 5952 compression: drop leading zeros (0db8 -> db8, 0010 -> 10); single :0: hextet is not compressed because :: is reserved for the trailing four zero hextets.',
        'Compute address count: 2^(128 - 64) = 2^64 = 18,446,744,073,709,551,616 (no broadcast address in IPv6).',
      ],
      expectedOutputs: [
        { label: 'Canonical network', value: '2001:db8:0:10::/64' },
        { label: 'Range end', value: '2001:db8:0:10:ffff:ffff:ffff:ffff' },
        { label: 'Exact addresses', value: '18446744073709551616' },
      ],
    },
    assumptionsAndEdgeCases: [
      'IPv6 has no broadcast address (ff02::1 all-nodes multicast replaces ARP/broadcast), so 2 is never subtracted from host counts.',
      'Zone IDs such as %eth0 are rejected because interface scope identifiers are host-local.',
    ],
    referenceTable: {
      caption: 'Common IPv6 prefix sizes',
      headers: ['Prefix', 'Typical role', 'Number of /64 LANs', 'Exact address count'],
      rows: [
        ['/48', 'Site allocation (RFC 6177)', '65,536', '2^80'],
        ['/56', 'Small site / residential', '256', '2^72'],
        ['/64', 'Standard LAN / SLAAC subnet', '1', '18,446,744,073,709,551,616'],
        ['/127', 'Point-to-point router link (RFC 6164)', '—', '2'],
        ['/128', 'Single loopback / host route', '—', '1'],
      ],
    },
    relatedPracticeSlugs: ['topic-ipv6-addressing', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'ipv6',
  },
  'ipv6-address-converter': {
    slug: 'ipv6-address-converter',
    seoTitle: 'IPv6 Address Converter — RFC 5952 Compress & Expand | itnetworking',
    metaDescription:
      'Expand IPv6 addresses to full 32-hex notation and compress them to canonical RFC 5952 form with leftmost zero-run tie-breaking.',
    whenToUse:
      'Use this converter when normalizing firewall rules, DNS AAAA records, or verifying that two differently written IPv6 strings represent the same 128-bit address.',
    howToSteps: [
      'Paste any valid compressed, uncompressed, mixed IPv4-mapped, or uppercase IPv6 address.',
      'View both the canonical RFC 5952 shortened output and the full 8×4 expanded hextet form.',
    ],
    workedExample: {
      scenario: 'Compress 2001:0db8:0000:0000:0001:0000:0000:0001 to RFC 5952 canonical form.',
      inputs: [{ label: 'Expanded IPv6', value: '2001:0db8:0000:0000:0001:0000:0000:0001' }],
      steps: [
        'Strip leading zeros in every hextet: 2001:db8:0:0:1:0:0:1.',
        'Identify zero runs of length >= 2: two runs of length 2 (hextets 3–4 and 6–7).',
        'RFC 5952 rule: on a tie, compress the leftmost run with :: -> 2001:db8::1:0:0:1.',
      ],
      expectedOutputs: [
        { label: 'Canonical RFC 5952', value: '2001:db8::1:0:0:1' },
        { label: 'Full expansion', value: '2001:0db8:0000:0000:0001:0000:0000:0001' },
      ],
    },
    assumptionsAndEdgeCases: [
      'A single zero hextet (such as 2001:db8:0:1::1) is never shortened to :: per RFC 5952 Section 4.2.2.',
      'Upper-case hex digits are normalized to lowercase.',
    ],
    relatedPracticeSlugs: ['topic-ipv6-addressing', 'itn-practice-2'],
    topicClusterSlug: 'ipv6',
  },
  'ipv6-subnet-calculator': {
    slug: 'ipv6-subnet-calculator',
    seoTitle: 'IPv6 Subnet Calculator — /48 to /64 Prefix Pagination | itnetworking',
    metaDescription:
      'Plan IPv6 subnetting across /0 to /128 boundaries with exact BigInt counts, nibble-boundary guidance, and instant index jump pagination.',
    whenToUse:
      'Use this calculator when subdividing an ISP /48 or /56 prefix into /64 LANs or /127 point-to-point links and inspecting specific subnet indices.',
    howToSteps: [
      'Enter the parent IPv6 CIDR (for example 2001:db8:abcd::/48) and target child prefix (such as /64).',
      'Check the exact BigInt count of child prefixes and nibble-boundary alignment.',
      'Page through prefixes or jump directly to any 1-based subnet index without freezing your browser.',
    ],
    workedExample: {
      scenario: 'Subdivide 2001:db8:abcd::/48 into /64 subnets.',
      inputs: [
        { label: 'Parent IPv6 CIDR', value: '2001:db8:abcd::/48' },
        { label: 'Target prefix', value: '/64' },
      ],
      steps: [
        'Borrowed bits = 64 - 48 = 16 bits (4 hexadecimal nibbles, the entire 4th hextet).',
        'Total /64 subnets = 2^16 = 65,536.',
        'Subnet #1 is 2001:db8:abcd::/64; Subnet #2 is 2001:db8:abcd:1::/64; last is 2001:db8:abcd:ffff::/64.',
      ],
      expectedOutputs: [
        { label: 'Child prefix count', value: '65536' },
        { label: 'First /64', value: '2001:db8:abcd::/64' },
        { label: 'Second /64', value: '2001:db8:abcd:1::/64' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Assigning on 4-bit nibble boundaries (/48, /52, /56, /60, /64) keeps hexadecimal subnet IDs clean and readable.',
      'SLAAC (RFC 4862) requires /64 LAN prefixes; /127 (RFC 6164) is intended only for router-to-router links.',
    ],
    relatedPracticeSlugs: ['topic-ipv6-addressing', 'skills-dual-stack'],
    topicClusterSlug: 'ipv6',
  },
  'ipv6-eui-64-generator': {
    slug: 'ipv6-eui-64-generator',
    seoTitle: 'IPv6 EUI-64 Generator — MAC to Modified EUI-64 Interface ID | itnetworking',
    metaDescription:
      'Convert a 48-bit unicast MAC address into a 64-bit IPv6 modified EUI-64 interface identifier with FF:FE insertion and U/L bit flip step-by-step.',
    whenToUse:
      'Use this generator to predict or verify Cisco IOS `ipv6 address <prefix>/64 eui-64` and link-local `fe80::` addresses derived from interface MAC addresses.',
    howToSteps: [
      'Enter a 48-bit unicast MAC address in colon, hyphen, plain, or Cisco dotted format.',
      'Optionally keep or change the /64 network prefix (defaults to fe80::/64 link-local).',
      'Inspect the split halves, FF:FE insertion, flipped 7th bit (0x02), and resulting 128-bit IPv6 address.',
    ],
    workedExample: {
      scenario: 'Derive the link-local EUI-64 address for MAC 00:1a:2b:3c:4d:5e.',
      inputs: [
        { label: 'MAC address', value: '00:1a:2b:3c:4d:5e' },
        { label: 'Prefix', value: 'fe80::/64' },
      ],
      steps: [
        'Split the 48-bit MAC into 001a:2b and 3c:4d5e and insert ff:fe -> 001a:2bff:fe3c:4d5e.',
        'Toggle bit 0x02 of the first byte (0x00 XOR 0x02 = 0x02) -> 021a:2bff:fe3c:4d5e.',
        'Combine with fe80::/64 and apply RFC 5952 compression.',
      ],
      expectedOutputs: [
        { label: 'Modified EUI-64 IID', value: '021a:2bff:fe3c:4d5e' },
        { label: 'Full compressed IPv6', value: 'fe80::21a:2bff:fe3c:4d5e' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Multicast/group MAC addresses (where bit 0x01 of the first octet is 1) are rejected as invalid interface sources.',
      'Modern client OSes typically use RFC 7217 opaque stable IIDs or RFC 8981 temporary privacy addresses rather than EUI-64 to prevent MAC tracking.',
    ],
    relatedPracticeSlugs: ['topic-ipv6-addressing', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'ipv6',
  },
  'cisco-acl-generator': {
    slug: 'cisco-acl-generator',
    seoTitle: 'Cisco ACL Generator — Standard & Extended IOS Access Lists | itnetworking',
    metaDescription:
      'Generate educational named standard or extended Cisco IOS IPv4 access lists with first-match ordering, implicit deny reminder, and interface binding.',
    whenToUse:
      'Use this generator to prototype named standard or extended Cisco IOS ACLs for Packet Tracer labs, verify source/destination wildcard masks, and generate verification commands.',
    howToSteps: [
      'Select Standard (source IP only, apply near destination) or Extended (protocol, source, destination, port, apply near source).',
      'Add permit or deny ACE rules in exact top-down evaluation order.',
      'Optionally specify an interface and direction (in/out) to generate the `ip access-group` command and `show access-lists` verification.',
    ],
    workedExample: {
      scenario: 'Block TCP port 80 from 192.168.10.0/24 to host 10.0.0.50, then permit all other IP traffic.',
      inputs: [
        { label: 'ACL Name / Type', value: 'BRANCH-OUT (Extended)' },
        { label: 'Rule 1', value: 'deny tcp 192.168.10.0 0.0.0.255 host 10.0.0.50 eq 80' },
        { label: 'Rule 2', value: 'permit ip any any' },
      ],
      steps: [
        'Place the specific deny rule before the broad permit rule because Cisco IOS stops at the first matching ACE.',
        'Include an explicit `permit ip any any` at the end if you do not want the hidden implicit `deny ip any any` to drop everything else.',
      ],
      expectedOutputs: [
        { label: 'IOS Template', value: 'ip access-list extended BRANCH-OUT ...' },
        { label: 'Verify command', value: 'show access-lists BRANCH-OUT' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Templates target classic Cisco IOS / Packet Tracer CLI syntax; verify IOS-XE or ASA syntax differences on real hardware.',
      'Applying an ACL with only `deny` entries blocks all traffic due to the implicit `deny any` at the end.',
    ],
    relatedPracticeSlugs: ['topic-acl-security', 'skills-acl-l2'],
    topicClusterSlug: 'access-control-lists',
  },
  'vlan-configuration-generator': {
    slug: 'vlan-configuration-generator',
    seoTitle: 'Cisco VLAN Configuration Generator — Access Ports & 802.1Q Trunks | itnetworking',
    metaDescription:
      'Generate validated Cisco IOS VLAN definitions, switchport access assignments, and 802.1Q trunk commands with native and allowed VLAN checks.',
    whenToUse:
      'Use this tool when building Layer 2 switch topologies in Packet Tracer to verify consistent VLAN IDs, access assignments, and trunk allowed-VLAN lists.',
    howToSteps: [
      'Define each VLAN ID (1–4094) and an optional single-token VLAN name.',
      'Assign access interfaces to data/voice VLANs and configure trunk ports with allowed and native VLANs.',
      'Toggle Catalyst 2960 fixed-802.1Q vs multilayer `trunk encapsulation dot1q` mode as needed.',
    ],
    workedExample: {
      scenario: 'Create VLAN 10 (DATA) and VLAN 20 (VOICE), assign Fa0/1 to VLAN 10, and trunk both on Gi0/1.',
      inputs: [
        { label: 'VLANs', value: '10 DATA, 20 VOICE' },
        { label: 'Access / Trunk', value: 'Fa0/1 -> VLAN 10; Gi0/1 trunk allowed 10,20' },
      ],
      steps: [
        'Define VLANs in global config so switchports do not reference inactive VLANs.',
        'Configure Fa0/1 as `switchport mode access` and Gi0/1 as `switchport mode trunk` with `switchport nonegotiate` optional.',
      ],
      expectedOutputs: [
        { label: 'Access commands', value: 'switchport mode access / switchport access vlan 10' },
        { label: 'Verify command', value: 'show vlan brief & show interfaces trunk' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Reserved default VLANs (1, 1002–1005) have special Catalyst restrictions and should not be deleted or renamed.',
      'On an existing trunk, `switchport trunk allowed vlan 10,20` replaces the list unless `add` is used.',
    ],
    relatedPracticeSlugs: ['topic-vlan-trunk', 'skills-vlan-trunk'],
    topicClusterSlug: 'vlan',
  },
  'dhcp-configuration-generator': {
    slug: 'dhcp-configuration-generator',
    seoTitle: 'Cisco DHCP Configuration Generator — IOS Pool & Helper Relay | itnetworking',
    metaDescription:
      'Build Cisco IOS DHCPv4 pools with excluded-address ranges, default gateway, DNS server, and ip helper-address relay commands.',
    whenToUse:
      'Use this generator when configuring a Cisco router as a local DHCPv4 server or adding `ip helper-address` on a remote gateway interface.',
    howToSteps: [
      'Enter the pool name, subnet CIDR, default gateway, and optional DNS server and lease duration.',
      'Specify excluded address ranges (the default gateway is excluded automatically by default).',
      'Optionally add a router interface and central DHCP server IP for `ip helper-address` relay.',
    ],
    workedExample: {
      scenario: 'Serve 192.168.10.0/24 from a Cisco router with gateway 192.168.10.1 and .1–.10 reserved.',
      inputs: [
        { label: 'Pool / Subnet', value: 'LAN10 / 192.168.10.0/24' },
        { label: 'Gateway / Excluded', value: '192.168.10.1 / 192.168.10.1–192.168.10.10' },
      ],
      steps: [
        'Emit `ip dhcp excluded-address 192.168.10.1 192.168.10.10` in global configuration mode before clients request leases.',
        'Define `ip dhcp pool LAN10` with `network 192.168.10.0 255.255.255.0` and `default-router 192.168.10.1`.',
      ],
      expectedOutputs: [
        { label: 'Usable lease count', value: '244 addresses (.11 – .254)' },
        { label: 'Verify commands', value: 'show ip dhcp binding / show ip dhcp pool' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Exclusions that cover every usable host in the subnet trigger a pool-exhaustion error.',
      'When clients and the DHCP server sit on different VLANs/subnets, `ip helper-address` goes on the client-facing SVI or subinterface.',
    ],
    relatedPracticeSlugs: ['topic-dhcp-dns', 'skills-dhcp-nat'],
    topicClusterSlug: 'dhcp',
  },
  'static-route-generator': {
    slug: 'static-route-generator',
    seoTitle: 'Cisco Static Route Generator — IPv4, IPv6 & Floating Routes | itnetworking',
    metaDescription:
      'Generate IPv4 and IPv6 Cisco IOS static and floating backup routes with administrative distance and IPv6 link-local interface validation.',
    whenToUse:
      'Use this generator to build primary static routes, default gateways (`0.0.0.0/0` or `::/0`), or floating backup routes with higher administrative distance.',
    howToSteps: [
      'Select IPv4 or IPv6 and enter the destination network prefix (such as 10.20.0.0/16 or ::/0).',
      'Provide a next-hop IP, an exit interface, or both (both are mandatory when using an IPv6 fe80:: link-local next hop).',
      'Optionally set an administrative distance (1–255; for example AD 5 or 200 for a backup route).',
    ],
    workedExample: {
      scenario: 'Create a primary static route to 10.20.0.0/16 via 172.16.1.2 and a floating backup via 172.16.2.2 with AD 5.',
      inputs: [
        { label: 'Destination', value: '10.20.0.0/16' },
        { label: 'Primary / Backup', value: '172.16.1.2 (default AD 1) / 172.16.2.2 (AD 5)' },
      ],
      steps: [
        'Primary: `ip route 10.20.0.0 255.255.0.0 172.16.1.2`.',
        'Backup: `ip route 10.20.0.0 255.255.0.0 172.16.2.2 5` (stays out of the RIB while AD 1 is reachable).',
      ],
      expectedOutputs: [
        { label: 'Primary command', value: 'ip route 10.20.0.0 255.255.0.0 172.16.1.2' },
        { label: 'Backup command', value: 'ip route 10.20.0.0 255.255.0.0 172.16.2.2 5' },
      ],
    },
    assumptionsAndEdgeCases: [
      'IPv6 routing on Cisco IOS requires `ipv6 unicast-routing` in global configuration mode.',
      'Pointing a static route solely to a multi-access Ethernet exit interface without a next-hop causes excessive proxy-ARP on IPv4.',
    ],
    relatedPracticeSlugs: ['topic-static-routing', 'skills-static-routing'],
    topicClusterSlug: 'routing',
  },
  'ospf-cost-calculator': {
    slug: 'ospf-cost-calculator',
    seoTitle: 'OSPF Cost Calculator — Reference Bandwidth & Multi-Hop Metric | itnetworking',
    metaDescription:
      'Compute Cisco OSPFv2 interface costs from auto-cost reference-bandwidth and link speeds, and sum multi-hop path costs.',
    whenToUse:
      'Use this calculator to check why GigabitEthernet and FastEthernet links tie at cost 1 under default 100 Mbps reference bandwidth and pick a consistent `auto-cost reference-bandwidth`.',
    howToSteps: [
      'Set the OSPFv2 reference bandwidth in Mbps (default 100 Mbps; e.g. 1000 or 10000 Mbps for modern networks).',
      'List one or more outbound hop interfaces and their link speeds in Mbps.',
      'Inspect each hop cost and the cumulative OSPF path cost.',
    ],
    workedExample: {
      scenario: 'Compare a 1000 Mbps (Gi0/0) hop and a 100 Mbps (Fa0/1) hop with reference bandwidth = 1000 Mbps.',
      inputs: [
        { label: 'Reference bandwidth', value: '1000 Mbps (auto-cost reference-bandwidth 1000)' },
        { label: 'Hops', value: 'Gi0/0 (1000 Mbps) + Fa0/1 (100 Mbps)' },
      ],
      steps: [
        'Cost = max(1, floor(reference_Mbps / interface_Mbps)).',
        'Gi0/0: floor(1000 / 1000) = 1.',
        'Fa0/1: floor(1000 / 100) = 10.',
        'Total 2-hop path cost = 1 + 10 = 11.',
      ],
      expectedOutputs: [
        { label: 'Gi0/0 cost / Fa0/1 cost', value: '1 / 10' },
        { label: 'Total path cost', value: '11' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Cisco IOS `auto-cost reference-bandwidth` takes Mbps, whereas interface `bandwidth` takes kbps—keep units consistent and configure the same reference bandwidth on every OSPF router.',
      'Any link faster than the reference bandwidth rounds down to the minimum valid cost of 1.',
    ],
    relatedPracticeSlugs: ['topic-ospf', 'skills-ospf'],
    topicClusterSlug: 'ospf',
  },
  'stp-root-bridge-calculator': {
    slug: 'stp-root-bridge-calculator',
    seoTitle: 'STP Root Bridge Calculator — Bridge ID & PVST+ Election | itnetworking',
    metaDescription:
      'Predict Cisco PVST+ Spanning Tree root bridge elections using VLAN extended system ID (priority + VLAN) and lowest bridge MAC tie-breaking.',
    whenToUse:
      'Use this calculator to verify which Catalyst switch wins a per-VLAN STP election before applying `spanning-tree vlan <id> priority` or `root primary`.',
    howToSteps: [
      'Enter the VLAN ID (1–4094) for the PVST+ instance.',
      'Add two or more switches with their base priority (multiples of 4096, default 32768) and base MAC address.',
      'Compare the effective Bridge IDs (priority + VLAN ID, then MAC address) to identify the root bridge.',
    ],
    workedExample: {
      scenario: 'Elect the root bridge for VLAN 10 between SW1 (priority 24576, MAC 0011.2233.4455) and SW2 (default 32768, MAC 0000.1111.2222).',
      inputs: [
        { label: 'VLAN ID', value: '10' },
        { label: 'SW1', value: 'Base 24576, MAC 0011.2233.4455' },
        { label: 'SW2', value: 'Base 32768, MAC 0000.1111.2222' },
      ],
      steps: [
        'SW1 effective priority = 24576 + 10 = 24586.',
        'SW2 effective priority = 32768 + 10 = 32778.',
        'SW1 wins on lower priority (24586 < 32778) regardless of SW2 having a lower MAC address.',
      ],
      expectedOutputs: [
        { label: 'Elected Root Bridge', value: 'SW1 (Effective BID priority 24586)' },
        { label: 'Runner-up', value: 'SW2 (Effective BID priority 32778)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Base priority must be a multiple of 4096 between 0 and 61440 because the lower 12 bits carry the Extended System ID (VLAN ID).',
      'If base priorities tie, the numerically lowest switch MAC address wins.',
    ],
    relatedPracticeSlugs: ['topic-stp-etherchannel', 'troubleshoot-stp-lacp'],
    topicClusterSlug: 'switching',
  },
  'router-on-a-stick-generator': {
    slug: 'router-on-a-stick-generator',
    seoTitle: 'Router-on-a-Stick Generator — Cisco 802.1Q Subinterface Config | itnetworking',
    metaDescription:
      'Generate Cisco IOS 802.1Q router subinterface commands and matching switch trunk configuration with native VLAN and subnet overlap checks.',
    whenToUse:
      'Use this generator when configuring inter-VLAN routing across a single trunk link between a Layer 2 switch and a Cisco router.',
    howToSteps: [
      'Specify the parent router interface (such as GigabitEthernet0/0) and connected switch trunk port.',
      'Add one row per VLAN with its VLAN ID, gateway IP/prefix, and optional native VLAN flag.',
      'Copy the generated subinterface blocks, parent `no shutdown`, and matching switch trunk commands.',
    ],
    workedExample: {
      scenario: 'Route VLAN 10 (192.168.10.1/24) and VLAN 20 (192.168.20.1/24) on router port Gi0/0.',
      inputs: [
        { label: 'Parent interface', value: 'GigabitEthernet0/0' },
        { label: 'Subinterfaces', value: 'VLAN 10: 192.168.10.1/24; VLAN 20: 192.168.20.1/24' },
      ],
      steps: [
        'Create `interface GigabitEthernet0/0.10` with `encapsulation dot1Q 10` and `ip address 192.168.10.1 255.255.255.0`.',
        'Create `interface GigabitEthernet0/0.20` with `encapsulation dot1Q 20` and `ip address 192.168.20.1 255.255.255.0`.',
        'Bring up the physical parent interface (`no shutdown`) with no IP address assigned directly to it.',
      ],
      expectedOutputs: [
        { label: 'Subinterfaces', value: 'Gi0/0.10 & Gi0/0.20 (dot1Q 10, dot1Q 20)' },
        { label: 'Verify commands', value: 'show ip interface brief & show ip route' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Forgetting `no shutdown` on the parent physical interface keeps all subinterfaces down/down.',
      'If a native VLAN is marked on a subinterface, it must match the native VLAN configured on the switch trunk.',
    ],
    relatedPracticeSlugs: ['skills-inter-vlan', 'topic-vlan-trunk'],
    topicClusterSlug: 'vlan',
  },
};
