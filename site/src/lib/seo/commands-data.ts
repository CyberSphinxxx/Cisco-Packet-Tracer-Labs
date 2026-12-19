export type CommandCategory =
  | 'Interfaces & L1/L2'
  | 'Switching, VLAN & STP'
  | 'Routing (OSPF & EIGRP)'
  | 'IPv6'
  | 'Services (DHCP, NAT, FHRP)'
  | 'Security & Management';

export interface CommandFieldAnnotation {
  id: string;
  token: string;
  /** Zero-based column, mandatory for repeated strings in a sample row. */
  start?: number;
  label: string;
  meaning: string;
}

export interface CommandOutputLine {
  text: string;
  fields?: CommandFieldAnnotation[];
}

type Segment = { text: string; fieldId?: string; label?: string };
export function segmentLine(line: CommandOutputLine): Segment[] {
  const fields = line.fields ?? [];
  if (fields.length === 0) return [{ text: line.text }];
  const sorted = [...fields]
    .map((field) => {
      const idx = field.start ?? line.text.indexOf(field.token);
      if (!field.token || !Number.isInteger(idx) || idx < 0 || !line.text.startsWith(field.token, idx)) {
        throw new Error(`Invalid command annotation: ${field.id}`);
      }
      if (field.start === undefined && idx !== line.text.lastIndexOf(field.token)) {
        throw new Error(`Ambiguous command annotation: ${field.id} needs a start column`);
      }
      return { field, idx };
    })
    .sort((a, b) => a.idx - b.idx);
  const segs: Segment[] = [];
  let cursor = 0;
  for (const { field, idx } of sorted) {
    if (idx < cursor) throw new Error(`Overlapping command annotation: ${field.id}`);
    if (idx > cursor) segs.push({ text: line.text.slice(cursor, idx) });
    segs.push({ text: field.token, fieldId: field.id, label: field.label });
    cursor = idx + field.token.length;
  }
  if (cursor < line.text.length) segs.push({ text: line.text.slice(cursor) });
  return segs;
}

export interface CommandFaultPattern {
  symptom: string;
  clue: string;
  fix: string;
}

export interface IosCommandGuide {
  slug: string;
  command: string;
  category: CommandCategory;
  mode: 'User / Privileged EXEC (#)' | 'Privileged EXEC (#)' | 'Global Config ((config)#)';
  seoTitle: string;
  description: string;
  summary: string;
  syntax: string[];
  outputHeader?: string;
  sampleOutput: CommandOutputLine[];
  faultPatterns: CommandFaultPattern[];
  relatedLabIds: string[];
  relatedTopicSlug: string;
  relatedReferenceSlug: string;
}

export const COMMAND_CATEGORIES: CommandCategory[] = [
  'Interfaces & L1/L2',
  'Switching, VLAN & STP',
  'Routing (OSPF & EIGRP)',
  'IPv6',
  'Services (DHCP, NAT, FHRP)',
  'Security & Management',
];

