import {
  formatIpv4,
  parseIpv4,
  parseIpv4Cidr,
  prefixToMask,
} from './ipv4';
import type { ToolResult } from './types';

export interface CidrInterval {
  family: 'IPv4' | 'IPv6';
  start: bigint;
  end: bigint;
  prefix: number;
  cidr: string;
}

/**
 * Neutralize spreadsheet formula injection when exporting user-supplied text to CSV.
 */
export function csvSafeCell(value: string): string {
  const s = String(value);
  const needsPrefix = /^\s*[=+\-@\t\r]/.test(s);
  const safe = needsPrefix ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Decompose an inclusive IPv4 integer interval [lo, hi] into exact aligned CIDRs.
 */
export function ipv4RangeIntervalsToCidrs(lo: bigint, hi: bigint): { cidr: string; start: bigint; end: bigint; prefix: number; count: bigint }[] {
  const out: { cidr: string; start: bigint; end: bigint; prefix: number; count: bigint }[] = [];
  let cur = lo;
  while (cur <= hi) {
    const remaining = hi - cur + 1n;
    // Largest power of 2 dividing cur (for cur == 0n, max is 2^32)
    let step = 1n;
    let hostBits = 0;
    while (hostBits < 32) {
      const nextStep = step << 1n;
      if (cur % nextStep !== 0n || nextStep > remaining) break;
      step = nextStep;
      hostBits++;
    }
    const prefix = 32 - hostBits;
    const end = cur + step - 1n;
    out.push({
      cidr: `${formatIpv4(cur)}/${prefix}`,
      start: cur,
      end,
      prefix,
      count: step,
    });
    cur = end + 1n;
  }
  return out;
}

// ---- T08: IP Range to CIDR -------------------------------------------------

export interface RangeToCidrResult {
  start: string;
  end: string;
  totalAddresses: string;
  cidrs: { cidr: string; prefix: number; addresses: string; range: string }[];
}

export function ipRangeToCidr(startRaw: string, endRaw: string): ToolResult<RangeToCidrResult> {
  const sRes = parseIpv4(startRaw);
  if (!sRes.ok) return { ...sRes, field: 'start' };
  const eRes = parseIpv4(endRaw);
  if (!eRes.ok) return { ...eRes, field: 'end' };

  if (sRes.data > eRes.data) {
    return {
      ok: false,
      field: 'end',
      message: `End address (${formatIpv4(eRes.data)}) must be greater than or equal to start address (${formatIpv4(sRes.data)}).`,
    };
  }

  const blocks = ipv4RangeIntervalsToCidrs(sRes.data, eRes.data);
  const total = eRes.data - sRes.data + 1n;

  return {
    ok: true,
    data: {
      start: formatIpv4(sRes.data),
      end: formatIpv4(eRes.data),
      totalAddresses: total.toString(),
      cidrs: blocks.map((b) => ({
        cidr: b.cidr,
        prefix: b.prefix,
        addresses: b.count.toString(),
        range: `${formatIpv4(b.start)} – ${formatIpv4(b.end)}`,
      })),
    },
  };
}

// ---- T07: IP Route Summarization -------------------------------------------

export interface RouteSummaryResult {
  normalizedInputs: string[];
  exactUnion: string[];
  coveringPrefix: string;
  coveringAddresses: string;
  unionAddresses: string;
  extraAddresses: string;
  commonBits: number;
  binarySteps: { cidr: string; bits: string }[];
  hasGapWarning: boolean;
}

export function summarizeIpv4Routes(rawLines: string): ToolResult<RouteSummaryResult> {
  const lines = rawLines
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { ok: false, field: 'routes', message: 'Enter at least one IPv4 CIDR prefix (one per line).' };
  }
  if (lines.length > 500) {
    return { ok: false, field: 'routes', message: 'Limit route summarization input to 500 prefixes.' };
  }

  const warnings: string[] = [];
  const intervals: { start: bigint; end: bigint; cidr: string }[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const parsed = parseIpv4Cidr(lines[i]);
    if (!parsed.ok) {
      return { ok: false, field: 'routes', message: `Line ${i + 1} ("${lines[i]}"): ${parsed.message}` };
    }
    const { ip, prefix, network } = parsed.data;
    const normCidr = `${formatIpv4(network)}/${prefix}`;
    if (ip !== network) {
      warnings.push(`Line ${i + 1}: ${lines[i]} had host bits set; normalized to ${normCidr}.`);
    }
    if (seen.has(normCidr)) continue;
    seen.add(normCidr);
    const size = 1n << BigInt(32 - prefix);
    intervals.push({ start: network, end: network + size - 1n, cidr: normCidr });
  }

  // Sort and merge overlapping or adjacent intervals
  intervals.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : 1));
  const merged: { start: bigint; end: bigint }[] = [];
  for (const iv of intervals) {
    const last = merged[merged.length - 1];
    if (!last || iv.start > last.end + 1n) {
      merged.push({ start: iv.start, end: iv.end });
    } else if (iv.end > last.end) {
      last.end = iv.end;
    }
  }

  const exactUnion: string[] = [];
  let unionAddresses = 0n;
  for (const m of merged) {
    unionAddresses += m.end - m.start + 1n;
    for (const block of ipv4RangeIntervalsToCidrs(m.start, m.end)) {
      exactUnion.push(block.cidr);
    }
  }

  const minStart = merged[0].start;
  const maxEnd = merged[merged.length - 1].end;
  const diff = minStart ^ maxEnd;

  let diffBits = 0;
  let tmp = diff;
  while (tmp > 0n) {
    tmp >>= 1n;
    diffBits++;
  }
  const commonBits = 32 - diffBits;
  const coverMask = prefixToMask(commonBits);
  const coverNet = minStart & coverMask;
  const coveringSize = 1n << BigInt(32 - commonBits);
  const extra = coveringSize - unionAddresses;
  const coveringPrefix = `${formatIpv4(coverNet)}/${commonBits}`;

  if (extra > 0n) {
    warnings.push(
      `Covering summary ${coveringPrefix} includes ${extra.toString()} extra address(es) not present in your input list. Verify routing topology before advertising.`,
    );
  }

  const binarySteps = intervals.slice(0, 16).map((iv) => {
    const bin = BigInt.asUintN(32, iv.start).toString(2).padStart(32, '0');
    return {
      cidr: iv.cidr,
      bits: `${bin.slice(0, 8)}.${bin.slice(8, 16)}.${bin.slice(16, 24)}.${bin.slice(24, 32)}`,
    };
  });

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      normalizedInputs: intervals.map((i) => i.cidr),
      exactUnion,
      coveringPrefix,
      coveringAddresses: coveringSize.toString(),
      unionAddresses: unionAddresses.toString(),
      extraAddresses: extra.toString(),
      commonBits,
      binarySteps,
      hasGapWarning: extra > 0n,
    },
  };
}

