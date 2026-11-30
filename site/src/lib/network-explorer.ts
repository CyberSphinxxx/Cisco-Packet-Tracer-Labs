/** Original, deterministic teaching sequences. No network requests or simulator claims. */
import { extraConversations } from './network-conversations';
export type DeviceId = 'client' | 'switch' | 'router' | 'dns' | 'web' | 'dhcp' | 'laptop' | 'ap' | 'firewall' | 'internet' | 'peer' | 'monitor' | 'files';
export type DeviceKind = 'client' | 'switch' | 'router' | 'server' | 'laptop' | 'access-point' | 'firewall' | 'cloud';
export type SceneId = 'office' | 'wireless' | 'edge' | 'published' | 'campus' | 'management' | 'ipv6' | 'dmz';
export type ConversationCategory = 'Foundations' | 'Services' | 'Security' | 'Operations';
export interface KnowledgeCheck { question: string; choices: string[]; answer: number; explanation: string }

export interface NetworkDevice {
  id: DeviceId;
  name: string;
  diagramLabel?: string;
  kind: DeviceKind;
  label: string;
  role: string;
  description: string;
  address: string;
  detail: string;
  labSlug: string;
  x: number;
  y: number;
}

export const networkDevices: NetworkDevice[] = [
  { id: 'client', name: 'Workstation', diagramLabel: 'Client PC', kind: 'client', label: 'PC-01', role: 'The conversation starts here',
    description: 'Your computer asks for an address, looks up names, and sends requests. It uses its subnet mask to decide whether a destination is local or needs the default gateway.',
    address: '192.0.2.10 /24', detail: 'Gateway 192.0.2.1 · DNS 198.51.100.53', labSlug: 'default-gateway-troubleshooting', x: 12, y: 43 },
  { id: 'switch', name: 'Access switch', kind: 'switch', label: 'SW-01', role: 'Connect devices on one LAN',
    description: 'The switch learns source MAC addresses and forwards Ethernet frames toward the destination port. Broadcasts are flooded to the other ports in the same VLAN.',
    address: 'Layer 2 · one VLAN', detail: 'An IP address is not needed to forward frames.', labSlug: 'mac-learning-and-arp', x: 36, y: 43 },
  { id: 'router', name: 'Router', kind: 'router', label: 'R-01', role: 'Reach a different network',
    description: 'The router forwards IP packets between the LAN and the service network. It checks its routing table and can apply an access control list (ACL) to permit or deny traffic.',
    address: '192.0.2.1 /24', detail: 'Service interface 198.51.100.1 /24', labSlug: 'router-interface-configuration', x: 59, y: 43 },
  { id: 'dns', name: 'DNS server', kind: 'server', label: 'DNS-01', role: 'Turn a name into an address',
    description: 'The Domain Name System (DNS) lets the client look up portal.example. This server already has its A record and returns the web server’s IPv4 address.',
    address: '198.51.100.53 /24', detail: 'portal.example → 198.51.100.80 · UDP 53 here', labSlug: 'dns-records-and-http-web-services', x: 83, y: 28 },
  { id: 'web', name: 'Web server', kind: 'server', label: 'WEB-01', role: 'Answer a browser’s request',
    description: 'The web server listens for HTTP requests and returns a response. This example uses plain HTTP so the request is easy to follow; public websites should use HTTPS.',
    address: '198.51.100.80 /24', detail: 'HTTP · TCP 80 · gateway 198.51.100.1', labSlug: 'dns-records-and-http-web-services', x: 83, y: 77 },
  { id: 'dhcp', name: 'DHCP server', kind: 'server', label: 'DHCP-01', role: 'Lend the client its settings',
    description: 'Dynamic Host Configuration Protocol (DHCP) leases an address and provides settings such as the subnet mask, gateway, and DNS server. This server is on the client’s LAN.',
    address: '192.0.2.5 /24', detail: 'Leases 192.0.2.10 · UDP server 67 / client 68', labSlug: 'dhcp-server-and-relay', x: 36, y: 81 },
  { id: 'laptop', name: 'Laptop', kind: 'laptop', label: 'LT-01', role: 'Connect without a cable', description: 'A wireless client joins an access point before sending IP traffic. In the publishing and DMZ scenes, this laptop instead represents an external user on a different network.', address: '192.0.2.20 /24', detail: 'Wi-Fi station · gateway 192.0.2.1', labSlug: 'wpa2-wireless-lan-fundamentals', x: 12, y: 68 },
  { id: 'ap', name: 'Access point', diagramLabel: 'Wi-Fi AP', kind: 'access-point', label: 'AP-01', role: 'Bridge radio and Ethernet', description: 'An access point connects wireless stations to the wired LAN. Association and link security happen before normal IP traffic. The AP bridges frames; it does not automatically act as a router.', address: 'Layer 2 · wireless bridge', detail: 'SSID Studio-Lab · WPA2-Personal in this lesson', labSlug: 'wpa2-wireless-lan-fundamentals', x: 36, y: 68 },
  { id: 'firewall', name: 'Firewall', kind: 'firewall', label: 'FW-01', role: 'Enforce a boundary', description: 'A firewall applies policy between network zones. In this model it permits HTTPS to a DMZ web server, tracks the allowed connection, and blocks an unsolicited SSH connection.', address: 'Outside 203.0.113.2', detail: 'Inside 192.0.2.1 · DMZ 198.51.100.1', labSlug: 'dmz-services-with-edge-acl-policy', x: 59, y: 43 },
  { id: 'internet', name: 'Provider network', diagramLabel: 'Provider', kind: 'cloud', label: 'WAN', role: 'Represent the networks in between', description: 'The cloud stands for routed provider infrastructure. It is a visual abstraction, not one physical device or a real Internet connection. Its internal routers are omitted.', address: 'Documentation-only WAN', detail: '203.0.113.0/24 and 198.51.100.0/24 examples', labSlug: 'ipv4-dynamic-pat-at-the-edge', x: 83, y: 28 },
  { id: 'peer', name: 'Second workstation', diagramLabel: 'Peer PC', kind: 'client', label: 'PC-02', role: 'Show a second conversation', description: 'A second client makes shared addresses and VLAN boundaries easier to see. It lives in the same LAN for PAT, and in VLAN 20 for the inter-VLAN lesson.', address: '192.0.2.11 /24', detail: 'Independent host and source port', labSlug: 'vlan-segmentation-and-access-ports', x: 12, y: 81 },
  { id: 'monitor', name: 'Monitoring server', diagramLabel: 'Monitor', kind: 'server', label: 'OPS-01', role: 'Keep time and collect events', description: 'This server provides two distinct services: NTP for clock synchronization and syslog for event collection. A log arriving does not mean NTP has synchronized, and the services use different ports.', address: '198.51.100.123 /24', detail: 'NTP UDP 123 · traditional syslog UDP 514 here', labSlug: 'ntp-and-syslog-network-monitoring', x: 83, y: 28 },
  { id: 'files', name: 'File server', kind: 'server', label: 'FILE-01', role: 'Store a configuration backup', description: 'The file server accepts a small TFTP backup in the operations lesson. TFTP has no built-in authentication or encryption, so this example belongs on an isolated trusted lab network.', address: '198.51.100.69 /24', detail: 'TFTP starts at UDP 69; the server then chooses a transfer port', labSlug: 'tftp-configuration-backup-and-restore', x: 83, y: 77 },
];

