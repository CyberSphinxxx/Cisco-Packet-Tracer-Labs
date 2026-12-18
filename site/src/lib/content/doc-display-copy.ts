/**
 * Presentation-only concise display summaries for the /docs/ guide catalog.
 * Canonical Markdown under docs/ and full article pages remain unchanged.
 */
export interface DocDisplayMeta {
  summary: string;
  label?: string;
}

export const DOC_DISPLAY_META: Record<string, DocDisplayMeta> = {
  'installation': {
    summary: 'Official download sources, Cisco registration steps, and safe installer verification for Packet Tracer.',
    label: 'Setup',
  },
  'getting-started': {
    summary: 'Repository layout, prerequisites, and a practical workflow for running Packet Tracer labs effectively.',
    label: 'Setup',
  },
  'cisco-ios-cheatsheet': {
    summary: 'Quick reference of IOS command modes, navigation shortcuts, and core configuration syntax.',
    label: 'CLI reference',
  },
  'troubleshooting': {
    summary: 'Bottom-up OSI diagnostic checklist for resolving physical, Layer 2, and routing faults in Packet Tracer.',
    label: 'Diagnostics',
  },
  'binary-subnet-math': {
    summary: 'Subnet masks, CIDR prefix lengths, bitwise AND logic, and IPv4 subnet boundary calculations.',
    label: 'CCNA Domain 1.0',
  },
  'encapsulation-and-pdus': {
    summary: 'Data encapsulation, decapsulation, and Protocol Data Units (PDUs) across network stack layers.',
    label: 'CCST Domain 1.0',
  },
  'ethernet-frames': {
    summary: 'IEEE 802.3 Ethernet II frame fields, EtherType values, and Frame Check Sequence (FCS) error detection.',
    label: 'CCNA Domain 2.0',
  },
  'ipv4-address-anatomy': {
    summary: '32-bit IPv4 structure, RFC 1918 private vs. public ranges, and host default gateway forwarding logic.',
    label: 'CCNA Domain 1.0',
  },
  'mac-arp-forwarding': {
    summary: 'EUI-48 MAC addressing, ARP request/reply resolution, and switch MAC table forwarding behavior.',
    label: 'CCNA Domain 2.0',
  },
  'networking-today': {
    summary: 'Foundational network architectures, end and intermediary device roles, and common topologies.',
    label: 'CCST Domain 1.0',
  },
  'number-systems': {
    summary: 'Binary (Base-2), Decimal (Base-10), and Hexadecimal (Base-16) positional conversions for networking.',
    label: 'CCNA Domain 1.0',
  },
  'osi-tcpip-models': {
    summary: 'Side-by-side comparison of the 7-layer OSI reference model and the 4-layer TCP/IP protocol suite.',
    label: 'CCNA Domain 1.0',
  },
  'physical-layer-media': {
    summary: 'Copper cabling standards, single-mode and multimode optical fiber, wireless signaling, and encoding.',
    label: 'CCST Domain 3.0',
  },
  'ipv6-address-types': {
    summary: '128-bit IPv6 scopes, RFC 5952 compression rules, Neighbor Discovery (NDP), and SLAAC flags.',
    label: 'CCNA Domain 1.0',
  },
  'icmp-diagnostics': {
    summary: 'ICMPv4/ICMPv6 message types, extended ping isolation, and TTL-based traceroute diagnostics.',
    label: 'Diagnostics',
  },
  'tcp-handshake': {
    summary: 'TCP three-way handshake, sequence and acknowledgment tracking, sliding window flow control, and RST/FIN teardown.',
    label: 'Transport layer',
  },
  'udp-port-numbers': {
    summary: 'Stateless 8-byte UDP transport comparison with TCP and IANA well-known, registered, and ephemeral port ranges.',
    label: 'Transport layer',
  },
  'application-protocols': {
    summary: 'Client-server vs. P2P models, DNS hierarchy and records, HTTP/HTTPS, DHCP DORA, email, and file transfers.',
    label: 'Application layer',
  },
  'security-fundamentals': {
    summary: 'CIA triad, threat taxonomy, AAA authentication, switchport hardening, and least-privilege ACL design.',
    label: 'CCNA Domain 5.0',
  },
  'network-troubleshooting-method': {
    summary: 'Six-step diagnostic methodology, bottom-up/top-down/divide-and-conquer OSI workflows, and baseline habits.',
    label: 'Diagnostics',
  },
  'vlan-and-8021q-trunking': {
    summary: 'Broadcast domain segmentation, 4-byte 802.1Q tag anatomy, Native VLAN security, and inter-VLAN routing options.',
    label: 'CCNA Domain 2.0',
  },
  'spanning-tree-protocol-guide': {
    summary: 'Bridge ID root elections, path costs, Rapid PVST+ port roles, and access-edge PortFast/BPDU Guard hardening.',
    label: 'CCNA Domain 2.0',
  },
  'routing-fundamentals-and-lpm': {
    summary: 'Longest-Prefix Match (LPM), Administrative Distance tie-breaking, symmetric return paths, and static routes.',
    label: 'CCNA Domain 3.0',
  },
  'ospf-deep-dive': {
    summary: 'OSPFv2/v3 adjacency states, DR/BDR elections, reference bandwidth cost math, passive interfaces, and ABR areas.',
    label: 'CCNA Domain 3.0',
  },
  'nat-pat-and-cgnat-guide': {
    summary: 'Inside/Outside Local/Global NAT terms, static publishing, PAT overload, CGNAT, and IOS order of operations.',
    label: 'CCNA Domain 4.0',
  },
  'wireless-rf-and-80211-guide': {
    summary: '2.4/5/6 GHz channels, RSSI/SNR, CSMA/CA, split-MAC CAPWAP controllers, and WPA2 vs. WPA3 security.',
    label: 'Wireless & RF',
  },
  'vpn-gre-and-ipsec-architecture': {
    summary: 'GRE vs. IPsec tunnels, IKE Phase 1/2 security associations, AH vs. ESP, MTU/MSS, and recursive routing.',
    label: 'WAN & VPN',
  },
  'qos-and-network-performance': {
    summary: 'Bandwidth, latency, jitter, packet loss, DSCP/CoS trust boundaries, LLQ queuing, and shaping vs. policing.',
    label: 'QoS & Performance',
  },
  'network-automation-apis-and-ansible': {
    summary: 'Controller SDN underlay/overlay planes, JSON and YAML serialization, HTTP CRUD REST APIs, and Ansible.',
    label: 'Automation',
  },
  'ai-in-network-operations': {
    summary: 'Predictive vs. generative/agentic AI in NetOps, RAG telemetry grounding, secret sanitization, and HITL safety.',
    label: 'CCNA v2.0 Domain 5',
  },
  'cloud-networking-fundamentals': {
    summary: 'VPC/VNet CIDR planning, Internet vs. NAT Gateways, Security Groups vs. NACLs, and hybrid VPN/Direct Connect.',
    label: 'Cloud Networking',
  },
  'wireshark-packet-analysis-guide': {
    summary: 'BPF capture filters vs. Wireshark display filters, ARP/DNS/TCP/TLS trace inspection, SPAN, and ethics.',
    label: 'Packet Analysis',
  },
  'network-management-snmp-syslog-ntp': {
    summary: 'NTP stratum synchronization, RFC 5424 Syslog severity thresholds (0–7), and SNMPv2c vs. SNMPv3 authPriv.',
    label: 'Management',
  },
  'ccna-v1-1-vs-v2-0-transition-guide': {
    summary: 'Domain-by-domain comparison of CCNA 200-301 v1.1 (through Feb 2027) and v2.0 with mapped labs and drills.',
    label: 'Certification',
  },
  'coverage-matrix': {
    summary: 'Tracks competency coverage, review status, and Packet Tracer verification across the lab library.',
    label: 'Library index',
  },
  'lab-index': {
    summary: 'Complete catalog index of all Packet Tracer labs, foundation guides, and learning sequences.',
    label: 'Library index',
  },
  'migration-map': {
    summary: 'Maps legacy academic-year activity numbers to the current clean-room topical lab structure.',
    label: 'Provenance',
  },
  'provenance-and-licensing': {
    summary: 'Ownership, non-affiliation statement, CC BY-SA 4.0 / MIT licensing split, and verification policy.',
    label: 'Policy & license',
  },
  'ospf-vs-eigrp-vs-static-routing': {
    summary: 'Compare static/floating routes, OSPF, and EIGRP across AD, metrics, convergence, and IOS templates.',
    label: 'Comparison',
  },
  'tcp-vs-udp-comparison': {
    summary: 'Compare TCP connection setup and reliability against stateless UDP overhead, latency, and port behavior.',
    label: 'Comparison',
  },
  'layer2-switch-vs-layer3-switch-vs-router': {
    summary: 'Choose between 2960 L2 access switches, 3560 multilayer SVIs, and 2911 routers for NAT, ACLs, and VLANs.',
    label: 'Comparison',
  },
  'hsrp-vs-vrrp-vs-glbp': {
    summary: 'Side-by-side comparison of HSRP, VRRP, and GLBP preemption rules, timers, virtual MACs, and failover.',
    label: 'Comparison',
  },
  'slaac-vs-stateless-vs-stateful-dhcpv6': {
    summary: 'Compare IPv6 RA M/O flags, SLAAC prefix assignment, stateless DNS delivery, and stateful DHCPv6 pools.',
    label: 'Comparison',
  },
  'standard-acl-vs-extended-acl': {
    summary: 'Compare IPv4/IPv6 Standard vs. Extended ACL capabilities, interface placement, and NAT/VPN uses.',
    label: 'Comparison',
  },
  'access-port-vs-trunk-port-8021q': {
    summary: 'Compare 1-VLAN untagged access ports with 802.1Q multi-VLAN trunks, Native VLANs, and DTP traps.',
    label: 'Comparison',
  },
  'wpa2-personal-vs-wpa2-enterprise-8021x': {
    summary: 'Compare shared PSK Wi-Fi security against 802.1X RADIUS per-user authentication and guest isolation.',
    label: 'Comparison',
  },
};

export function getDocDisplaySummary(slug: string, fallback?: string | null): string {
  return DOC_DISPLAY_META[slug]?.summary ?? fallback ?? '';
}

export function getDocDisplayLabel(slug: string): string | undefined {
  return DOC_DISPLAY_META[slug]?.label;
}