export const IOS_COMMAND_GUIDES: IosCommandGuide[] = [
  {
    slug: 'show-ip-interface-brief',
    command: 'show ip interface brief',
    category: 'Interfaces & L1/L2',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip interface brief Explained — Status vs Protocol | NetWaypoint',
    description:
      'Interpret every column of Cisco IOS show ip interface brief: IP address assignment, OK/Method flags, Layer 1 Status, and Layer 2 Protocol states.',
    summary: 'Fastest single-screen check for interface IPs, administrative shutdowns, and Layer 1/Layer 2 up/up state.',
    syntax: ['show ip interface brief', 'show ip interface brief | exclude unassigned'],
    sampleOutput: [
      { text: 'Interface              IP-Address      OK? Method Status                Protocol' },
      {
        text: 'GigabitEthernet0/0     192.168.10.1    YES manual up                    up',
        fields: [
          { id: 'gi00-ok', token: 'YES manual', label: 'Config Method', meaning: 'IP was statically configured via CLI (manual) and passed IOS validation.' },
          { id: 'gi00-st', token: 'up                    up', label: 'L1 / L2 Healthy', meaning: 'Layer 1 carrier is active (Status up) and Layer 2 framing/keepalives succeed (Protocol up).' },
        ],
      },
      {
        text: 'GigabitEthernet0/1     10.0.12.1       YES NVRAM  up                    down',
        fields: [
          { id: 'gi01-l2', token: 'up                    down', label: 'L1 Up / L2 Down', meaning: 'Physical signal exists, but Layer 2 keepalive, encapsulation, VLAN/trunk, or duplex negotiation failed.' },
        ],
      },
      {
        text: 'Serial0/1/0            unassigned      YES unset  administratively down down',
        fields: [
          { id: 'se010-adm', token: 'administratively down', label: 'Shutdown Configured', meaning: 'Port is intentionally disabled via shutdown. Issue no shutdown in interface config mode.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Host cannot ping default gateway', clue: 'Gateway shows administratively down down', fix: 'Enter interface config mode and run no shutdown.' },
      { symptom: 'WAN link shows up / down', clue: 'Protocol column stays down despite carrier signal', fix: 'Match encapsulation/clock rate or speed/duplex settings on both peers.' },
    ],
    relatedLabIds: ['PTL-0008', 'PTL-0057', 'PTL-0094'],
    relatedTopicSlug: 'ios-show-commands',
    relatedReferenceSlug: 'cisco-ios-show-commands-cheat-sheet',
  },
  {
    slug: 'show-ip-route',
    command: 'show ip route',
    category: 'Routing (OSPF & EIGRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip route Explained — Codes, AD, Metrics & Gateway of Last Resort | NetWaypoint',
    description:
      'Learn how to read Cisco IOS show ip route output: route codes (C, L, S, O, D), [AD/Metric] brackets, next-hop resolution, and Longest-Prefix Match.',
    summary: 'Inspect the IPv4 Routing Information Base (RIB), route codes, Administrative Distance, metric, and default route.',
    syntax: ['show ip route', 'show ip route ospf', 'show ip route 10.20.0.1'],
    sampleOutput: [
      { text: 'Gateway of last resort is 203.0.113.1 to network 0.0.0.0' },
      {
        text: 'C    192.168.10.0/24 is directly connected, GigabitEthernet0/0',
        fields: [
          { id: 'c-code', token: 'C    192.168.10.0/24', label: 'Connected Network (C)', meaning: 'Directly attached active subnet installed with Administrative Distance 0.' },
        ],
      },
      {
        text: 'O    10.20.20.0/24 [110/2] via 10.0.12.2, 00:14:32, GigabitEthernet0/1',
        fields: [
          { id: 'o-ad', token: '[110/2]', label: '[AD / Metric]', meaning: '110 is OSPF Administrative Distance; 2 is cumulative SPF link cost.' },
          { id: 'o-via', token: 'via 10.0.12.2', label: 'Next-Hop IP', meaning: 'Router forwards matching packets to neighbor 10.0.12.2 out GigabitEthernet0/1.' },
        ],
      },
      {
        text: 'S*   0.0.0.0/0 [1/0] via 203.0.113.1',
        fields: [
          { id: 's-star', token: 'S*', label: 'Candidate Default Route', meaning: 'Static default route used when no more-specific longest-prefix entry matches.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Traceroute drops at first router', clue: 'Destination prefix missing and Gateway of last resort is not set', fix: 'Add static/default route or fix OSPF/EIGRP network advertisement.' },
      { symptom: 'Unexpected path chosen', clue: 'More-specific prefix (e.g., /25) wins over /24 summary via LPM', fix: 'Verify prefix lengths first (LPM), then Administrative Distance and metrics.' },
    ],
    relatedLabIds: ['PTL-0001', 'PTL-0028', 'PTL-0073', 'PTL-0098'],
    relatedTopicSlug: 'routing',
    relatedReferenceSlug: 'static-routing-reference',
  },
  {
    slug: 'show-vlan-brief',
    command: 'show vlan brief',
    category: 'Switching, VLAN & STP',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show vlan brief Explained — VLAN IDs, Status & Access Ports | NetWaypoint',
    description:
      'Decode Cisco IOS show vlan brief output to audit VLAN existence, active/suspend state, and access-port memberships (and why trunk ports are omitted).',
    summary: 'Verify created Layer 2 VLANs, names, active status, and non-trunk access port assignments.',
    syntax: ['show vlan brief', 'show vlan id 10'],
    sampleOutput: [
      { text: 'VLAN Name                             Status    Ports' },
      {
        text: '1    default                          active    Fa0/4, Fa0/5, Gi0/2',
        fields: [
          { id: 'vlan1', token: '1    default', label: 'Default VLAN', meaning: 'All unconfigured access ports begin here. Move user ports into dedicated VLANs.' },
        ],
      },
      {
        text: '10   Engineering                      active    Fa0/1, Fa0/2',
        fields: [
          { id: 'vlan10-act', token: 'active', label: 'VLAN Active', meaning: 'VLAN 10 exists in vlan.dat and can forward traffic across member access ports and trunks.' },
          { id: 'vlan10-ports', token: 'Fa0/1, Fa0/2', label: 'Access Members Only', meaning: 'Trunk ports (like Gi0/1) never appear in show vlan brief; check show interfaces trunk.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Port lights stay amber or drops frames after config', clue: 'VLAN shows act/lshut or port missing because VLAN was never created', fix: 'Run vlan <id> in global config mode to instantiate the VLAN.' },
      { symptom: 'Uplink port missing from VLAN 10 row', clue: 'Uplinks switchported to trunk do not show under Ports column', fix: 'Inspect show interfaces trunk to verify trunk forwarding VLANs.' },
    ],
    relatedLabIds: ['PTL-0009', 'PTL-0010', 'PTL-0095', 'PTL-0097'],
    relatedTopicSlug: 'vlan',
    relatedReferenceSlug: 'vlan-configuration-reference',
  },
  {
    slug: 'show-interfaces-trunk',
    command: 'show interfaces trunk',
    category: 'Switching, VLAN & STP',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show interfaces trunk Explained — Encapsulation, Native VLAN & Allowed Lists | NetWaypoint',
    description:
      'Audit IEEE 802.1Q switch trunks using show interfaces trunk: operational mode, native VLAN mismatches, allowed VLANs, and STP forwarding VLANs.',
    summary: 'Confirm 802.1Q trunking mode, Native VLAN ID alignment, allowed VLANs, and STP pruning/forwarding state.',
    syntax: ['show interfaces trunk'],
    sampleOutput: [
      { text: 'Port        Mode         Encapsulation  Status        Native vlan' },
      {
        text: 'Gi0/1       on           802.1q         trunking      99',
        fields: [
          { id: 'tr-mode', token: 'on           802.1q         trunking', label: 'Static 802.1Q Trunk', meaning: 'Port is unconditionally trunking using IEEE 802.1Q tagging.' },
          { id: 'tr-nat', token: '99', label: 'Native VLAN ID', meaning: 'Must match on both ends of the link (switchport trunk native vlan 99) to prevent untagged leaks and CDP warnings.' },
        ],
      },
      {
        text: 'Gi0/1       10,20,30,99',
        fields: [
          { id: 'tr-allowed', token: '10,20,30,99', label: 'Allowed / Forwarding VLANs', meaning: 'Only listed active VLANs traverse this trunk link; missing VLAN 20 blocks all VLAN 20 traffic across switches.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Switch prints %CDP-4-NATIVE_VLAN_MISMATCH', clue: 'Native vlan differs between peer switches (e.g., 1 vs 99)', fix: 'Set switchport trunk native vlan <id> identically on both ends.' },
      { symptom: 'VLAN 30 hosts work locally but fail across trunk', clue: 'VLAN 30 absent from Vlans allowed on trunk or spanning tree forwarding', fix: 'Run switchport trunk allowed vlan add 30 and ensure VLAN 30 exists on both switches.' },
    ],
    relatedLabIds: ['PTL-0009', 'PTL-0010', 'PTL-0079', 'PTL-0095'],
    relatedTopicSlug: 'vlan',
    relatedReferenceSlug: 'vlan-configuration-reference',
  },
  {
    slug: 'show-spanning-tree',
    command: 'show spanning-tree',
    category: 'Switching, VLAN & STP',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show spanning-tree Explained — Root ID, Port Roles (Root/Desg/Altn) & Cost | NetWaypoint',
    description:
      'Read Cisco IOS show spanning-tree output to identify the Root Bridge, Bridge ID priority + sys-id-ext, Root Path Cost, and Port Roles.',
    summary: 'Determine which switch is Root Bridge and inspect Root (Root), Designated (Desg), and Blocked (Altn) port roles.',
    syntax: ['show spanning-tree', 'show spanning-tree vlan 10', 'show spanning-tree summary'],
    sampleOutput: [
      { text: 'VLAN0010  Spanning tree enabled protocol rstp' },
      {
        text: '  Root ID    Priority    24586  Address 0001.4210.1A01  Cost 4  Port 25 (GigabitEthernet0/1)',
        fields: [
          { id: 'stp-root', token: 'Priority    24586', label: 'Root Bridge Priority (24576 + VLAN 10)', meaning: 'Lower Root ID wins election. 24586 equals configured priority 24576 plus Extended System ID 10.' },
          { id: 'stp-cost', token: 'Cost 4', label: 'Root Path Cost', meaning: 'Cumulative STP path cost from this non-root switch toward the Root Bridge (1 Gbps link = cost 4 in 802.1D).' },
        ],
      },
      {
        text: 'Gi0/1            Root FWD 4         128.25   P2p',
        fields: [
          { id: 'stp-rp', token: 'Root FWD', label: 'Root Port Forwarding', meaning: 'Best uplink path from this switch toward the Root Bridge.' },
        ],
      },
      {
        text: 'Gi0/2            Altn BLK 4         128.26   P2p',
        fields: [
          { id: 'stp-blk', token: 'Altn BLK', label: 'Alternate Blocking Port', meaning: 'Intentionally blocks frames to break a Layer 2 physical loop while monitoring BPDUs for failover.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Suboptimal access switch became Root Bridge', clue: 'Access switch MAC won default 32768 tie-breaker', fix: 'Set spanning-tree vlan <id> root primary (priority 24576/4096) on core switches.' },
      { symptom: 'User PC takes 30s to get DHCP on boot', clue: 'Access port missing P2p Edge (PortFast) flag under RSTP', fix: 'Apply spanning-tree portfast + bpduguard enable on host access ports.' },
    ],
    relatedLabIds: ['PTL-0006', 'PTL-0046', 'PTL-0079', 'PTL-0081'],
    relatedTopicSlug: 'switching',
    relatedReferenceSlug: 'stp-and-etherchannel-reference',
  },
  {
    slug: 'show-etherchannel-summary',
    command: 'show etherchannel summary',
    category: 'Switching, VLAN & STP',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show etherchannel summary Explained — Flags (SU, P, I, s, D) | NetWaypoint',
    description:
      'Diagnose LACP/PAgP EtherChannel port-channel bundles in Cisco IOS using show etherchannel summary flags like SU, RU, P, I, and w.',
    summary: 'Verify Port-channel status flags (`SU`/`RU`) and confirm every physical member port is bundled (`P`).',
    syntax: ['show etherchannel summary', 'show etherchannel port-channel'],
    sampleOutput: [
      {
        text: '1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)',
        fields: [
          { id: 'ec-su', token: 'Po1(SU)', label: 'Layer 2 Bundle Up (SU)', meaning: 'S = Layer 2 EtherChannel; U = In use (up). Layer 3 routed channels display RU.' },
          { id: 'ec-p', token: 'Gi0/1(P)    Gi0/2(P)', label: 'Bundled Member Ports (P)', meaning: 'P indicates the physical port is actively bundled inside Port-channel1.' },
        ],
      },
      {
        text: '2      Po2(SD)         LACP      Gi0/3(I)    Gi0/4(s)',
        fields: [
          { id: 'ec-i', token: 'Gi0/3(I)', label: 'Stand-alone (I)', meaning: 'Port receives no LACP BPDUs (e.g., remote side missing active/passive mode) and operates individually.' },
          { id: 'ec-s', token: 'Gi0/4(s)', label: 'Suspended (s)', meaning: 'Attribute mismatch (speed, duplex, trunk mode, native/allowed VLANs) triggered port suspension.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Port-channel stuck SD with ports in (I)', clue: 'Both peers set passive/passive or auto/auto instead of active', fix: 'Configure channel-group 1 mode active on at least one LACP side.' },
      { symptom: 'Member port flagged suspended (s)', clue: 'Speed, duplex, or trunk allowed VLAN mismatch across bundle members', fix: 'Apply identical interface attributes to Port-channel1 and all physical members.' },
    ],
    relatedLabIds: ['PTL-0017', 'PTL-0078', 'PTL-0095'],
    relatedTopicSlug: 'switching',
    relatedReferenceSlug: 'stp-and-etherchannel-reference',
  },
  {
    slug: 'show-ip-ospf-neighbor',
    command: 'show ip ospf neighbor',
    category: 'Routing (OSPF & EIGRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip ospf neighbor Explained — FULL/DR/BDR/DROTHER & Dead Time | NetWaypoint',
    description:
      'Analyze OSPF neighbor states (FULL, 2WAY, EXSTART, INIT), DR/BDR roles, dead timers, and Router IDs with Cisco IOS show ip ospf neighbor.',
    summary: 'Confirm OSPF peers reach FULL adjacency (or expected 2WAY between DROTHERs) and verify DR/BDR roles.',
    syntax: ['show ip ospf neighbor', 'show ip ospf neighbor detail'],
    sampleOutput: [
      { text: 'Neighbor ID     Pri   State           Dead Time   Address         Interface' },
      {
        text: '2.2.2.2           1   FULL/DR         00:00:34    10.0.12.2       GigabitEthernet0/1',
        fields: [
          { id: 'ospf-rid', token: '2.2.2.2', label: 'Peer Router ID', meaning: 'Highest OSPF RID wins DR tie-breaks if priorities are equal.' },
          { id: 'ospf-full', token: 'FULL/DR', label: 'State / Role', meaning: 'LSDBs are synchronized cleanly (FULL) and neighbor 2.2.2.2 is the Designated Router (DR).' },
          { id: 'ospf-dead', token: '00:00:34', label: 'Dead Interval Countdown', meaning: 'Counts down from 40s (4x 10s Hello on broadcast links) and resets every valid Hello.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Neighbor missing completely', clue: 'Interface passive-interface enabled or area/subnet mask/hello timer mismatch', fix: 'Inspect show ip ospf interface on both routers and align parameters.' },
      { symptom: 'Neighbor stuck in EXSTART / EXCHANGE', clue: 'Interface IP MTU differs between the two OSPF peers', fix: 'Match ip mtu on both sides or align GRE/tunnel overhead.' },
    ],
    relatedLabIds: ['PTL-0011', 'PTL-0029', 'PTL-0030', 'PTL-0031', 'PTL-0098'],
    relatedTopicSlug: 'ospf',
    relatedReferenceSlug: 'ospf-configuration-reference',
  },
  {
    slug: 'show-ip-ospf-database',
    command: 'show ip ospf database',
    category: 'Routing (OSPF & EIGRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip ospf database Explained — Router, Network & Summary LSAs | NetWaypoint',
    description:
      'Inspect OSPF Link-State Database (LSDB) LSA types (Type 1 Router, Type 2 Network, Type 3 Summary, Type 5 AS External) using show ip ospf database.',
    summary: 'Inspect the OSPF Link-State Database by area to verify intra-area, ABR summary, and ASBR external LSAs.',
    syntax: ['show ip ospf database', 'show ip ospf database summary'],
    sampleOutput: [
      {
        text: '                Router Link States (Area 0)',
        fields: [
          { id: 'lsa-t1', token: 'Router Link States', label: 'Type 1 Router LSA', meaning: 'Generated by every OSPF router inside the area describing its active links and costs.' },
        ],
      },
      {
        text: '                Summary Net Link States (Area 0)',
        fields: [
          { id: 'lsa-t3', token: 'Summary Net Link States', label: 'Type 3 Summary LSA', meaning: 'Injected by an Area Border Router (ABR) carrying inter-area routes between Area 0 and non-backbone areas.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'No Type 3 Summary LSAs in non-backbone area', clue: 'Discontiguous area without Area 0 ABR connection', fix: 'Attach every non-backbone area directly to Area 0 or verify ABR interface areas.' },
    ],
    relatedLabIds: ['PTL-0061', 'PTL-0069', 'PTL-0073'],
    relatedTopicSlug: 'ospf',
    relatedReferenceSlug: 'ospf-configuration-reference',
  },
  {
    slug: 'show-ip-eigrp-neighbors',
    command: 'show ip eigrp neighbors',
    category: 'Routing (OSPF & EIGRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip eigrp neighbors Explained — Hold, SRTT, RTO & Q Cnt | NetWaypoint',
    description:
      'Understand EIGRP neighbor table columns (H, Address, Interface, Hold, Uptime, SRTT, RTO, Q Cnt) to catch peering and congestion issues.',
    summary: 'Check established EIGRP AS peers, Hold timers, Smoothed Round-Trip Time (SRTT), and queued packets.',
    syntax: ['show ip eigrp neighbors', 'show ipv6 eigrp neighbors'],
    sampleOutput: [
      { text: 'H   Address         Interface       Hold Uptime   SRTT   RTO  Q  Seq' },
      {
        text: '0   10.1.12.2       Gi0/0             12 00:08:14   14   200  0  15',
        fields: [
          { id: 'eig-hold', token: '12', label: 'Hold Timer (sec)', start: 38, meaning: 'The Hold column shows seconds remaining before the router declares this neighbor down. Compare consecutive readings to see the timer refresh.' },
          { id: 'eig-q', token: '0', label: 'Queue Count (Q Cnt)', start: 62, meaning: 'Q counts EIGRP packets waiting to be sent to this peer. A persistent queue warrants checking the link and acknowledgments. The first zero in this row is the neighbor handle, H.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'No neighbor appears despite matching subnet', clue: 'AS number, K-values, or passive-interface mismatch', fix: 'Check show ip protocols for K-values and passive interfaces.' },
    ],
    relatedLabIds: ['PTL-0070', 'PTL-0072'],
    relatedTopicSlug: 'eigrp',
    relatedReferenceSlug: 'eigrp-configuration-and-troubleshooting-cheat-sheet',
  },
  {
    slug: 'show-ip-eigrp-topology',
    command: 'show ip eigrp topology',
    category: 'Routing (OSPF & EIGRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip eigrp topology Explained — P/A States, FD & RD | NetWaypoint',
    description:
      'Verify EIGRP DUAL Passive (P) vs Active (A) states, Successors, Feasible Distance (FD), and Reported Distance (RD) using show ip eigrp topology.',
    summary: 'Inspect Successors, Feasible Successors, and FD/RD metric values inside the EIGRP DUAL topology table.',
    syntax: ['show ip eigrp topology', 'show ip eigrp topology all-links'],
    sampleOutput: [
      {
        text: 'P 10.20.0.0/24, 1 successors, FD is 3072',
        fields: [
          { id: 'eig-p', token: 'P 10.20.0.0/24', label: 'Passive (Healthy) Route', meaning: 'P indicates stable converged route; A (Active) means DUAL is actively querying neighbors for a path.' },
          { id: 'eig-fd', token: 'FD is 3072', label: 'Feasible Distance (FD)', meaning: 'Lowest total metric from this router to 10.20.0.0/24. Backups must satisfy RD < FD to be Feasible Successors.' },
        ],
      },
      {
        text: '        via 10.1.12.2 (3072/2816), GigabitEthernet0/0',
        fields: [
          { id: 'eig-fdrd', token: '(3072/2816)', label: '(Composite FD / Neighbor RD)', meaning: 'First number is total distance through this next hop; second number is neighbor Advertised/Reported Distance.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Backup path missing from main topology table', clue: 'Backup neighbor RD >= primary FD fails Feasibility Condition', fix: 'Use show ip eigrp topology all-links to view non-feasible paths.' },
    ],
    relatedLabIds: ['PTL-0070', 'PTL-0071', 'PTL-0072'],
    relatedTopicSlug: 'eigrp',
    relatedReferenceSlug: 'eigrp-configuration-and-troubleshooting-cheat-sheet',
  },
  {
    slug: 'show-ip-nat-translations',
    command: 'show ip nat translations',
    category: 'Services (DHCP, NAT, FHRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip nat translations Explained — Inside/Outside Local vs Global | NetWaypoint',
    description:
      'Audit PAT overload and static NAT entries in Cisco IOS show ip nat translations across Pro, Inside Global, Inside Local, and Outside columns.',
    summary: 'Confirm active NAT/PAT translations, mapped WAN IP:port tuples, and static 1-to-1 / port-forwarding entries.',
    syntax: ['show ip nat translations', 'show ip nat statistics', 'clear ip nat translation *'],
    sampleOutput: [
      { text: 'Pro  Inside global      Inside local       Outside local      Outside global' },
      {
        text: 'tcp  203.0.113.2:1025   192.168.10.50:5142 198.51.100.10:80   198.51.100.10:80',
        fields: [
          { id: 'nat-ig', token: '203.0.113.2:1025', label: 'Inside Global (Public WAN IP:Port)', meaning: 'Public IPv4 address and PAT source port seen by external internet hosts.' },
          { id: 'nat-il', token: '192.168.10.50:5142', label: 'Inside Local (Private LAN IP:Port)', meaning: 'Internal RFC 1918 host IP and original TCP ephemeral source port.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Table completely empty during external ping/HTTP', clue: 'Inside/Outside interface markers missing or NAT ACL misses subnet', fix: 'Verify ip nat inside / ip nat outside on router interfaces and check ACL.' },
    ],
    relatedLabIds: ['PTL-0020', 'PTL-0021', 'PTL-0083', 'PTL-0084', 'PTL-0096'],
    relatedTopicSlug: 'nat-pat',
    relatedReferenceSlug: 'nat-pat-configuration-cheat-sheet',
  },
  {
    slug: 'show-ip-dhcp-binding',
    command: 'show ip dhcp binding',
    category: 'Services (DHCP, NAT, FHRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip dhcp binding Explained — Active Leases, MAC/Client-ID & Exhaustion | NetWaypoint',
    description:
      'Troubleshoot Cisco IOS DHCP server pools using show ip dhcp binding, show ip dhcp pool, and show ip dhcp conflict.',
    summary: 'Inspect leased IPv4 addresses, client MAC/Client-ID identifiers, lease expirations, and pool utilization.',
    syntax: ['show ip dhcp binding', 'show ip dhcp pool', 'show ip dhcp conflict'],
    sampleOutput: [
      { text: 'IP address       Client-ID/Hardware address   Lease expiration        Type' },
      {
        text: '192.168.10.51    0100.5056.8A12.34          Dec 19 2026 10:00 AM    Automatic',
        fields: [
          { id: 'dhcp-cid', token: '0100.5056.8A12.34', label: 'Client Identifier', meaning: 'Ethernet hardware prefix (01) plus client MAC address holding this DHCP lease.' },
          { id: 'dhcp-auto', token: 'Automatic', label: 'Lease Type', meaning: 'Dynamically leased from IOS pool; verify excluded addresses so static gateway IPs never collide.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'New clients get 169.254.x.x APIPA', clue: 'show ip dhcp pool shows 0 free addresses or conflicts fill pool', fix: 'Clear stale bindings/conflicts or expand subnet / helper relay scope.' },
    ],
    relatedLabIds: ['PTL-0012', 'PTL-0059', 'PTL-0097'],
    relatedTopicSlug: 'dhcp',
    relatedReferenceSlug: 'dhcp-troubleshooting-checklist',
  },
  {
    slug: 'show-access-lists',
    command: 'show access-lists',
    category: 'Security & Management',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show access-lists Explained — Sequence Numbers, Wildcards & Match Counters | NetWaypoint',
    description:
      'Audit IPv4 and IPv6 ACL evaluation order and packet match hit counts (`(N matches)`) with Cisco IOS show access-lists.',
    summary: 'Inspect ACE sequence order, wildcard masks, and live packet hit counters to debug permitted or dropped traffic.',
    syntax: ['show access-lists', 'show ip interface GigabitEthernet0/0 | include access list'],
    sampleOutput: [
      { text: 'Extended IP access list BLOCK-GUEST' },
      {
        text: '    10 deny ip 192.168.30.0 0.0.0.255 10.0.0.0 0.255.255.255 (42 matches)',
        fields: [
          { id: 'acl-seq', token: '10 deny ip', label: 'Sequence 10 & First-Match Rule', meaning: 'IOS stops at the first matching ACE; insert new specific denies/permits at lower sequence numbers.' },
          { id: 'acl-cnt', token: '(42 matches)', label: 'Live Hit Counter', meaning: 'Incrementing match count proves packets reached this interface direction and triggered ACE 10.' },
        ],
      },
      {
        text: '    20 permit ip any any (185 matches)',
        fields: [
          { id: 'acl-perm', token: '20 permit ip any any', label: 'Explicit Permit Override', meaning: 'Required before end of ACL so non-blocked traffic is not dropped by the hidden implicit deny any any.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'All traffic blocked after adding single deny rule', clue: 'No permit ip any any or permit TCP rule follows deny ACE', fix: 'Add explicit permit statement at a higher sequence number before implicit deny triggers.' },
    ],
    relatedLabIds: ['PTL-0013', 'PTL-0041', 'PTL-0042', 'PTL-0062', 'PTL-0099'],
    relatedTopicSlug: 'access-control-lists',
    relatedReferenceSlug: 'acl-wildcard-mask-cheat-sheet',
  },
  {
    slug: 'show-standby-brief',
    command: 'show standby brief',
    category: 'Services (DHCP, NAT, FHRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show standby brief Explained — HSRP State, Priority, Preempt & Virtual IP | NetWaypoint',
    description:
      'Verify Cisco HSRP Active/Standby gateway elections, priority, preemption (`P`), and shared virtual IPs using show standby brief.',
    summary: 'Confirm HSRP Active vs Standby router roles, preemption status, priority values, and shared virtual IP.',
    syntax: ['show standby brief', 'show standby'],
    sampleOutput: [
      { text: 'Interface   Grp  Pri P State   Active          Standby         Virtual IP' },
      {
        text: 'Gi0/0.10    10   110 P Active  local           192.168.10.3    192.168.10.1',
        fields: [
          { id: 'hsrp-p', token: 'P', label: 'Preempt Enabled (P)', meaning: 'Allows a higher-priority router to reclaim Active forwarding automatically upon recovery.' },
          { id: 'hsrp-st', token: 'Active  local           192.168.10.3', label: 'Election Result', meaning: 'Local router owns Virtual IP 192.168.10.1 while 192.168.10.3 stands ready as backup.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Both routers claim Active state simultaneously', clue: 'Trunk/VLAN blocking UDP 1985 HSRP hellos or mismatched group number', fix: 'Confirm Layer 2 connectivity between gateways and align group ID/auth.' },
    ],
    relatedLabIds: ['PTL-0032', 'PTL-0082'],
    relatedTopicSlug: 'fhrp-redundancy',
    relatedReferenceSlug: 'hsrp-vrrp-reference',
  },
  {
    slug: 'show-ipv6-interface-brief',
    command: 'show ipv6 interface brief',
    category: 'IPv6',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ipv6 interface brief Explained — Link-Local (FE80::) & Global Addresses | NetWaypoint',
    description:
      'Inspect IPv6 global unicast (2001::) and auto-generated FE80:: link-local addresses plus interface status in Cisco IOS.',
    summary: 'Confirm IPv6 activation on router/switch interfaces alongside link-local and Global Unicast Addresses (GUA).',
    syntax: ['show ipv6 interface brief', 'show ipv6 interface GigabitEthernet0/0'],
    sampleOutput: [
      { text: 'GigabitEthernet0/0     [up/up]' },
      {
        text: '    FE80::1',
        fields: [
          { id: 'v6-ll', token: 'FE80::1', label: 'Link-Local Address', meaning: 'Mandatory per-link address used by OSPFv3, NDP, and default gateways (routable only on this segment).' },
        ],
      },
      {
        text: '    2001:DB8:10::1',
        fields: [
          { id: 'v6-gua', token: '2001:DB8:10::1', label: 'Global Unicast Address', meaning: 'End-to-end routable /64 interface prefix IP advertised to connected hosts.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Hosts do not receive Router Advertisements', clue: 'ipv6 unicast-routing omitted globally even though interface has IPv6 IP', fix: 'Configure ipv6 unicast-routing in global config mode.' },
    ],
    relatedLabIds: ['PTL-0026', 'PTL-0091', 'PTL-0093', 'PTL-0100'],
    relatedTopicSlug: 'ipv6',
    relatedReferenceSlug: 'ipv6-addressing-cheat-sheet',
  },
  {
    slug: 'show-ipv6-route',
    command: 'show ipv6 route',
    category: 'IPv6',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ipv6 route Explained — C, L, S, OE2 & Link-Local Next Hops | NetWaypoint',
    description:
      'Decode Cisco IOS show ipv6 route entries including Connected (/64), Local (/128), static, and OSPFv3 (OI / O) routes.',
    summary: 'Inspect the IPv6 routing table, connected /64 prefixes, local /128 host entries, and OSPFv3 next hops.',
    syntax: ['show ipv6 route', 'show ipv6 route ospf'],
    sampleOutput: [
      {
        text: 'O   2001:DB8:20::/64 [110/2] via FE80::2, GigabitEthernet0/1',
        fields: [
          { id: 'v6-nh', token: 'via FE80::2, GigabitEthernet0/1', label: 'Link-Local Next Hop + Exit Intf', meaning: 'Dynamic IPv6 protocols forward packets using the neighbor FE80:: link-local address and egress interface.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Route table completely blank', clue: 'IPv6 unicast routing disabled on device', fix: 'Enable ipv6 unicast-routing globally.' },
    ],
    relatedLabIds: ['PTL-0027', 'PTL-0034', 'PTL-0092', 'PTL-0100'],
    relatedTopicSlug: 'ipv6-routing',
    relatedReferenceSlug: 'ipv6-routing-services-reference',
  },
  {
    slug: 'show-ipv6-ospf-neighbor',
    command: 'show ipv6 ospf neighbor',
    category: 'IPv6',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ipv6 ospf neighbor Explained — 32-Bit RID & Interface Verification | NetWaypoint',
    description:
      'Check OSPFv3 IPv6 neighbor adjacencies, 32-bit router-ids, and DR/BDR roles via show ipv6 ospf neighbor.',
    summary: 'Confirm OSPFv3 neighbors reach FULL state using 32-bit IPv4-formatted router IDs over link-local IPv6.',
    syntax: ['show ipv6 ospf neighbor', 'show ipv6 ospf interface'],
    sampleOutput: [
      {
        text: '2.2.2.2           1   FULL/DR         00:00:38    3           GigabitEthernet0/1',
        fields: [
          { id: 'v6ospf-id', token: '2.2.2.2', label: '32-Bit Router ID', meaning: 'Even without any IPv4 addresses, OSPFv3 mandates a 32-bit dotted-decimal router-id to form neighbors.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'OSPFv3 fails to start on IPv6-only router', clue: 'No IPv4 loopback/interface IP and router-id omitted', fix: 'Configure router-id <x.x.x.x> explicitly under ipv6 router ospf <pid>.' },
    ],
    relatedLabIds: ['PTL-0034', 'PTL-0092'],
    relatedTopicSlug: 'ipv6-routing',
    relatedReferenceSlug: 'ipv6-routing-services-reference',
  },
  {
    slug: 'show-port-security',
    command: 'show port-security',
    category: 'Security & Management',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show port-security Explained — Violation Mode, Max MAC & Err-Disabled | NetWaypoint',
    description:
      'Audit switchport MAC limits, violation actions (Shutdown, Restrict, Protect), and security violation counters with show port-security.',
    summary: 'Track configured MAC limits, SecurityViolation counts, and err-disabled triggers per switch interface.',
    syntax: ['show port-security', 'show port-security interface FastEthernet0/1'],
    sampleOutput: [
      { text: 'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action' },
      {
        text: 'Fa0/1                    1            1                  2         Shutdown',
        fields: [
          { id: 'ps-viol', token: '2         Shutdown', label: 'Violation Counter & Action', meaning: 'Port caught unauthorized MAC frames and immediately put Fa0/1 into err-disabled state.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Interface displays err-disabled after rogue PC plugged in', clue: 'SecurityViolation count >= 1 with Security Action Shutdown', fix: 'Remove unauthorized device, run shutdown followed by no shutdown on the port.' },
    ],
    relatedLabIds: ['PTL-0007', 'PTL-0038', 'PTL-0040'],
    relatedTopicSlug: 'network-security',
    relatedReferenceSlug: 'cisco-ios-security-command-reference',
  },
  {
    slug: 'show-ip-dhcp-snooping-binding',
    command: 'show ip dhcp snooping binding',
    category: 'Security & Management',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip dhcp snooping binding Explained — Trusted DAI Database | NetWaypoint',
    description:
      'Inspect the switch DHCP Snooping binding table mapping MAC, leased IP, VLAN, and edge interface used by Dynamic ARP Inspection.',
    summary: 'Confirm valid MAC-to-IP bindings learned dynamically from trusted uplink DHCP offers.',
    syntax: ['show ip dhcp snooping binding', 'show ip dhcp snooping'],
    sampleOutput: [
      { text: 'MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface' },
      {
        text: '00:50:56:AA:BB:11   192.168.10.25    86400       dhcp-snooping  10    FastEthernet0/2',
        fields: [
          { id: 'dhcps-ent', token: '192.168.10.25    86400', label: 'Verified Binding', meaning: 'Switch recorded this lease from a trusted DHCP ACK so DAI permits ARP packets matching this tuple.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Valid DHCP clients lose connectivity when DAI is enabled', clue: 'Switch uplink trunk lacks ip dhcp snooping trust so binding table stays empty', fix: 'Configure ip dhcp snooping trust on the trunk port toward the DHCP server.' },
    ],
    relatedLabIds: ['PTL-0038', 'PTL-0039'],
    relatedTopicSlug: 'network-security',
    relatedReferenceSlug: 'cisco-ios-security-command-reference',
  },
  {
    slug: 'show-mac-address-table',
    command: 'show mac address-table',
    category: 'Switching, VLAN & STP',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show mac address-table Explained — Dynamic vs Static CAM Learning | NetWaypoint',
    description:
      'Inspect Layer 2 MAC forwarding CAM tables per VLAN and interface using Cisco IOS show mac address-table.',
    summary: 'Trace which physical port or trunk learned a host MAC address inside each VLAN.',
    syntax: ['show mac address-table', 'show mac address-table dynamic vlan 10'],
    sampleOutput: [
      { text: 'Vlan    Mac Address       Type        Ports' },
      {
        text: '  10    000c.294a.1b02    DYNAMIC     Fa0/1',
        fields: [
          { id: 'mac-dyn', token: 'DYNAMIC     Fa0/1', label: 'Learned Source MAC', meaning: 'Switch learned this MAC from frames entering Fa0/1 in VLAN 10 and ages it after 300s of inactivity.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Switch floods traffic out every port repeatedly', clue: 'Destination MAC missing from CAM table due to asymmetric path or wrong VLAN', fix: 'Check host VLAN membership and verify return traffic passes through switch.' },
    ],
    relatedLabIds: ['PTL-0016', 'PTL-0049'],
    relatedTopicSlug: 'switching',
    relatedReferenceSlug: 'osi-model-and-binary-reference-chart',
  },
  {
    slug: 'show-arp',
    command: 'show arp',
    category: 'Interfaces & L1/L2',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show arp Explained — Router IP-to-MAC Resolution Table | NetWaypoint',
    description:
      'Verify Layer 3 IPv4-to-Layer 2 MAC resolutions on a Cisco IOS router or multilayer switch with show arp.',
    summary: 'Confirm local IP-to-MAC bindings and catch Incomplete ARP requests caused by L2/VLAN breaks.',
    syntax: ['show arp', 'clear arp-cache'],
    sampleOutput: [
      { text: 'Protocol  Address          Age (min)  Hardware Addr   Type   Interface' },
      {
        text: 'Internet  192.168.10.10           4   0050.568A.1234  ARPA   GigabitEthernet0/0',
        fields: [
          { id: 'arp-mac', token: '0050.568A.1234  ARPA', label: 'Resolved Ethernet MAC', meaning: 'Router cached Layer 2 Ethernet II (ARPA) MAC for 192.168.10.10.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'First ping times out or ARP shows Incomplete', clue: 'Host unreachable at Layer 2 (down port, VLAN mismatch, or wrong mask)', fix: 'Trace Layer 2 trunk/VLAN continuity between router interface and host.' },
    ],
    relatedLabIds: ['PTL-0016', 'PTL-0039'],
    relatedTopicSlug: 'network-fundamentals',
    relatedReferenceSlug: 'osi-model-and-binary-reference-chart',
  },
  {
    slug: 'show-cdp-neighbors-detail',
    command: 'show cdp neighbors detail',
    category: 'Interfaces & L1/L2',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show cdp neighbors detail Explained — Platform, Management IP & Port Mapping | NetWaypoint',
    description:
      'Discover connected Cisco switches and routers, management IPs, IOS versions, native VLANs, and local/remote port IDs with CDP (and LLDP).',
    summary: 'Map adjacent physical cabling, remote management IPs, hardware models, and duplex/native VLAN mismatches.',
    syntax: ['show cdp neighbors', 'show cdp neighbors detail', 'show lldp neighbors detail'],
    sampleOutput: [
      {
        text: 'Device ID: SW1-Access  |  IP address: 10.0.99.2  |  Interface: Gi0/0,  Port ID (outgoing port): Gi0/1',
        fields: [
          { id: 'cdp-ports', token: 'Interface: Gi0/0,  Port ID (outgoing port): Gi0/1', label: 'Local vs Remote Port Mapping', meaning: 'Local port Gi0/0 plugs directly into remote device Gi0/1.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Suspected cross-wired uplink cables', clue: 'Port ID shows wrong peer interface or switch hostname', fix: 'Use show cdp neighbors or show lldp neighbors to verify physical port mapping without guessing.' },
    ],
    relatedLabIds: ['PTL-0024', 'PTL-0058'],
    relatedTopicSlug: 'network-fundamentals',
    relatedReferenceSlug: 'cisco-ios-show-commands-cheat-sheet',
  },
  {
    slug: 'show-ip-ssh',
    command: 'show ip ssh',
    category: 'Security & Management',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip ssh Explained — Version 2.0 Enforcement & RSA Keys | NetWaypoint',
    description:
      'Verify Cisco IOS SSH server readiness, SSH version 2.0 status, timeout, and authentication retries with show ip ssh.',
    summary: 'Confirm SSHv2 server activation, authentication retry limits, and VTY access readiness.',
    syntax: ['show ip ssh', 'show ssh'],
    sampleOutput: [
      {
        text: 'SSH Enabled - version 2.0',
        fields: [
          { id: 'ssh-v2', token: 'version 2.0', label: 'SSHv2 Active', meaning: 'The server reports SSH version 2. Check the configured SSH version and host key on the device.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'SSH output prints SSH Disabled - version 1.99', clue: 'RSA key not generated after setting ip domain-name', fix: 'Run crypto key generate rsa modulus 2048 and ip ssh version 2.' },
    ],
    relatedLabIds: ['PTL-0003', 'PTL-0004', 'PTL-0063'],
    relatedTopicSlug: 'network-security',
    relatedReferenceSlug: 'cisco-ios-security-command-reference',
  },
  {
    slug: 'show-ntp-status',
    command: 'show ntp status',
    category: 'Security & Management',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ntp status Explained — Synchronized Stratum & Clock Reference | NetWaypoint',
    description:
      'Check NTP clock synchronization state, stratum level, and reference server IP on Cisco IOS routers and switches.',
    summary: 'Verify wall-clock synchronization and stratum depth so Syslog and security certificates align cleanly.',
    syntax: ['show ntp status', 'show ntp associations', 'show clock detail'],
    sampleOutput: [
      {
        text: 'Clock is synchronized, stratum 3, reference is 10.0.99.50',
        fields: [
          { id: 'ntp-sync', token: 'Clock is synchronized, stratum 3', label: 'Synchronized Stratum', meaning: 'Stratum 3 means one hop downstream from a stratum-2 NTP server at 10.0.99.50.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'NTP stays Clock is unsynchronized', clue: 'UDP port 123 blocked by ACL or authentication key ID mismatch', fix: 'Ensure routing/ACL permits UDP 123 and ntp trusted-key IDs match server.' },
    ],
    relatedLabIds: ['PTL-0023', 'PTL-0085'],
    relatedTopicSlug: 'network-management',
    relatedReferenceSlug: 'snmp-syslog-ntp-aaa-cheat-sheet',
  },
  {
    slug: 'show-logging',
    command: 'show logging',
    category: 'Security & Management',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show logging Explained — Syslog Trap Levels (0–7) & Buffers | NetWaypoint',
    description:
      'Audit Cisco IOS Syslog severity thresholds, console/buffer logging, remote trap collectors, and recent interface transition logs.',
    summary: 'Inspect configured Syslog collector IP, trap severity level, and buffered %LINEPROTO events.',
    syntax: ['show logging', 'show logging | include LINEPROTO'],
    sampleOutput: [
      {
        text: 'Trap logging: level informational, 38 message lines logged, Logging to 10.0.99.50 (udp port 514)',
        fields: [
          { id: 'log-lvl', token: 'level informational', label: 'Severity 0–6 Exported', meaning: 'Level informational (6) captures Emergencies through interface Up/Down Notifications (5).' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Syslog server misses port up/down alerts', clue: 'Trap level set to warnings (4), excluding notifications (5)', fix: 'Run logging trap informational (6) and service timestamps log datetime msec.' },
    ],
    relatedLabIds: ['PTL-0023', 'PTL-0085'],
    relatedTopicSlug: 'network-management',
    relatedReferenceSlug: 'snmp-syslog-ntp-aaa-cheat-sheet',
  },
  {
    slug: 'show-running-config',
    command: 'show running-config',
    category: 'Interfaces & L1/L2',
    mode: 'Privileged EXEC (#)',
    seoTitle: 'show running-config Explained — Filters (| section, | include, | begin) | NetWaypoint',
    description:
      'Inspect active RAM configuration cleanly in Cisco IOS using show running-config alongside pipe filters (| section, | include, | begin).',
    summary: 'Audit live device configuration stanzas quickly with IOS output filters and save checks.',
    syntax: ['show running-config', 'show running-config | section router ospf', 'show running-config interface Gi0/0'],
    sampleOutput: [
      {
        text: 'Router# show running-config | section router ospf',
        fields: [
          { id: 'run-sec', token: '| section router ospf', label: 'Section Pipe Filter', meaning: 'Isolates only the OSPF routing stanza without scrolling past hundreds of interface lines.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Changes lost after reload', clue: 'Running-config never copied to NVRAM startup-config', fix: 'Run copy running-config startup-config (wr) after verification.' },
    ],
    relatedLabIds: ['PTL-0008', 'PTL-0025', 'PTL-0053'],
    relatedTopicSlug: 'ios-show-commands',
    relatedReferenceSlug: 'cisco-ios-show-commands-cheat-sheet',
  },
  {
    slug: 'show-interfaces-switchport',
    command: 'show interfaces switchport',
    category: 'Switching, VLAN & STP',
    mode: 'Privileged EXEC (#)',
    seoTitle: 'show interfaces switchport Explained — Administrative vs Operational Mode | NetWaypoint',
    description:
      'Compare Administrative vs Operational Mode, DTP negotiation, Voice VLAN, Native VLAN, and trunking status with show interfaces switchport.',
    summary: 'Spot DTP mismatches (`dynamic auto` vs `trunk`), wrong Access VLANs, or missing Voice VLANs.',
    syntax: ['show interfaces GigabitEthernet0/1 switchport', 'show interfaces FastEthernet0/1 switchport'],
    sampleOutput: [
      {
        text: 'Administrative Mode: dynamic auto  |  Operational Mode: static access  |  Access Mode VLAN: 10 (Staff)',
        fields: [
          { id: 'swp-op', token: 'Operational Mode: static access', label: 'Effective Link Mode', meaning: 'Reveals what DTP actually negotiated regardless of what you intended.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Switchport stays static access even though peer trunks', clue: 'Both sides left as dynamic auto (DTP default on 2960)', fix: 'Hardcode switchport mode trunk and switchport nonegotiate.' },
    ],
    relatedLabIds: ['PTL-0009', 'PTL-0065', 'PTL-0095'],
    relatedTopicSlug: 'vlan',
    relatedReferenceSlug: 'vlan-configuration-reference',
  },
  {
    slug: 'show-ip-protocols',
    command: 'show ip protocols',
    category: 'Routing (OSPF & EIGRP)',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show ip protocols Explained — RID, Passive Interfaces, Networks & AD | NetWaypoint',
    description:
      'Verify active dynamic routing protocols, K-values, Router IDs, passive interfaces, advertised networks, and Administrative Distances.',
    summary: 'Inspect routing protocol parameters across OSPF, EIGRP, BGP, and passive interfaces from one command.',
    syntax: ['show ip protocols'],
    sampleOutput: [
      {
        text: 'Routing Protocol is "eigrp 100"  |  K1=1, K2=0, K3=1, K4=0, K5=0  |  Passive Interface(s): Gi0/0',
        fields: [
          { id: 'prot-k', token: 'K1=1, K2=0, K3=1, K4=0, K5=0', label: 'Metric Weights & Passive List', meaning: 'Both neighbors must match K-values; passive interfaces skip adjacency formation while still advertising their subnet.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Uplink router link fails to establish EIGRP/OSPF peer', clue: 'Transit interface listed under Passive Interface(s)', fix: 'Run no passive-interface <intf> under the routing process.' },
    ],
    relatedLabIds: ['PTL-0030', 'PTL-0070', 'PTL-0072', 'PTL-0077'],
    relatedTopicSlug: 'eigrp',
    relatedReferenceSlug: 'eigrp-configuration-and-troubleshooting-cheat-sheet',
  },
  {
    slug: 'show-vtp-status',
    command: 'show vtp status',
    category: 'Switching, VLAN & STP',
    mode: 'User / Privileged EXEC (#)',
    seoTitle: 'show vtp status Explained — VTP Mode, Domain & Revision Number Risk | NetWaypoint',
    description:
      'Audit Cisco VTP Operating Mode (Server, Client, Transparent), Domain Name, and Configuration Revision Number before plugging in switches.',
    summary: 'Check VTP operating mode, domain alignment, and configuration revision number to prevent VLAN database wipes.',
    syntax: ['show vtp status'],
    sampleOutput: [
      {
        text: 'VTP Operating Mode: Server  |  VTP Domain Name: CAMPUS  |  Configuration Revision: 4',
        fields: [
          { id: 'vtp-rev', token: 'Configuration Revision: 4', label: 'VTP Revision Number', meaning: 'Highest revision in a matching VTP domain overwrites every switch VLAN database unless Transparent or VTP Off.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'All campus VLANs suddenly vanished after lab switch replacement', clue: 'Used switch plugged in with higher VTP Configuration Revision', fix: 'Reset revision to 0 via vtp mode transparent before connecting or re-join cleanly.' },
    ],
    relatedLabIds: ['PTL-0080'],
    relatedTopicSlug: 'switching',
    relatedReferenceSlug: 'vlan-configuration-reference',
  },
  {
    slug: 'show-crypto-isakmp-sa',
    command: 'show crypto isakmp sa',
    category: 'Security & Management',
    mode: 'Privileged EXEC (#)',
    seoTitle: 'show crypto isakmp sa Explained — IPsec Phase 1 QM_IDLE & SA States | NetWaypoint',
    description:
      'Verify Site-to-Site IPsec VPN IKEv1 Phase 1 tunnels using show crypto isakmp sa and QM_IDLE state vs Phase 2 IPSec SAs.',
    summary: 'Verify IKEv1 Phase 1 security association state (`QM_IDLE ACTIVE`) and encrypted packet counters.',
    syntax: ['show crypto isakmp sa', 'show crypto ipsec sa'],
    sampleOutput: [
      {
        text: '203.0.113.2     203.0.113.1     QM_IDLE        1001 ACTIVE',
        fields: [
          { id: 'ike-qm', token: 'QM_IDLE        1001 ACTIVE', label: 'Phase 1 Established (QM_IDLE)', meaning: 'IKEv1 Phase 1 negotiated cleanly and awaits or supports active Phase 2 IPsec ESP tunnels.' },
        ],
      },
    ],
    faultPatterns: [
      { symptom: 'Tunnel stuck MM_NO_STATE or missing', clue: 'Pre-shared key mismatch, crypto map unapplied, or ACL blocks UDP 500', fix: 'Generate interesting traffic (`ping`), match ISAKMP policy & PSK, and inspect show crypto ipsec sa.' },
    ],
    relatedLabIds: ['PTL-0076'],
    relatedTopicSlug: 'wan-vpn',
    relatedReferenceSlug: 'gre-ipsec-vpn-reference',
  },
];

export function commandBySlug(slug: string): IosCommandGuide | undefined {
  return IOS_COMMAND_GUIDES.find((c) => c.slug === slug);
}
