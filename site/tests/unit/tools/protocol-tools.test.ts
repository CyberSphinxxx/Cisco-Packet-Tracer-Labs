import { describe, expect, it } from 'vitest';
import {
  calculateMtuMss,
  convertJsonOrYaml,
  evaluateWifiChannelPlan,
  generateIpv6AclConfig,
  generateMonitoringConfig,
  getPacketHeaderSpec,
} from '../../../src/lib/tools/protocol-tools';

describe('T37-T42 protocol, wireless, automation, and monitoring engines', () => {
  it('T37 computes GRE and IPsec tunnel MTU and TCP MSS accurately', () => {
    const gre = calculateMtuMss({
      linkMtu: 1500,
      innerIpVersion: 'ipv4',
      tcpTimestamps: false,
      dot1qCount: 0,
      pppoe: false,
      gre: true,
      ipsec: 'none',
      vxlan: false,
    });
    expect(gre.ok).toBe(true);
    if (!gre.ok) return;
    expect(gre.data.tunnelOverheadBytes).toBe(24);
    expect(gre.data.effectiveIpMtu).toBe(1476);
    expect(gre.data.effectiveTcpMss).toBe(1436);

    const greSec = calculateMtuMss({
      linkMtu: 1500,
      innerIpVersion: 'ipv4',
      tcpTimestamps: true,
      dot1qCount: 1,
      pppoe: false,
      gre: true,
      ipsec: 'esp-tunnel',
      vxlan: false,
    });
    expect(greSec.ok && greSec.data.effectiveIpMtu).toBe(1414);
    expect(greSec.ok && greSec.data.effectiveTcpMss).toBe(1374);
    expect(greSec.ok && greSec.data.tcpPayloadBytes).toBe(1362);
  });

  it('T38 returns complete bit layouts for L2-L4 protocol headers', () => {
    const ipv4 = getPacketHeaderSpec('ipv4');
    expect(ipv4.minBytes).toBe(20);
    expect(ipv4.fields.some((f) => f.name.includes('TTL'))).toBe(true);
    const tcp = getPacketHeaderSpec('tcp');
    expect(tcp.minBytes).toBe(20);
  });

  it('T39 validates non-overlapping 2.4 GHz 1/6/11 vs overlapping 1/3 plans and 5 GHz DFS', () => {
    const clean = evaluateWifiChannelPlan([
      { id: '1', label: 'AP1', band: '2.4GHz', channel: 1, widthMhz: 20 },
      { id: '2', label: 'AP2', band: '2.4GHz', channel: 6, widthMhz: 20 },
      { id: '3', label: 'AP3', band: '2.4GHz', channel: 11, widthMhz: 20 },
    ]);
    expect(clean.ok && clean.data.conflicts).toHaveLength(0);

    const bad = evaluateWifiChannelPlan([
      { id: '1', label: 'AP1', band: '2.4GHz', channel: 1, widthMhz: 20 },
      { id: '2', label: 'AP2', band: '2.4GHz', channel: 3, widthMhz: 20 },
      { id: '3', label: 'AP5G', band: '5GHz', channel: 52, widthMhz: 40 },
    ]);
    expect(bad.ok).toBe(true);
    if (!bad.ok) return;
    expect(bad.data.conflicts).toHaveLength(1);
    expect(bad.data.dfsApLabels).toHaveLength(1);
  });

  it('T40 round-trips JSON <-> safe YAML subset cleanly and rejects tabs', () => {
    const src = { device: 'Branch-SW1', vlans: [{ id: 10, name: 'Staff', active: true }] };
    const toY = convertJsonOrYaml('json-to-yaml', JSON.stringify(src));
    expect(toY.ok).toBe(true);
    if (!toY.ok) return;
    expect(toY.data.yaml).toContain('device: Branch-SW1');

    const back = convertJsonOrYaml('yaml-to-json', toY.data.yaml);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(JSON.parse(back.data.formattedJson)).toEqual(src);

    const tabErr = convertJsonOrYaml('yaml-to-json', '\tdevice: R1');
    expect(tabErr.ok).toBe(false);
  });

  it('T41 generates Syslog trap threshold lists, NTP, and SNMPv3 authPriv', () => {
    const res = generateMonitoringConfig({
      collectorIp: '10.0.1.100',
      ntpServerIp: '10.0.1.100',
      trapLevel: 4,
      sourceInterface: 'Loopback0',
      snmpMode: 'v3-authpriv',
      snmpGroupOrComm: 'NETOPS',
      snmpV3User: 'ADMIN',
      snmpAuthPass: 'AuthSecret99',
      snmpPrivPass: 'PrivSecret99',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.capturedLevels).toHaveLength(5); // 0..4
    expect(res.warnings?.length ?? 0).toBeGreaterThan(0); // warns level 5 missed
    expect(res.data.commands.join('\n')).toContain('priv aes 128 PrivSecret99');
  });

  it('T42 generates IPv6 named ACLs with mandatory NDP ns/na guardrails', () => {
    const res = generateIpv6AclConfig({
      name: 'V6_IN',
      includeNdpGuardrails: true,
      permitAnyRemainder: false,
      applyInterface: 'Gi0/0',
      applyDirection: 'in',
      rules: [{ action: 'permit', protocol: 'tcp', sourceCidrOrAny: 'any', destCidrOrAny: '2001:db8:10::100', dstPort: '443' }],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const cli = res.data.commands.join('\n');
    expect(cli).toContain('permit icmp any any nd-ns');
    expect(cli).toContain('permit icmp any any nd-na');
    expect(cli).toContain('ipv6 traffic-filter V6_IN in');
  });
});