export interface NetworkStep {
  title: string;
  protocol: string;
  description: string;
  packet: string;
  routes: DeviceId[][];
  blocked?: boolean;
  clientAddress?: string;
  transport?: string;
}

export interface NetworkScenario {
  id: string;
  label: string;
  title: string;
  summary: string;
  assumptions: string;
  result: string;
  labSlug: string;
  steps: NetworkStep[];
  category?: ConversationCategory;
  sceneId?: SceneId;
  difficulty?: 'Start here' | 'Build on it';
  concept?: string;
  check?: KnowledgeCheck;
  command?: string;
  source?: { label: string; href: string };
  deviceConfig?: Partial<Record<DeviceId, { address?: string; detail?: string }>>;
  zoneLabels?: { left?: [string, string]; right?: [string, string] };
}

const toDns: DeviceId[] = ['client', 'switch', 'router', 'dns'];
const fromDns: DeviceId[] = ['dns', 'router', 'switch', 'client'];
const toWeb: DeviceId[] = ['client', 'switch', 'router', 'web'];
const fromWeb: DeviceId[] = ['web', 'router', 'switch', 'client'];

export const networkScenarios: NetworkScenario[] = [
  {
    id: 'web', label: 'Open a website', title: 'From a name to a web page',
    summary: 'Follow a DNS lookup, a TCP connection, and the HTTP conversation that brings a page back to your browser.',
    assumptions: 'The client already has an IP configuration. ARP caches and switch MAC tables are ready. DNS answers from an existing record. TCP closing, retransmissions, and the final data acknowledgments are omitted. Links show logical reachability; service-side switching is abstracted.',
    result: 'Page received. DNS found the address; TCP carried the HTTP request and response.', labSlug: 'dns-records-and-http-web-services',
    steps: [
      { title: 'Ask DNS for the address', protocol: 'DNS query', description: 'The client asks for the A record of portal.example. Because the DNS server is on another subnet, the frame goes to the gateway through the access switch.', packet: '192.0.2.10 → 198.51.100.53 · UDP 53 · A portal.example', routes: [toDns] },
      { title: 'Receive the DNS answer', protocol: 'DNS answer', description: 'The DNS server replies with 198.51.100.80. DNS provides the address; the browser still needs a connection to the web server.', packet: '198.51.100.53 → 192.0.2.10 · A = 198.51.100.80', routes: [fromDns] },
      { title: 'Start the TCP connection', protocol: 'TCP SYN', description: 'The client sends a SYN to TCP port 80 on the web server. The router forwards the packet to the service network.', packet: '192.0.2.10 → 198.51.100.80 · TCP destination 80 · SYN', routes: [toWeb] },
      { title: 'The server accepts', protocol: 'TCP SYN-ACK', description: 'The listening web server replies with SYN-ACK, acknowledging the client’s request and sharing its own initial sequence number.', packet: '198.51.100.80 → 192.0.2.10 · TCP source 80 · SYN-ACK', routes: [fromWeb] },
      { title: 'Confirm the connection', protocol: 'TCP ACK', description: 'The client acknowledges the server. The three-way handshake is complete, so the browser can send its request.', packet: '192.0.2.10 → 198.51.100.80 · TCP destination 80 · ACK', routes: [toWeb] },
      { title: 'Request the page', protocol: 'HTTP GET', description: 'The browser sends GET / with Host: portal.example over the established TCP connection. DNS is no longer on the path for this request.', packet: '192.0.2.10 → 198.51.100.80 · HTTP GET / · Host: portal.example', routes: [toWeb] },
      { title: 'Return the page', protocol: 'HTTP 200 OK', description: 'The web server returns a successful HTTP response and the page content. The router and switch carry it back to the client.', packet: '198.51.100.80 → 192.0.2.10 · HTTP 200 OK + page content', routes: [fromWeb] },
    ],
  },
  {
    id: 'dhcp', label: 'Get an IP address', title: 'A new device joins the LAN',
    summary: 'Watch Discover, Offer, Request, and Acknowledge turn an unconfigured workstation into a connected client.',
    assumptions: 'One DHCP server, on the same VLAN as the client; no relay is needed. The client requests broadcast replies, so Offer and ACK are broadcasts in this example. The switch also floods broadcasts toward the router; the router does not forward them into the service network. Other DHCP messages and duplicate-address checks are omitted.',
    result: 'Lease received: 192.0.2.10 /24, gateway 192.0.2.1, DNS 198.51.100.53.', labSlug: 'dhcp-server-and-relay',
    steps: [
      { title: 'Discover a DHCP server', protocol: 'DHCP Discover', description: 'With no leased address, the client broadcasts a Discover. The switch floods it within the VLAN, reaching the DHCP server and the router’s LAN interface.', packet: '0.0.0.0:68 → 255.255.255.255:67 · broadcast', routes: [['client', 'switch', 'dhcp'], ['client', 'switch', 'router']] },
      { title: 'Offer an address', protocol: 'DHCP Offer', description: 'The server offers 192.0.2.10. It broadcasts the reply as requested by this client. An offer proposes an address; the lease is not accepted yet.', packet: '192.0.2.5:67 → 255.255.255.255:68 · offered 192.0.2.10', routes: [['dhcp', 'switch', 'client'], ['dhcp', 'switch', 'router']] },
      { title: 'Request the offered lease', protocol: 'DHCP Request', description: 'The client broadcasts its selected server and requested address. This also tells any other DHCP servers which offer it chose.', packet: '0.0.0.0:68 → 255.255.255.255:67 · requests 192.0.2.10', routes: [['client', 'switch', 'dhcp'], ['client', 'switch', 'router']] },
      { title: 'Acknowledge the lease', protocol: 'DHCP ACK', description: 'The server confirms the lease, subnet mask, gateway, and DNS settings. After the omitted address checks, the client can use 192.0.2.10.', packet: '192.0.2.5:67 → 255.255.255.255:68 · mask /24 · gateway 192.0.2.1', routes: [['dhcp', 'switch', 'client'], ['dhcp', 'switch', 'router']] },
    ],
  },
  {
    id: 'ping', label: 'Find the gateway', title: 'An IP address needs a MAC address',
    summary: 'See why ARP comes before a local ping when the workstation does not yet know its gateway’s Ethernet address.',
    assumptions: 'The client has an IP configuration but no ARP entry for 192.0.2.1. All LAN devices share one VLAN. The gateway answers ICMP. ARP is confined to the LAN; it is not routed to the DNS or web server.',
    result: 'Gateway reachable. ARP resolved its MAC address, and the ICMP echo received a reply.', labSlug: 'mac-learning-and-arp',
    steps: [
      { title: 'Broadcast an ARP request', protocol: 'ARP request', description: 'The client asks “Who has 192.0.2.1?” using an Ethernet broadcast. The switch floods the request to the router and DHCP server. Only the router owns the requested address.', packet: 'Ethernet destination FF:FF:FF:FF:FF:FF · Who has 192.0.2.1?', routes: [['client', 'switch', 'router'], ['client', 'switch', 'dhcp']] },
      { title: 'Learn the gateway’s MAC', protocol: 'ARP reply', description: 'The gateway replies directly to the client with its MAC address. The client caches this IP-to-MAC mapping; the switch learns from the source MAC addresses.', packet: '192.0.2.1 is at 02:00:00:00:00:01 · unicast reply', routes: [['router', 'switch', 'client']] },
      { title: 'Send an echo request', protocol: 'ICMP Echo Request', description: 'The client can now place the ping packet into a frame addressed to the gateway’s MAC. The IP destination is the gateway itself, so it does not forward this ping to the service network.', packet: '192.0.2.10 → 192.0.2.1 · ICMP type 8', routes: [['client', 'switch', 'router']] },
      { title: 'Receive an echo reply', protocol: 'ICMP Echo Reply', description: 'The router sends an echo reply back to the client through the switch. This illustrates local gateway reachability, not Internet connectivity.', packet: '192.0.2.1 → 192.0.2.10 · ICMP type 0', routes: [['router', 'switch', 'client']] },
    ],
  },
  {
    id: 'acl', label: 'Block a request', title: 'A route exists. A policy says no.',
    summary: 'Follow a web connection attempt until an access control list on the router stops it from reaching the server.',
    assumptions: 'The client already knows the web server’s IP address and the gateway’s MAC. An inbound extended IPv4 ACL on the router’s LAN interface denies TCP from 192.0.2.10 to 198.51.100.80 port 80. Other traffic is outside this example. A silent drop is illustrated; no rejection response is generated.',
    result: 'Request dropped at the router. The web server received nothing; the client would eventually time out.', labSlug: 'named-extended-ipv4-acl-for-server-access',
    steps: [
      { title: 'Try to open a connection', protocol: 'TCP SYN', description: 'The workstation sends a TCP SYN toward 198.51.100.80 port 80. Its Ethernet frame reaches the access switch first.', packet: '192.0.2.10 → 198.51.100.80 · TCP destination 80 · SYN', routes: [['client', 'switch']] },
      { title: 'Forward to the gateway', protocol: 'Ethernet forwarding', description: 'The switch forwards the frame toward the router using the gateway’s MAC address. Layer 2 forwarding does not override the router’s IP access policy.', packet: 'IP destination remains 198.51.100.80 · next hop 192.0.2.1', routes: [['switch', 'router']] },
      { title: 'Match the deny rule', protocol: 'ACL · DROP', description: 'The router’s inbound ACL matches the source, destination, protocol, and port. It drops the packet before forwarding. There is no packet on the router-to-web-server link.', packet: 'deny tcp host 192.0.2.10 host 198.51.100.80 eq 80', routes: [['switch', 'router']], blocked: true },
    ],
  },
  ...extraConversations,
];

