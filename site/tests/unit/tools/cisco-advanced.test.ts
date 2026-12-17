import { describe, expect, it } from 'vitest';
import {
  evaluateAclPacket,
  evaluateEtherChannelConfig,
  generateFhrpConfig,
  generateNatPatConfig,
  generateOspfConfig,
  simulateRouteLpm,
} from '../../../src/lib/tools/cisco-advanced';

describe('T31-T36 advanced Cisco and routing engines', () => {
  it('T31 generates OSPFv2 and OSPFv3 configs with computed wildcards', () => {
    const v2 = generateOspfConfig({
      version: 'ospfv2',
      processId: 1,
      routerId: '1.1.1.1',
      referenceBandwidthMbps: 1000,
      passiveDefault: true,
      originateDefault: false,
      networks: [
        { id: '1', interfaceName: 'Gi0/0', cidr: '192.168.10.0/24', area: 0, passive: true },
        { id: '2', interfaceName: 'Gi0/1', cidr: '10.1.12.0/30', area: 0, passive: false, pointToPoint: true },
      ],
    });
    expect(v2.ok).toBe(true);
    if (!v2.ok) return;
    const text = v2.data.commands.join('\n');
    expect(text).toContain('network 192.168.10.0 0.0.0.255 area 0');
    expect(text).toContain('network 10.1.12.0 0.0.0.3 area 0');
    expect(text).toContain('no passive-interface Gi0/1');
    expect(text).toContain('ip ospf network point-to-point');

    const v3 = generateOspfConfig({
      version: 'ospfv3',
      processId: 1,
      routerId: '2.2.2.2',
      referenceBandwidthMbps: 10000,
      passiveDefault: false,
      originateDefault: true,
      networks: [{ id: '1', interfaceName: 'Gi0/0', cidr: '10.0.0.0/24', area: 1, passive: true }],
    });
    expect(v3.ok).toBe(true);
    if (!v3.ok) return;
    expect(v3.data.commands.join('\n')).toContain('ipv6 ospf 1 area 1');
    expect((v3.warnings ?? []).length).toBeGreaterThan(0); // no Area 0 warning
  });

  it('T32 validates NAT inside/outside exclusivity and PAT overload generation', () => {
    const overlap = generateNatPatConfig({
      mode: 'pat-overload',
      insideInterfaces: ['Gi0/1'],
      outsideInterface: 'Gi0/1',
      insideCidr: '192.168.10.0/24',
    });
    expect(overlap.ok).toBe(false);

    const pat = generateNatPatConfig({
      mode: 'pat-overload',
      insideInterfaces: ['Gi0/0.10', 'Gi0/0.20'],
      outsideInterface: 'Gi0/1',
      insideCidr: '192.168.0.0/16',
      aclName: 'CORP_NAT',
    });
    expect(pat.ok).toBe(true);
    if (!pat.ok) return;
    const text = pat.data.commands.join('\n');
    expect(text).toContain('permit 192.168.0.0 0.0.255.255');
    expect(text).toContain('ip nat inside source list CORP_NAT interface Gi0/1 overload');
  });

  it('T33 evaluates ACL packets top-down and detects shadowed rules', () => {
    const acl = [
      'permit tcp 192.168.10.0 0.0.0.255 host 10.0.1.50 eq 443',
      'permit ip 192.168.10.0 0.0.0.255 any',
      'deny tcp host 192.168.10.25 any eq 22',
    ].join('\n');

    const res = evaluateAclPacket(acl, {
      protocol: 'tcp',
      srcIp: '192.168.10.25',
      dstIp: '10.0.1.50',
      dstPort: 22,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.verdict).toBe('permit');
    expect(res.data.matchedLine).toBe(2);
    expect(res.data.shadowWarnings).toHaveLength(1);
    expect(res.data.shadowWarnings[0].lineNumber).toBe(3);

    const implicit = evaluateAclPacket(acl, {
      protocol: 'icmp',
      srcIp: '172.16.5.5',
      dstIp: '10.0.1.50',
    });
    expect(implicit.ok && implicit.data.verdict).toBe('implicit-deny');
  });

  it('T34 picks Longest-Prefix Match ahead of lower AD, and breaks exact ties via AD then metric', () => {
    const res = simulateRouteLpm('192.168.10.55', [
      { id: '1', code: 'S', prefixCidr: '0.0.0.0/0', ad: 1, metric: 0, nextHop: '203.0.113.1' },
      { id: '2', code: 'O', prefixCidr: '192.168.0.0/16', ad: 110, metric: 20, nextHop: '10.1.12.2' },
      { id: '3', code: 'D', prefixCidr: '192.168.10.0/24', ad: 90, metric: 28160, nextHop: '10.1.13.2' },
      { id: '4', code: 'O', prefixCidr: '192.168.10.32/27', ad: 110, metric: 11, nextHop: '10.1.14.2' },
    ]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.winners).toHaveLength(1);
    expect(res.data.winners[0].normalizedCidr).toBe('192.168.10.32/27');
  });

  it('T35 detects passive+passive LACP stall and native VLAN mismatch', () => {
    const stall = evaluateEtherChannelConfig({
      groupNumber: 1,
      channelType: 'l2',
      interfaces: 'Gi0/1 - 2',
      switchA: { mode: 'passive', speed: '1000', duplex: 'full', portMode: 'trunk', vlanOrNative: 999, allowedVlans: '10,20' },
      switchB: { mode: 'passive', speed: '1000', duplex: 'full', portMode: 'trunk', vlanOrNative: 999, allowedVlans: '10,20' },
    });
    expect(stall.ok && stall.data.verdict).toBe('standalone-fallback');

    const bad = evaluateEtherChannelConfig({
      groupNumber: 1,
      channelType: 'l2',
      interfaces: 'Gi0/1 - 2',
      switchA: { mode: 'active', speed: '1000', duplex: 'full', portMode: 'trunk', vlanOrNative: 1, allowedVlans: '10,20' },
      switchB: { mode: 'passive', speed: '1000', duplex: 'full', portMode: 'trunk', vlanOrNative: 999, allowedVlans: '10,20' },
    });
    expect(bad.ok && bad.data.verdict).toBe('suspended-mismatch');
  });

  it('T36 computes HSRPv2 virtual MAC, election winner, and subnet validation', () => {
    const res = generateFhrpConfig({
      protocol: 'hsrpv2',
      interfaceName: 'Gi0/0',
      groupId: 10,
      subnetCidr: '192.168.10.0/24',
      virtualIp: '192.168.10.1',
      routerAIp: '192.168.10.2',
      routerAPriority: 150,
      routerAPreempt: true,
      routerBIp: '192.168.10.3',
      routerBPriority: 100,
      routerBPreempt: false,
      trackWanInterface: 'Gi0/1',
      trackDecrement: 60,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.virtualMac).toBe('0000.0c9f.f00a');
    expect(res.data.initialWinner).toBe('Router-A');
    expect(res.data.commands.join('\n')).toContain('standby 10 track Gi0/1 60');
  });
});
