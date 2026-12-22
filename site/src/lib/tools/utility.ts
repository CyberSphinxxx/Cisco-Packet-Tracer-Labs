import { checkSubnetOverlaps, csvSafeCell, type SubnetConflict } from './cidr';
import { formatIpv4, parseIpv4 } from './ipv4';
import { compressIpv6, parseDualStackCidr, parseIpv6, parseMacHex12 } from './ipv6';
import type { ToolResult } from './types';

// ---- T22: Web Crypto Password Generator ------------------------------------

export interface PasswordOptions {
  length: number;
  count: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  requireEachSelected: boolean;
}

export interface PasswordResult {
  passwords: string[];
  alphabetSize: number;
  bitsPerChar: number;
  entropyEstimateBits: number;
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}:;,.?/';
const AMBIGUOUS = new Set(['I', 'l', '1', 'O', '0']);

export type RandomBytesProvider = (length: number) => Uint8Array;

export function defaultRandomBytes(length: number): Uint8Array {
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error('Web Crypto API (crypto.getRandomValues) is unavailable in this environment.');
  }
  const buf = new Uint8Array(length);
  c.getRandomValues(buf);
  return buf;
}

function randomIndex(modulus: number, getBytes: RandomBytesProvider): number {
  if (modulus <= 1) return 0;
  // Use 32-bit uniform draw with rejection sampling to eliminate modulo bias.
  const maxValid = Math.floor(0x1_0000_0000 / modulus) * modulus;
  for (let attempts = 0; attempts < 128; attempts++) {
    const b = getBytes(4);
    const val = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
    if (val < maxValid) return val % modulus;
  }
  throw new Error('Random sampling exceeded retry bound.');
}

export function generatePasswords(
  options: PasswordOptions,
  getBytes: RandomBytesProvider = defaultRandomBytes,
): ToolResult<PasswordResult> {
  if (!Number.isInteger(options.length) || options.length < 8 || options.length > 128) {
    return { ok: false, field: 'length', message: 'Password length must be an integer from 8 to 128.' };
  }
  if (!Number.isInteger(options.count) || options.count < 1 || options.count > 10) {
    return { ok: false, field: 'count', message: 'Password count must be an integer from 1 to 10.' };
  }

  const filterChars = (s: string) =>
    options.excludeAmbiguous ? [...s].filter((c) => !AMBIGUOUS.has(c)).join('') : s;

  const groups: string[] = [];
  if (options.uppercase) groups.push(filterChars(UPPER));
  if (options.lowercase) groups.push(filterChars(LOWER));
  if (options.digits) groups.push(filterChars(DIGITS));
  if (options.symbols) groups.push(filterChars(SYMBOLS));

  const nonEmptyGroups = groups.filter((g) => g.length > 0);
  if (nonEmptyGroups.length === 0) {
    return { ok: false, field: 'groups', message: 'Select at least one character group.' };
  }
  if (options.requireEachSelected && options.length < nonEmptyGroups.length) {
    return {
      ok: false,
      field: 'length',
      message: `Length (${options.length}) must be at least the number of selected groups (${nonEmptyGroups.length}).`,
    };
  }

  const alphabet = nonEmptyGroups.join('');
  const passwords: string[] = [];

  try {
    for (let p = 0; p < options.count; p++) {
      let accepted: string | null = null;
      // Uniform complete-string rejection sampling when guaranteeing each selected group.
      const maxDraws = options.requireEachSelected ? 512 : 1;
      for (let attempt = 0; attempt < maxDraws; attempt++) {
        let candidate = '';
        for (let i = 0; i < options.length; i++) {
          candidate += alphabet[randomIndex(alphabet.length, getBytes)];
        }
        if (
          !options.requireEachSelected ||
          nonEmptyGroups.every((grp) => [...candidate].some((ch) => grp.includes(ch)))
        ) {
          accepted = candidate;
          break;
        }
      }
      if (!accepted) {
        return {
          ok: false,
          message: 'Could not sample a valid password within bounded attempts. Increase length or adjust constraints.',
        };
      }
      passwords.push(accepted);
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Cryptographic random generation failed.',
    };
  }

  // Count accepted strings by inclusion-exclusion over at most four
  // disjoint groups. Requiring a character per group reduces the sample space.
  const count = (index: number, size: number): bigint => {
    if (!options.requireEachSelected || index === nonEmptyGroups.length)
      return BigInt(size) ** BigInt(options.length);
    return count(index + 1, size) - count(index + 1, size - nonEmptyGroups[index].length);
  };
  const entropy = Math.log2(Number(count(0, alphabet.length)));
  const bitsPerChar = entropy / options.length;
  return {
    ok: true,
    data: {
      passwords,
      alphabetSize: alphabet.length,
      bitsPerChar: Number(bitsPerChar.toFixed(2)),
      entropyEstimateBits: Number(entropy.toFixed(1)),
    },
  };
}