export const networkLinks: [DeviceId, DeviceId][] = [
  ['client', 'switch'], ['switch', 'router'], ['router', 'dns'], ['router', 'web'], ['switch', 'dhcp'],
];

export interface NetworkScene {
  title: string;
  nodes: DeviceId[];
  links: [DeviceId, DeviceId][];
  positions?: Partial<Record<DeviceId, [number, number]>>;
  config?: Partial<Record<DeviceId, { address?: string; detail?: string }>>;
  left: [string, string];
  right: [string, string];
}

export const networkScenes: Record<SceneId, NetworkScene> = {
  office: { title: 'Small office network', nodes: ['client', 'switch', 'router', 'dns', 'web', 'dhcp'], links: networkLinks, left: ['LOCAL NETWORK', '192.0.2.0/24'], right: ['SERVICE NETWORK', '198.51.100.0/24'] },
  wireless: { title: 'Wireless access network', nodes: ['laptop', 'ap', 'switch', 'router', 'web', 'dns'], links: [['laptop', 'ap'], ['ap', 'switch'], ['switch', 'router'], ['router', 'web'], ['router', 'dns']], positions: { laptop: [12, 69], ap: [36, 69], switch: [59, 69], router: [59, 28], web: [83, 28], dns: [83, 78] }, left: ['WIRELESS + ACCESS', '192.0.2.0/24'], right: ['ROUTED SERVICES', '198.51.100.0/24'] },
  edge: { title: 'Two clients, one WAN address', nodes: ['client', 'peer', 'switch', 'router', 'internet', 'web'], links: [['client', 'switch'], ['peer', 'switch'], ['switch', 'router'], ['router', 'internet'], ['internet', 'web']], positions: { client: [12, 28], peer: [12, 78], switch: [36, 48], router: [59, 48] }, config: { router: { address: 'Inside 192.0.2.1 /24', detail: 'Outside 203.0.113.2 · PAT enabled' } }, left: ['INSIDE HOSTS', '192.0.2.0/24'], right: ['OUTSIDE NETWORK', 'WAN 203.0.113.2'] },
  published: { title: 'Publish an inside service', nodes: ['laptop', 'internet', 'router', 'switch', 'web'], links: [['laptop', 'internet'], ['internet', 'router'], ['router', 'switch'], ['switch', 'web']], positions: { laptop: [12, 46], internet: [35, 46], router: [59, 46], switch: [59, 79], web: [83, 79] }, config: { laptop: { address: '198.51.100.10 /24', detail: 'External client · destination 203.0.113.80' }, router: { address: 'Inside 192.0.2.1 /24', detail: 'Static NAT 203.0.113.80 ↔ 192.0.2.80' }, web: { address: '192.0.2.80 /24', detail: 'Inside web service · TCP 80' } }, left: ['EXTERNAL CLIENT', '198.51.100.10'], right: ['INSIDE SERVER', '192.0.2.80'] },
  campus: { title: 'VLANs and routed services', nodes: ['client', 'peer', 'switch', 'router', 'dhcp', 'web'], links: [['client', 'switch'], ['peer', 'switch'], ['switch', 'router'], ['router', 'dhcp'], ['router', 'web']], positions: { client: [12, 28], peer: [12, 78], switch: [36, 49], router: [59, 49], dhcp: [83, 28] }, config: { client: { address: '192.0.2.10 /25 · VLAN 10', detail: 'Gateway 192.0.2.1' }, peer: { address: '192.0.2.130 /25 · VLAN 20', detail: 'Gateway 192.0.2.129' }, router: { address: 'VLAN 10 .1 · VLAN 20 .129', detail: '192.0.2.0/25 and 192.0.2.128/25 · 802.1Q trunk' }, dhcp: { address: '198.51.100.5 /24', detail: 'Remote DHCP server · relay 192.0.2.1' }, switch: { address: 'VLAN 10 + VLAN 20', detail: 'Access ports plus an 802.1Q trunk to R-01' } }, left: ['TWO ACCESS VLANS', 'VLAN 10 / VLAN 20'], right: ['ROUTED SERVICES', '198.51.100.0/24'] },
  management: { title: 'The operations network', nodes: ['client', 'switch', 'router', 'monitor', 'files'], links: [['client', 'switch'], ['switch', 'router'], ['router', 'monitor'], ['router', 'files']], config: { switch: { address: 'Management 192.0.2.2 /24', detail: 'SSH enabled · gateway 192.0.2.1' } }, left: ['MANAGEMENT LAN', '192.0.2.0/24'], right: ['OPERATIONS SERVICES', '198.51.100.0/24'] },
  ipv6: { title: 'IPv6 neighbor discovery', nodes: ['client', 'switch', 'router', 'web'], links: [['client', 'switch'], ['switch', 'router'], ['router', 'web']], config: { client: { address: '2001:db8:1::10 /64', detail: 'Link-local fe80::10 · router fe80::1' }, router: { address: 'fe80::1 · LAN interface', detail: 'Prefixes 2001:db8:1::/64 and 2001:db8:2::/64' }, web: { address: '2001:db8:2::80 /64', detail: 'ICMPv6 enabled in this example' } }, left: ['IPV6 LOCAL LINK', '2001:db8:1::/64'], right: ['IPV6 SERVICE LINK', '2001:db8:2::/64'] },
  dmz: { title: 'A firewall between three zones', nodes: ['laptop', 'internet', 'firewall', 'web', 'files', 'client'], links: [['laptop', 'internet'], ['internet', 'firewall'], ['firewall', 'web'], ['firewall', 'files'], ['client', 'firewall']], positions: { laptop: [12, 35], internet: [36, 35], firewall: [59, 49], web: [83, 28], files: [83, 78], client: [36, 81] }, config: { laptop: { address: '203.0.113.10 /24', detail: 'Outside client · routed example, NAT omitted' }, web: { address: '198.51.100.80 /24', detail: 'DMZ HTTPS server · TCP 443 allowed' } }, left: ['OUTSIDE + INSIDE', 'Policy separates zones'], right: ['DMZ SERVICES', '198.51.100.0/24'] },
};

