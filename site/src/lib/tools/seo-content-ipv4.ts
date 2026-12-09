import type { ToolSeoContent } from './seo-content';

export const IPV4_TOOL_SEO: Record<string, ToolSeoContent> = {
  'ipv4-subnet-calculator': {
    slug: 'ipv4-subnet-calculator',
    seoTitle: 'IPv4 Subnet Calculator — CIDR, Host Range & Wildcard Mask | itnetworking',
    metaDescription:
      'Calculate IPv4 network address, broadcast, usable host range, wildcard mask, and 32-bit binary boundaries with RFC 3021 /31 and /32 support.',
    whenToUse:
      'Use this calculator whenever you need to verify which subnet an IPv4 interface belongs to, confirm the first and last assignable host addresses, derive an OSPF/ACL wildcard mask, or check /31 point-to-point and /32 host-route boundaries.',
    howToSteps: [
      'Enter an IPv4 address with slash notation (such as 192.168.1.130/26) or enter the address and a separate dotted subnet mask.',
      'Adjust the /0 to /32 prefix slider to compare how borrowing host bits changes block size and usable hosts.',
      'Inspect the canonical network ID, broadcast address, usable range, wildcard mask, and aligned 32-bit binary breakdown.',
    ],
    workedExample: {
      scenario: 'Find the subnet boundaries for host 192.168.1.130/26.',
      inputs: [
        { label: 'Address / CIDR', value: '192.168.1.130/26' },
      ],
      steps: [
        'A /26 mask has 26 leading 1-bits: 255.255.255.192 (block size 2^(32-26) = 64 in the 4th octet).',
        'Bitwise AND 130 (10000010) with 192 (11000000) to get 128 (10000000), yielding network 192.168.1.128.',
        'Add block size minus 1 (63) to find broadcast 192.168.1.191; usable hosts sit from .129 to .190.',
      ],
      expectedOutputs: [
        { label: 'Network ID', value: '192.168.1.128/26' },
        { label: 'Subnet / Wildcard Mask', value: '255.255.255.192 / 0.0.0.63' },
        { label: 'Usable Host Range', value: '192.168.1.129 – 192.168.1.190 (62 hosts)' },
        { label: 'Broadcast Address', value: '192.168.1.191' },
      ],
    },
    assumptionsAndEdgeCases: [
      'LAN subnets (/0 to /30) reserve the all-zeros host ID as network and all-ones as directed broadcast, giving (2^(32-prefix) - 2) usable hosts.',
      'RFC 3021 /31 links allocate both addresses as point-to-point endpoints with no broadcast; /32 identifies a single host route.',
      'Non-zero host bits in the input (such as 192.168.1.130/26) are normalized to the canonical network boundary with an explicit notice.',
    ],
    referenceTable: {
      caption: 'Common IPv4 CIDR prefixes (/24 to /32)',
      headers: ['Prefix', 'Subnet mask', 'Wildcard', 'Total IPs', 'Usable hosts'],
      rows: [
        ['/24', '255.255.255.0', '0.0.0.255', '256', '254'],
        ['/25', '255.255.255.128', '0.0.0.127', '128', '126'],
        ['/26', '255.255.255.192', '0.0.0.63', '64', '62'],
        ['/27', '255.255.255.224', '0.0.0.31', '32', '30'],
        ['/28', '255.255.255.240', '0.0.0.15', '16', '14'],
        ['/29', '255.255.255.248', '0.0.0.7', '8', '6'],
        ['/30', '255.255.255.252', '0.0.0.3', '4', '2'],
        ['/31', '255.255.255.254', '0.0.0.1', '2', '2 (RFC 3021 P2P)'],
        ['/32', '255.255.255.255', '0.0.0.0', '1', '1 (Host route)'],
      ],
    },
    faqs: [
      {
        q: 'Why does a /31 subnet show 2 usable addresses instead of 0?',
        a: 'Per RFC 3021, router-to-router point-to-point links do not need a network or directed broadcast address, allowing both addresses on a /31 link to be assigned to interfaces.',
      },
      {
        q: 'What if I enter both 192.168.1.10/24 and 255.255.255.192?',
        a: 'The calculator flags conflicting prefixes rather than silently picking one, so you never copy a mismatched mask into a router config.',
      },
    ],
    relatedPracticeSlugs: ['topic-ipv4-addressing', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'subnetting',
  },
  'ipv4-address-converter': {
    slug: 'ipv4-address-converter',
    seoTitle: 'IPv4 Address Converter — Dotted Decimal, Binary, Integer & Hex | itnetworking',
    metaDescription:
      'Convert IPv4 addresses accurately between dotted decimal, 32-bit binary, unsigned 32-bit integer, and hexadecimal with per-octet positional weights.',
    whenToUse:
      'Use this converter when inspecting packet captures, ACL hex representations, firewall logs stored as 32-bit unsigned integers, or checking octet-level binary alignment.',
    howToSteps: [
      'Choose the exact input format (dotted decimal, 32-bit binary, unsigned integer, or hexadecimal).',
      'Enter the IPv4 value without leading-zero decimal octets (for example 192.168.1.130).',
      'Read all four synchronized representations plus the 256^n positional contribution of each octet.',
    ],
    workedExample: {
      scenario: 'Convert 192.168.1.130 into binary, unsigned 32-bit integer, and hexadecimal.',
      inputs: [
        { label: 'Input format', value: 'Dotted decimal' },
        { label: 'IPv4 address', value: '192.168.1.130' },
      ],
      steps: [
        'Convert each octet to 8-bit binary: 192 -> 11000000, 168 -> 10101000, 1 -> 00000001, 130 -> 10000010.',
        'Compute unsigned 32-bit integer: 192×256³ + 168×256² + 1×256¹ + 130×256⁰ = 3,232,235,906.',
        'Encode each octet as two hex digits: C0, A8, 01, 82.',
      ],
      expectedOutputs: [
        { label: 'Binary (dotted)', value: '11000000.10101000.00000001.10000010' },
        { label: 'Unsigned 32-bit integer', value: '3232235906' },
        { label: 'Hexadecimal', value: 'C0A80182 (C0.A8.01.82)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Leading zeros in dotted decimal (such as 010.0.0.1) are rejected to avoid octal ambiguity across OS parsers.',
      'Unsigned integer mode spans 0 to 4,294,967,295 (2^32 - 1); negative numbers and scientific notation are rejected.',
    ],
    faqs: [
      {
        q: 'Why does the converter ask me to select the input format first?',
        a: 'Values like 10101010 can be interpreted as a decimal integer or hex unless the radix is explicit. Selecting the format prevents silent misinterpretation.',
      },
    ],
    relatedPracticeSlugs: ['topic-binary-hex', 'topic-ipv4-addressing'],
    topicClusterSlug: 'subnetting',
  },
  'binary-to-dotted-decimal': {
    slug: 'binary-to-dotted-decimal',
    seoTitle: 'Binary to Dotted Decimal IPv4 Converter — Bit-Weight Breakdown | itnetworking',
    metaDescription:
      'Convert four 8-bit binary octets or a 32-bit IPv4 bitstring to dotted decimal with explicit 128-64-32-16-8-4-2-1 positional weights.',
    whenToUse:
      'Use this tool while learning IPv4 subnetting or checking manual bitwise AND calculations across four 8-bit binary octets.',
    howToSteps: [
      'Enter four 8-bit octets separated by dots or spaces, or paste a continuous 32-bit string of 0s and 1s.',
      'Review each bit cell against the 128, 64, 32, 16, 8, 4, 2, 1 power-of-two weights.',
      'Verify the summed decimal value for each octet and the resulting IPv4 dotted-decimal address.',
    ],
    workedExample: {
      scenario: 'Convert 10101100.00010000.00001010.00011001 to dotted decimal.',
      inputs: [{ label: 'Binary octets', value: '10101100.00010000.00001010.00011001' }],
      steps: [
        'Octet 1 (10101100): 128 + 32 + 8 + 4 = 172.',
        'Octet 2 (00010000): 16 = 16.',
        'Octet 3 (00001010): 8 + 2 = 10.',
        'Octet 4 (00011001): 16 + 8 + 1 = 25.',
      ],
      expectedOutputs: [{ label: 'Dotted decimal IPv4', value: '172.16.10.25' }],
    },
    assumptionsAndEdgeCases: [
      'Every octet must contain exactly 8 bits (or 32 contiguous bits total) with only 0 and 1 characters.',
      'Short octets are not silently zero-padded, ensuring bit-alignment errors are caught immediately.',
    ],
    relatedPracticeSlugs: ['topic-binary-hex', 'ccna-v1-1-domain-1'],
    topicClusterSlug: 'subnetting',
  },
  'flsm-calculator': {
    slug: 'flsm-calculator',
    seoTitle: 'FLSM Calculator — Equal Fixed-Length IPv4 Subnetting | itnetworking',
    metaDescription:
      'Divide a parent IPv4 CIDR block into equal fixed-length subnets by target subnet count or minimum usable hosts per subnet with lazy pagination.',
    whenToUse:
      'Use Fixed-Length Subnet Masking (FLSM) when every department, branch, or VLAN receives an identical block size for uniform routing and simplified operational templates.',
    howToSteps: [
      'Enter the parent IPv4 CIDR network (for example 192.168.10.0/24).',
      'Select whether to divide by required subnet count or minimum usable hosts per subnet.',
      'Inspect the borrowed bits, child prefix length, usable hosts per block, and paginated subnet table.',
    ],
    workedExample: {
      scenario: 'Split 192.168.10.0/24 into 4 equal subnets.',
      inputs: [
        { label: 'Parent CIDR', value: '192.168.10.0/24' },
        { label: 'Mode', value: '4 subnets' },
      ],
      steps: [
        'To create at least 4 subnets, borrow b = 2 bits because 2^2 = 4.',
        'New prefix length = /24 + 2 = /26 (mask 255.255.255.192, block size 64, 62 usable hosts each).',
        'Enumerate the 4 equal blocks starting at .0, .64, .128, and .192.',
      ],
      expectedOutputs: [
        { label: 'Child prefix', value: '/26 (255.255.255.192)' },
        { label: 'Subnet 1', value: '192.168.10.0/26 (.1 – .62)' },
        { label: 'Subnet 2', value: '192.168.10.64/26 (.65 – .126)' },
        { label: 'Subnet 3 & 4', value: '192.168.10.128/26 & 192.168.10.192/26' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Non-zero host bits in the parent CIDR are normalized to the canonical parent network first.',
      'Requesting more subnets or larger host sizes than the parent prefix can fit triggers an explicit capacity error.',
      'Large splits paginate in slices of up to 100 rows so splitting a /8 does not freeze your browser.',
    ],
    relatedPracticeSlugs: ['topic-flsm-vlsm', 'itn-practice-1'],
    topicClusterSlug: 'subnetting',
  },
  'vlsm-calculator': {
    slug: 'vlsm-calculator',
    seoTitle: 'VLSM Calculator with Steps — Variable-Length Subnet Masking | itnetworking',
    metaDescription:
      'Allocate variable-length IPv4 subnets largest-first inside a parent CIDR block with alignment checks, RFC 3021 /31 links, and address utilization breakdown.',
    whenToUse:
      'Use VLSM when different LAN segments and WAN point-to-point links have uneven host counts and you want to minimize wasted IPv4 space without overlaps.',
    howToSteps: [
      'Enter the parent IPv4 network (such as 172.16.0.0/23).',
      'List each subnet name and its required usable host count (optionally mark 2-host links as /31 P2P).',
      'Run the allocator to sort largest-first, verify total capacity, and review every assigned CIDR, range, and leftover space.',
    ],
    workedExample: {
      scenario: 'Allocate Engineering (120 hosts), Sales (50 hosts), and WAN-Link (2 endpoints, /31 P2P) inside 172.16.0.0/23.',
      inputs: [
        { label: 'Parent block', value: '172.16.0.0/23 (512 total IPs)' },
        { label: 'Requirements', value: 'Engineering: 120, Sales: 50, WAN-Link: 2 (/31)' },
      ],
      steps: [
        'Sort requirements largest-first: 120 -> 50 -> 2.',
        'Engineering needs 120 + 2 = 122 addresses -> smallest power of 2 is 128 (/25): 172.16.0.0/25 (126 usable).',
        'Sales needs 50 + 2 = 52 addresses -> smallest power of 2 is 64 (/26): 172.16.0.128/26 (62 usable).',
        'WAN-Link uses RFC 3021 /31 (2 addresses): 172.16.0.192/31.',
      ],
      expectedOutputs: [
        { label: 'Engineering', value: '172.16.0.0/25 (.1 – .126)' },
        { label: 'Sales', value: '172.16.0.128/26 (.129 – .190)' },
        { label: 'WAN-Link', value: '172.16.0.192/31 (.192 – .193)' },
        { label: 'Allocated / Remaining', value: '194 of 512 addresses used (318 free)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Largest-first ordering guarantees every power-of-two block aligns cleanly on its natural CIDR boundary with zero fragmentation.',
      'If total requested block sizes exceed the parent block capacity, allocation stops and reports the exact shortfall.',
    ],
    relatedPracticeSlugs: ['topic-flsm-vlsm', 'skills-dual-stack'],
    topicClusterSlug: 'subnetting',
  },
  'subnet-wildcard-mask-calculator': {
    slug: 'subnet-wildcard-mask-calculator',
    seoTitle: 'Wildcard Mask & Subnet Mask Calculator — CIDR Inverse Mask | itnetworking',
    metaDescription:
      'Convert between CIDR prefix lengths, contiguous IPv4 subnet masks, and Cisco IOS OSPF/ACL wildcard masks with binary bit comparison.',
    whenToUse:
      'Use this calculator when translating a subnet mask into a Cisco IOS OSPF network wildcard or contiguous access-list mask, or converting a mask back to /prefix.',
    howToSteps: [
      'Enter a CIDR prefix (such as /21), contiguous subnet mask (255.255.248.0), or contiguous wildcard mask (0.0.7.255).',
      'Select the input type so there is no ambiguity.',
      'Review the equivalent CIDR, subnet mask, wildcard mask, and host address count.',
    ],
    workedExample: {
      scenario: 'Find the CIDR prefix and OSPF wildcard mask for subnet mask 255.255.248.0.',
      inputs: [
        { label: 'Input type', value: 'Subnet mask' },
        { label: 'Value', value: '255.255.248.0' },
      ],
      steps: [
        'Convert 248 in octet 3 to binary: 11111000 (5 network bits + 16 bits in octets 1–2 = /21).',
        'Subtract each octet from 255.255.255.255: 255-255=0, 255-255=0, 255-248=7, 255-0=255.',
      ],
      expectedOutputs: [
        { label: 'CIDR prefix', value: '/21' },
        { label: 'Wildcard mask', value: '0.0.7.255' },
        { label: 'Block size / Usable hosts', value: '2048 / 2046' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Noncontiguous subnet or wildcard masks (such as 0.0.254.0 for matching even third octets in Cisco ACLs) have no single CIDR prefix and are explicitly rejected here.',
      'For arbitrary noncontiguous ACL bitmasks, use the Cisco ACL generator.',
    ],
    relatedPracticeSlugs: ['topic-acl-security', 'topic-ospf'],
    topicClusterSlug: 'access-control-lists',
  },
  'ip-route-summarization': {
    slug: 'ip-route-summarization',
    seoTitle: 'IP Route Summarization Calculator — Exact Union & Covering Supernet | itnetworking',
    metaDescription:
      'Compute both the exact minimal CIDR union and the single covering supernet for multiple IPv4 routes, warning when extra unlisted space is covered.',
    whenToUse:
      'Use this tool when designing OSPF inter-area route summaries, EIGRP/BGP aggregate advertisements, or consolidating static routes without accidentally blackholing or leaking adjacent space.',
    howToSteps: [
      'Paste one IPv4 CIDR block per line (at least two prefixes).',
      'Compare the exact minimal CIDR union (zero extra addresses) with the single covering supernet (longest common bit prefix).',
      'Check the coverage warning to see whether the single supernet pulls in unlisted networks.',
    ],
    workedExample: {
      scenario: 'Summarize 192.168.0.0/24, 192.168.1.0/24, and 192.168.2.0/24.',
      inputs: [{ label: 'Input CIDRs', value: '192.168.0.0/24, 192.168.1.0/24, 192.168.2.0/24' }],
      steps: [
        '192.168.0.0/24 and 192.168.1.0/24 merge cleanly into 192.168.0.0/23; 192.168.2.0/24 cannot merge without 192.168.3.0/24.',
        'Thus the exact minimal CIDR union is two prefixes: 192.168.0.0/23 and 192.168.2.0/24.',
        'The single covering supernet sharing all common leading bits is 192.168.0.0/22, which also covers 256 extra addresses (192.168.3.0/24).',
      ],
      expectedOutputs: [
        { label: 'Exact minimal union', value: '192.168.0.0/23, 192.168.2.0/24 (768 IPs)' },
        { label: 'Single covering supernet', value: '192.168.0.0/22 (1024 IPs; 256 extra)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'A single covering supernet is only safe when any extra covered addresses are either owned by the same router/area with a discard/null route or never assigned elsewhere.',
    ],
    relatedPracticeSlugs: ['topic-static-routing', 'ccna-v1-1-domain-3'],
    topicClusterSlug: 'routing',
  },
  'ip-range-to-cidr': {
    slug: 'ip-range-to-cidr',
    seoTitle: 'IP Range to CIDR Converter — Exact Minimal Block Decomposition | itnetworking',
    metaDescription:
      'Convert an inclusive IPv4 start and end address range into the exact minimal set of non-overlapping CIDR blocks.',
    whenToUse:
      'Use this converter when a firewall policy, cloud allowlist, or ISP allocation specifies a start-to-end IP range that must be entered as CIDR prefixes.',
    howToSteps: [
      'Enter the inclusive start IPv4 address and end IPv4 address.',
      'Run the conversion to greedily align the largest power-of-two blocks within the remaining interval.',
      'Copy the exact non-overlapping CIDR list whose sum matches the original address count.',
    ],
    workedExample: {
      scenario: 'Decompose 10.0.0.10 – 10.0.0.25 into minimal CIDR blocks.',
      inputs: [
        { label: 'Start IP', value: '10.0.0.10' },
        { label: 'End IP', value: '10.0.0.25' },
      ],
      steps: [
        'At 10.0.0.10 (lowest set bit = 2), the largest aligned block fitting inside .10–.25 is /31 (2 IPs: .10–.11).',
        'Next at .12 (aligned to 4), .12–.15 forms 10.0.0.12/30 (4 IPs).',
        'Next at .16 (aligned to 16, but .25 stops at 8), .16–.23 forms 10.0.0.16/29 (8 IPs).',
        'Remaining .24–.25 forms 10.0.0.24/31 (2 IPs). Total = 16 addresses.',
      ],
      expectedOutputs: [
        { label: 'Minimal CIDRs (4 blocks)', value: '10.0.0.10/31, 10.0.0.12/30, 10.0.0.16/29, 10.0.0.24/31' },
        { label: 'Total addresses covered', value: '16' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Start IP must be less than or equal to End IP; equal start and end yields a single /32 prefix.',
      'The output is exact and never overflows outside the requested start–end bounds.',
    ],
    relatedPracticeSlugs: ['topic-ipv4-addressing', 'topic-acl-security'],
    topicClusterSlug: 'subnetting',
  },
  'ip-address-classifier': {
    slug: 'ip-address-classifier',
    seoTitle: 'IP Address Classifier — Private, Public & IANA Special-Use Scope | itnetworking',
    metaDescription:
      'Classify IPv4 and IPv6 addresses against dated IANA special-purpose registries using longest-prefix match, including RFC 1918, CGNAT, ULA, and link-local.',
    whenToUse:
      'Use this classifier to verify whether an IPv4 or IPv6 address belongs to RFC 1918 private space, Carrier-Grade NAT, loopback, link-local, documentation ranges, or standard unicast.',
    howToSteps: [
      'Enter any valid IPv4 or IPv6 address (with or without /prefix).',
      'Inspect the most-specific matching IANA registry entry and standards-based reachability flags.',
      'Note historical IPv4 class context separately from modern CIDR special-use rules.',
    ],
    workedExample: {
      scenario: 'Classify 100.64.12.5 and fe80::1.',
      inputs: [
        { label: 'IPv4 input', value: '100.64.12.5' },
        { label: 'IPv6 input', value: 'fe80::1' },
      ],
      steps: [
        '100.64.12.5 matches 100.64.0.0/10 (RFC 6598 Shared Address Space for Carrier-Grade NAT), which is not globally routable.',
        'fe80::1 matches fe80::/10 (RFC 4291 Link-Local Unicast), valid only on a single Layer 2 link.',
      ],
      expectedOutputs: [
        { label: '100.64.12.5', value: 'Shared Address Space (CGNAT) · 100.64.0.0/10 · RFC 6598' },
        { label: 'fe80::1', value: 'Link-Local Unicast · fe80::/10 · RFC 4291' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Registry flags reflect IANA standards intent, not live internet BGP routing or local firewall reachability.',
      'Obsolete classful A–E labels are shown solely for historical exam literacy and do not govern CIDR subnetting.',
    ],
    relatedPracticeSlugs: ['topic-ipv4-addressing', 'topic-ipv6-addressing'],
    topicClusterSlug: 'subnetting',
  },
  'subnet-overlap-checker': {
    slug: 'subnet-overlap-checker',
    seoTitle: 'Subnet Overlap Checker — IPv4 & IPv6 CIDR Conflict Detector | itnetworking',
    metaDescription:
      'Detect overlapping, nested, and duplicate IPv4 or IPv6 subnets across labeled prefixes while keeping adjacent blocks clear.',
    whenToUse:
      'Use this checker before deploying new VLANs, VPN tunnels, or branch subnets to ensure no address range accidentally collides with or contains an existing allocation.',
    howToSteps: [
      'Enter one labeled CIDR per line (for example "Branch-A: 10.10.0.0/23").',
      'Include both IPv4 and IPv6 blocks if checking a dual-stack plan (each family is compared independently).',
      'Review exact duplicates, parent-child containment, and disjoint adjacent boundaries.',
    ],
    workedExample: {
      scenario: 'Check Branch-A (10.10.0.0/23), Guest (10.10.1.0/24), and Branch-B (10.10.2.0/24) for conflicts.',
      inputs: [
        { label: 'Row 1', value: 'Branch-A: 10.10.0.0/23' },
        { label: 'Row 2', value: 'Guest: 10.10.1.0/24' },
        { label: 'Row 3', value: 'Branch-B: 10.10.2.0/24' },
      ],
      steps: [
        '10.10.0.0/23 spans 10.10.0.0 – 10.10.1.255, which completely contains 10.10.1.0/24.',
        '10.10.2.0/24 starts immediately after 10.10.1.255, so it is adjacent with zero overlap.',
      ],
      expectedOutputs: [
        { label: 'Conflict detected', value: 'Branch-A (10.10.0.0/23) contains Guest (10.10.1.0/24)' },
        { label: 'Branch-B status', value: 'No overlap (adjacent at 10.10.2.0/24)' },
      ],
    },
    assumptionsAndEdgeCases: [
      'Adjacent prefixes such as 192.168.1.0/25 and 192.168.1.128/25 share no addresses and never trigger false overlap errors.',
      'IPv4 and IPv6 addresses live in separate address spaces and never conflict with each other.',
    ],
    relatedPracticeSlugs: ['skills-dual-stack', 'topic-flsm-vlsm'],
    topicClusterSlug: 'subnetting',
  },
};