// ---- T23: MAC Address Converter --------------------------------------------

export interface MacConvertResult {
  plainLower: string;
  plainUpper: string;
  colonLower: string;
  colonUpper: string;
  hyphenUpper: string;
  ciscoDotted: string;
  firstByteBinary: string;
  igBit: 0 | 1;
  igLabel: string;
  ulBit: 0 | 1;
  ulLabel: string;
}

export function convertMacAddress(raw: string): ToolResult<MacConvertResult> {
  const parsed = parseMacHex12(raw);
  if (!parsed.ok) return { ...parsed, field: 'mac' };
  const h = parsed.data;
  const pairs = h.match(/../g)!;
  const pairsUp = pairs.map((p) => p.toUpperCase());
  const firstByte = parseInt(pairs[0], 16);
  const igBit = (firstByte & 0x01) === 1 ? 1 : 0;
  const ulBit = (firstByte & 0x02) === 2 ? 1 : 0;

  return {
    ok: true,
    data: {
      plainLower: h,
      plainUpper: h.toUpperCase(),
      colonLower: pairs.join(':'),
      colonUpper: pairsUp.join(':'),
      hyphenUpper: pairsUp.join('-'),
      ciscoDotted: `${h.slice(0, 4)}.${h.slice(4, 8)}.${h.slice(8, 12)}`,
      firstByteBinary: firstByte.toString(2).padStart(8, '0'),
      igBit,
      igLabel: igBit === 0 ? '0 — Individual / Unicast' : '1 — Group / Multicast (or Broadcast if FF:FF:FF:FF:FF:FF)',
      ulBit,
      ulLabel: ulBit === 0 ? '0 — Universally administered (OUI assigned)' : '1 — Locally administered (LAA)',
    },
  };
}

// ---- T24: Number Base Converter (BigInt, up to 256-bit) --------------------

export interface NumberBaseResult {
  decimal: string;
  binary: string;
  binaryPadded: string;
  hexadecimal: string;
  bitLength: number;
  padOverflow: boolean;
  weightsNote: string | null;
}

const MAX_256_BIT = (1n << 256n) - 1n;