export const conversationCategories: ConversationCategory[] = ['Foundations', 'Services', 'Security', 'Operations'];
export const categoryColors: Record<ConversationCategory, string> = { Foundations: '#7ce8bd', Services: '#86cfff', Security: '#ffbd93', Operations: '#c7b6ff' };
const originalChecks: Record<string, KnowledgeCheck> = {
  web: { question: 'Once DNS has answered, which server receives the HTTP request?', choices: ['The DNS server', 'The web server', 'The DHCP server'], answer: 1, explanation: 'DNS returns the address. The browser then opens a separate connection to the web server.' },
  dhcp: { question: 'Which message confirms the client’s lease?', choices: ['Discover', 'Offer', 'ACK'], answer: 2, explanation: 'The Offer proposes settings. The ACK confirms the lease after the client requests it.' },
  ping: { question: 'What does ARP find for a local IPv4 neighbor?', choices: ['A MAC address', 'A DNS name', 'A TCP port'], answer: 0, explanation: 'ARP maps an IPv4 address on the local link to its Ethernet MAC address.' },
  acl: { question: 'When this router silently drops the SYN, what reaches the web server?', choices: ['An HTTP error', 'The original SYN', 'Nothing from this attempt'], answer: 2, explanation: 'The matching deny stops forwarding. No HTTP request reaches the server, so it cannot produce an HTTP error.' },
};
export function scenarioCategory(scenario: NetworkScenario): ConversationCategory { return scenario.category ?? (scenario.id === 'acl' ? 'Security' : scenario.id === 'web' ? 'Services' : 'Foundations'); }
export function scenarioScene(scenario: NetworkScenario): NetworkScene { return networkScenes[scenario.sceneId ?? 'office']; }
export function scenarioCheck(scenario: NetworkScenario): KnowledgeCheck { return scenario.check ?? originalChecks[scenario.id]; }
export function deviceConfiguration(device: NetworkDevice, scene: NetworkScene, scenario?: NetworkScenario) { return { address: device.address, detail: device.detail, ...scene.config?.[device.id], ...scenario?.deviceConfig?.[device.id] }; }
export function devicePosition(id: DeviceId, scene: NetworkScene): [number, number] { const device = networkDevices.find((d) => d.id === id)!; return scene.positions?.[id] ?? [device.x, device.y]; }
export function packetProfile(step: NetworkStep) {
  const text = `${step.protocol} ${step.packet}`;
  const linkOnly = /ARP|Association|WPA2|EAPOL/i.test(step.protocol);
  const transport = step.transport ?? (linkOnly ? 'No TCP or UDP header' : /ICMP|Router Solicitation|Router Advertisement|Neighbor/i.test(text) ? 'ICMP / ICMPv6 (no TCP or UDP)' : /UDP|DNS|DHCP|NTP|Syslog|TFTP/i.test(text) ? 'UDP' : 'TCP');
  return { layer: linkOnly ? 'Link layer' : /ICMP|Router Solicitation|Router Advertisement|Neighbor/i.test(text) ? 'Network layer' : /TCP|Ethernet|802\.1Q|PAT|NAT|ACL|DROP|Policy/i.test(step.protocol) ? 'Forwarding / transport' : 'Application layer', transport, network: linkOnly ? 'Local-link exchange' : /2001:db8|fe80::|ff02::/i.test(text) ? 'IPv6' : 'IPv4', delivery: /broadcast|255\.255\.255\.255|FF:FF:FF/i.test(text) ? 'Broadcast' : /multicast|ff02::/i.test(text) ? 'Multicast' : 'Unicast' };
}

/** Coordinates share the diagram's 1000×560 viewBox. */
export function routePoints(route: DeviceId[], scene: NetworkScene = networkScenes.office): { x: number; y: number }[] {
  return route.map((id) => {
    const [x, y] = devicePosition(id, scene);
    return { x: x * 10, y: y * 5.6 };
  });
}

/** Constant speed across unequal link lengths, including broadcast branches. */
export function packetKeyframes(route: DeviceId[], scene: NetworkScene = networkScenes.office): Keyframe[] {
  const points = routePoints(route, scene);
  const lengths = points.map((p, i) => i === 0 ? 0 : Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y));
  const total = lengths.reduce((a, b) => a + b, 0);
  let distance = 0;
  return points.map((point, i) => {
    distance += lengths[i];
    return { transform: `translate(${point.x}px, ${point.y}px)`, offset: total ? distance / total : 0 };
  });
}