// ---- T10: Subnet Overlap Checker (IPv4 + pluggable IPv6 parser) ------------

export interface OverlapInputRow {
  id: string;
  label: string;
  cidr: string;
}

export interface NormalizedSubnetRow {
  id: string;
  label: string;
  rawCidr: string;
  normalizedCidr: string;
  family: 'IPv4' | 'IPv6';
  start: bigint;
  end: bigint;
  prefix: number;
  hadHostBits: boolean;
  hasConflict: boolean;
}

export interface SubnetConflict {
  family: 'IPv4' | 'IPv6';
  aId: string;
  aLabel: string;
  aCidr: string;
  bId: string;
  bLabel: string;
  bCidr: string;
  relation: 'equal' | 'a-contains-b' | 'b-contains-a' | 'overlap';
  description: string;
}

export interface OverlapCheckResult {
  rows: NormalizedSubnetRow[];
  conflicts: SubnetConflict[];
  ipv4Count: number;
  ipv6Count: number;
}

export type CidrParser = (raw: string) => ToolResult<{
  family: 'IPv4' | 'IPv6';
  start: bigint;
  end: bigint;
  prefix: number;
  normalizedCidr: string;
  hadHostBits: boolean;
}>;

export const defaultIpv4OnlyCidrParser: CidrParser = (raw) => {
  const res = parseIpv4Cidr(raw);
  if (!res.ok) return res;
  const { ip, prefix, network } = res.data;
  const size = 1n << BigInt(32 - prefix);
  return {
    ok: true,
    data: {
      family: 'IPv4',
      start: network,
      end: network + size - 1n,
      prefix,
      normalizedCidr: `${formatIpv4(network)}/${prefix}`,
      hadHostBits: ip !== network,
    },
  };
};

