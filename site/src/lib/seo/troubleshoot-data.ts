export interface TroubleshootStep {
  title: string;
  command: string;
  healthySign: string;
  faultIndicator: string;
  fixAction: string;
}

export interface TroubleshootPlaybook {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  symptom: string;
  osiLayer: string;
  steps: TroubleshootStep[];
  commonMistakes: string[];
  relatedLabIds: string[];
  relatedCommandSlugs: string[];
  relatedTopicSlug: string;
}

export const TROUBLESHOOT_PLAYBOOKS: TroubleshootPlaybook[] = [
  {
    slug: 'vlans-cannot-ping',
    title: 'VLANs cannot ping across switches or default gateway',
    seoTitle: 'VLANs Cannot Ping Each Other — Cisco Packet Tracer Troubleshooting Guide | NetWaypoint',
    description:
      'Step-by-step checklist to fix isolated VLANs in Packet Tracer: access port assignments, missing VLAN IDs in vlan.dat, 802.1Q trunk allowed lists, and ROAS.',
    symptom: 'PCs inside the same VLAN or different VLANs cannot ping across a switch uplink or reach their gateway.',
    osiLayer: 'Layer 2 (Switching) & Layer 3 (Inter-VLAN)',
    steps: [
      {
        title: 'Confirm VLAN exists and is active on every switch',
        command: 'show vlan brief',
        healthySign: 'Required VLAN ID displays active and contains the expected access ports.',
        faultIndicator: 'VLAN missing entirely or ports still assigned to VLAN 1.',
        fixAction: 'Create VLAN (`vlan 20`) and assign port (`switchport access vlan 20`).',
      },
      {
        title: 'Inspect inter-switch and router trunk links',
        command: 'show interfaces trunk',
        healthySign: 'Link shows 802.1q trunking, matching Native VLAN, and lists all needed VLANs.',
        faultIndicator: 'Uplink missing from output (DTP stuck access) or target VLAN missing from allowed list.',
        fixAction: 'Hardcode `switchport mode trunk` and `switchport trunk allowed vlan add <id>`.',
      },
      {
        title: 'Verify Router-on-a-Stick or SVI default gateway',
        command: 'show ip interface brief',
        healthySign: 'Subinterface (`Gi0/0.20`) or `Vlan20` SVI is `up/up` with the right subnet gateway IP.',
        faultIndicator: 'Parent physical interface `Gi0/0` is administratively down or wrong encapsulation dot1q ID.',
        fixAction: 'Run `no shutdown` on parent interface and match `encapsulation dot1Q <vlan-id>`.',
      },
    ],
    commonMistakes: [
      'Configuring `switchport trunk allowed vlan 30` without `add`, wiping VLANs 10 and 20.',
      'Creating a subinterface `Gi0/0.20` while forgetting `no shutdown` on physical parent `Gi0/0`.',
    ],
    relatedLabIds: ['PTL-0009', 'PTL-0010', 'PTL-0044', 'PTL-0097'],
    relatedCommandSlugs: ['show-vlan-brief', 'show-interfaces-trunk', 'show-ip-interface-brief'],
    relatedTopicSlug: 'vlan',
  },
  {
    slug: 'ospf-stuck-init-exstart',
    title: 'OSPF neighbor stuck in INIT, 2WAY, or EXSTART',
    seoTitle: 'OSPF Stuck in INIT or EXSTART — Adjacency Troubleshooting Playbook | NetWaypoint',
    description:
      'Diagnose why Cisco OSPF peers fail to reach FULL adjacency: mismatched area IDs, hello/dead timers, subnet masks, passive interfaces, or MTU.',
    symptom: 'OSPF neighbor never appears or hangs at INIT / EXSTART instead of progressing cleanly to FULL.',
    osiLayer: 'Layer 3 (OSPF Control Plane)',
    steps: [
      {
        title: 'Inspect neighbor state and Router ID uniqueness',
        command: 'show ip ospf neighbor',
        healthySign: 'Neighbor reaches FULL/DR, FULL/BDR, or FULL/- cleanly without resetting Dead Time.',
        faultIndicator: 'Neighbor absent, stuck in INIT (one-way hellos), or stuck EXSTART/EXCHANGE.',
        fixAction: 'Confirm bidirectional reachability on the transit subnet via direct interface ping.',
      },
      {
        title: 'Compare Area ID, Hello/Dead timers, and MTU on both peers',
        command: 'show ip protocols',
        healthySign: 'Area, Hello/Dead intervals (10/40), subnet mask, and MTU match on both ends; transit port is NOT passive.',
        faultIndicator: 'Transit uplink marked passive-interface or mismatched area/MTU.',
        fixAction: 'Run `no passive-interface <intf>` or align `ip mtu` and `ip ospf hello-interval`.',
      },
    ],
    commonMistakes: [
      'Applying `passive-interface default` without `no passive-interface` on router-to-router uplinks.',
      'Duplicate manual Router IDs on two OSPF peers.',
    ],
    relatedLabIds: ['PTL-0011', 'PTL-0030', 'PTL-0031', 'PTL-0098'],
    relatedCommandSlugs: ['show-ip-ospf-neighbor', 'show-ip-protocols', 'show-ip-route'],
    relatedTopicSlug: 'ospf',
  },
  {
    slug: 'dhcp-relay-no-ip',
    title: 'Hosts receive 169.254.x.x APIPA instead of DHCP lease',
    seoTitle: 'DHCP Relay Not Working in Packet Tracer — ip helper-address Fix | NetWaypoint',
    description:
      'Fix APIPA 169.254.x.x failures in multi-VLAN Packet Tracer topologies: ip helper-address placement, pool exclusions, and return routes.',
    symptom: 'Workstations time out during DHCP Discover and fall back to APIPA (169.254.x.x).',
    osiLayer: 'Layer 3 / UDP Application Service',
    steps: [
      {
        title: 'Check ip helper-address on the client-facing gateway',
        command: 'show running-config',
        healthySign: '`ip helper-address <dhcp-server-ip>` sits directly on the client VLAN SVI or subinterface.',
        faultIndicator: 'Helper configured on the server-side interface instead of client gateway, or wrong server IP.',
        fixAction: 'Apply `ip helper-address <server-ip>` onto the interface receiving client broadcasts.',
      },
      {
        title: 'Verify pool availability and active leases on DHCP server',
        command: 'show ip dhcp binding',
        healthySign: 'Pool matches client subnet mask/gateway and has unleased addresses remaining.',
        faultIndicator: 'Zero free leases (pool exhausted) or wrong default-router subnet.',
        fixAction: 'Verify network/mask/default-router inside `ip dhcp pool` and clear stale bindings if needed.',
      },
      {
        title: 'Check static return route from DHCP server back to client VLAN',
        command: 'show ip route',
        healthySign: 'DHCP server has a valid route back to the client subnet `giaddr` IP.',
        faultIndicator: 'DHCP server receives relayed Discover but drops Offer without a return path.',
        fixAction: 'Advertise client VLAN subnet or add a static return route on the DHCP server router.',
      },
    ],
    commonMistakes: [
      'Applying `ip helper-address` on the wrong router interface.',
      'Forgetting `ip dhcp excluded-address` for gateway and printer static IPs.',
    ],
    relatedLabIds: ['PTL-0012', 'PTL-0059', 'PTL-0097'],
    relatedCommandSlugs: ['show-ip-dhcp-binding', 'show-ip-route', 'show-running-config'],
    relatedTopicSlug: 'dhcp',
  },
  {
    slug: 'nat-pat-not-translating',
    title: 'NAT / PAT overload fails to translate internal traffic',
    seoTitle: 'NAT Overload Not Working in Cisco Packet Tracer — Troubleshooting Guide | NetWaypoint',
    description:
      'Fix PAT overload translation failures on Cisco IOS edge routers: inside/outside markings, NAT ACL matching, and WAN default route checks.',
    symptom: 'LAN hosts ping their local router LAN IP cleanly but cannot reach internet servers.',
    osiLayer: 'Layer 3 (Network Address Translation)',
    steps: [
      {
        title: 'Check live translation table and statistics',
        command: 'show ip nat translations',
        healthySign: 'Translated Inside Global -> Inside Local entries appear during ping/HTTP tests.',
        faultIndicator: 'Zero translations recorded despite active outbound host traffic.',
        fixAction: 'Verify `ip nat inside` on LAN/subinterface and `ip nat outside` on WAN exit.',
      },
      {
        title: 'Audit the NAT inside source ACL wildcard and edge default route',
        command: 'show access-lists',
        healthySign: 'Standard ACL matches the exact internal RFC 1918 subnet and `show ip route` has a valid WAN default route.',
        faultIndicator: 'Wrong ACL subnet/wildcard or missing `ip route 0.0.0.0 0.0.0.0 <isp-hop>`.',
        fixAction: 'Correct ACL permit statement and add WAN default route toward ISP.',
      },
    ],
    commonMistakes: [
      'Forgetting `overload` keyword at the end of `ip nat inside source list 1 interface Gi0/1 overload`.',
      'Tagging subinterfaces on ROAS with only one `ip nat inside`.',
    ],
    relatedLabIds: ['PTL-0020', 'PTL-0021', 'PTL-0083', 'PTL-0096'],
    relatedCommandSlugs: ['show-ip-nat-translations', 'show-access-lists', 'show-ip-route'],
    relatedTopicSlug: 'nat-pat',
  },
  {
    slug: 'ssh-connection-refused',
    title: 'SSH management fails or VTY refuses connections',
    seoTitle: 'Cisco SSH Connection Refused — VTY & RSA Troubleshooting | NetWaypoint',
    description:
      'Resolve SSH connection errors on Cisco switches and routers: domain name, RSA key length, VTY transport input, login local, and ACLs.',
    symptom: 'Admin workstation receives "Connection refused" or closes immediately when attempting SSH.',
    osiLayer: 'Layer 7 / Control Plane Management',
    steps: [
      {
        title: 'Confirm SSH version and RSA modulus state',
        command: 'show ip ssh',
        healthySign: 'Displays `SSH Enabled - version 2.0`.',
        faultIndicator: 'Displays SSH Disabled or version 1.99.',
        fixAction: 'Configure `ip domain-name`, `crypto key generate rsa modulus 2048`, and `ip ssh version 2`.',
      },
      {
        title: 'Inspect VTY transport input and authentication lines',
        command: 'show running-config',
        healthySign: '`line vty 0 15` uses `login local` and `transport input ssh`.',
        faultIndicator: '`transport input none` configured or missing local username/secret.',
        fixAction: 'Add `username admin secret <pass>`, `login local`, and `transport input ssh`.',
      },
    ],
    commonMistakes: [
      'Leaving `transport input telnet` only without `ssh`.',
      'Applying an `access-class` ACL on VTY lines that blocks management subnet.',
    ],
    relatedLabIds: ['PTL-0003', 'PTL-0004', 'PTL-0063'],
    relatedCommandSlugs: ['show-ip-ssh', 'show-running-config', 'show-access-lists'],
    relatedTopicSlug: 'network-security',
  },
  {
    slug: 'stp-blocked-unexpected-link',
    title: 'Spanning Tree blocks desired uplink or drops PCs via BPDU Guard',
    seoTitle: 'STP Blocked Unexpected Uplink — Spanning Tree Troubleshooting | NetWaypoint',
    description:
      'Debug STP/RSTP root placement, port cost changes, and BPDU Guard err-disabled ports in Cisco Packet Tracer.',
    symptom: 'Traffic routes through a slow switch path or access ports turn amber/err-disabled.',
    osiLayer: 'Layer 2 (Spanning Tree Protocol)',
    steps: [
      {
        title: 'Compare Root Bridge ID vs local Bridge ID',
        command: 'show spanning-tree',
        healthySign: 'Core distribution switch shows "This bridge is the root".',
        faultIndicator: 'Edge switch accidentally holds lowest priority/MAC and won root election.',
        fixAction: 'Set `spanning-tree vlan <ids> root primary` on the intended core switch.',
      },
      {
        title: 'Inspect interface states and err-disabled ports',
        command: 'show ip interface brief',
        healthySign: 'Desired uplinks show `up/up`; access ports forward immediately via PortFast.',
        faultIndicator: 'Access port shut down due to switch plugged into a BPDU Guard port.',
        fixAction: 'Remove rogue switch from access port, run `shutdown` then `no shutdown`.',
      },
    ],
    commonMistakes: [
      'Enabling `spanning-tree portfast` on an inter-switch trunk port.',
    ],
    relatedLabIds: ['PTL-0006', 'PTL-0046', 'PTL-0079', 'PTL-0081', 'PTL-0095'],
    relatedCommandSlugs: ['show-spanning-tree', 'show-interfaces-trunk', 'show-ip-interface-brief'],
    relatedTopicSlug: 'switching',
  },
  {
    slug: 'eigrp-neighbor-not-forming',
    title: 'EIGRP neighbor fails to form between connected routers',
    seoTitle: 'EIGRP Neighbor Not Forming — K-Values, AS & Passive Troubleshooting | NetWaypoint',
    description:
      'Troubleshoot missing EIGRP neighbors in Cisco IOS: AS number mismatch, K-value weights, passive interfaces, and wildcard statements.',
    symptom: 'Directly connected routers run EIGRP but show zero entries in `show ip eigrp neighbors`.',
    osiLayer: 'Layer 3 (EIGRP Control Plane)',
    steps: [
      {
        title: 'Inspect neighbors and console mismatch alerts',
        command: 'show ip eigrp neighbors',
        healthySign: 'Peer IP listed with non-zero Hold time and `Q Cnt = 0`.',
        faultIndicator: 'Table empty or neighbor flaps repeatedly.',
        fixAction: 'Ensure both interfaces ping each other on matching subnet masks first.',
      },
      {
        title: 'Verify AS number, K-values, and passive interfaces',
        command: 'show ip protocols',
        healthySign: 'Identical AS (`eigrp 100`), matching K-values (`1,0,1,0,0`), transit port active.',
        faultIndicator: 'K-values altered on one router (`metric weights`) or uplink listed under passive interfaces.',
        fixAction: 'Align K-values and remove passive flag from transit link.',
      },
    ],
    commonMistakes: [
      'Forgetting `no auto-summary` across discontiguous subnets.',
    ],
    relatedLabIds: ['PTL-0070', 'PTL-0071', 'PTL-0072'],
    relatedCommandSlugs: ['show-ip-eigrp-neighbors', 'show-ip-protocols', 'show-ip-eigrp-topology'],
    relatedTopicSlug: 'eigrp',
  },
  {
    slug: 'ipv6-slaac-no-address',
    title: 'IPv6 host fails to configure SLAAC GUA or DNS server',
    seoTitle: 'IPv6 SLAAC Not Assigning Address or DNS — Troubleshooting | NetWaypoint',
    description:
      'Resolve IPv6 SLAAC failures in Cisco Packet Tracer: missing ipv6 unicast-routing, prefix length not /64, or missing O flag for stateless DHCPv6.',
    symptom: 'Host has only an FE80:: link-local IPv6 address or receives IPv6 GUA without DNS server info.',
    osiLayer: 'Layer 3 (IPv6 NDP & DHCPv6)',
    steps: [
      {
        title: 'Verify router global unicast routing and GUA prefix length',
        command: 'show ipv6 interface brief',
        healthySign: 'Router LAN interface shows `FE80::` and `/64` Global Unicast Address (`2001:...`).',
        faultIndicator: 'Global `ipv6 unicast-routing` omitted (router ignores Router Solicitations).',
        fixAction: 'Issue `ipv6 unicast-routing` globally and confirm interface prefix is `/64`.',
      },
      {
        title: 'Verify Stateless DHCPv6 O-flag when DNS fails',
        command: 'show running-config',
        healthySign: '`ipv6 nd other-config-flag` and `ipv6 dhcp server <pool>` bound to the LAN interface.',
        faultIndicator: 'RA sets neither DNS RDNSS nor O flag with DHCPv6 pool.',
        fixAction: 'Add `ipv6 nd other-config-flag` and `ipv6 dhcp server STATELESS_DNS`.',
      },
    ],
    commonMistakes: [
      'Configuring `/65` or `/80` prefix on a SLAAC LAN (SLAAC requires `/64` interface prefixes).',
    ],
    relatedLabIds: ['PTL-0026', 'PTL-0033', 'PTL-0091', 'PTL-0093'],
    relatedCommandSlugs: ['show-ipv6-interface-brief', 'show-ipv6-route', 'show-running-config'],
    relatedTopicSlug: 'ipv6',
  },
  {
    slug: 'port-security-err-disabled',
    title: 'Switch access port disabled (`err-disabled`) by Port Security',
    seoTitle: 'Switch Port Err-Disabled Recovery — Port Security Troubleshooting | NetWaypoint',
    description:
      'Identify and recover Cisco switchports locked in err-disabled state after MAC violation or BPDU Guard triggers.',
    symptom: 'Access port link turns red/amber and stops passing all user frames cleanly.',
    osiLayer: 'Layer 2 (Access Security)',
    steps: [
      {
        title: 'Confirm SecurityViolation counter and violation mode',
        command: 'show port-security',
        healthySign: 'CurrentAddr <= MaxSecureAddr and SecurityViolation count is 0.',
        faultIndicator: 'SecurityViolation > 0 with Security Action Shutdown.',
        fixAction: 'Disconnect unauthorized device or increase allowed MAC maximum cleanly.',
      },
      {
        title: 'Bounce interface cleanly after remediation',
        command: 'show ip interface brief',
        healthySign: 'Interface transitions from down/down (`err-disabled`) to `up/up`.',
        faultIndicator: 'Interface remains down until manually bounced.',
        fixAction: 'Enter interface config mode and issue `shutdown` then `no shutdown`.',
      },
    ],
    commonMistakes: [
      'Running `no shutdown` directly without running `shutdown` first (IOS requires shut -> no shut).',
    ],
    relatedLabIds: ['PTL-0007', 'PTL-0040', 'PTL-0099'],
    relatedCommandSlugs: ['show-port-security', 'show-ip-interface-brief', 'show-mac-address-table'],
    relatedTopicSlug: 'network-security',
  },
  {
    slug: 'etherchannel-not-bundling',
    title: 'EtherChannel ports suspended (`s`) or stand-alone (`I`)',
    seoTitle: 'EtherChannel Not Forming — LACP P/I/s Flag Troubleshooting | NetWaypoint',
    description:
      'Fix broken LACP/PAgP EtherChannels by aligning channel modes (`active`/`passive`), speeds, duplex, and trunk allowed VLANs.',
    symptom: 'Only one uplink passes traffic while partner links show suspended or stand-alone.',
    osiLayer: 'Layer 2 (Link Aggregation)',
    steps: [
      {
        title: 'Inspect member port bundling flags',
        command: 'show etherchannel summary',
        healthySign: 'Port-channel shows `(SU)`/`(RU)` and members show `(P)`.',
        faultIndicator: 'Members display `(I)` stand-alone or `(s)` suspended.',
        fixAction: 'Set at least one peer to LACP `active` and align speed/duplex/trunk config identically.',
      },
    ],
    commonMistakes: [
      'Mixing `mode on` with LACP `active` across two switches.',
    ],
    relatedLabIds: ['PTL-0017', 'PTL-0078', 'PTL-0095'],
    relatedCommandSlugs: ['show-etherchannel-summary', 'show-interfaces-trunk', 'show-spanning-tree'],
    relatedTopicSlug: 'switching',
  },
  {
    slug: 'acl-blocking-return-traffic',
    title: 'ACL blocks legitimate return replies or breaks routing updates',
    seoTitle: 'ACL Blocking Return Traffic — Extended ACL & Implicit Deny Fix | NetWaypoint',
    description:
      'Debug overly broad Cisco IOS ACLs that silently drop return TCP replies (`established`) or block routing control protocols.',
    symptom: 'Users lose connectivity or management immediately after an Extended ACL is bound to an interface.',
    osiLayer: 'Layer 3/4 (Packet Filtering)',
    steps: [
      {
        title: 'Inspect hit counters and wildcard inversion',
        command: 'show access-lists',
        healthySign: 'Expected permit/deny ACEs show increments without absorbing legitimate traffic into implicit deny.',
        faultIndicator: 'Subnet mask used instead of wildcard mask or missing explicit `permit` statement.',
        fixAction: 'Verify wildcard bits (`255 - mask`), add `established` where needed, and add explicit final permits.',
      },
    ],
    commonMistakes: [
      'Forgetting that OSPF/EIGRP packets blocked by inbound interface ACLs drop dynamic neighbors.',
    ],
    relatedLabIds: ['PTL-0013', 'PTL-0041', 'PTL-0042', 'PTL-0062', 'PTL-0099'],
    relatedCommandSlugs: ['show-access-lists', 'show-ip-interface-brief'],
    relatedTopicSlug: 'access-control-lists',
  },
  {
    slug: 'hsrp-split-brain-failover',
    title: 'HSRP dual-Active or fails to fail back after primary recovery',
    seoTitle: 'HSRP Split Brain & Preempt Troubleshooting | NetWaypoint',
    description:
      'Fix HSRP active/standby gateway anomalies: preemption missing, VLAN trunk blocking hellos, or mismatched standby group numbers.',
    symptom: 'Clients intermittently lose default gateway ARP or primary router stays Standby after rebooting.',
    osiLayer: 'Layer 2 / Layer 3 (FHRP)',
    steps: [
      {
        title: 'Check HSRP states, priority, and preempt `P` flag',
        command: 'show standby brief',
        healthySign: 'One router Active, one Standby, matching Virtual IP, and `P` flag set on primary.',
        faultIndicator: 'Active listed as local on BOTH routers or `P` absent.',
        fixAction: 'Configure `standby <grp> preempt` on primary and restore trunk path between gateways.',
      },
    ],
    commonMistakes: [
      'Forgetting `standby <grp> track <wan-intf> decrement <val>` when WAN uplink fails.',
    ],
    relatedLabIds: ['PTL-0032', 'PTL-0082'],
    relatedCommandSlugs: ['show-standby-brief', 'show-interfaces-trunk'],
    relatedTopicSlug: 'fhrp-redundancy',
  },
  {
    slug: 'dns-resolution-failing',
    title: 'Hosts ping servers by IP cleanly but fail hostname resolution',
    seoTitle: 'DNS Resolution Failing While IP Ping Works — Troubleshooting | NetWaypoint',
    description:
      'Isolate DNS server IP mismatches, missing A/MX records, UDP/TCP port 53 ACL blocks, and DHCP DNS option typos.',
    symptom: 'PCs ping `192.168.50.10` directly but browsing `intranet.local` fails Host Name Unresolved.',
    osiLayer: 'Layer 7 (DNS / DHCP Option 6)',
    steps: [
      {
        title: 'Audit DHCP server DNS option and server reachability',
        command: 'show ip dhcp binding',
        healthySign: 'Client received correct DNS server IP matching the active DNS service host.',
        faultIndicator: 'Wrong DNS IP handed out in DHCP pool (`dns-server`) or static PC config.',
        fixAction: 'Fix `dns-server <ip>` under `ip dhcp pool`, renew client lease (`ipconfig /renew`).',
      },
      {
        title: 'Confirm ACLs do not block UDP/TCP port 53',
        command: 'show access-lists',
        healthySign: 'Traffic to DNS server UDP 53 is permitted explicitly before deny rules.',
        faultIndicator: 'Extend ACL deny rule increments on DNS traffic.',
        fixAction: 'Insert `permit udp any host <dns-ip> eq domain` ahead of deny rules.',
      },
    ],
    commonMistakes: [
      'Enabling HTTP on the server without toggling DNS Service ON and adding A records.',
    ],
    relatedLabIds: ['PTL-0022', 'PTL-0060', 'PTL-0094', 'PTL-0096'],
    relatedCommandSlugs: ['show-ip-dhcp-binding', 'show-access-lists'],
    relatedTopicSlug: 'ip-services',
  },
  {
    slug: 'wireless-ap-not-joining-wlc',
    title: 'Lightweight AP fails to join WLC over CAPWAP',
    seoTitle: 'Lightweight AP Not Joining WLC — CAPWAP & DHCP Option 43 Fix | NetWaypoint',
    description:
      'Troubleshoot Cisco CAPWAP AP discovery across VLANs: DHCP Option 43 hex/IP payload, reachability to WLC management IP, and NTP clock sync.',
    symptom: 'LAP boots on access port but never registers under Wireless LAN Controller AP list.',
    osiLayer: 'Layer 3 / UDP 5246–5247 (CAPWAP)',
    steps: [
      {
        title: 'Verify AP management VLAN DHCP lease & routing to WLC',
        command: 'show ip dhcp binding',
        healthySign: 'AP receives lease in AP-mgmt VLAN and can reach WLC management subnet.',
        faultIndicator: 'Switch port connecting LAP sits in wrong VLAN or lacks DHCP Option 43.',
        fixAction: 'Assign LAP switchport to AP management VLAN and set `option 43 ip <wlc-ip>` in DHCP pool.',
      },
    ],
    commonMistakes: [
      'Putting the WLC trunk native VLAN or management VLAN out of sync with the switch trunk.',
    ],
    relatedLabIds: ['PTL-0066', 'PTL-0089'],
    relatedCommandSlugs: ['show-ip-dhcp-binding', 'show-interfaces-trunk', 'show-ntp-status'],
    relatedTopicSlug: 'wireless',
  },
  {
    slug: 'gre-tunnel-up-down',
    title: 'GRE Tunnel flaps (`%TUN-5-RECURDOWN`) or stays `up/down`',
    seoTitle: 'GRE Tunnel Up/Down or Recursive Routing Loop Fix | NetWaypoint',
    description:
      'Diagnose and stop GRE recursive routing loops (%TUN-5-RECURDOWN) and missing tunnel source/destination underlay reachability.',
    symptom: 'GRE `Tunnel0` fails to stay `up/up` or flaps every few seconds once OSPF is enabled.',
    osiLayer: 'Layer 3 Overlay (GRE)',
    steps: [
      {
        title: 'Confirm physical underlay reachability for tunnel destination',
        command: 'show ip route',
        healthySign: 'Tunnel destination WAN IP resolves via physical WAN next-hop—never via `Tunnel0`.',
        faultIndicator: 'OSPF advertises the outer WAN prefix across `Tunnel0` causing recursive routing.',
        fixAction: 'Exclude outer WAN link subnet from OSPF `network` or advertise only LAN/Tunnel prefixes.',
      },
    ],
    commonMistakes: [
      'Advertising `0.0.0.0 255.255.255.255` into OSPF over GRE, sucking the underlay endpoint into the tunnel.',
    ],
    relatedLabIds: ['PTL-0074', 'PTL-0075'],
    relatedCommandSlugs: ['show-ip-route', 'show-ip-interface-brief', 'show-ip-ospf-neighbor'],
    relatedTopicSlug: 'wan-vpn',
  },
  {
    slug: 'dual-stack-default-gateway',
    title: 'Dual-stack workstation reaches IPv4 internet but drops IPv6',
    seoTitle: 'Dual-Stack IPv6 Failing While IPv4 Works — Troubleshooting | NetWaypoint',
    description:
      'Isolate partial IPv6 breaks in dual-stack networks: IPv6 routing table checks, ACLv6 rules, and link-local static route exit interfaces.',
    symptom: 'Workstations load IPv4 services cleanly while IPv6 pings fail past the first hop.',
    osiLayer: 'Layer 3 Dual-Stack (IPv4 + IPv6)',
    steps: [
      {
        title: 'Inspect IPv6 RIB across every hop in both directions',
        command: 'show ipv6 route',
        healthySign: 'Both forward and return `/64` prefixes present with valid next hops.',
        faultIndicator: 'Static `ipv6 route` uses `fe80::` next hop without exit interface, or return route missing.',
        fixAction: 'Specify `ipv6 route <prefix> <exit-intf> fe80::<peer>` and verify OSPFv3 adjacencies.',
      },
      {
        title: 'Audit IPv6 traffic filters (`ipv6 traffic-filter`)',
        command: 'show access-lists',
        healthySign: 'IPv6 ACL permits Neighbor Discovery (`permit icmp any any nd-na` / `nd-ns`) alongside data.',
        faultIndicator: 'IPv6 ACL blocks ICMPv6 NDP packets, breaking MAC resolution.',
        fixAction: 'Permit ICMPv6 Neighbor Discovery ahead of explicit IPv6 denies.',
      },
    ],
    commonMistakes: [
      'Dropping ALL ICMPv6 in an IPv6 ACL—unlike IPv4 ARP, IPv6 NDP runs inside ICMPv6.',
    ],
    relatedLabIds: ['PTL-0027', 'PTL-0062', 'PTL-0092', 'PTL-0100', 'PTL-0101'],
    relatedCommandSlugs: ['show-ipv6-route', 'show-ipv6-ospf-neighbor', 'show-access-lists'],
    relatedTopicSlug: 'ipv6-routing',
  },
];

export function troubleshootBySlug(slug: string): TroubleshootPlaybook | undefined {
  return TROUBLESHOOT_PLAYBOOKS.find((t) => t.slug === slug);
}
