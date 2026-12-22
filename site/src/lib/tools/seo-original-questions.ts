import type { ToolFaq } from './seo-content';

export const ORIGINAL_QUESTIONS: Partial<Record<string, ToolFaq>> = {
  'binary-to-dotted-decimal': {
    q: 'How should I handle leading zeros?',
    a: 'Write eight bits per octet. The group 00001010 is 8 + 2 = 10. Restart the bit weights at 128 after each dot.',
  },
  'flsm-calculator': {
    q: 'What if I need six equal subnets?',
    a: 'Borrow three bits to make eight blocks. A /24 becomes eight /27s, leaving two blocks free after six allocations.',
  },
  'vlsm-calculator': {
    q: 'Why allocate the largest VLSM request first?',
    a: 'Large blocks have fewer valid starting points. Placing a /25 first leaves an aligned half of a /24 for smaller requests.',
  },
  'subnet-wildcard-mask-calculator': {
    q: 'Is a wildcard always the inverse of a subnet mask?',
    a: 'For a CIDR prefix, invert each mask bit. For /27 this gives 0.0.0.31. An ACL can also use a noncontiguous wildcard that has no single prefix.',
  },
  'ip-route-summarization': {
    q: 'Can a summary include routes I did not enter?',
    a: 'Yes. A covering prefix can span gaps. Compare it with the exact union before advertising a route that would attract traffic for those gaps.',
  },
  'ip-range-to-cidr': {
    q: 'Are both ends of the range included?',
    a: 'Yes. A single address produces one /32. A range from 192.0.2.1 to 192.0.2.2 needs two /32s because a /31 must start on an even address.',
  },
  'ip-address-classifier': {
    q: 'Is 100.64.0.1 an RFC 1918 private address?',
    a: 'It belongs to 100.64.0.0/10, the shared space reserved for carrier-grade NAT. It is separate from the three RFC 1918 ranges.',
  },
  'subnet-overlap-checker': {
    q: 'Do two adjacent subnets overlap?',
    a: '192.0.2.0/25 ends at .127 and 192.0.2.128/25 starts at .128. They share no address. A /24 containing either would overlap it.',
  },
  'ipv6-cidr-calculator': {
    q: 'Does the last IPv6 address represent broadcast?',
    a: 'IPv6 has no broadcast address. The last address is the upper bound of the prefix. IPv6 uses multicast for group delivery.',
  },
  'ipv6-address-converter': {
    q: 'Which zero run does IPv6 shorten when lengths tie?',
    a: 'RFC 5952 uses the leftmost longest run. A single zero hextet stays as 0 and the double colon can appear only once.',
  },
  'ipv6-subnet-calculator': {
    q: 'How many /64 subnets fit in a /48?',
    a: 'There are 16 extra subnet bits, so 2¹⁶ = 65,536 /64s. The subnet ID ranges from 0000 to ffff.',
  },
  'ipv6-eui-64-generator': {
    q: 'Why does the first MAC byte change in modified EUI-64?',
    a: 'The universal/local bit is inverted. XOR the first byte with 02 in hexadecimal and insert ff:fe between the two halves of the MAC address.',
  },
  'cisco-acl-generator': {
    q: 'Why can a broad permit defeat a later deny?',
    a: 'IOS checks access-list entries in order and stops at the first match. Put a specific exception ahead of the rule that otherwise matches it.',
  },
  'vlan-configuration-generator': {
    q: 'Why does creating a VLAN leave a port in its old VLAN?',
    a: 'VLAN creation and port membership are separate steps. Assign the access VLAN under the interface and verify the result with show vlan brief.',
  },
  'dhcp-configuration-generator': {
    q: 'Should the DHCP gateway be available for leases?',
    a: 'Reserve the gateway and any fixed addresses. Check the exclusion range against the pool network and verify which addresses the server actually offers.',
  },
  'static-route-generator': {
    q: 'How do I make a floating static route?',
    a: 'Set a higher administrative distance than the primary route to the same prefix. Distance 255 prevents installation on IOS.',
  },
  'ospf-cost-calculator': {
    q: 'Why do 1 and 10 Gbps links sometimes both cost 1?',
    a: 'With a 100 Mbps reference, both ratios fall below one. The minimum cost is one. A consistent 10 Gbps reference yields costs of 10 and 1.',
  },
  'stp-root-bridge-calculator': {
    q: 'What decides the STP root when priorities match?',
    a: 'Within one VLAN the lowest bridge MAC address wins an equal-priority election. Path cost is used later to choose paths to that root.',
  },
  'router-on-a-stick-generator': {
    q: 'Why does each router subinterface need an 802.1Q ID?',
    a: 'The ID maps tagged frames to the correct gateway. It must match the VLAN carried by the switch trunk. Check native VLAN settings at both ends.',
  },
  'password-generator': {
    q: 'Does excluding ambiguous characters affect the result?',
    a: 'It reduces the available alphabet and makes a password easier to transcribe. Increase the length if you need a larger set of possible strings.',
  },
  'mac-address-converter': {
    q: 'Does changing MAC notation change the address?',
    a: 'No. 0011.2233.4455 and 00:11:22:33:44:55 encode the same 48 bits. Keep leading zeros when comparing the bytes.',
  },
  'number-base-converter': {
    q: 'Why does a hexadecimal digit map to four binary digits?',
    a: 'Four bits encode 16 possible values. For example, 0x2F groups as 0010 1111, which is 47 in decimal.',
  },
  'bandwidth-transfer-calculator': {
    q: 'Why is a GiB slower to transfer than a GB?',
    a: 'A GiB has 1,073,741,824 bytes and a GB has 1,000,000,000. At 100 Mbps and full efficiency they take about 85.90 and 80 seconds respectively.',
  },
  'tcp-udp-port-reference': {
    q: 'Can TCP and UDP share a port number?',
    a: 'Yes. The transport protocol is part of the endpoint. DNS commonly uses both UDP and TCP on port 53, so include the transport in a filter.',
  },
  'ipv4-subnetting-practice': {
    q: 'How can I check my first usable IPv4 address?',
    a: 'For an ordinary /30 or shorter LAN prefix, add one to the network address. A point-to-point /31 instead uses both endpoints.',
  },
  'vlsm-practice': {
    q: 'Why can an allocation fail even if enough addresses remain?',
    a: 'Each block must start on its own boundary. A free run from .32 through .95 has 64 addresses but cannot hold a single aligned /26.',
  },
  'binary-conversion-practice': {
    q: 'How do I check a binary answer quickly?',
    a: 'Add the weights of the set bits. In 10100101 they are 128, 32, 4 and 1, which total 165.',
  },
  'ip-addressing-planner': {
    q: 'Can an IPv6 gateway be outside the global subnet?',
    a: 'A router can use a link-local next hop on the same link. Confirm the outgoing interface because the same link-local address can recur on other links.',
  },
  'nat-pat-configuration-generator': {
    q: 'What distinguishes pool NAT from interface overload?',
    a: 'Pool NAT draws translated addresses from a defined range. Interface overload shares an interface address using transport identifiers to distinguish flows.',
  },
  'acl-packet-evaluator': {
    q: 'Why is a packet denied when no rule matches?',
    a: 'An ACL has an implicit deny at the end. Verify the transport protocol, addresses and destination port before adding a broader permit.',
  },
  'routing-table-lpm-simulator': {
    q: 'Can a low administrative distance beat a longer prefix?',
    a: 'Forwarding chooses the longest matching installed prefix. Administrative distance helps build the table when different sources offer the same prefix.',
  },
  'etherchannel-mismatch-checker': {
    q: 'Are allowed VLAN lists 10-12 and 12,10,11 different?',
    a: 'Both describe the same membership. Compare the expanded sets, then check native VLAN, trunk mode and channel negotiation separately.',
  },
  'hsrp-vrrp-generator': {
    q: 'Does reducing priority always cause a failover?',
    a: 'The decrement must change the election outcome. If the active router is still responding, the peer may also need preemption to take over.',
  },
  'mtu-mss-overhead-calculator': {
    q: 'Do TCP timestamps change the advertised MSS?',
    a: 'The advertised MSS uses fixed IP and TCP headers. A sender carrying 12 bytes of timestamp options reduces the data in each full segment by 12 bytes.',
  },
  'packet-header-explorer': {
    q: 'Does a 14-byte Ethernet header imply a 14-byte frame?',
    a: 'The minimum Ethernet frame is 64 bytes including the frame check sequence. Short payloads are padded. The preamble and interframe gap are separate.',
  },
  'wifi-channel-planner': {
    q: 'Can different primary channels still overlap?',
    a: 'Yes. With 80 MHz bonding, 5 GHz primaries 36 and 44 can occupy the same block. Compare the entire bonded spectrum.',
  },
  'json-yaml-rest-inspector': {
    q: 'How can I preserve a VLAN label such as 010?',
    a: 'Quote the value so it stays a string when parsed. Also quote values containing a space followed by # to keep the rest of the value from becoming a YAML comment.',
  },
  'syslog-ntp-snmp-generator': {
    q: 'Does a syslog trap level of 6 include errors?',
    a: 'Yes. Informational level 6 includes severities 0 through 6. Debugging messages at level 7 are excluded.',
  },
  'ipv6-acl-generator': {
    q: 'Why check Neighbor Discovery before applying a deny rule?',
    a: 'A deny placed ahead of necessary ICMPv6 permits can disrupt neighbor resolution. Review solicitation and advertisement handling on the target platform.',
  },
  'ios-config-sanitizer-diff': {
    q: 'Can I share a sanitized configuration automatically?',
    a: 'Review it first. Free-form descriptions, banners, uncommon credentials, addresses and names can remain in both the output and the comparison.',
  },
  'switch-hardening-ssh-generator': {
    q: 'Can a port appear in both access and unused ranges?',
    a: 'No. The unused-port template shuts down its range. List only idle interfaces there and verify the management path before applying changes.',
  },
  'wildcard-acl-practice': {
    q: 'What does a wildcard bit of 1 mean?',
    a: 'The bit is ignored during comparison. A final wildcard octet of 15 allows the lowest four bits to vary, matching 16 possible values.',
  },
  'ipv6-addressing-practice': {
    q: 'When should I type a double colon in a compression exercise?',
    a: 'Compress the longest run of at least two zero hextets once. Use lowercase hexadecimal, omit leading zeros and break equal-length ties on the left.',
  },
  'route-lookup-practice': {
    q: 'When do I compare metrics in a route lookup?',
    a: 'First check the matching prefix length. For alternatives to the same prefix, compare route sources and use the routing protocol’s metric among its own candidates.',
  },
  'ios-cli-command-practice': {
    q: 'How can I check which IOS command mode I need?',
    a: 'Read the prompt in the question. A device prompt ending in (config-if)# accepts interface settings, while (config)# is for global configuration.',
  },
};
