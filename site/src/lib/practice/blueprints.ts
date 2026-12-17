import type { CourseId, QuizBlueprintId, QuizKind, QuizTrack } from './types';

export interface BlueprintDomain {
  id: string;
  label: string;
  weight: number;
  mockCount: number;
}

export interface BlueprintSpec {
  id: QuizBlueprintId;
  label: string;
  shortLabel: string;
  availableThrough?: string;
  availableFrom?: string;
  officialTopicsUrl: string;
  officialPdfUrl: string;
  mockItems: number;
  mockMinutes: number;
  domains: BlueprintDomain[];
}

export const BLUEPRINTS: Record<QuizBlueprintId, BlueprintSpec> = {
  'ccna-v1.1': {
    id: 'ccna-v1.1',
    label: 'CCNA 200-301 v1.1',
    shortLabel: 'v1.1',
    availableThrough: '2027-02-02',
    officialTopicsUrl: 'https://learningnetwork.cisco.com/s/ccna-exam-topics',
    officialPdfUrl: 'https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301-CCNA-v1.1.pdf',
    mockItems: 80,
    mockMinutes: 120,
    domains: [
      { id: '1', label: 'Network fundamentals', weight: 20, mockCount: 16 },
      { id: '2', label: 'Network access', weight: 20, mockCount: 16 },
      { id: '3', label: 'IP connectivity', weight: 25, mockCount: 20 },
      { id: '4', label: 'IP services', weight: 10, mockCount: 8 },
      { id: '5', label: 'Security fundamentals', weight: 15, mockCount: 12 },
      { id: '6', label: 'Automation and programmability', weight: 10, mockCount: 8 },
    ],
  },
  'ccna-v2.0': {
    id: 'ccna-v2.0',
    label: 'CCNA 200-301 v2.0',
    shortLabel: 'v2.0',
    availableFrom: '2027-02-03',
    officialTopicsUrl: 'https://learningnetwork.cisco.com/s/ccna-v2-exam-topics',
    officialPdfUrl: 'https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf',
    mockItems: 80,
    mockMinutes: 120,
    domains: [
      { id: '1', label: 'Network infrastructure and connectivity', weight: 25, mockCount: 20 },
      { id: '2', label: 'Switching and network access', weight: 25, mockCount: 20 },
      { id: '3', label: 'IP routing', weight: 20, mockCount: 16 },
      { id: '4', label: 'Network services and security', weight: 20, mockCount: 16 },
      { id: '5', label: 'AI and network operations and management', weight: 10, mockCount: 8 },
    ],
  },
};

// Objective numbers in Cisco's published PDFs, including optional subtopics.
const objectiveParents = {
  'ccna-v1.1': [13, 9, 5, 9, 10, 7],
  'ccna-v2.0': [7, 5, 4, 7, 6],
};
const objectiveChildren: Record<QuizBlueprintId, Record<string, string>> = {
  'ccna-v1.1': {
    '1.1': 'abcdefgh', '1.2': 'abcdef', '1.3': 'ab', '1.9': 'abcd',
    '1.11': 'abcd', '1.13': 'abcd', '2.1': 'abc', '2.2': 'abc',
    '2.5': 'abcd', '3.1': 'abcdefg', '3.2': 'abc', '3.3': 'abcd',
    '3.4': 'abcd', '6.3': 'ab',
  },
  'ccna-v2.0': {
    '1.5': 'abcd', '2.1': 'abcd', '2.2': 'abcde', '2.5': 'abcd',
    '3.2': 'abcd', '3.3': 'abcd', '4.7': 'abcde',
  },
};

export function hasBlueprintObjective(blueprint: QuizBlueprintId, objective: string): boolean {
  const match = /^([1-9])\.([1-9][0-9]*)(?:\.([a-z]))?$/.exec(objective);
  if (!match) return false;
  const [, domain, section, child] = match;
  if (!(Number(section) <= objectiveParents[blueprint][Number(domain) - 1])) return false;
  return child === undefined || (objectiveChildren[blueprint][`${domain}.${section}`]?.includes(child) ?? false);
}

export function defaultBlueprintForDate(isoDate: string = new Date().toISOString().slice(0, 10)): QuizBlueprintId {
  return isoDate >= '2027-02-03' ? 'ccna-v2.0' : 'ccna-v1.1';
}

export function domainLabel(blueprint: QuizBlueprintId | null, domainId: string): string {
  if (!blueprint) return `Topic ${domainId}`;
  return BLUEPRINTS[blueprint].domains.find((d) => d.id === domainId)?.label ?? `Domain ${domainId}`;
}