export function convertNumberBase(
  raw: string,
  radix: 2 | 10 | 16,
  padBits: 0 | 8 | 16 | 32 = 0,
): ToolResult<NumberBaseResult> {
  const s = raw.trim();
  if (!s) return { ok: false, field: 'value', message: 'Enter a nonnegative integer in the chosen base.' };

  let value: bigint;
  if (radix === 2) {
    const clean = s.replace(/^0[bB]/, '');
    if (!/^[01]+$/.test(clean)) {
      return { ok: false, field: 'value', message: 'Binary input must contain only 0 and 1 digits.' };
    }
    value = BigInt(`0b${clean}`);
  } else if (radix === 10) {
    if (!/^(0|[1-9][0-9]*)$/.test(s)) {
      return { ok: false, field: 'value', message: 'Decimal input must be a nonnegative integer without signs or separators.' };
    }
    value = BigInt(s);
  } else {
    const clean = s.replace(/^0[xX]/, '');
    if (!/^[0-9a-fA-F]+$/.test(clean)) {
      return { ok: false, field: 'value', message: 'Hexadecimal input must contain only 0–9 and A–F.' };
    }
    value = BigInt(`0x${clean}`);
  }

  if (value > MAX_256_BIT) {
    return { ok: false, field: 'value', message: 'Value exceeds the 256-bit upper bound.' };
  }

  const bin = value.toString(2);
  const bitLength = value === 0n ? 1 : bin.length;
  const padOverflow = padBits > 0 && bin.length > padBits;
  const binaryPadded = padBits > 0 && !padOverflow ? bin.padStart(padBits, '0') : bin;

  let weightsNote: string | null = null;
  if (bin.length <= 16) {
    const terms: string[] = [];
    for (let i = 0; i < bin.length; i++) {
      if (bin[i] === '1') {
        const exp = bin.length - 1 - i;
        terms.push(`2^${exp} (${(1n << BigInt(exp)).toString()})`);
      }
    }
    weightsNote = terms.length ? `${terms.join(' + ')} = ${value.toString()}` : '0';
  }

  return {
    ok: true,
    warnings: padOverflow ? [`Value requires ${bitLength} bits and overflows ${padBits}-bit padding; displayed untruncated.`] : undefined,
    data: {
      decimal: value.toString(10),
      binary: bin,
      binaryPadded,
      hexadecimal: value.toString(16).toUpperCase(),
      bitLength,
      padOverflow,
      weightsNote,
    },
  };
}

// ---- T25: Bandwidth & Transfer Time Calculator -----------------------------

export type SizeUnit = 'B' | 'KB' | 'MB' | 'GB' | 'TB' | 'KiB' | 'MiB' | 'GiB' | 'TiB';
export type BandwidthRateUnit = 'bps' | 'Kbps' | 'Mbps' | 'Gbps';

const SIZE_MULTIPLIERS: Record<SizeUnit, number> = {
  B: 1,
  KB: 1e3,
  MB: 1e6,
  GB: 1e9,
  TB: 1e12,
  KiB: 1024,
  MiB: 1024 ** 2,
  GiB: 1024 ** 3,
  TiB: 1024 ** 4,
};

const BW_MULTIPLIERS: Record<BandwidthRateUnit, number> = {
  bps: 1,
  Kbps: 1e3,
  Mbps: 1e6,
  Gbps: 1e9,
};

export interface TransferTimeResult {
  totalBytes: number;
  totalBits: number;
  nominalBps: number;
  effectiveBps: number;
  seconds: number;
  humanDuration: string;
}

export function formatDuration(seconds: number): string {
  if (seconds > 0 && seconds < 0.000000005) return '<0.01 µs';
  if (seconds < 0.001) return `${(seconds * 1_000_000).toFixed(2)} µs`;
  if (seconds < 1) return `${(seconds * 1000).toFixed(2)} ms`;
  seconds = Math.round(seconds * 100) / 100;
  if (seconds < 60) return `${seconds.toFixed(2)} s`;
  const days = Math.floor(seconds / 86400);
  const remD = seconds % 86400;
  const hrs = Math.floor(remD / 3600);
  const remH = remD % 3600;
  const mins = Math.floor(remH / 60);
  const secs = remH % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hrs) parts.push(`${hrs}h`);
  if (mins) parts.push(`${mins}m`);
  parts.push(`${secs.toFixed(2)}s`);
  return parts.join(' ');
}

