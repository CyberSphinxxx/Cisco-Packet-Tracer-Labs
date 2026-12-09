import { describe, expect, it } from 'vitest';
import { csvSafeCell } from '../../../src/lib/tools/cidr';
import {
  calculateBandwidthTransfer,
  convertMacAddress,
  convertNumberBase,
  evaluateAddressPlan,
  exportPlanCsv,
  exportPlanJson,
  importPlanJson,
} from '../../../src/lib/tools/utility';
import { PORT_RECORDS, filterPorts } from '../../../src/lib/tools/ports';
import vectors from '../../fixtures/tools-test-vectors.json';

describe('T23 MAC address converter', () => {
  it('converts across all formats and decodes I/G and U/L bits', () => {
    const res = convertMacAddress('001a.2b3c.4d5e');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.colonLower).toBe('00:1a:2b:3c:4d:5e');
      expect(res.data.hyphenUpper).toBe('00-1A-2B-3C-4D-5E');
      expect(res.data.ciscoDotted).toBe('001a.2b3c.4d5e');
      expect(res.data.igBit).toBe(0);
      expect(res.data.ulBit).toBe(0);
    }
    const laaMulticast = convertMacAddress('03:00:00:00:00:01');
    expect(laaMulticast.ok).toBe(true);
    if (laaMulticast.ok) {
      expect(laaMulticast.data.igBit).toBe(1);
      expect(laaMulticast.data.ulBit).toBe(1);
    }
    expect(convertMacAddress('00:11:22').ok).toBe(false);
  });
});

describe('T24 Number base converter', () => {
  it('handles 256-bit BigInt values and flags pad overflow without truncation', () => {
    const max256 = ((1n << 256n) - 1n).toString(10);
    const res = convertNumberBase(max256, 10, 32);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.bitLength).toBe(256);
      expect(res.data.padOverflow).toBe(true);
      expect(res.data.hexadecimal).toBe('F'.repeat(64));
    }
    expect(convertNumberBase((1n << 256n).toString(10), 10).ok).toBe(false);
    expect(convertNumberBase('-5', 10).ok).toBe(false);
  });
});

describe('T25 Bandwidth & transfer time', () => {
  it('matches transfer test vectors', () => {
    for (const v of vectors.transfer) {
      const res = calculateBandwidthTransfer(
        v.size,
        v.sizeUnit as 'GB' | 'GiB',
        v.bandwidth,
        v.bandwidthUnit as 'Mbps',
        v.efficiency,
      );
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.data.seconds).toBeCloseTo(v.seconds, 8);
    }
    expect(calculateBandwidthTransfer(1, 'GB', 0, 'Mbps', 100).ok).toBe(false);
    expect(calculateBandwidthTransfer(1, 'GB', 100, 'Mbps', 0).ok).toBe(false);
  });
});

describe('T26 TCP/UDP port reference', () => {
  it('has >= 30 unique port+protocol records and required core protocols', () => {
    expect(PORT_RECORDS.length).toBeGreaterThanOrEqual(30);
    const keys = new Set(PORT_RECORDS.map((r) => `${r.protocol}:${r.port}`));
    expect(keys.size).toBe(PORT_RECORDS.length);

    expect(filterPorts('443', 'UDP', 'all').some((r) => r.aliases.includes('QUIC'))).toBe(true);
    expect(filterPorts('53', 'ALL', 'all')).toHaveLength(2);
    expect(filterPorts('22', 'TCP', 'all').some((r) => r.service === 'ssh')).toBe(true);
  });
});

describe('T30 IP addressing planner', () => {
  it('validates gateways/overlaps, neutralizes CSV formula injection, and round-trips versioned JSON', () => {
    const plan = evaluateAddressPlan(
      [
        { id: '1', label: '=HYPERLINK("http://bad")', vlanId: '10', cidr: '192.168.10.0/24', gateway: '192.168.10.1', notes: ' +cmd' },
        { id: '2', label: 'BadGW', vlanId: '20', cidr: '192.168.20.0/24', gateway: '192.168.20.255', notes: 'ok' },
      ],
      '192.168.0.0/16',
    );
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.data.rows[1].issues.some((i) => i.includes('broadcast'))).toBe(true);

    const csv = exportPlanCsv(plan.data);
    expect(csv).toContain(`"'=HYPERLINK(""http://bad"")"`);
    expect(csv).toContain(`"'+cmd"`);
    expect(csvSafeCell(' +cmd')).toBe(`"' +cmd"`);

    const json = exportPlanJson(
      [{ id: '1', label: 'LAN', vlanId: '10', cidr: '192.168.10.0/24', gateway: '192.168.10.1', notes: '' }],
      '192.168.0.0/16',
    );
    const imp = importPlanJson(json);
    expect(imp.ok).toBe(true);
    if (imp.ok) expect(imp.data.rows[0].cidr).toBe('192.168.10.0/24');

    expect(importPlanJson('{"schemaVersion":99,"rows":[]}').ok).toBe(false);
    expect(importPlanJson('{"schemaVersion":1,"rows":[{"label":"<script>","vlanId":"1","cidr":"10.0.0.0/8","gateway":"","notes":""}]}').ok).toBe(false);
  });
});
