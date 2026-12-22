export type LintSeverity = 'error' | 'warning' | 'info';

export interface IosLintFinding {
  id: string;
  severity: LintSeverity;
  line: number | null;
  title: string;
  explanation: string;
  fixCli: string;
}

export interface IosLintResult {
  hostname: string;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  findings: IosLintFinding[];
}

function isValidWildcardOctets(octs: number[]): boolean {
  if (octs.length !== 4 || octs.some((o) => o < 0 || o > 255)) return false;
  const val = ((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0;
  // Contiguous prefix wildcard must look like 0*1* (inverse of 1*0* subnet mask), so (val + 1) & val === 0 unless val === 0
  return ((val + 1) & val) === 0;
}

export function lintIosConfig(raw: string): { ok: true; data: IosLintResult } | { ok: false; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, message: 'Paste a Cisco IOS running-config block to analyze.' };

  const lines = raw.split(/\r?\n/);
  const findings: IosLintFinding[] = [];
  let hostname = 'Device';

  interface LintIntf {
    name: string;
    startLine: number;
    hasIp: boolean;
    hasShutdown: boolean;
    hasDot1qEncap: boolean;
    isTrunk: boolean;
    hasNativeVlan: boolean;
  }

  let currentIntf: LintIntf | null = null;
  const interfaces: LintIntf[] = [];

  let hasIpv6Addr = false;
  let hasIpv6Unicast = false;
  let hasNatRule = false;
  let hasNatInside = false;
  let hasNatOutside = false;
  let hasPasswordEnc = false;
  let hasPlainPassword = false;
  let hasDomainName = false;
  let inVty = false;
  const vtyBlocks: { line: number; range: string; transport: string }[] = [];
  let inOspf = false;
  let ospfPassiveDefault = false;
  let ospfHasNoPassive = false;
  let inDhcpPool = false;
  let dhcpPoolName = '';
  let hasDhcpPool = false;
  let hasDhcpExcluded = false;

  const flushIntf = () => {
    if (currentIntf) {
      interfaces.push(currentIntf);
      currentIntf = null;
    }
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1;
    const rawLine = lines[idx];
    const line = rawLine.trim();
    if (!line || line.startsWith('!')) {
      if (line === '!') {
        flushIntf();
        inVty = false;
        inOspf = false;
        inDhcpPool = false;
      }
      continue;
    }

    if (!/^\s/.test(rawLine)) {
      flushIntf();
      inVty = false;
      inOspf = false;
      inDhcpPool = false;
    }
    const hostM = /^hostname\s+(\S+)/i.exec(line);
    if (hostM) hostname = hostM[1];

    if (/^service\s+password-encryption/i.test(line)) hasPasswordEnc = true;
    if (/^ip\s+domain[- ]name\s+\S+/i.test(line)) hasDomainName = true;
    if (/^ipv6\s+unicast-routing/i.test(line)) hasIpv6Unicast = true;
    if (/^ip\s+dhcp\s+excluded-address\s+/i.test(line)) hasDhcpExcluded = true;
    if (/^ip\s+nat\s+inside\s+source\b/i.test(line)) hasNatRule = true;

    if (/^(?:enable\s+password|username\s+\S+(?:\s+privilege\s+\d+)?\s+password|password)\s+(?![5789]\s)/i.test(line)) {
      hasPlainPassword = true;
    }

    if (/^interface\s+/i.test(line)) {
      flushIntf();
      inVty = false;
      inOspf = false;
      inDhcpPool = false;
      currentIntf = {
        name: line.slice('interface '.length).trim(),
        startLine: lineNum,
        hasIp: false,
        hasShutdown: false,
        hasDot1qEncap: false,
        isTrunk: false,
        hasNativeVlan: false,
      };
      continue;
    }

    if (currentIntf && /^\s+/.test(rawLine)) {
      if (/^ip\s+address\s+\d+/i.test(line)) currentIntf.hasIp = true;
      if (/^ipv6\s+address\s+/i.test(line)) hasIpv6Addr = true;
      if (/^shutdown\b/i.test(line)) currentIntf.hasShutdown = true;
      if (/^no\s+shutdown\b/i.test(line)) currentIntf.hasShutdown = false;
      if (/^no\s+ip\s+address$/i.test(line)) currentIntf.hasIp = false;
      if (/^ip\s+nat\s+inside\b/i.test(line)) hasNatInside = true;
      if (/^ip\s+nat\s+outside\b/i.test(line)) hasNatOutside = true;
      if (/^switchport\s+mode\s+trunk\b/i.test(line)) currentIntf.isTrunk = true;
      if (/^switchport\s+trunk\s+encapsulation\s+dot1q\b/i.test(line)) currentIntf.hasDot1qEncap = true;
      if (/^switchport\s+trunk\s+native\s+vlan\b/i.test(line)) currentIntf.hasNativeVlan = true;
      const allowedNoAdd = /^switchport\s+trunk\s+allowed\s+vlan\s+(?!add\b|remove\b|except\b|none\b|all\b)(\d[\d,-]*)/i.exec(
        line,
      );
      if (allowedNoAdd) {
        findings.push({
          id: `trunk-allowed-${lineNum}`,
          severity: 'info',
          line: lineNum,
          title: `Trunk allowed VLAN overwrites list on ${currentIntf.name}`,
          explanation: 'Omitting "add" replaces all previously allowed VLANs on this trunk interface.',
          fixCli: `switchport trunk allowed vlan add ${allowedNoAdd[1]}`,
        });
      }
      continue;
    }

    if (/^line\s+vty\b/i.test(line)) {
      flushIntf();
      inVty = true;
      vtyBlocks.push({ line: lineNum, range: line, transport: '' });
      inOspf = false;
      inDhcpPool = false;
      continue;
    }
    if (inVty && /^\s+/.test(rawLine)) {
      if (/^(?:(?:no|default)\s+)?transport\s+input\b/i.test(line)) {
        vtyBlocks[vtyBlocks.length - 1].transport = line.toLowerCase().replace(/\s+/g, ' ');
      }
      continue;
    }

    if (/^router\s+ospf\b/i.test(line)) {
      flushIntf();
      inOspf = true;
      inVty = false;
      inDhcpPool = false;
      continue;
    }
    if (inOspf && /^\s+/.test(rawLine)) {
      if (/^passive-interface\s+default\b/i.test(line)) ospfPassiveDefault = true;
      if (/^no\s+passive-interface\b/i.test(line)) ospfHasNoPassive = true;
      const netM = /^network\s+\S+\s+(\d+\.\d+\.\d+\.\d+)\s+area\b/i.exec(line);
      if (netM) {
        const octs = netM[1].split('.').map(Number);
        if (!isValidWildcardOctets(octs)) {
          findings.push({
            id: `ospf-wc-${lineNum}`,
            severity: 'error',
            line: lineNum,
            title: `Non-contiguous / invalid OSPF wildcard mask "${netM[1]}"`,
            explanation:
              'OSPF network statements require inverse wildcard bits (such as 0.0.0.255 for /24), NOT a subnet mask like 255.255.255.0.',
            fixCli: 'network <network-ip> <inverse-wildcard> area <area-id>',
          });
        }
      }
      continue;
    }

    if (/^ip\s+dhcp\s+pool\s+(\S+)/i.test(line)) {
      flushIntf();
      inDhcpPool = true;
      hasDhcpPool = true;
      dhcpPoolName = line.split(/\s+/).slice(-1)[0];
      continue;
    }
    if (inDhcpPool && !/^\s+/.test(rawLine)) {
      inDhcpPool = false;
    }

    const aclRuleM = /^\s*(access-list\s+\d+\s+(?:permit|deny)\s+.*|(?:\d+\s+)?(?:permit|deny)\s+.*)/i.exec(rawLine);
    if (aclRuleM) {
      const ips = rawLine.match(/\b(\d+\.\d+\.\d+\.\d+)\s+(\d+\.\d+\.\d+\.\d+)\b/g) ?? [];
      for (const pair of ips) {
        const wc = pair.split(/\s+/)[1];
        const octs = wc.split('.').map(Number);
        if (octs[0] === 255 && octs[1] === 255 && octs[3] === 0) {
          findings.push({
            id: `acl-mask-${lineNum}`,
            severity: 'warning',
            line: lineNum,
            title: `ACL wildcard "${wc}" resembles a subnet mask`,
            explanation:
              'A wildcard can intentionally select scattered addresses. Check whether this rule should match a contiguous subnet before changing it.',
            fixCli: `! If matching a subnet was intended, review ${octs.map((o) => 255 - o).join('.')} in place of ${wc}`,
          });
        }
      }
    }
  }
  flushIntf();

  for (const intf of interfaces) {
    if (intf.hasIp && intf.hasShutdown) {
      findings.push({
        id: `shut-${intf.startLine}`,
        severity: 'error',
        line: intf.startLine,
        title: `Configured interface ${intf.name} is still administratively shutdown`,
        explanation: 'The interface has an IPv4 address, but the shutdown command keeps it administratively down.',
        fixCli: `interface ${intf.name}\n no shutdown`,
      });
    }
    if (intf.isTrunk && !intf.hasNativeVlan) {
      findings.push({
        id: `native-${intf.startLine}`,
        severity: 'info',
        line: intf.startLine,
        title: `Trunk ${intf.name} uses default Native VLAN 1`,
        explanation:
          'Use the same dedicated native VLAN on both trunk endpoints. Keep user access ports out of it and verify which VLANs the trunk allows.',
        fixCli: `interface ${intf.name}\n switchport trunk native vlan 99`,
      });
    }
  }

  if (hasIpv6Addr && !hasIpv6Unicast) {
    findings.push({
      id: 'ipv6-unicast',
      severity: 'error',
      line: null,
      title: 'Missing global "ipv6 unicast-routing"',
      explanation:
        'Interfaces have IPv6 addresses assigned, but the router will neither forward IPv6 packets nor send SLAAC Router Advertisements until ipv6 unicast-routing is enabled.',
      fixCli: 'configure terminal\n ipv6 unicast-routing',
    });
  }

  if (hasNatRule && (!hasNatInside || !hasNatOutside)) {
    findings.push({
      id: 'nat-roles',
      severity: 'error',
      line: null,
      title: 'Incomplete NAT inside / outside interface assignment',
      explanation: `PAT/NAT rules require both "ip nat inside" (${hasNatInside ? 'found' : 'MISSING'}) on LAN gateways and "ip nat outside" (${hasNatOutside ? 'found' : 'MISSING'}) on WAN exit interfaces.`,
      fixCli: 'interface <lan-if>\n ip nat inside\ninterface <wan-if>\n ip nat outside',
    });
  }

  if (hasDhcpPool && !hasDhcpExcluded) {
    findings.push({
      id: 'dhcp-excl',
      severity: 'warning',
      line: null,
      title: `DHCP pool "${dhcpPoolName}" configured without "ip dhcp excluded-address"`,
      explanation:
        'Without excluded addresses, IOS may lease the router default-gateway IP to a host and trigger duplicate IP conflicts.',
      fixCli: 'ip dhcp excluded-address <first-static-ip> <last-static-ip>',
    });
  }

  if (ospfPassiveDefault && !ospfHasNoPassive) {
    findings.push({
      id: 'ospf-passive',
      severity: 'warning',
      line: null,
      title: 'OSPF "passive-interface default" has no exceptions',
      explanation: 'All OSPF interfaces are passive, preventing Hello neighbor adjacencies from forming with upstream routers.',
      fixCli: 'router ospf <pid>\n no passive-interface <transit-uplink>',
    });
  }

  for (const block of vtyBlocks) {
    if (block.transport === 'transport input ssh' || block.transport === 'transport input none') continue;
    findings.push({
      id: `vty-ssh-${block.line}`,
      severity: 'warning',
      line: block.line,
      title: block.range + (/\b(telnet|all)\b/.test(block.transport) ? ' allows Telnet' : ' needs a transport review'),
      explanation: 'Check SSH reachability and local authentication before restricting remote access.',
      fixCli: `${hasDomainName ? '' : '! Configure the lab domain and SSH keys first\n'}${block.range}\n transport input ssh`,
    });
  }

  if (hasPlainPassword && !hasPasswordEnc) {
    findings.push({
      id: 'pw-enc',
      severity: 'warning',
      line: null,
      title: 'Cleartext passwords detected without "service password-encryption"',
      explanation:
        'Remove plaintext credentials from shared configurations. IOS service password-encryption only obscures supported values and does not secure an exported configuration.',
      fixCli: '! Review credential storage locally. Replace exposed passwords before sharing any configuration.',
    });
  }

  const errorCount = findings.filter((f) => f.severity === 'error').length;
  const warningCount = findings.filter((f) => f.severity === 'warning').length;
  const infoCount = findings.filter((f) => f.severity === 'info').length;

  return {
    ok: true,
    data: { hostname, errorCount, warningCount, infoCount, findings },
  };
}