export function calculateBandwidthTransfer(
  size: number,
  sizeUnit: SizeUnit,
  bandwidth: number,
  bandwidthUnit: BandwidthRateUnit,
  efficiencyPercent = 100,
): ToolResult<TransferTimeResult> {
  if (!Number.isFinite(size) || size < 0) {
    return { ok: false, field: 'size', message: 'File size must be a finite number >= 0.' };
  }
  if (!Number.isFinite(bandwidth) || bandwidth <= 0) {
    return { ok: false, field: 'bandwidth', message: 'Bandwidth must be a finite positive number (> 0).' };
  }
  if (!Number.isFinite(efficiencyPercent) || efficiencyPercent <= 0 || efficiencyPercent > 100) {
    return { ok: false, field: 'efficiency', message: 'Efficiency must be > 0% and <= 100%.' };
  }

  const totalBytes = size * SIZE_MULTIPLIERS[sizeUnit];
  const totalBits = totalBytes * 8;
  const nominalBps = bandwidth * BW_MULTIPLIERS[bandwidthUnit];
  const effectiveBps = nominalBps * (efficiencyPercent / 100);
  const seconds = totalBits / effectiveBps;

  if (
    ![totalBytes, totalBits, nominalBps, effectiveBps, seconds, seconds * 100].every(Number.isFinite) ||
    (size > 0 && seconds === 0)
  ) {
    return { ok: false, message: 'Computed transfer time exceeds safe numeric range.' };
  }

  return {
    ok: true,
    data: {
      totalBytes,
      totalBits,
      nominalBps,
      effectiveBps,
      seconds,
      humanDuration: formatDuration(seconds),
    },
  };
}

// ---- T30: IP Addressing Planner --------------------------------------------

export interface PlannerRowInput {
  id: string;
  label: string;
  vlanId: string;
  cidr: string;
  gateway: string;
  notes: string;
}

export interface PlannerRowEvaluated {
  id: string;
  label: string;
  vlanId: string;
  family: 'IPv4' | 'IPv6';
  normalizedCidr: string;
  maskOrPrefix: string;
  wildcard: string;
  range: string;
  capacity: string;
  gateway: string;
  notes: string;
  issues: string[];
}

export interface PlannerReport {
  parentCidr: string | null;
  rows: PlannerRowEvaluated[];
  conflicts: SubnetConflict[];
  rowErrorCount: number;
  warnings: string[];
}

export interface PlannerJsonDocument {
  schemaVersion: 1;
  parentCidr: string | null;
  rows: Omit<PlannerRowInput, 'id'>[];
}

