export type PortProtocol = 'TCP' | 'UDP';
export type PortCategory = 'well-known' | 'registered' | 'dynamic-range';

export interface PortRecord {
  port: string;
  numericStart: number;
  numericEnd: number;
  protocol: PortProtocol;
  service: string;
  aliases: string[];
  category: PortCategory;
  description: string;
  isRange?: boolean;
}

export const PORT_DATASET_DATE = '2026-12-09 (IANA Service Name and Transport Protocol Port Number Registry snapshot)';
export const PORT_DATASET_SOURCE = 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml';

export const PORT_RECORDS: PortRecord[] = [
  { port: '20', numericStart: 20, numericEnd: 20, protocol: 'TCP', service: 'ftp-data', aliases: ['FTP Data'], category: 'well-known', description: 'File Transfer Protocol active data channel.' },
  { port: '21', numericStart: 21, numericEnd: 21, protocol: 'TCP', service: 'ftp', aliases: ['FTP Control'], category: 'well-known', description: 'File Transfer Protocol command and control channel (unencrypted).' },
  { port: '22', numericStart: 22, numericEnd: 22, protocol: 'TCP', service: 'ssh', aliases: ['SFTP', 'SCP'], category: 'well-known', description: 'Secure Shell encrypted remote CLI, tunneling, and file transfer.' },
  { port: '23', numericStart: 23, numericEnd: 23, protocol: 'TCP', service: 'telnet', aliases: ['Telnet'], category: 'well-known', description: 'Unencrypted legacy remote terminal access (prefer SSH).' },
  { port: '25', numericStart: 25, numericEnd: 25, protocol: 'TCP', service: 'smtp', aliases: ['SMTP'], category: 'well-known', description: 'Simple Mail Transfer Protocol for server-to-server email relay.' },
  { port: '49', numericStart: 49, numericEnd: 49, protocol: 'TCP', service: 'tacacs', aliases: ['TACACS+'], category: 'well-known', description: 'TACACS+ centralized AAA device administration.' },
  { port: '53', numericStart: 53, numericEnd: 53, protocol: 'UDP', service: 'domain', aliases: ['DNS'], category: 'well-known', description: 'Domain Name System standard queries and responses.' },
  { port: '53', numericStart: 53, numericEnd: 53, protocol: 'TCP', service: 'domain', aliases: ['DNS', 'AXFR', 'DNSSEC'], category: 'well-known', description: 'Domain Name System zone transfers and large/truncated DNS responses.' },
  { port: '67', numericStart: 67, numericEnd: 67, protocol: 'UDP', service: 'bootps', aliases: ['DHCP Server'], category: 'well-known', description: 'DHCPv4 / BOOTP server listening port (receives Discover/Request).' },
  { port: '68', numericStart: 68, numericEnd: 68, protocol: 'UDP', service: 'bootpc', aliases: ['DHCP Client'], category: 'well-known', description: 'DHCPv4 / BOOTP client listening port (receives Offer/ACK).' },
  { port: '69', numericStart: 69, numericEnd: 69, protocol: 'UDP', service: 'tftp', aliases: ['TFTP'], category: 'well-known', description: 'Trivial File Transfer Protocol used for lightweight IOS image/config backups.' },
  { port: '80', numericStart: 80, numericEnd: 80, protocol: 'TCP', service: 'http', aliases: ['HTTP', 'WWW'], category: 'well-known', description: 'Hypertext Transfer Protocol (cleartext web traffic).' },
  { port: '110', numericStart: 110, numericEnd: 110, protocol: 'TCP', service: 'pop3', aliases: ['POP3'], category: 'well-known', description: 'Post Office Protocol v3 mail retrieval.' },
  { port: '123', numericStart: 123, numericEnd: 123, protocol: 'UDP', service: 'ntp', aliases: ['NTP'], category: 'well-known', description: 'Network Time Protocol clock synchronization across routers and servers.' },
  { port: '143', numericStart: 143, numericEnd: 143, protocol: 'TCP', service: 'imap', aliases: ['IMAP4'], category: 'well-known', description: 'Internet Message Access Protocol mail retrieval.' },
  { port: '161', numericStart: 161, numericEnd: 161, protocol: 'UDP', service: 'snmp', aliases: ['SNMP Agent'], category: 'well-known', description: 'Simple Network Management Protocol polling (Get/Set requests).' },
  { port: '162', numericStart: 162, numericEnd: 162, protocol: 'UDP', service: 'snmptrap', aliases: ['SNMP Trap'], category: 'well-known', description: 'SNMP asynchronous trap and inform notifications.' },
  { port: '179', numericStart: 179, numericEnd: 179, protocol: 'TCP', service: 'bgp', aliases: ['BGP'], category: 'well-known', description: 'Border Gateway Protocol inter-AS routing peering.' },
  { port: '389', numericStart: 389, numericEnd: 389, protocol: 'TCP', service: 'ldap', aliases: ['LDAP'], category: 'well-known', description: 'Lightweight Directory Access Protocol directory queries.' },
  { port: '443', numericStart: 443, numericEnd: 443, protocol: 'TCP', service: 'https', aliases: ['HTTPS', 'TLS', 'SSL'], category: 'well-known', description: 'HTTP over TLS encrypted web traffic.' },
  { port: '443', numericStart: 443, numericEnd: 443, protocol: 'UDP', service: 'https', aliases: ['HTTP/3', 'QUIC'], category: 'well-known', description: 'QUIC transport carrying HTTP/3 encrypted web traffic.' },
  { port: '445', numericStart: 445, numericEnd: 445, protocol: 'TCP', service: 'microsoft-ds', aliases: ['SMB', 'CIFS'], category: 'well-known', description: 'Server Message Block file and printer sharing over TCP.' },
  { port: '514', numericStart: 514, numericEnd: 514, protocol: 'UDP', service: 'syslog', aliases: ['Syslog'], category: 'well-known', description: 'Syslog network device event and audit logging.' },
  { port: '546', numericStart: 546, numericEnd: 546, protocol: 'UDP', service: 'dhcpv6-client', aliases: ['DHCPv6 Client'], category: 'well-known', description: 'DHCPv6 client port for IPv6 stateful/stateless configuration.' },
  { port: '547', numericStart: 547, numericEnd: 547, protocol: 'UDP', service: 'dhcpv6-server', aliases: ['DHCPv6 Server'], category: 'well-known', description: 'DHCPv6 server and relay agent port.' },
  { port: '587', numericStart: 587, numericEnd: 587, protocol: 'TCP', service: 'submission', aliases: ['SMTP Submission'], category: 'well-known', description: 'Authenticated email client-to-server submission (usually STARTTLS).' },
  { port: '636', numericStart: 636, numericEnd: 636, protocol: 'TCP', service: 'ldaps', aliases: ['LDAPS'], category: 'well-known', description: 'LDAP over TLS encrypted directory access.' },
  { port: '993', numericStart: 993, numericEnd: 993, protocol: 'TCP', service: 'imaps', aliases: ['IMAPS'], category: 'well-known', description: 'IMAP over TLS encrypted mail access.' },
  { port: '995', numericStart: 995, numericEnd: 995, protocol: 'TCP', service: 'pop3s', aliases: ['POP3S'], category: 'well-known', description: 'POP3 over TLS encrypted mail retrieval.' },
  { port: '1812', numericStart: 1812, numericEnd: 1812, protocol: 'UDP', service: 'radius', aliases: ['RADIUS Auth'], category: 'registered', description: 'RADIUS authentication and authorization.' },
  { port: '1813', numericStart: 1813, numericEnd: 1813, protocol: 'UDP', service: 'radius-acct', aliases: ['RADIUS Accounting'], category: 'registered', description: 'RADIUS session accounting.' },
  { port: '3306', numericStart: 3306, numericEnd: 3306, protocol: 'TCP', service: 'mysql', aliases: ['MySQL', 'MariaDB'], category: 'registered', description: 'MySQL / MariaDB relational database protocol.' },
  { port: '3389', numericStart: 3389, numericEnd: 3389, protocol: 'TCP', service: 'ms-wbt-server', aliases: ['RDP'], category: 'registered', description: 'Remote Desktop Protocol primary TCP session.' },
  { port: '3389', numericStart: 3389, numericEnd: 3389, protocol: 'UDP', service: 'ms-wbt-server', aliases: ['RDP UDP'], category: 'registered', description: 'Remote Desktop Protocol low-latency UDP transport.' },
  { port: '5432', numericStart: 5432, numericEnd: 5432, protocol: 'TCP', service: 'postgresql', aliases: ['Postgres'], category: 'registered', description: 'PostgreSQL database wire protocol.' },
  { port: '5900', numericStart: 5900, numericEnd: 5900, protocol: 'TCP', service: 'rfb', aliases: ['VNC'], category: 'registered', description: 'Remote Framebuffer (VNC) desktop sharing.' },
  { port: '8080', numericStart: 8080, numericEnd: 8080, protocol: 'TCP', service: 'http-alt', aliases: ['HTTP Proxy'], category: 'registered', description: 'Common alternate HTTP and web proxy port.' },
  { port: '49152–65535', numericStart: 49152, numericEnd: 65535, protocol: 'TCP', service: 'dynamic-ephemeral', aliases: ['Ephemeral TCP'], category: 'dynamic-range', description: 'IANA Dynamic / Private ephemeral client source port range (RFC 6335).', isRange: true },
  { port: '49152–65535', numericStart: 49152, numericEnd: 65535, protocol: 'UDP', service: 'dynamic-ephemeral', aliases: ['Ephemeral UDP'], category: 'dynamic-range', description: 'IANA Dynamic / Private ephemeral UDP source port range (RFC 6335).', isRange: true },
];

export function filterPorts(
  query: string,
  protocol: 'ALL' | PortProtocol,
  kind: 'all' | 'individual' | 'ranges',
): PortRecord[] {
  const q = query.trim().toLowerCase();
  const qNum = /^[0-9]+$/.test(q) ? Number(q) : null;

  return PORT_RECORDS.filter((r) => {
    if (protocol !== 'ALL' && r.protocol !== protocol) return false;
    if (kind === 'individual' && r.isRange) return false;
    if (kind === 'ranges' && !r.isRange) return false;
    if (!q) return true;
    if (qNum !== null) {
      return qNum >= r.numericStart && qNum <= r.numericEnd;
    }
    const hay = [r.port, r.protocol, r.service, ...r.aliases, r.description].join(' ').toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
}