export const TRACK_META: Record<QuizTrack, { label: string; shortLabel: string; description: string; route: string }> = {
  ccna: {
    label: 'CCNA 200-301',
    shortLabel: 'CCNA',
    description: 'Separately versioned v1.1 and v2.0 full mock exams and domain assessments.',
    route: '/practice/ccna/',
  },
  ccst: {
    label: 'CCST Networking (100-150)',
    shortLabel: 'CCST',
    description: 'Entry-level five-domain certification drills and 50-item mock exam aligned to Cisco CCST 100-150.',
    route: '/practice/ccst/',
  },
  'network-plus': {
    label: 'CompTIA Network+ (N10-009)',
    shortLabel: 'Network+',
    description: 'Vendor-neutral five-domain assessments and 60-item mock exam aligned to N10-009 objectives.',
    route: '/practice/network-plus/',
  },
  course: {
    label: 'Course tracks',
    shortLabel: 'Courses',
    description: 'Original sets inspired by ITN, SRWE, and ENSA networking course milestones.',
    route: '/practice/courses/',
  },
  topic: {
    label: 'Topic drills',
    shortLabel: 'Topics',
    description: 'Focused 15-item drills targeting subnetting, switching, routing, services, and security.',
    route: '/practice/topics/',
  },
  skills: {
    label: 'Skills assessments',
    shortLabel: 'Skills',
    description: 'Structured configuration and addressing scenarios paired with Packet Tracer labs.',
    route: '/practice/skills/',
  },
  troubleshooting: {
    label: 'Troubleshooting cases',
    shortLabel: 'Troubleshooting',
    description: 'Multi-step network fault diagnosis using topologies, routing tables, and CLI exhibits.',
    route: '/practice/troubleshooting/',
  },
};

export const KIND_LABELS: Record<QuizKind, string> = {
  mock: 'Mock exam',
  domain: 'Domain test',
  course: 'Course test',
  drill: 'Topic drill',
  skills: 'Skills assessment',
  case: 'Incident case',
};

export const COURSE_META: Record<CourseId, { id: CourseId; code: string; title: string; summary: string }> = {
  itn: {
    id: 'itn',
    code: 'ITN',
    title: 'Introduction to Networks',
    summary: 'Network models, Ethernet, physical media, basic IOS navigation, IPv4/IPv6 addressing, and transport basics.',
  },
  srwe: {
    id: 'srwe',
    code: 'SRWE',
    title: 'Switching, Routing, and Wireless Essentials',
    summary: 'VLANs, trunks, inter-VLAN routing, STP, EtherChannel, DHCP, SLAAC, FHRP, static routes, WLANs, and L2 security.',
  },
  ensa: {
    id: 'ensa',
    code: 'ENSA',
    title: 'Enterprise Networking, Security, and Automation',
    summary: 'Single-area OSPFv2, ACLs, NAT/PAT, WAN/VPN concepts, QoS, network management, troubleshooting, and automation.',
  },
};

export interface TargetSetSpec {
  slug: string;
  title: string;
  track: QuizTrack;
  kind: QuizKind;
  targetItems: number;
  estimatedMinutes: number;
  blueprint?: QuizBlueprintId;
  primaryDomain?: string;
  domainCounts?: Record<string, number>;
  course?: CourseId;
  scope?: string;
}

