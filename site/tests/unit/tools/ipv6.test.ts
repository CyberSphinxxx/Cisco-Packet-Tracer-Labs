import { describe, expect, it } from 'vitest';
import {
  calculateIpv6Cidr,
  calculateIpv6Subnets,
  classifyIp,
  convertIpv6,
  generateEui64,
  getIpv6SubnetRow,
  parseDualStackCidr,
  parseIpv6,
} from '../../../src/lib/tools/ipv6';
import { checkSubnetOverlaps } from '../../../src/lib/tools/cidr';
import vectors from '../../fixtures/tools-test-vectors.json';

describe('IPv6 strict parser & RFC 5952 compression', () => {
  it('rejects all invalidIPv6 test vectors including zone IDs', () => {
    for (const bad of vectors.invalidIPv6) {
      const r = parseIpv6(bad);
      expect(r.ok, bad).toBe(false);
    }
    const zone = parseIpv6('fe80::1%eth0');
    expect(zone.ok).toBe(false);
    if (!zone.ok) expect(zone.message.toLowerCase()).toContain('zone');
  });

  it('matches ipv6Compression test vectors', () => {
    for (const v of vectors.ipv6Compression) {
      const res = convertIpv6(v.input);
      expect(res.ok, v.input).toBe(true);
      if (!res.ok) continue;
      if (v.expanded) expect(res.data.expanded).toBe(v.expanded);
      if (v.input.startsWith('::ffff:')) {
        expect(res.data.mappedMixed).toBe(v.compressed);
      } else {
        expect(res.data.compressed).toBe(v.compressed);
      }
    }
  });
});

describe('T11 IPv6 CIDR calculator', () => {
  it('matches ipv6CIDR test vectors with exact 128-bit BigInt arithmetic', () => {
    for (const v of vectors.ipv6CIDR) {
      const res = calculateIpv6Cidr(v.input);
      expect(res.ok, v.input).toBe(true);
      if (!res.ok) continue;
      expect(res.data.networkCompressed).toBe(v.network);
      expect(res.data.lastAddress).toBe(v.last);
      expect(res.data.totalAddresses).toBe(v.total);
    }
  });
});

describe('T13 IPv6 subnet calculator', () => {
  it('matches ipv6Subnets test vectors including ::/0 -> /128 without enumeration', () => {
    for (const v of vectors.ipv6Subnets) {
      const res = calculateIpv6Subnets({
        parentCidr: v.parent,
        mode: 'prefix',
        childPrefix: String(v.childPrefix),
      });
      expect(res.ok, v.parent).toBe(true);
      if (!res.ok) continue;
      expect(res.data.subnetCountStr).toBe(v.count);
      expect(res.data.lastChildCidr).toBe(v.last);
      const row0 = getIpv6SubnetRow(res.data, 0n);
      expect(row0.cidr).toBe(res.data.firstChildCidr);
    }
  });
});

describe('T14 IPv6 modified EUI-64', () => {
  it('matches eui64 test vector and rejects multicast MACs', () => {
    for (const v of vectors.eui64) {
      const res = generateEui64(v.mac, '2001:db8:1::/64');
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      expect(res.data.interfaceId).toBe(v.iid);
      expect(res.data.fullAddress).toBe('2001:db8:1:0:21a:2bff:fe3c:4d5e/64');
    }
    // Multicast MAC (first byte 0x01 has group bit set)
    expect(generateEui64('01:00:5e:00:00:01').ok).toBe(false);
    // Locally administered MAC warns
    const local = generateEui64('02:1a:2b:3c:4d:5e');
    expect(local.ok).toBe(true);
    if (local.ok) expect(local.data.isLocallyAdministeredInput).toBe(true);
  });
});

describe('T09 & T10 dual-stack classifier and overlap', () => {
  it('classifies IPv6 special-use prefixes with most-specific match', () => {
    expect(classifyIp('::1')).toMatchObject({ ok: true, data: { family: 'IPv6', matchedCidr: '::1/128' } });
    expect(classifyIp('fd00::1')).toMatchObject({ ok: true, data: { family: 'IPv6', matchedCidr: 'fc00::/7' } });
    expect(classifyIp('fe80::1')).toMatchObject({ ok: true, data: { family: 'IPv6', matchedCidr: 'fe80::/10' } });
    expect(classifyIp('2001:db8::1')).toMatchObject({ ok: true, data: { family: 'IPv6', matchedCidr: '2001:db8::/32' } });
    expect(classifyIp('ff02::1')).toMatchObject({ ok: true, data: { family: 'IPv6', matchedCidr: 'ff00::/8' } });
  });

  it('checks all overlap test vectors including IPv6 and mixed-family grouping', () => {
    for (const v of vectors.overlap) {
      const res = checkSubnetOverlaps(
        [
          { id: 'a', label: 'A', cidr: v.a },
          { id: 'b', label: 'B', cidr: v.b },
        ],
        parseDualStackCidr,
      );
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.data.conflicts.length > 0).toBe(v.overlap);
    }

    const mixed = checkSubnetOverlaps(
      [
        { id: '1', label: 'v4', cidr: '10.0.0.0/8' },
        { id: '2', label: 'v6', cidr: '2001:db8::/32' },
      ],
      parseDualStackCidr,
    );
    expect(mixed.ok && mixed.data.conflicts.length).toBe(0);
  });
});
