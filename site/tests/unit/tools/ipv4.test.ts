import { describe, expect, it } from 'vitest';
import {
  binaryToDottedDecimal,
  calculateIpv4Subnet,
  classifyIpv4,
  convertIpv4,
  convertMaskWildcard,
  formatIpv4,
  parseIpv4,
} from '../../../src/lib/tools/ipv4';
import {
  checkSubnetOverlaps,
  ipRangeToCidr,
  summarizeIpv4Routes,
} from '../../../src/lib/tools/cidr';
import {
  calculateFlsm,
  calculateVlsm,
  getFlsmPage,
  getFlsmRow,
} from '../../../src/lib/tools/subnet-allocation';
import { generatePasswords } from '../../../src/lib/tools/utility';
import vectors from '../../fixtures/tools-test-vectors.json';

describe('IPv4 parser & validation', () => {
  it('rejects all invalidIPv4 test vectors', () => {
    for (const bad of vectors.invalidIPv4) {
      expect(parseIpv4(bad).ok, bad).toBe(false);
    }
    expect(parseIpv4('192.168. 1.1').ok).toBe(false);
    expect(parseIpv4('').ok).toBe(false);
  });

  it('reconciles slash prefix vs separate mask conflicts in T01', () => {
    const conflict = calculateIpv4Subnet('192.168.1.130/26', '255.255.255.0');
    expect(conflict.ok).toBe(false);
    const match = calculateIpv4Subnet('192.168.1.130/26', '255.255.255.192');
    expect(match.ok).toBe(true);
    if (match.ok) expect(match.data.cidr).toBe('192.168.1.128/26');
  });

  it('idempotence: masking a network address returns the same network', () => {
    const r1 = calculateIpv4Subnet('172.16.45.200/21');
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.data.hostBitsNormalized).toBe(true);
    const r2 = calculateIpv4Subnet(r1.data.cidr);
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.data.hostBitsNormalized).toBe(false);
      expect(r2.data.cidr).toBe(r1.data.cidr);
    }
  });
});

describe('T02 & T03 converters', () => {
  it('matches ipv4Convert test vectors and round-trips across all 4 formats', () => {
    for (const v of vectors.ipv4Convert) {
      const d = convertIpv4(v.input, 'dotted');
      expect(d.ok).toBe(true);
      if (!d.ok) continue;
      expect(d.data.integer).toBe(v.integer);
      expect(d.data.hex).toBe(v.hex);
      expect(d.data.binaryOctets).toBe(v.binary);

      const fromInt = convertIpv4(v.integer, 'integer');
      expect(fromInt.ok && fromInt.data.dotted).toBe(v.input);
      const fromHex = convertIpv4(`0x${v.hex}`, 'hex');
      expect(fromHex.ok && fromHex.data.dotted).toBe(v.input);
      const fromBin = convertIpv4(v.binary, 'binary');
      expect(fromBin.ok && fromBin.data.dotted).toBe(v.input);
    }
  });

  it('rejects ambiguous/malformed integer and hex values', () => {
    expect(convertIpv4('4294967296', 'integer').ok).toBe(false);
    expect(convertIpv4('-1', 'integer').ok).toBe(false);
    expect(convertIpv4('1e5', 'integer').ok).toBe(false);
    expect(convertIpv4('GGGG', 'hex').ok).toBe(false);
  });

  it('T03 preserves leading zeros and rejects short octets', () => {
    const r = binaryToDottedDecimal(['00001010', '00000000', '00000001', '11111110']);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.dotted).toBe('10.0.1.254');
      expect(r.data.octetWeights[0].activeWeights).toEqual([8, 2]);
    }
    expect(binaryToDottedDecimal(['1010', '00000000', '00000001', '11111110']).ok).toBe(false);
    const full32 = binaryToDottedDecimal('11000000101010000000000110000010');
    expect(full32.ok && full32.data.dotted).toBe('192.168.1.130');
  });
});

describe('T04 FLSM', () => {
  it('matches flsm test vectors including /0 -> /30 pagination without materializing all rows', () => {
    for (const v of vectors.flsm) {
      const res = calculateFlsm({
        parentCidr: v.parent,
        mode: 'subnets',
        subnetCount: String(v.requestedSubnets),
      });
      expect(res.ok, v.parent).toBe(true);
      if (!res.ok) continue;
      expect(res.data.childPrefix).toBe(v.childPrefix);
      expect(res.data.availableSubnetsStr).toBe(v.availableSubnets);
      if (v.first) {
        expect(getFlsmRow(res.data, 0n).cidr).toBe(v.first);
      }
      const last = getFlsmRow(res.data, res.data.availableSubnets - 1n);
      expect(last.cidr).toBe(v.last);

      const page1 = getFlsmPage(res.data, 1n, 50);
      expect(page1.rows.length).toBeLessThanOrEqual(50);
      const lastPage = getFlsmPage(res.data, page1.totalPages, 50);
      expect(lastPage.rows[lastPage.rows.length - 1].cidr).toBe(v.last);
    }
  });

  it('rejects infeasible combined subnet + host constraints', () => {
    const r = calculateFlsm({
      parentCidr: '192.168.1.0/24',
      mode: 'both',
      subnetCount: '8',
      minHosts: '50',
    });
    expect(r.ok).toBe(false);
  });
});