export function evaluateAddressPlan(
  rows: PlannerRowInput[],
  parentCidrRaw?: string,
): ToolResult<PlannerReport> {
  if (rows.length === 0) {
    return { ok: false, message: 'Add at least one subnet row to the addressing plan.' };
  }
  if (rows.length > 200) {
    return { ok: false, message: 'Addressing planner supports up to 200 rows.' };
  }

  let parentBounds: { family: 'IPv4' | 'IPv6'; start: bigint; end: bigint; cidr: string } | null = null;
  if (parentCidrRaw?.trim()) {
    const pRes = parseDualStackCidr(parentCidrRaw);
    if (!pRes.ok) return { ok: false, field: 'parent', message: `Parent CIDR: ${pRes.message}` };
    parentBounds = {
      family: pRes.data.family,
      start: pRes.data.start,
      end: pRes.data.end,
      cidr: pRes.data.normalizedCidr,
    };
  }

  const warnings: string[] = [];
  const labelCounts = new Map<string, number>();
  const vlanCounts = new Map<string, number>();
  for (const r of rows) {
    const lbl = r.label.trim().toLowerCase();
    if (lbl) labelCounts.set(lbl, (labelCounts.get(lbl) ?? 0) + 1);
    const vid = r.vlanId.trim();
    if (vid) vlanCounts.set(vid, (vlanCounts.get(vid) ?? 0) + 1);
  }

  const overlapCheck = checkSubnetOverlaps(
    rows.map((r) => ({ id: r.id, label: r.label, cidr: r.cidr })),
    parseDualStackCidr,
  );
  if (!overlapCheck.ok) return overlapCheck;
  if (overlapCheck.warnings) warnings.push(...overlapCheck.warnings);

  const conflictIds = new Set<string>();
  for (const c of overlapCheck.data.conflicts) {
    conflictIds.add(c.aId);
    conflictIds.add(c.bId);
  }

  let rowErrorCount = 0;
  const evaluated: PlannerRowEvaluated[] = [];

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const norm = overlapCheck.data.rows[i];
    const issues: string[] = [];
    const lblClean = raw.label.trim() || `Subnet ${i + 1}`;
    if (labelCounts.get(lblClean.toLowerCase())! > 1) {
      issues.push('Duplicate network label.');
    }

    const vid = raw.vlanId.trim();
    if (vid) {
      if (!/^[1-9][0-9]*$/.test(vid) || Number(vid) > 4094) {
        issues.push(`Invalid VLAN ID "${vid}" (must be 1–4094).`);
      } else if (vlanCounts.get(vid)! > 1) {
        issues.push(`Duplicate VLAN ID ${vid} (warning if in the same switching domain).`);
      }
    }

    if (parentBounds) {
      if (norm.family !== parentBounds.family) {
        issues.push(`Family ${norm.family} does not match parent ${parentBounds.family}.`);
      } else if (norm.start < parentBounds.start || norm.end > parentBounds.end) {
        issues.push(`Outside parent bounds ${parentBounds.cidr}.`);
      }
    }

    if (conflictIds.has(norm.id)) {
      issues.push('Overlaps another subnet in the plan.');
    }

    const gwStr = raw.gateway.trim();
    let gwDisplay = gwStr || '—';
    let maskOrPrefix = `/${norm.prefix}`;
    let wildcard = 'N/A (IPv6)';
    let range = '';
    let capacity = '';

    if (norm.family === 'IPv4') {
      const size = norm.end - norm.start + 1n;
      const maskVal = 0xffff_ffffn ^ (size - 1n);
      maskOrPrefix = `${formatIpv4(maskVal)} (/${norm.prefix})`;
      wildcard = formatIpv4(size - 1n);
      range = `${formatIpv4(norm.start)} – ${formatIpv4(norm.end)}`;
      capacity = norm.prefix === 32 ? '1 host' : norm.prefix === 31 ? '2 P2P' : `${(size - 2n).toString()} usable`;

      if (gwStr) {
        const gwRes = parseIpv4(gwStr);
        if (!gwRes.ok) {
          issues.push(`Gateway: ${gwRes.message}`);
        } else if (gwRes.data < norm.start || gwRes.data > norm.end) {
          issues.push(`Gateway ${formatIpv4(gwRes.data)} is outside ${norm.normalizedCidr}.`);
        } else if (norm.prefix <= 30 && (gwRes.data === norm.start || gwRes.data === norm.end)) {
          issues.push(`Gateway ${formatIpv4(gwRes.data)} cannot be the network or broadcast address.`);
        } else {
          gwDisplay = formatIpv4(gwRes.data);
        }
      }
    } else {
      const size = norm.end - norm.start + 1n;
      range = `${compressIpv6(norm.start)} – ${compressIpv6(norm.end)}`;
      capacity = `${size.toString()} addr`;
      if (gwStr) {
        const gw6 = parseIpv6(gwStr);
        if (!gw6.ok) {
          issues.push(`Gateway: ${gw6.message}`);
      } else if (gw6.data===0n || (gw6.data>>120n)===255n) {
        issues.push('Use a unicast IPv6 gateway.');
      } else if ((gw6.data >> 118n) === 0x3fan) {
        gwDisplay = compressIpv6(gw6.data);
        warnings.push(lblClean + ' uses a link-local next hop. Specify the outgoing interface.');
      } else if (gw6.data < norm.start || gw6.data > norm.end) {
          issues.push(`Gateway ${compressIpv6(gw6.data)} is outside ${norm.normalizedCidr}.`);
        } else {
          gwDisplay = compressIpv6(gw6.data);
        }
      }
    }

    if (issues.length) rowErrorCount += issues.length;
    evaluated.push({
      id: norm.id,
      label: lblClean,
      vlanId: vid || '—',
      family: norm.family,
      normalizedCidr: norm.normalizedCidr,
      maskOrPrefix,
      wildcard,
      range,
      capacity,
      gateway: gwDisplay,
      notes: raw.notes.trim(),
      issues,
    });
  }

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      parentCidr: parentBounds?.cidr ?? null,
      rows: evaluated,
      conflicts: overlapCheck.data.conflicts,
      rowErrorCount,
      warnings,
    },
  };
}

