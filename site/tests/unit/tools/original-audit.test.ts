import { describe, expect, it } from 'vitest';
import { calculateIpv4Subnet, classifyIpv4, formatIpv4, parseIpv4 } from '../../../src/lib/tools/ipv4';
import { calculateIpv6Cidr, classifyIpv6 } from '../../../src/lib/tools/ipv6';
import { ipRangeToCidr } from '../../../src/lib/tools/cidr';
import { calculateOspfCost, generateVlanConfig } from '../../../src/lib/tools/cisco';
import {
  evaluateAclPacket,
  evaluateEtherChannelConfig,
  generateFhrpConfig,
  generateNatPatConfig,
} from '../../../src/lib/tools/cisco-advanced';
import { calculateBandwidthTransfer, evaluateAddressPlan, generatePasswords } from '../../../src/lib/tools/utility';
import {
  calculateMtuMss,
  evaluateWifiChannelPlan,
  getPacketHeaderSpec,
  generateIpv6AclConfig,
} from '../../../src/lib/tools/protocol-tools';
import { convertJsonOrYaml } from '../../../src/lib/tools/structured-payload';
import { generateSwitchHardeningConfig, sanitizeAndDiffIosConfig } from '../../../src/lib/tools/hardening-practice';
import { simulateStpTopology } from '../../../src/lib/tools/stp-simulator';
import { TOOL_SEO_CONTENT } from '../../../src/lib/tools/seo-content';
import type { ToolResult } from '../../../src/lib/tools/types';

function result<T>(value: ToolResult<T>): T {
  if (!value.ok) throw new Error(value.message);
  return value.data;
}