describe('T05 VLSM', () => {
  it('matches vlsm test vectors and handles /31 P2P explicitly', () => {
    for (const v of vectors.vlsm) {
      const reqs = v.hosts.map((h, i) => ({ id: `r${i}`, name: `Net ${i + 1}`, hosts: h, kind: 'lan' as const }));
      const res = calculateVlsm(v.parent, reqs);
      if (v.error) {
        expect(res.ok).toBe(false);
      } else {
        expect(res.ok).toBe(true);
        if (!res.ok) continue;
        expect(res.data.allocations.map((a) => a.cidr)).toEqual(v.allocation);
        expect(res.data.remainingTotal).toBe(v.remainingAddresses);
      }
    }

    const p2p = calculateVlsm('192.168.1.0/24', [
      { id: '1', name: 'LAN', hosts: 60, kind: 'lan' },
      { id: '2', name: 'WAN', hosts: 2, kind: 'p2p' },
    ]);
    expect(p2p.ok).toBe(true);
    if (p2p.ok) {
      expect(p2p.data.allocations[1].cidr).toBe('192.168.1.64/31');
      expect(p2p.data.allocations[1].broadcast).toBeNull();
    }
    expect(calculateVlsm('192.168.1.0/24', [{ id: '1', name: 'Bad P2P', hosts: 4, kind: 'p2p' }]).ok).toBe(false);
  });
});

describe('T06, T07, T08, T09, T10', () => {
  it('T06 matches mask test vectors and rejects noncontiguous masks', () => {
    for (const v of vectors.masks) {
      if ('error' in v && v.error) {
        expect(convertMaskWildcard(v.mask, 'mask').ok).toBe(false);
      } else if ('prefix' in v && v.prefix !== undefined) {
        const res = convertMaskWildcard(String(v.prefix), 'prefix');
        expect(res.ok).toBe(true);
        if (res.ok) {
          expect(res.data.mask).toBe(v.mask);
          expect(res.data.wildcard).toBe(v.wildcard);
        }
      }
    }
  });

  it('T07 matches summary test vectors and warns on gaps', () => {
    for (const v of vectors.summary) {
      const res = summarizeIpv4Routes(v.inputs.join('\n'));
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      expect(res.data.exactUnion).toEqual(v.exact);
      expect(res.data.coveringPrefix).toBe(v.covering);
      expect(res.data.extraAddresses).toBe(v.extraAddresses);
      expect(res.data.hasGapWarning).toBe(v.extraAddresses !== '0');
    }
  });

  it('T08 matches rangeToCIDR test vectors and rejects reversed ranges', () => {
    for (const v of vectors.rangeToCIDR) {
      const res = ipRangeToCidr(v.start, v.end);
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.data.cidrs.map((c) => c.cidr)).toEqual(v.exact);
    }
    expect(ipRangeToCidr('10.0.0.10', '10.0.0.5').ok).toBe(false);
  });

  it('T09 classifies IPv4 special-use ranges with most-specific match', () => {
    const priv = classifyIpv4('10.20.30.40');
    expect(priv.ok && priv.data.matchedCidr).toBe('10.0.0.0/8');
    const doc = classifyIpv4('192.0.2.55');
    expect(doc.ok && doc.data.matchedCidr).toBe('192.0.2.0/24');
    const cgnat = classifyIpv4('100.64.1.1');
    expect(cgnat.ok && cgnat.data.matchedCidr).toBe('100.64.0.0/10');
    const unspec = classifyIpv4('0.0.0.0');
    expect(unspec.ok && unspec.data.matchedCidr).toBe('0.0.0.0/32');
  });

  it('T10 checks IPv4 overlaps from test vectors', () => {
    for (const v of vectors.overlap) {
      if (v.a.includes(':')) continue;
      const res = checkSubnetOverlaps([
        { id: 'a', label: 'A', cidr: v.a },
        { id: 'b', label: 'B', cidr: v.b },
      ]);
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.data.conflicts.length > 0).toBe(v.overlap);
    }
  });
});

describe('T22 Web Crypto password generator', () => {
  it('generates passwords meeting bounds and all selected groups with injected random bytes', () => {
    let counter = 17;
    const mockBytes = (len: number) => {
      const out = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        counter = (counter * 1103515245 + 12345) >>> 0;
        out[i] = (counter >>> 16) & 0xff;
      }
      return out;
    };
    const res = generatePasswords(
      {
        length: 16,
        count: 4,
        uppercase: true,
        lowercase: true,
        digits: true,
        symbols: true,
        excludeAmbiguous: true,
        requireEachSelected: true,
      },
      mockBytes,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.passwords).toHaveLength(4);
    for (const pw of res.data.passwords) {
      expect(pw).toHaveLength(16);
      expect(pw).not.toMatch(/[Il1O0]/);
      expect(pw).toMatch(/[A-Z]/);
      expect(pw).toMatch(/[a-z]/);
      expect(pw).toMatch(/[0-9]/);
    }
  });

  it('rejects invalid options and missing Web Crypto cleanly', () => {
    expect(
      generatePasswords({
        length: 6,
        count: 1,
        uppercase: true,
        lowercase: true,
        digits: false,
        symbols: false,
        excludeAmbiguous: false,
        requireEachSelected: true,
      }).ok,
    ).toBe(false);

    expect(
      generatePasswords({
        length: 12,
        count: 1,
        uppercase: false,
        lowercase: false,
        digits: false,
        symbols: false,
        excludeAmbiguous: false,
        requireEachSelected: true,
      }).ok,
    ).toBe(false);

    const noCrypto = generatePasswords(
      {
        length: 12,
        count: 1,
        uppercase: true,
        lowercase: true,
        digits: true,
        symbols: false,
        excludeAmbiguous: false,
        requireEachSelected: true,
      },
      () => {
        throw new Error('Web Crypto API unavailable');
      },
    );
    expect(noCrypto.ok).toBe(false);
  });
});

describe('formatIpv4', () => {
  it('handles 0 and 2^32-1 boundaries without signed overflow', () => {
    expect(formatIpv4(0n)).toBe('0.0.0.0');
    expect(formatIpv4(0xffff_ffffn)).toBe('255.255.255.255');
  });
});
