import { describe, expect, it } from 'vitest';
import { getPracticeRepository } from '../../src/lib/practice/loader';
import { IMPLEMENTED_TOOLS } from '../../src/lib/tools/registry';
import { TOOL_SEO_CONTENT, toolSeoBySlug } from '../../src/lib/tools/seo-content';
import {
  binaryToDottedDecimal,
  calculateIpv4Subnet,
  convertIpv4,
  convertMaskWildcard,
} from '../../src/lib/tools/ipv4';
import {
  checkSubnetOverlaps,
  ipRangeToCidr,
  summarizeIpv4Routes,
} from '../../src/lib/tools/cidr';
import { calculateFlsm, calculateVlsm } from '../../src/lib/tools/subnet-allocation';
import {
  calculateIpv6Cidr,
  calculateIpv6Subnets,
  classifyIp,
  convertIpv6,
  generateEui64,
} from '../../src/lib/tools/ipv6';
import { calculateOspfCost, calculateStpRoot } from '../../src/lib/tools/cisco';
import {
  calculateBandwidthTransfer,
  convertMacAddress,
  convertNumberBase,
  evaluateAddressPlan,
} from '../../src/lib/tools/utility';
import { filterPorts } from '../../src/lib/tools/ports';

describe('30-tool SEO content coverage & quality', () => {
  const practiceRepo = getPracticeRepository();
  const publishedSlugs = new Set(practiceRepo.catalog.sets.map((s) => s.slug));

  it('covers all 30 implemented tools with unique titles, descriptions, and valid practice links', () => {
    expect(IMPLEMENTED_TOOLS).toHaveLength(30);
    const titles = new Set<string>();
    const descs = new Set<string>();

    for (const tool of IMPLEMENTED_TOOLS) {
      const seo = toolSeoBySlug(tool.slug);
      expect(seo, `missing SEO content for ${tool.slug}`).toBeDefined();
      expect(seo!.seoTitle.length).toBeGreaterThan(20);
      expect(seo!.metaDescription.length).toBeGreaterThanOrEqual(110);
      expect(seo!.metaDescription.length).toBeLessThanOrEqual(175);
      expect(titles.has(seo!.seoTitle), `duplicate seoTitle: ${seo!.seoTitle}`).toBe(false);
      expect(descs.has(seo!.metaDescription), `duplicate description: ${seo!.metaDescription}`).toBe(false);
      titles.add(seo!.seoTitle);
      descs.add(seo!.metaDescription);

      expect(seo!.whenToUse.length).toBeGreaterThan(40);
      expect(seo!.howToSteps.length).toBeGreaterThanOrEqual(2);
      expect(seo!.workedExample.inputs.length).toBeGreaterThanOrEqual(1);
      expect(seo!.workedExample.steps.length).toBeGreaterThanOrEqual(2);
      expect(seo!.workedExample.expectedOutputs.length).toBeGreaterThanOrEqual(1);
      expect(seo!.assumptionsAndEdgeCases.length).toBeGreaterThanOrEqual(1);

      for (const pSlug of seo!.relatedPracticeSlugs) {
        expect(publishedSlugs.has(pSlug), `${tool.slug} references unknown practice slug ${pSlug}`).toBe(true);
      }
    }
    expect(Object.keys(TOOL_SEO_CONTENT)).toHaveLength(30);
  });

  it('mathematically cross-checks worked examples against actual tool engines', () => {
    // T01
    const t01 = calculateIpv4Subnet('192.168.1.130/26');
    expect(t01.ok && t01.data.network).toBe('192.168.1.128');
    expect(t01.ok && t01.data.broadcast).toBe('192.168.1.191');
    expect(t01.ok && t01.data.usableHosts).toBe('62');

    // T02
    const t02 = convertIpv4('192.168.1.130', 'dotted');
    expect(t02.ok && t02.data.integer).toBe('3232235906');
    expect(t02.ok && t02.data.hex).toBe('C0A80182');

    // T03
    const t03 = binaryToDottedDecimal(['10101100', '00010000', '00001010', '00011001']);
    expect(t03.ok && t03.data.dotted).toBe('172.16.10.25');

    // T04
    const t04 = calculateFlsm({ parentCidr: '192.168.10.0/24', mode: 'subnets', subnetCount: '4' });
    expect(t04.ok && t04.data.childPrefix).toBe(26);
    expect(t04.ok && t04.data.availableSubnets).toBe(4n);

    // T05
    const t05 = calculateVlsm('172.16.0.0/23', [
      { id: '1', name: 'Engineering', hosts: 120, kind: 'lan' },
      { id: '2', name: 'Sales', hosts: 50, kind: 'lan' },
      { id: '3', name: 'WAN-Link', hosts: 2, kind: 'p2p' },
    ]);
    expect(t05.ok && t05.data.allocations.map((a) => a.cidr)).toEqual([
      '172.16.0.0/25',
      '172.16.0.128/26',
      '172.16.0.192/31',
    ]);

    // T06
    const t06 = convertMaskWildcard('255.255.248.0', 'mask');
    expect(t06.ok && t06.data.prefix).toBe(21);
    expect(t06.ok && t06.data.wildcard).toBe('0.0.7.255');

    // T07
    const t07 = summarizeIpv4Routes('192.168.0.0/24\n192.168.1.0/24\n192.168.2.0/24');
    expect(t07.ok && t07.data.exactUnion).toEqual(['192.168.0.0/23', '192.168.2.0/24']);
    expect(t07.ok && t07.data.coveringPrefix).toBe('192.168.0.0/22');

    // T08
    const t08 = ipRangeToCidr('10.0.0.10', '10.0.0.25');
    expect(t08.ok && t08.data.cidrs.map((b) => b.cidr)).toEqual([
      '10.0.0.10/31',
      '10.0.0.12/30',
      '10.0.0.16/29',
      '10.0.0.24/31',
    ]);

    // T09
    const t09a = classifyIp('100.64.12.5');
    const t09b = classifyIp('fe80::1');
    expect(t09a.ok && t09a.data.matchedCidr).toBe('100.64.0.0/10');
    expect(t09b.ok && t09b.data.matchedCidr).toBe('fe80::/10');

    // T10
    const t10 = checkSubnetOverlaps([
      { id: '1', label: 'Branch-A', cidr: '10.10.0.0/23' },
      { id: '2', label: 'Guest', cidr: '10.10.1.0/24' },
      { id: '3', label: 'Branch-B', cidr: '10.10.2.0/24' },
    ]);
    expect(t10.ok && t10.data.conflicts).toHaveLength(1);
    expect(t10.ok && t10.data.conflicts[0].relation).toBe('a-contains-b');

    // T11
    const t11 = calculateIpv6Cidr('2001:0db8:0000:0010::1/64');
    expect(t11.ok && t11.data.cidrCompressed).toBe('2001:db8:0:10::/64');
    expect(t11.ok && t11.data.totalAddresses).toBe('18446744073709551616');

    // T12
    const t12 = convertIpv6('2001:0db8:0000:0000:0001:0000:0000:0001');
    expect(t12.ok && t12.data.compressed).toBe('2001:db8::1:0:0:1');

    // T13
    const t13 = calculateIpv6Subnets({ parentCidr: '2001:db8:abcd::/48', mode: 'prefix', childPrefix: '64' });
    expect(t13.ok && t13.data.subnetCountStr).toBe('65536');

    // T14
    const t14 = generateEui64('00:1a:2b:3c:4d:5e', 'fe80::/64');
    expect(t14.ok && t14.data.interfaceId).toBe('021a:2bff:fe3c:4d5e');
    expect(t14.ok && t14.data.fullAddress).toBe('fe80::21a:2bff:fe3c:4d5e/64');

    // T19
    const t19 = calculateOspfCost(1000, 'Mbps', [
      { id: '1', label: 'Gi0/0', bandwidth: 1000, unit: 'Mbps' },
      { id: '2', label: 'Fa0/1', bandwidth: 100, unit: 'Mbps' },
    ]);
    expect(t19.ok && t19.data.totalPathCost).toBe(11);

    // T20
    const t20 = calculateStpRoot(10, [
      { id: '1', name: 'SW1', basePriority: 24576, mac: '0011.2233.4455' },
      { id: '2', name: 'SW2', basePriority: 32768, mac: '0000.1111.2222' },
    ]);
    expect(t20.ok && t20.data.rootSwitchName).toBe('SW1');
    expect(t20.ok && t20.data.switches[0].effectivePriority).toBe(24586);

    // T23
    const t23 = convertMacAddress('00-1A-2B-3C-4D-5E');
    expect(t23.ok && t23.data.ciscoDotted).toBe('001a.2b3c.4d5e');

    // T24
    const t24 = convertNumberBase('FF', 16, 8);
    expect(t24.ok && t24.data.decimal).toBe('255');
    expect(t24.ok && t24.data.binary).toBe('11111111');

    // T25
    const t25 = calculateBandwidthTransfer(1, 'GiB', 100, 'Mbps', 100);
    expect(t25.ok && t25.data.totalBits).toBe(8589934592);

    // T26
    const t26 = filterPorts('443', 'ALL', 'all');
    expect(t26.some((p) => p.port === '443' && p.service === 'https')).toBe(true);

    // T27, T28, T30
    const t27 = calculateIpv4Subnet('10.20.45.70/27');
    expect(t27.ok && t27.data.network).toBe('10.20.45.64');
    const t28 = calculateVlsm('192.168.50.0/24', [
      { id: '1', name: 'LAN-A', hosts: 60, kind: 'lan' },
      { id: '2', name: 'LAN-B', hosts: 28, kind: 'lan' },
      { id: '3', name: 'LAN-C', hosts: 12, kind: 'lan' },
    ]);
    expect(t28.ok && t28.data.allocations.map((a) => a.cidr)).toEqual([
      '192.168.50.0/26',
      '192.168.50.64/27',
      '192.168.50.96/28',
    ]);
    const t30 = evaluateAddressPlan(
      [
        { id: '1', label: 'VLAN10', vlanId: '10', cidr: '10.10.10.0/24', gateway: '10.10.10.1', notes: '' },
        { id: '2', label: 'VLAN20', vlanId: '20', cidr: '10.10.20.0/24', gateway: '10.10.20.1', notes: '' },
      ],
      '10.10.0.0/16',
    );
    expect(t30.ok && t30.data.rows.flatMap((r) => r.issues)).toHaveLength(0);
    expect(t30.ok && t30.data.conflicts).toHaveLength(0);
  });
});
