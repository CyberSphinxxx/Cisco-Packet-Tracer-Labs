import type { ToolSeoContent } from './seo-content';

export const UTIL_PRACTICE_TOOL_SEO: Record<string, ToolSeoContent> = {
  'password-generator': {
    slug: 'password-generator',
    seoTitle: 'Local Password Generator — Unbiased Web Crypto CSPRNG | NetWaypoint',
    metaDescription:
      'Generate strong random passwords locally in your browser using crypto.getRandomValues() with rejection sampling and zero storage, logging, or network calls.',
    whenToUse:
      'Use this generator when creating lab enable secrets, local SSH user passwords, or WPA2 passphrases without sending characters over the network.',
    howToSteps: [
      'Choose a length from 8 to 128 characters and select the character groups.',
      'Optionally exclude visually ambiguous characters (0, O, l, 1, I) and require at least one character from each selected class.',
      'Click Generate and copy directly from page memory—nothing is saved to disk or URLs.',
    ],
    workedExample: {
      scenario: 'Estimate entropy for a 16-character password drawn from 62 alphanumeric characters.',
      inputs: [
        { label: 'Length', value: '16 characters, with ambiguous characters allowed and no required groups' },
        { label: 'Alphabet', value: 'Upper (26) + Lower (26) + Digits (10) = 62 symbols' },
      ],
      steps: [
        'Each character contributes log2(62) ≈ 5.954 bits of entropy when sampled uniformly without modulo bias.',
        'Total theoretical entropy = 16 × 5.954 ≈ 95.3 bits.',
      ],
      expectedOutputs: [
        { label: 'Pool size', value: '62 characters' },
        { label: 'Approximate entropy', value: '~95.3 bits (rejection-sampled CSPRNG)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Values are generated exclusively in client memory via `crypto.getRandomValues()` and are never persisted in localStorage, IndexedDB, or URLs.',
      'Never reuse simple lab passwords like `cisco` or `class` outside isolated Packet Tracer topologies.',
    ],
    relatedPracticeSlugs: ['skills-device-ssh', 'topic-acl-security'],
    topicClusterSlug: 'network-security',
  },
  'mac-address-converter': {
    slug: 'mac-address-converter',
    seoTitle: 'MAC Address Converter — Cisco Dotted, Colon & Hyphen Formats | NetWaypoint',
    metaDescription:
      'Convert 48-bit MAC addresses between IEEE colon, hyphen, plain hex, and Cisco xxxx.xxxx.xxxx notation while inspecting I/G and U/L OUI bits.',
    whenToUse:
      'Use this converter when translating OS `ipconfig`/`ip link` colon or hyphen MAC output into Cisco IOS `show mac address-table` dotted hex format.',
    howToSteps: [
      'Paste any 12-hex-digit MAC address (colon, hyphen, plain, or Cisco dotted format).',
      'Copy the formatted IEEE or Cisco IOS string and check the OUI, I/G (unicast/multicast), and U/L (universal/local) bit flags.',
    ],
    workedExample: {
      scenario: 'Convert 00-1A-2B-3C-4D-5E to Cisco dotted format and inspect its first-octet flags.',
      inputs: [{ label: 'MAC input', value: '00-1A-2B-3C-4D-5E' }],
      steps: [
        'Normalize to 12 lowercase hex digits: 001a2b3c4d5e.',
        'Group into three 4-digit blocks for Cisco IOS: 001a.2b3c.4d5e.',
        'First byte 0x00 has I/G bit (0x01) = 0 (Unicast) and U/L bit (0x02) = 0 (Universally administered).',
      ],
      expectedOutputs: [
        { label: 'Cisco dotted', value: '001a.2b3c.4d5e' },
        { label: 'Colon / Hyphen', value: '00:1a:2b:3c:4d:5e / 00-1a-2b-3c-4d-5e' },
        { label: 'OUI & Flags', value: 'OUI 00:1a:2b · Unicast · Universally administered' },
      ],
    },
    assumptionsAndEdgeCases: [
      'A MAC with bit 0x01 set in the first byte is a multicast/broadcast group address, not a valid host source MAC.',
      'Randomized Wi-Fi privacy MACs typically set the U/L bit (0x02) to indicate locally administered status.',
    ],
    relatedPracticeSlugs: ['itn-practice-1', 'topic-vlan-trunk'],
    topicClusterSlug: 'network-fundamentals',
  },
  'number-base-converter': {
    slug: 'number-base-converter',
    seoTitle: 'Binary, Decimal & Hex Converter — Exact BigInt Radix Tool | NetWaypoint',
    metaDescription:
      'Convert nonnegative integers up to 256 bits across binary, decimal, and hexadecimal with exact BigInt arithmetic and 8/16/32-bit padding checks.',
    whenToUse:
      'Use this converter for quick octet, TCP flag, VLAN tag, EtherType, or IPv6 hextet radix conversions without JavaScript floating-point rounding.',
    howToSteps: [
      'Select the source radix (Binary, Decimal, or Hexadecimal) and optional binary bit padding (None, 8, 16, or 32 bits).',
      'Enter the nonnegative integer.',
      'Inspect the synchronized binary, decimal, and hex outputs plus any bit-width overflow notice.',
    ],
    workedExample: {
      scenario: 'Convert hexadecimal FF to decimal and 8-bit binary.',
      inputs: [
        { label: 'Source radix / Value', value: 'Hexadecimal (base 16): FF' },
        { label: 'Pad width', value: '8 bits' },
      ],
      steps: [
        'F = 15 in decimal -> 15×16¹ + 15×16⁰ = 240 + 15 = 255.',
        'Each hex digit expands to 4 bits: F -> 1111, so FF -> 11111111.',
      ],
      expectedOutputs: [
        { label: 'Decimal', value: '255' },
        { label: 'Binary (8-bit)', value: '11111111' },
        { label: 'Hexadecimal', value: 'FF' },
      ],
    },
    assumptionsAndEdgeCases: [
      'BigInt preserves exact precision up to 256-bit integers (far beyond JavaScript Number.MAX_SAFE_INTEGER).',
      'If a value exceeds the selected pad width (e.g. 300 in 8-bit mode), the tool warns explicitly instead of truncating.',
    ],
    relatedPracticeSlugs: ['topic-binary-hex', 'itn-practice-1'],
    topicClusterSlug: 'network-fundamentals',
  },
  'bandwidth-transfer-calculator': {
    slug: 'bandwidth-transfer-calculator',
    seoTitle: 'Bandwidth & File Transfer Time Calculator — SI & Binary Units | NetWaypoint',
    metaDescription:
      'Estimate theoretical wire-rate file transfer times across decimal (KB-TB) and binary (KiB-TiB) units with link efficiency adjustments.',
    whenToUse:
      'Use this calculator to convert between file sizes in bytes (MB vs MiB) and link speeds in bits per second (Mbps/Gbps) and estimate ideal transfer durations.',
    howToSteps: [
      'Enter the file size and explicitly pick decimal SI (1000^n) or binary IEC (1024^n) units.',
      'Enter the link bandwidth (Kbps, Mbps, or Gbps) and optional protocol efficiency percentage (1–100%).',
      'Review total bits, effective bps, and estimated transfer duration.',
    ],
    workedExample: {
      scenario: 'Estimate theoretical transfer time for a 1 GiB image over a 100 Mbps link at 100% efficiency.',
      inputs: [
        { label: 'File size', value: '1 GiB (1,073,741,824 bytes)' },
        { label: 'Bandwidth / Efficiency', value: '100 Mbps / 100%' },
      ],
      steps: [
        'Convert 1 GiB to bits: 1,073,741,824 × 8 = 8,589,934,592 bits.',
        'Divide by 100,000,000 bps (100 Mbps uses decimal 10^6): 8,589,934,592 / 100,000,000 = 85.899 seconds (~1m 25.9s).',
      ],
      expectedOutputs: [
        { label: 'Total bits', value: '8589934592 bits' },
        { label: 'Theoretical duration', value: '1m 25.9s (85.90 s)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Link speeds use base-10 SI bits per second (1 Mbps = 1,000,000 bps), while OS file sizes often use binary IEC units (1 MiB = 1,048,576 bytes).',
      'This is a wire-rate calculation; real TCP transfers experience header overhead, RTT latency, and congestion control.',
    ],
    relatedPracticeSlugs: ['itn-practice-1', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'network-fundamentals',
  },
  'tcp-udp-port-reference': {
    slug: 'tcp-udp-port-reference',
    seoTitle: 'TCP & UDP Port Reference — Searchable Common Network Ports | NetWaypoint',
    metaDescription:
      'Search well-known TCP and UDP port numbers (SSH, DNS, DHCP, HTTP, HTTPS, SNMP, Syslog) with transport protocol and dated IANA registry context.',
    whenToUse:
      'Use this reference when writing Cisco IOS extended ACLs, checking firewall rules, or reviewing standard application-layer transport protocols.',
    howToSteps: [
      'Filter by TCP, UDP, or Both, and search by port number (such as 443), service name (SSH), or keyword.',
      'Check whether the service uses TCP, UDP, or both before permitting traffic in an ACL.',
    ],
    workedExample: {
      scenario: 'Look up port 443 and compare DNS (53) vs HTTPS (443) transport requirements.',
      inputs: [{ label: 'Query', value: '443' }],
      steps: [
        'Port 443 maps to HTTPS (HTTP over TLS/SSL) on TCP (and QUIC/HTTP/3 on UDP).',
        'Extended ACLs must match the exact transport keyword (`tcp` vs `udp`) and port number or Cisco keyword (`eq 443` / `eq www`).',
      ],
      expectedOutputs: [
        { label: 'Port 443', value: 'HTTPS (TCP / UDP QUIC) — Secure web traffic' },
        { label: 'Registry date', value: '2026-12-09 curated IANA snapshot' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Port numbers reflect standard IANA assignments; administrators may run services on non-standard ports.',
      'Remember both request destination ports and ephemeral return traffic when writing stateless ACLs.',
    ],
    relatedPracticeSlugs: ['topic-acl-security', 'topic-dhcp-dns'],
    topicClusterSlug: 'ip-services',
  },
  'ipv4-subnetting-practice': {
    slug: 'ipv4-subnetting-practice',
    seoTitle: 'IPv4 Subnetting Practice — Unlimited Random Drills & Hints | NetWaypoint',
    metaDescription:
      'Practice finding IPv4 network ID, subnet mask, usable host range, and broadcast address with randomized drills, progressive hints, and step-by-step checks.',
    whenToUse:
      'Use this algorithmic drill for unlimited quick-fire subnetting repetition. When you want fixed scored topic quizzes with spaced mistake tracking, switch to our Practice Center.',
    howToSteps: [
      'Pick Easy, Medium, or Hard difficulty and click New problem.',
      'Calculate the network ID, subnet mask, first/last usable host, broadcast, and host count.',
      'Check individual fields, reveal progressive hints, or compare against the step-by-step worked solution.',
    ],
    workedExample: {
      scenario: 'Solve 10.20.45.70/27.',
      inputs: [{ label: 'Target IP / CIDR', value: '10.20.45.70/27' }],
      steps: [
        '/27 leaves 5 host bits -> block size = 2^5 = 32, mask = 255.255.255.224.',
        'Multiples of 32 in the 4th octet: 0, 32, 64, 96 -> 70 falls in the 64–95 block.',
        'Network = 10.20.45.64, Broadcast = 10.20.45.95, Usable = .65 to .94 (30 hosts).',
      ],
      expectedOutputs: [
        { label: 'Network / Mask', value: '10.20.45.64 / 255.255.255.224' },
        { label: 'Usable / Broadcast', value: '10.20.45.65 – 10.20.45.94 (30 hosts) / .95' },
      ],
    },
    assumptionsAndEdgeCases: [
      'This generator creates fresh randomized problems every click and is distinct from the fixed 15-item IPv4 Addressing quiz in Practice Center.',
    ],
    relatedPracticeSlugs: ['topic-ipv4-addressing', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'subnetting',
  },
  'vlsm-practice': {
    slug: 'vlsm-practice',
    seoTitle: 'VLSM Practice Exercises — Randomized Subnet Allocation Drill | NetWaypoint',
    metaDescription:
      'Practice variable-length subnet masking by designing valid, non-overlapping subnet plans for randomized host counts with instant overlap and bounds checking.',
    whenToUse:
      'Use this interactive drill to practice ordering requirements largest-first and assigning non-overlapping CIDR blocks before taking timed CCNA or skills assessments.',
    howToSteps: [
      'Review the guaranteed-feasible parent CIDR block and shuffled host requirements.',
      'Assign a valid CIDR subnet to each segment without overlapping or exceeding the parent block.',
      'Submit to verify capacity, alignment, parent bounds, and pairwise overlap checks.',
    ],
    workedExample: {
      scenario: 'Assign 60 hosts (LAN-A), 28 hosts (LAN-B), and 12 hosts (LAN-C) inside 192.168.50.0/24.',
      inputs: [
        { label: 'Parent CIDR', value: '192.168.50.0/24' },
        { label: 'Host targets', value: '60, 28, 12' },
      ],
      steps: [
        '60 hosts needs /26 (62 usable): 192.168.50.0/26.',
        '28 hosts needs /27 (30 usable): 192.168.50.64/27.',
        '12 hosts needs /28 (14 usable): 192.168.50.96/28.',
      ],
      expectedOutputs: [
        { label: 'LAN-A (60)', value: '192.168.50.0/26' },
        { label: 'LAN-B (28)', value: '192.168.50.64/27' },
        { label: 'LAN-C (12)', value: '192.168.50.96/28' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Any valid non-overlapping assignment that meets capacity and alignment passes unless canonical largest-first order is required.',
    ],
    relatedPracticeSlugs: ['topic-flsm-vlsm', 'skills-dual-stack'],
    topicClusterSlug: 'subnetting',
  },
  'binary-conversion-practice': {
    slug: 'binary-conversion-practice',
    seoTitle: 'Binary Conversion Practice — Octet & Hex Drills | NetWaypoint',
    metaDescription:
      'Drill decimal-to-binary, binary-to-decimal, and hexadecimal conversions at 8-, 16-, or 32-bit widths with instant positional weight feedback.',
    whenToUse:
      'Use this drill to build mental fluency converting IPv4 octets (0–255) and hex bytes before tackling subnet masks and IPv6 hextets.',
    howToSteps: [
      'Choose conversion direction (Decimal <-> Binary or Hex) and bit width (8-bit by default).',
      'Type your answer and click Check to see bit-by-bit positional weights.',
    ],
    workedExample: {
      scenario: 'Convert decimal octets 192 and 168 to 8-bit binary.',
      inputs: [{ label: 'Decimals', value: '192 and 168' }],
      steps: [
        '192 = 128 + 64 -> bits 128 and 64 are 1, remaining six bits are 0 -> 11000000.',
        '168 = 128 + 32 + 8 -> 10101000.',
      ],
      expectedOutputs: [
        { label: '192 in 8-bit binary', value: '11000000' },
        { label: '168 in 8-bit binary', value: '10101000' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Equivalent leading zeros are accepted where valid, and full 8-bit groupings are shown in the worked explanation.',
    ],
    relatedPracticeSlugs: ['topic-binary-hex', 'itn-practice-1'],
    topicClusterSlug: 'network-fundamentals',
  },
  'ip-addressing-planner': {
    slug: 'ip-addressing-planner',
    seoTitle: 'IP Addressing Planner — Multi-Subnet Table, VLAN & CSV Export | NetWaypoint',
    metaDescription:
      'Design and validate multi-subnet IPv4/IPv6 addressing tables with VLAN IDs, usable gateway checks, overlap detection, and spreadsheet-safe CSV/JSON export.',
    whenToUse:
      'Use this planner when documenting a full Packet Tracer campus or capstone network addressing table before configuring router gateways and switch SVIs.',
    howToSteps: [
      'Optionally set a parent CIDR boundary (for example 10.10.0.0/16) to enforce containment.',
      'Add rows with subnet label, VLAN ID, CIDR block, and default gateway IP.',
      'Validate for overlaps, duplicate VLANs, or unusable gateways, then export as CSV or JSON.',
    ],
    workedExample: {
      scenario: 'Validate VLAN 10 (10.10.10.0/24, gateway 10.10.10.1) and VLAN 20 (10.10.20.0/24, gateway 10.10.20.1) inside 10.10.0.0/16.',
      inputs: [
        { label: 'Parent boundary', value: '10.10.0.0/16' },
        { label: 'Row 1 / Row 2', value: 'VLAN 10: 10.10.10.0/24 (gw .1) / VLAN 20: 10.10.20.0/24 (gw .1)' },
      ],
      steps: [
        'Both prefixes lie inside 10.10.0.0/16 and do not overlap.',
        'Both gateways (.1) sit within the usable host range (.1–.254) of their respective /24 subnets.',
      ],
      expectedOutputs: [
        { label: 'Validation status', value: '0 errors, 0 overlaps, 2 valid rows' },
        { label: 'Capacity per row', value: '254 usable addresses, including each gateway. Together the rows leave 506 addresses for other hosts.' },
      ],
    },
    assumptionsAndEdgeCases: [
      'All planner data stays strictly in page memory until you export CSV or JSON—nothing is auto-saved or sent to a server.',
      'CSV cells sanitize leading formula prefixes (=, +, -, @) per OWASP CSV Injection guidelines.',
    ],
    relatedPracticeSlugs: ['skills-dual-stack', 'skills-inter-vlan'],
    topicClusterSlug: 'subnetting',
  },
};