export function checkSubnetOverlaps(
  inputRows: OverlapInputRow[],
  parser: CidrParser = defaultIpv4OnlyCidrParser,
): ToolResult<OverlapCheckResult> {
  if (inputRows.length === 0) {
    return { ok: false, message: 'Add at least two CIDRs to check for overlaps.' };
  }
  if (inputRows.length > 200) {
    return { ok: false, message: 'Overlap checker supports up to 200 rows at once.' };
  }

  const warnings: string[] = [];
  const normalized: NormalizedSubnetRow[] = [];

  for (let i = 0; i < inputRows.length; i++) {
    const row = inputRows[i];
    const cidrStr = row.cidr.trim();
    if (!cidrStr) {
      return { ok: false, field: row.id, message: `Row ${i + 1} (${row.label || 'Unnamed'}): CIDR cannot be empty.` };
    }
    const parsed = parser(cidrStr);
    if (!parsed.ok) {
      return { ok: false, field: row.id, message: `Row ${i + 1} (${row.label || cidrStr}): ${parsed.message}` };
    }
    if (parsed.data.hadHostBits) {
      warnings.push(`Row ${i + 1} (${row.label || cidrStr}): host bits cleared -> ${parsed.data.normalizedCidr}.`);
    }
    normalized.push({
      id: row.id,
      label: row.label.trim() || `Subnet ${i + 1}`,
      rawCidr: cidrStr,
      normalizedCidr: parsed.data.normalizedCidr,
      family: parsed.data.family,
      start: parsed.data.start,
      end: parsed.data.end,
      prefix: parsed.data.prefix,
      hadHostBits: parsed.data.hadHostBits,
      hasConflict: false,
    });
  }

  const conflicts: SubnetConflict[] = [];
  for (let i = 0; i < normalized.length; i++) {
    for (let j = i + 1; j < normalized.length; j++) {
      const a = normalized[i];
      const b = normalized[j];
      if (a.family !== b.family) continue;
      if (a.start <= b.end && b.start <= a.end) {
        a.hasConflict = true;
        b.hasConflict = true;
        let relation: SubnetConflict['relation'] = 'overlap';
        let description = `${a.normalizedCidr} overlaps ${b.normalizedCidr}`;
        if (a.start === b.start && a.end === b.end) {
          relation = 'equal';
          description = `${a.label} (${a.normalizedCidr}) and ${b.label} (${b.normalizedCidr}) are identical networks.`;
        } else if (a.start <= b.start && a.end >= b.end) {
          relation = 'a-contains-b';
          description = `${a.label} (${a.normalizedCidr}) contains ${b.label} (${b.normalizedCidr}).`;
        } else if (b.start <= a.start && b.end >= a.end) {
          relation = 'b-contains-a';
          description = `${b.label} (${b.normalizedCidr}) contains ${a.label} (${a.normalizedCidr}).`;
        }
        conflicts.push({
          family: a.family,
          aId: a.id,
          aLabel: a.label,
          aCidr: a.normalizedCidr,
          bId: b.id,
          bLabel: b.label,
          bCidr: b.normalizedCidr,
          relation,
          description,
        });
      }
    }
  }

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      rows: normalized,
      conflicts,
      ipv4Count: normalized.filter((r) => r.family === 'IPv4').length,
      ipv6Count: normalized.filter((r) => r.family === 'IPv6').length,
    },
  };
}