describe('Original tool boundary and regression checks', () => {
  it('T01–T14 checks all prefix lengths, including zero and single-address blocks, without floating point', () => {
    for (let n = 0; n <= 32; n++) {
      const ipv4 = result(calculateIpv4Subnet('255.255.255.255/' + n));
      const count = 2n ** BigInt(32 - n);
      expect(ipv4.totalAddresses).toBe(String(count));
      expect(ipv4.cidr).toBe(formatIpv4(2n ** 32n - count) + '/' + n);
    }
    for (let n = 0; n <= 128; n++) {
      expect(result(calculateIpv6Cidr('2001:db8::1234/' + n)).totalAddresses).toBe(String(2n ** BigInt(128 - n)));
    }
  });

  it('T08 covers each endpoint exactly and chooses the largest aligned block at each step', () => {
    for (let i = 0; i < 128; i++) {
      let next = 0xbfffffc0n + BigInt(i);
      const end = next + BigInt(i * 257);
      const blocks = result(ipRangeToCidr(formatIpv4(next), formatIpv4(end))).cidrs;
      for (const { cidr } of blocks) {
        const [ip, bits] = cidr.split('/');
        const size = 2n ** BigInt(32 - Number(bits));
        expect(result(parseIpv4(ip))).toBe(next);
        expect(next % size).toBe(0n);
        expect(next % (size * 2n) !== 0n || next + size * 2n > end + 1n).toBe(true);
        next += size;
      }
      expect(next).toBe(end + 1n);
    }
  });

  it('T09 respects specific anycast assignments and IPv6 documentation boundaries', () => {
    expect(result(classifyIpv4('192.0.0.9')).globallyReachable).toBe('True');
    expect(result(classifyIpv6('3fff:fff:ffff::')).matchedCidr).toBe('3fff::/20');
    expect(result(classifyIpv6('3fff:1000::')).matchedCidr).not.toBe('3fff::/20');
    expect(result(classifyIpv6('5f00::1')).matchedCidr).toBe('5f00::/16');
  });

  it('T16 rejects reserved VLANs and T19 clamps individual 16-bit costs before summing', () => {
    expect(
      generateVlanConfig({
        platform: 'fixed-8021q',
        vlans: [{ id: '1', vlanId: 1003, name: 'LAN' }],
        accessPorts: [],
        trunkPorts: [],
      }).ok,
    ).toBe(false);
    const costs = result(
      calculateOspfCost(100, 'Mbps', [
        { id: 'a', label: 'slow', bandwidth: 1, unit: 'Kbps' },
        { id: 'b', label: 'fast', bandwidth: 1, unit: 'Gbps' },
        { id: 'c', label: 'mid', bandwidth: 30, unit: 'Mbps' },
      ]),
    );
    expect(costs.totalPathCost).toBe(65535 + 1 + 3);
  });

  it('T22 counts only strings that meet the selected character group requirement', () => {
    const options = {
      length: 8,
      count: 1,
      uppercase: true,
      lowercase: false,
      digits: true,
      symbols: false,
      excludeAmbiguous: false,
      requireEachSelected: true,
    };
    let byte = 0;
    const sample = () => new Uint8Array([0, 0, 0, (byte++ % 2) * 26]);
    const constrained = result(generatePasswords(options, sample));
    expect(constrained.entropyEstimateBits).toBe(Number(Math.log2(36 ** 8 - 26 ** 8 - 10 ** 8).toFixed(1)));
    expect(constrained.entropyEstimateBits).toBeLessThan(
      result(generatePasswords({ ...options, requireEachSelected: false }, sample)).entropyEstimateBits,
    );
  });

  it('T25 handles duration carry, tiny values and overflow', () => {
    expect(result(calculateBandwidthTransfer(7.4999, 'GB', 1000, 'Mbps', 100)).humanDuration).not.toMatch(/60\.00s/);
    expect(result(calculateBandwidthTransfer(1, 'GB', 1e16, 'Mbps', 100)).humanDuration).not.toBe('0.00s');
    expect(calculateBandwidthTransfer(Number.MAX_VALUE, 'GB', 1, 'Mbps', 100).ok).toBe(false);
  });

  it('T30 accepts an on-link IPv6 next hop and rejects an unrelated global gateway', () => {
    const row = { id: 'v6', label: 'V6', vlanId: '11', cidr: '2001:db8:11::/64', gateway: 'fe80::1', notes: '' };
    expect(result(evaluateAddressPlan([row], '')).rows[0].issues).toHaveLength(0);
    expect(result(evaluateAddressPlan([{ ...row, gateway: '2001:db8:12::1' }], '')).rows[0].issues).toHaveLength(1);
  });

  it('T32 checks both pool endpoints and rejects noncontiguous netmasks', () => {
    const pool = {
      mode: 'dynamic-pool',
      insideInterfaces: ['Gi0/0'],
      outsideInterface: 'Gi0/1',
      insideCidr: '10.0.0.0/8',
      poolStart: '192.0.2.1',
      poolEnd: '192.0.2.6',
      poolNetmask: '255.255.255.248',
    } as const;
    const make = (changes: Partial<typeof pool> | { poolEnd: string } | { poolNetmask: string }) =>
      generateNatPatConfig({ ...pool, ...changes, insideInterfaces: ['Gi0/0'] });
    expect(make({}).ok).toBe(true);
    expect(make({ poolEnd: '192.0.2.7' }).ok).toBe(false);
    expect(make({ poolEnd: '192.0.2.9' }).ok).toBe(false);
    expect(make({ poolNetmask: '255.0.255.0' }).ok).toBe(false);
  });

  it('T33 refuses incomplete or unsupported ACL syntax instead of broadening a match', () => {
    const packet = { protocol: 'tcp', srcIp: '192.0.2.1', dstIp: '192.0.2.2', dstPort: 443 } as const;
    for (const acl of [
      'permit tcp any any eq',
      'permit ip any any extra',
      'permit tcp any any range 80 443',
      'permit udp any',
    ]) {
      expect(evaluateAclPacket(acl, packet).ok, acl).toBe(false);
    }
  });

  it('T35 compares VLAN membership independent of range notation and ordering', () => {
    const port = {
      mode: 'active',
      speed: '1000',
      duplex: 'full',
      portMode: 'trunk',
      vlanOrNative: 1,
      allowedVlans: '10-12',
    } as const;
    const verdict = result(
      evaluateEtherChannelConfig({
        groupNumber: 1,
        channelType: 'l2',
        interfaces: 'Gi0/1 - 2',
        switchA: port,
        switchB: { ...port, mode: 'passive', allowedVlans: '12,10,11' },
      }),
    );
    expect(verdict.verdict).not.toBe('suspended-mismatch');
  });

  it('T36 distinguishes a priority drop from a takeover and validates VRRP group and owner rules', () => {
    const pair = {
      protocol: 'vrrp',
      interfaceName: 'Gi0/0',
      groupId: 42,
      subnetCidr: '192.0.2.0/24',
      virtualIp: '192.0.2.1',
      routerAIp: '192.0.2.2',
      routerAPriority: 110,
      routerAPreempt: true,
      routerBIp: '192.0.2.3',
      routerBPriority: 100,
      routerBPreempt: false,
      trackWanInterface: 'Gi0/1',
      trackDecrement: 20,
    } as const;
    expect(generateFhrpConfig({ ...pair, groupId: 0 }).ok).toBe(false);
    expect(generateFhrpConfig({ ...pair, routerAPriority: 255 }).ok).toBe(false);
    expect(result(generateFhrpConfig(pair)).failoverBehavior).toContain('preemption disabled');
    const takeover = result(generateFhrpConfig({ ...pair, routerBPreempt: true }));
    expect(takeover.virtualMac).toBe('0000.5e00.012a');
    expect(takeover.failoverBehavior).toContain('Router-B can preempt');
  });

  it('T37 independently packs ESP packets across every padding residue with and without UDP and PPPoE', () => {
    for (let linkMtu = 1470; linkMtu <= 1501; linkMtu++)
      for (const pppoe of [true, false])
        for (const nat of [true, false]) {
          const mtu = result(
            calculateMtuMss({
              linkMtu,
              innerIpVersion: 'ipv4',
              tcpTimestamps: true,
              dot1qCount: 1,
              pppoe,
              gre: true,
              ipsec: nat ? 'esp-natt' : 'esp-tunnel',
              vxlan: false,
            }),
          );
          const wire = (ip: number) => (pppoe ? 8 : 0) + (nat ? 8 : 0) + 60 + 16 * Math.ceil((ip + 24 + 2) / 16);
          expect(wire(mtu.effectiveIpMtu)).toBeLessThanOrEqual(linkMtu);
          expect(wire(mtu.effectiveIpMtu + 1)).toBeGreaterThan(linkMtu);
          expect(mtu.effectiveTcpMss).toBe(mtu.effectiveIpMtu - 40);
          expect(mtu.tcpPayloadBytes).toBe(mtu.effectiveTcpMss - 12);
        }
  });

  it('T38 checks frame and fixed header minima, T39 checks bonded blocks and invalid channels', () => {
    expect(getPacketHeaderSpec('ethernet2').minBytes).toBe(64);
    for (const id of ['ipv4', 'ipv6', 'tcp', 'udp'] as const) {
      const spec = getPacketHeaderSpec(id);
      expect(spec.fields.reduce((bits, field) => bits + field.bits, 0)).toBe(spec.minBytes * 8);
    }
    const ap = { id: '1', label: 'A', band: '5GHz', channel: 36, widthMhz: 80 } as const;
    expect(result(evaluateWifiChannelPlan([ap, { ...ap, id: '2', label: 'B', channel: 44 }])).conflicts).toHaveLength(
      1,
    );
    expect(result(evaluateWifiChannelPlan([{ ...ap, widthMhz: 160 }])).dfsApLabels).toEqual(['A (ch 36)']);
    expect(evaluateWifiChannelPlan([{ ...ap, band: '6GHz', channel: 6, widthMhz: 20 }]).ok).toBe(false);
  });

  it('T40 round-trips strings, nested structures and empty values and rejects ambiguous conversions', () => {
    const doc = {
      id: '010',
      v6: '2001:db8::1',
      text: 'A # B',
      values: ['true', 'null', '', {}, [], false, null, 1.25],
    };
    const yaml = result(convertJsonOrYaml('json-to-yaml', JSON.stringify(doc))).yaml;
    expect(JSON.parse(result(convertJsonOrYaml('yaml-to-json', yaml)).formattedJson)).toEqual(doc);
    for (const src of ['x: 1\nx: 2', 'x: &id 42\ny: *id', 'v: .nan', 'v: 99999999999999999999', 'x: 0\n---\ny: 1']) {
      expect(convertJsonOrYaml('yaml-to-json', src).ok, src).toBe(false);
    }
  });

  it('T42 refuses missing endpoints and ports on non-transport rules', () => {
    const rule = {
      action: 'permit',
      protocol: 'tcp',
      sourceCidrOrAny: 'any',
      destCidrOrAny: '2001:db8::1',
      dstPort: '443',
    } as const;
    const base = {
      name: 'V6_IN',
      includeNdpGuardrails: true,
      permitAnyRemainder: false,
      applyInterface: 'Gi0/0',
      applyDirection: 'in',
    } as const;
    expect(generateIpv6AclConfig({ ...base, rules: [{ ...rule, sourceCidrOrAny: ' ' }] }).ok).toBe(false);
    expect(generateIpv6AclConfig({ ...base, rules: [{ ...rule, protocol: 'icmp' }] }).ok).toBe(false);
  });

  it('T43 checks both sides of a diff for leaked test credentials and bounds both inputs', () => {
    const runningConfig =
      'snmp-server user demo TEAM v3 auth sha NeverShowMe priv aes 128 NeverShowMe\n ip ospf authentication-key NeverShowMe';
    const args = { runningConfig, targetConfig: 'username admin secret NeverShowMe', redactPublicIps: false };
    expect(JSON.stringify(result(sanitizeAndDiffIosConfig(args)))).not.toContain('NeverShowMe');
    expect(sanitizeAndDiffIosConfig({ ...args, targetConfig: 'x'.repeat(25001) }).ok).toBe(false);
  });

  it('T44 rejects overlapping shutdown ranges and an invalid management address', () => {
    const args = {
      hostname: 'SW1',
      domainName: 'lab.example',
      adminUsername: 'admin',
      managementVlan: 99,
      managementIpCidr: '192.0.2.2/24',
      defaultGateway: '192.0.2.1',
      rsaModulus: 2048,
      execTimeoutMinutes: 5,
      accessPortRange: 'Gi0/1-12',
      accessVlan: 10,
      enablePortSecurity: true,
      enableBpduGuard: true,
      unusedPortRange: 'Gi0/13-24',
      bannerText: 'Test',
    } as const;
    expect(generateSwitchHardeningConfig(args).ok).toBe(true);
    expect(generateSwitchHardeningConfig({ ...args, unusedPortRange: 'GigabitEthernet0/12-13' }).ok).toBe(false);
    expect(generateSwitchHardeningConfig({ ...args, defaultGateway: '192.0.2.255' }).ok).toBe(false);
  });

  it('T49 compares upstream ports numerically before receiving ports regardless of link order', () => {
    const nodes = [
      { id: 'A', name: 'A', priority: 0, mac: '0011.2233.4455' },
      { id: 'B', name: 'B', priority: 4096, mac: '0022.3344.5566' },
    ];
    const ten = { id: 'x', a: 'A', aPort: 'Gi0/10', b: 'B', bPort: 'Gi0/1', bandwidthMbps: 1000 };
    const two = { ...ten, id: 'y', aPort: 'Gi0/2', bPort: 'Gi0/20' };
    for (const links of [
      [ten, two],
      [two, ten],
    ]) {
      const tree = result(simulateStpTopology(nodes, links, 10, 'long'));
      expect(tree.portOutcomes.find((p) => p.state === 'BLK')?.port).toBe('Gi0/1');
    }
    expect(simulateStpTopology(nodes, [ten, { ...two, bPort: ten.bPort }], 10, 'long').ok).toBe(false);
    expect(simulateStpTopology(nodes, [ten], 4095, 'long').ok).toBe(false);
  });

  it('keeps a unique, searchable lesson and a visible question for each tool', () => {
    const lessons = Object.values(TOOL_SEO_CONTENT);
    expect(lessons.length).toBeGreaterThanOrEqual(75);
    for (const lesson of lessons) {
      expect(lesson.indexLesson, lesson.slug).toBe(true);
      expect(lesson.faqs?.[0].a, lesson.slug).toBeTruthy();
    }
    for (const field of ['seoTitle', 'metaDescription'] as const)
      expect(new Set(lessons.map((lesson) => lesson[field])).size).toBe(lessons.length);
  });
});
