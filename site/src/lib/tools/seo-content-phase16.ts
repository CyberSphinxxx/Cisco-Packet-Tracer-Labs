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
};