export const TARGET_SETS: TargetSetSpec[] = [
  { slug: 'ccna-v1-1-mock-1', title: 'CCNA 200-301 v1.1 mock exam 1', track: 'ccna', kind: 'mock', targetItems: 80, estimatedMinutes: 120, blueprint: 'ccna-v1.1', domainCounts: { '1': 16, '2': 16, '3': 20, '4': 8, '5': 12, '6': 8 } },
  { slug: 'ccna-v1-1-mock-2', title: 'CCNA 200-301 v1.1 mock exam 2', track: 'ccna', kind: 'mock', targetItems: 80, estimatedMinutes: 120, blueprint: 'ccna-v1.1', domainCounts: { '1': 16, '2': 16, '3': 20, '4': 8, '5': 12, '6': 8 } },
  { slug: 'ccna-v1-1-domain-1', title: 'CCNA 200-301 v1.1: Network fundamentals', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v1.1', primaryDomain: '1' },
  { slug: 'ccna-v1-1-domain-2', title: 'CCNA 200-301 v1.1: Network access', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v1.1', primaryDomain: '2' },
  { slug: 'ccna-v1-1-domain-3', title: 'CCNA 200-301 v1.1: IP connectivity', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v1.1', primaryDomain: '3' },
  { slug: 'ccna-v1-1-domain-4', title: 'CCNA 200-301 v1.1: IP services', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v1.1', primaryDomain: '4' },
  { slug: 'ccna-v1-1-domain-5', title: 'CCNA 200-301 v1.1: Security fundamentals', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v1.1', primaryDomain: '5' },
  { slug: 'ccna-v1-1-domain-6', title: 'CCNA 200-301 v1.1: Automation and programmability', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v1.1', primaryDomain: '6' },
  { slug: 'ccna-v2-0-mock-1', title: 'CCNA 200-301 v2.0 mock exam 1', track: 'ccna', kind: 'mock', targetItems: 80, estimatedMinutes: 120, blueprint: 'ccna-v2.0', domainCounts: { '1': 20, '2': 20, '3': 16, '4': 16, '5': 8 } },
  { slug: 'ccna-v2-0-mock-2', title: 'CCNA 200-301 v2.0 mock exam 2', track: 'ccna', kind: 'mock', targetItems: 80, estimatedMinutes: 120, blueprint: 'ccna-v2.0', domainCounts: { '1': 20, '2': 20, '3': 16, '4': 16, '5': 8 } },
  { slug: 'ccna-v2-0-mock-3', title: 'CCNA 200-301 v2.0 mock exam 3', track: 'ccna', kind: 'mock', targetItems: 80, estimatedMinutes: 120, blueprint: 'ccna-v2.0', domainCounts: { '1': 20, '2': 20, '3': 16, '4': 16, '5': 8 } },
  { slug: 'ccna-v2-0-mock-4', title: 'CCNA 200-301 v2.0 mock exam 4', track: 'ccna', kind: 'mock', targetItems: 80, estimatedMinutes: 120, blueprint: 'ccna-v2.0', domainCounts: { '1': 20, '2': 20, '3': 16, '4': 16, '5': 8 } },
  { slug: 'ccna-v2-0-domain-1', title: 'CCNA 200-301 v2.0: Network infrastructure and connectivity', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v2.0', primaryDomain: '1' },
  { slug: 'ccna-v2-0-domain-2', title: 'CCNA 200-301 v2.0: Switching and network access', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v2.0', primaryDomain: '2' },
  { slug: 'ccna-v2-0-domain-3', title: 'CCNA 200-301 v2.0: IP routing', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v2.0', primaryDomain: '3' },
  { slug: 'ccna-v2-0-domain-4', title: 'CCNA 200-301 v2.0: Network services and security', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v2.0', primaryDomain: '4' },
  { slug: 'ccna-v2-0-domain-5', title: 'CCNA 200-301 v2.0: AI and network operations and management', track: 'ccna', kind: 'domain', targetItems: 20, estimatedMinutes: 30, blueprint: 'ccna-v2.0', primaryDomain: '5' },
  { slug: 'itn-practice-1', title: 'Introduction to Networks: practice 1', track: 'course', kind: 'course', targetItems: 25, estimatedMinutes: 40, course: 'itn', scope: 'Network models, Ethernet, cabling, basic IOS, TCP/IP' },
  { slug: 'itn-practice-2', title: 'Introduction to Networks: practice 2', track: 'course', kind: 'course', targetItems: 25, estimatedMinutes: 40, course: 'itn', scope: 'IPv4/IPv6, subnetting, transport, applications, basic security' },
  { slug: 'srwe-practice-1', title: 'Switching, Routing and Wireless Essentials: practice 1', track: 'course', kind: 'course', targetItems: 25, estimatedMinutes: 40, course: 'srwe', scope: 'VLANs, trunks, inter-VLAN, STP, EtherChannel' },
  { slug: 'srwe-practice-2', title: 'Switching, Routing and Wireless Essentials: practice 2', track: 'course', kind: 'course', targetItems: 25, estimatedMinutes: 40, course: 'srwe', scope: 'DHCP, SLAAC, FHRP, static routes, WLAN, L2 security' },
  { slug: 'ensa-practice-1', title: 'Enterprise Networking, Security and Automation: practice 1', track: 'course', kind: 'course', targetItems: 25, estimatedMinutes: 40, course: 'ensa', scope: 'OSPF, ACLs, NAT, WAN, VPN' },
  { slug: 'ensa-practice-2', title: 'Enterprise Networking, Security and Automation: practice 2', track: 'course', kind: 'course', targetItems: 25, estimatedMinutes: 40, course: 'ensa', scope: 'QoS, management, design, troubleshooting, automation' },
  { slug: 'topic-ipv4-addressing', title: 'IPv4 addressing', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-ipv6-addressing', title: 'IPv6 addressing', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-flsm-vlsm', title: 'FLSM and VLSM', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-binary-hex', title: 'Binary and hexadecimal', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-vlan-trunk', title: 'VLAN and trunking', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-stp-etherchannel', title: 'STP and EtherChannel', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-static-routing', title: 'Static routing', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-ospf', title: 'OSPF routing', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-dhcp-dns', title: 'DHCP and DNS', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-nat-pat', title: 'NAT and PAT', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-acl-security', title: 'ACLs and Layer 2 security', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-automation-wireless', title: 'Automation and wireless fundamentals', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'skills-device-ssh', title: 'Device setup and SSH', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-dual-stack', title: 'IPv4/IPv6 addressing', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-vlan-trunk', title: 'VLAN and trunk configuration', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-inter-vlan', title: 'Inter-VLAN routing', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-static-routing', title: 'Static routing', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-ospf', title: 'OSPF configuration', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-dhcp-nat', title: 'DHCP and NAT', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'skills-acl-l2', title: 'ACL and Layer 2 security', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'troubleshoot-gateway', title: 'Incorrect subnet mask or gateway', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-vlan', title: 'VLAN access/trunk mismatch', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-stp-lacp', title: 'STP and EtherChannel mismatch', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-route', title: 'Missing or incorrect route', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-ospf', title: 'OSPF adjacency failure', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-dhcp', title: 'DHCP relay or exhaustion', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-dns-nat', title: 'DNS or NAT failure', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'troubleshoot-acl-port', title: 'ACL or port security fault', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'ccst-networking-domain-1', title: 'CCST Networking: Standards and concepts', track: 'ccst', kind: 'domain', targetItems: 20, estimatedMinutes: 25 },
  { slug: 'ccst-networking-domain-2', title: 'CCST Networking: Addressing and subnet formats', track: 'ccst', kind: 'domain', targetItems: 20, estimatedMinutes: 25 },
  { slug: 'ccst-networking-domain-3', title: 'CCST Networking: Endpoints and media types', track: 'ccst', kind: 'domain', targetItems: 20, estimatedMinutes: 25 },
  { slug: 'ccst-networking-domain-4', title: 'CCST Networking: Infrastructure', track: 'ccst', kind: 'domain', targetItems: 20, estimatedMinutes: 25 },
  { slug: 'ccst-networking-domain-5', title: 'CCST Networking: Diagnosing problems and security', track: 'ccst', kind: 'domain', targetItems: 20, estimatedMinutes: 25 },
  { slug: 'ccst-networking-mock-1', title: 'CCST Networking (100-150) mock exam 1', track: 'ccst', kind: 'mock', targetItems: 50, estimatedMinutes: 60 },
  { slug: 'topic-wireless-rf', title: 'Wireless RF, channels, and CAPWAP', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'topic-wan-vpn-qos', title: 'WAN, GRE/IPsec VPNs, and QoS', track: 'topic', kind: 'drill', targetItems: 15, estimatedMinutes: 20 },
  { slug: 'skills-ospf-fhrp', title: 'OSPF and HSRP redundancy', track: 'skills', kind: 'skills', targetItems: 5, estimatedMinutes: 30 },
  { slug: 'troubleshoot-fhrp-wan', title: 'HSRP failover and GRE/WAN fault', track: 'troubleshooting', kind: 'case', targetItems: 5, estimatedMinutes: 25 },
  { slug: 'network-plus-domain-1', title: 'Network+ N10-009: Networking concepts', track: 'network-plus', kind: 'domain', targetItems: 24, estimatedMinutes: 30 },
  { slug: 'network-plus-domain-2', title: 'Network+ N10-009: Network implementation', track: 'network-plus', kind: 'domain', targetItems: 24, estimatedMinutes: 30 },
  { slug: 'network-plus-domain-3', title: 'Network+ N10-009: Network operations', track: 'network-plus', kind: 'domain', targetItems: 24, estimatedMinutes: 30 },
  { slug: 'network-plus-domain-4', title: 'Network+ N10-009: Network security', track: 'network-plus', kind: 'domain', targetItems: 24, estimatedMinutes: 30 },
  { slug: 'network-plus-domain-5', title: 'Network+ N10-009: Network troubleshooting', track: 'network-plus', kind: 'domain', targetItems: 24, estimatedMinutes: 30 },
  { slug: 'network-plus-mock-1', title: 'CompTIA Network+ (N10-009) mock exam 1', track: 'network-plus', kind: 'mock', targetItems: 60, estimatedMinutes: 90 },
];

export const TARGET_SET_COUNT = 67;
export const TARGET_ITEM_COUNT = 1480;
