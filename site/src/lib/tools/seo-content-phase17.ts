import type { ToolSeoContent } from './seo-content';

export const PHASE17_TOOL_SEO: Record<string, ToolSeoContent> = {
  'stp-topology-simulator': {
    slug: 'stp-topology-simulator',
    seoTitle: 'STP Topology Simulator — Root Bridge, Path Cost & Blocked Ports | NetWaypoint',
    metaDescription:
      'Simulate IEEE 802.1D and 802.1w RSTP topologies in your browser: tweak switch priorities, MAC tie-breakers, and link speeds to predict Root, Designated, and Blocked ports.',
    whenToUse:
      'Use this multi-switch Spanning Tree simulator before writing switchport or priority configs in Packet Tracer to verify which switch wins Root Bridge and which redundant trunk enters Alternate/BLK state.',
    howToSteps: [
      'Set the VLAN ID (1–4094) for Extended System ID priority math and choose Short (802.1D) or Long (802.1t) path costs.',
      'Adjust each switch bridge priority (multiples of 4096) or MAC address and match inter-switch link speeds (10G / 1G / 100M).',
      'Inspect the computed Root Bridge ID, per-switch Root Ports, Designated Ports, and blocked loop-prevention ports.',
    ],
    workedExample: {
      scenario: 'Determine Root Bridge and blocked trunk in a three-switch triangle (SW1 pri 24576, SW2/SW3 pri 32768) for VLAN 10.',
      inputs: [
        { label: 'VLAN', value: '10 (Extended System ID +10)' },
        { label: 'SW1 Priority', value: '24576 (BID 24586.0001.4210.1a01)' },
        { label: 'Links', value: 'SW1-SW2 1G (cost 4), SW1-SW3 1G (cost 4), SW2-SW3 100M (cost 19)' },
      ],
      steps: [
        'Compare Bridge IDs: SW1 holds effective priority 24586 vs 32778 on SW2 and SW3, winning Root Bridge immediately.',
        'SW2 and SW3 select their direct 1 Gbps trunks toward SW1 as Root Ports (cost 4).',
        'On the SW2-SW3 100 Mbps cross-link, both switches tie at Root Path Cost 4; lower MAC on SW3 wins Designated while SW2 Fa0/24 transitions to Alternate BLK.',
      ],
      expectedOutputs: [
        { label: 'Root Bridge', value: 'SW1-Core (24586.0001.4210.1a01)' },
        { label: 'Blocked Port', value: 'SW2 Fa0/24 (Alternate / BLK)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'PVST+ adds the VLAN ID (Extended System ID) to every 4096 priority step.',
      'Blocked Alternate ports continue receiving BPDUs so failover triggers smoothly if an active trunk drops.',
    ],
    faqs: [
      {
        q: 'Why does Ethernet port speed change which link STP blocks?',
        a: 'Root Path Cost sums each link cost toward the Root Bridge: a 1 Gbps trunk adds cost 4 while a 100 Mbps FastEthernet link adds cost 19 under 802.1D short costs.',
      },
    ],
    relatedPracticeSlugs: ['topic-stp-etherchannel', 'troubleshoot-stp-lacp'],
    topicClusterSlug: 'switching',
  },
  'ios-config-fault-linter': {
    slug: 'ios-config-fault-linter',
    seoTitle: 'Cisco IOS Config Fault Linter — Spot Shutdown, NAT & ACL Bugs | NetWaypoint',
    metaDescription:
      'Analyze Cisco IOS running-config snippets completely offline in your browser to catch shutdown interfaces, missing ipv6 unicast-routing, NAT role gaps, and wildcard mask bugs.',
    whenToUse:
      'Paste a broken router or switch running-config from Cisco Packet Tracer or your notes to pinpoint the highest-probability Layer 2, routing, DHCP, NAT, SSH, or ACL configuration mistakes immediately.',
    howToSteps: [
      'Copy `show running-config` from your Packet Tracer device CLI (excluding private secrets in shared environments) and paste it cleanly.',
      'Inspect highlighted errors, warnings, and best-practice notices sorted by impact alongside exact IOS remediation commands.',
      'Copy the generated fix CLI block, test it inside your lab topology, and verify with `show` commands.',
    ],
    workedExample: {
      scenario: 'Load the faulty Edge-R1 sample. Identify the five errors before investigating the four warnings.',
      inputs: [
        { label: 'Gi0/0', value: 'IPv4 and IPv6 configured, interface shut down, missing NAT inside role' },
        { label: 'ACL 1', value: 'access-list 1 permit 192.168.10.0 255.255.255.0' },
        { label: 'OSPF', value: 'network 203.0.113.0 255.255.255.252 area 0' },
      ],
      steps: [
        'Under `GigabitEthernet0/0`, use `no shutdown` and `ip nat inside`. The WAN interface already has `ip nat outside`. Enable `ipv6 unicast-routing` globally.',
        'Replace the subnet masks with wildcards. ACL 1 needs `0.0.0.255` for 192.168.10.0/24. The OSPF network statement needs `0.0.0.3` for 203.0.113.0/30.',
        'Review the warnings separately. With `passive-interface default`, enable Hellos only on an interface where a neighbor is intended. Check `show ip ospf neighbor` in the lab.',
      ],
      expectedOutputs: [
        { label: 'Faulty sample', value: '5 errors, 4 warnings, 0 notices' },
        { label: 'Five errors', value: 'Two incorrect wildcards, one disabled interface, missing IPv6 routing and a missing NAT inside role' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Static rule inspection complements—not replaces—live forwarding checks such as `show ip route` and `show access-lists`.',
      'Analysis executes 100% in your browser memory with zero backend upload.',
    ],
    faqs: [
      {
        q: 'Why does the linter flag subnet masks inside `network` or ACL rules?',
        a: 'Cisco IOS ACLs and OSPF network statements interpret mask bits inversely (`0` = match bit, `1` = ignore bit), so entering `255.255.255.0` matches opposite bits than intended.',
      },
    ],
    relatedPracticeSlugs: ['troubleshoot-gateway', 'troubleshoot-ospf', 'troubleshoot-dns-nat'],
    topicClusterSlug: 'troubleshooting-tickets',
  },
  'visual-subnet-tree-splitter': {
    slug: 'visual-subnet-tree-splitter',
    seoTitle: 'Visual IPv4 Subnet Tree Splitter — Binary CIDR Split & Join Planner | NetWaypoint',
    metaDescription:
      'Interactively split IPv4 CIDR networks in half (/(p+1)) and join adjacent siblings back cleanly while labeling campus VLANs and exporting Markdown addressing tables.',
    whenToUse:
      'Use this interactive binary split/join planner when carving an IPv4 enterprise allocation (`/24`, `/22`, `/16`) across branch LANs and `/30` or `/31` links without overlapping ranges.',
    howToSteps: [
      'Enter your starting parent IPv4 CIDR block (such as `192.168.10.0/24` or `10.20.0.0/22`) and click Initialize block.',
      'Click Split on any leaf subnet to divide it into two equal half-sized child prefixes, or click Join to coalesce sibling blocks.',
      'Assign human-readable labels to each subnet row and copy the generated Markdown table directly into lab documentation.',
    ],
    workedExample: {
      scenario: 'Carve `192.168.10.0/24` into one `/25` staff LAN (`126` hosts) and two `/26` subnets (`62` hosts each).',
      inputs: [
        { label: 'Parent CIDR', value: '192.168.10.0/24' },
        { label: 'Splits', value: 'Split the /24 into two /25s, then split the second /25 into two /26s' },
      ],
      steps: [
        'First split yields `192.168.10.0/25` (`.1–.126`) and `192.168.10.128/25`.',
        'Splitting the upper `/25` produces `192.168.10.128/26` (`.129–.190`) and `192.168.10.192/26` (`.193–.254`).',
      ],
      expectedOutputs: [
        { label: 'Leaf 1', value: '192.168.10.0/25 (126 usable)' },
        { label: 'Leaf 2 & 3', value: '192.168.10.128/26 & 192.168.10.192/26 (62 usable each)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Binary prefix splitting guarantees mathematically disjoint networks at every depth.',
      '/31 leaf allocations report 2 usable RFC 3021 P2P hosts with no directed broadcast.',
    ],
    faqs: [
      {
        q: 'Why does splitting a `/25` create two `/26` blocks instead of arbitrary host sizes?',
        a: 'Each binary bit borrowed doubles the subnet count and halves total addresses (`2^(32 - prefix)`), keeping CIDR boundaries cleanly aligned.',
      },
    ],
    relatedPracticeSlugs: ['topic-flsm-vlsm', 'topic-ipv4-addressing'],
    topicClusterSlug: 'subnetting',
  },
};