export function exportPlanCsv(report: PlannerReport): string {
  const header = ['Label', 'VLAN', 'Family', 'CIDR', 'Mask/Prefix', 'Wildcard', 'Range', 'Capacity', 'Gateway', 'Notes', 'Issues'];
  const lines = [header.map(csvSafeCell).join(',')];
  for (const r of report.rows) {
    lines.push(
      [
        r.label,
        r.vlanId,
        r.family,
        r.normalizedCidr,
        r.maskOrPrefix,
        r.wildcard,
        r.range,
        r.capacity,
        r.gateway,
        r.notes,
        r.issues.join('; '),
      ]
        .map(csvSafeCell)
        .join(','),
    );
  }
  return lines.join('\n');
}

export function exportPlanJson(rows: PlannerRowInput[], parentCidr: string | null): string {
  const doc: PlannerJsonDocument = {
    schemaVersion: 1,
    parentCidr: parentCidr?.trim() || null,
    rows: rows.map((r) => ({
      label: r.label,
      vlanId: r.vlanId,
      cidr: r.cidr,
      gateway: r.gateway,
      notes: r.notes,
    })),
  };
  return JSON.stringify(doc, null, 2);
}

export function importPlanJson(rawJson: string): ToolResult<PlannerJsonDocument> {
  if (rawJson.length > 200_000) {
    return { ok: false, message: 'Import rejected: JSON exceeds 200 KB size limit.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, message: 'Invalid JSON syntax.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, message: 'JSON root must be an object.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    return { ok: false, message: 'Unsupported schemaVersion (expected 1).' };
  }
  if (obj.parentCidr !== null && obj.parentCidr !== undefined && typeof obj.parentCidr !== 'string') {
    return { ok: false, message: 'Invalid parentCidr field.' };
  }
  if (!Array.isArray(obj.rows) || obj.rows.length === 0 || obj.rows.length > 200) {
    return { ok: false, message: 'Plan must contain between 1 and 200 rows.' };
  }
  const cleanStr = (v: unknown, maxLen: number): string | null => {
    if (v === undefined || v === null) return '';
    if (typeof v !== 'string') return null;
    if (v.length > maxLen || /[<>]/.test(v)) return null;
    return v;
  };
  const cleanRows: PlannerJsonDocument['rows'] = [];
  for (let i = 0; i < obj.rows.length; i++) {
    const r = obj.rows[i];
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      return { ok: false, message: `Row ${i + 1} is malformed.` };
    }
    const rec = r as Record<string, unknown>;
    const label = cleanStr(rec.label, 80);
    const vlanId = cleanStr(rec.vlanId, 10);
    const cidr = cleanStr(rec.cidr, 64);
    const gateway = cleanStr(rec.gateway, 64);
    const notes = cleanStr(rec.notes, 240);
    if (label === null || vlanId === null || cidr === null || gateway === null || notes === null) {
      return { ok: false, message: `Row ${i + 1} contains invalid field types, excessive length, or disallowed angle brackets.` };
    }
    cleanRows.push({ label, vlanId, cidr, gateway, notes });
  }
  return {
    ok: true,
    data: {
      schemaVersion: 1,
      parentCidr: typeof obj.parentCidr === 'string' ? obj.parentCidr : null,
      rows: cleanRows,
    },
  };
}

