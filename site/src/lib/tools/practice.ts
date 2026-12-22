import {
  calculateIpv4Subnet,
  formatIpv4,
  parseIpv4,
  parseIpv4Cidr,
  parsePrefixOrMask,
  prefixToMask,
} from './ipv4';
import { calculateVlsm, ceilLog2BigInt, type VlsmAllocation } from './subnet-allocation';
import type { ToolResult } from './types';

export type Rng = () => number;

function randInt(rng: Rng, min: number, maxInclusive: number): number {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function generateLabUnicastIp(rng: Rng): bigint {
  const bucket = randInt(rng, 0, 2);
  if (bucket === 0) {
    // 10.x.y.z
    return (10n << 24n) | (BigInt(randInt(rng, 0, 255)) << 16n) | (BigInt(randInt(rng, 0, 255)) << 8n) | BigInt(randInt(rng, 1, 254));
  }
  if (bucket === 1) {
    // 172.16..31.y.z
    return (172n << 24n) | (BigInt(randInt(rng, 16, 31)) << 16n) | (BigInt(randInt(rng, 0, 255)) << 8n) | BigInt(randInt(rng, 1, 254));
  }
  // 192.168.y.z
  return (192n << 24n) | (168n << 16n) | (BigInt(randInt(rng, 0, 255)) << 8n) | BigInt(randInt(rng, 1, 254));
}

// ---- T27: IPv4 Subnetting Practice -----------------------------------------

export type PracticeDifficulty = 'easy' | 'medium' | 'hard';

export interface SubnetQuestion {
  promptCidr: string;
  prefix: number;
  includeOptionalFields: boolean;
  expected: {
    network: string;
    mask: string;
    firstUsable: string;
    lastUsable: string;
    broadcast: string | null;
    usableHosts: string;
    wildcard: string;
    nextNetwork: string | null;
  };
  hints: string[];
  explanation: string[];
}

export interface SubnetCheckInput {
  network: string;
  mask: string;
  firstUsable: string;
  lastUsable: string;
  broadcast: string;
  usableHosts: string;
  wildcard?: string;
  nextNetwork?: string;
}

export interface SubnetCheckResult {
  allCorrect: boolean;
  fields: Record<keyof SubnetCheckInput, { correct: boolean; expected: string }>;
}

export function generateSubnetQuestion(
  difficulty: PracticeDifficulty,
  options: { includeEdge?: boolean; includeOptional?: boolean } = {},
  rng: Rng = Math.random,
): SubnetQuestion {
  let prefix: number;
  if (difficulty === 'easy') {
    prefix = pick(rng, [24, 25, 26, 27, 28, 29, 30]);
  } else if (difficulty === 'medium') {
    prefix = randInt(rng, 17, 30);
  } else {
    const pool = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30];
    if (options.includeEdge) pool.push(31, 32);
    prefix = pick(rng, pool);
  }

  const ip = generateLabUnicastIp(rng);
  const promptCidr = `${formatIpv4(ip)}/${prefix}`;
  const calc = calculateIpv4Subnet(promptCidr);
  if (!calc.ok) throw new Error(calc.message);
  const d = calc.data;

  const hints = [
    `/${prefix} leaves ${32 - prefix} host bit(s), so block size is 2^${32 - prefix} = ${d.blockSize}.`,
    `Subnet mask is ${d.mask}; network ID starts at a multiple of the block size (${d.network}).`,
    prefix >= 31
      ? `/${prefix} has special semantics (no directed broadcast).`
      : `First usable is network + 1; broadcast is next block - 1; last usable is broadcast - 1.`,
  ];

  const explanation = [
    `Prefix /${prefix} -> mask ${d.mask}, wildcard ${d.wildcard}, block size ${d.blockSize}.`,
    `Bitwise AND(${d.inputIp}, ${d.mask}) = ${d.network}.`,
    d.broadcast
      ? `Range: ${d.network} (network), usable ${d.firstUsable} – ${d.lastUsable} (${d.usableHosts} hosts), broadcast ${d.broadcast}.`
      : d.semanticsNote,
  ];

  return {
    promptCidr,
    prefix,
    includeOptionalFields: Boolean(options.includeOptional),
    expected: {
      network: d.network,
      mask: d.mask,
      firstUsable: d.firstUsable,
      lastUsable: d.lastUsable,
      broadcast: d.broadcast,
      usableHosts: d.usableHosts,
      wildcard: d.wildcard,
      nextNetwork: d.nextNetwork,
    },
    hints,
    explanation,
  };
}

function normIp(raw: string): string | null {
  const r = parseIpv4(raw);
  return r.ok ? formatIpv4(r.data) : null;
}

function normOptionalNone(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (s === 'n/a' || s === 'na' || s === 'none' || s === '-') return '__NONE__';
  return normIp(raw);
}

export function checkSubnetAnswer(q: SubnetQuestion, input: SubnetCheckInput): SubnetCheckResult {
  const e = q.expected;
  const maskParsed = parsePrefixOrMask(input.mask);
  const maskNorm = maskParsed.ok ? formatIpv4(prefixToMask(maskParsed.data)) : null;

  const rawHosts = input.usableHosts.trim();
  const hostsClean = /^\d{1,3}(?:,\d{3})+$/.test(rawHosts) ? rawHosts.replace(/,/g, '') : rawHosts;
  const fields: SubnetCheckResult['fields'] = {
    network: { correct: normIp(input.network) === e.network, expected: e.network },
    mask: { correct: maskNorm === e.mask, expected: e.mask },
    firstUsable: { correct: normIp(input.firstUsable) === e.firstUsable, expected: e.firstUsable },
    lastUsable: { correct: normIp(input.lastUsable) === e.lastUsable, expected: e.lastUsable },
    broadcast: {
      correct: e.broadcast === null ? normOptionalNone(input.broadcast) === '__NONE__' : normIp(input.broadcast) === e.broadcast,
      expected: e.broadcast ?? 'N/A',
    },
    usableHosts: {
      correct: /^[0-9]+$/.test(hostsClean) && BigInt(hostsClean).toString() === e.usableHosts,
      expected: e.usableHosts,
    },
    wildcard: {
      correct: !q.includeOptionalFields || normIp(input.wildcard ?? '') === e.wildcard,
      expected: e.wildcard,
    },
    nextNetwork: {
      correct:
        !q.includeOptionalFields ||
        (e.nextNetwork === null
          ? normOptionalNone(input.nextNetwork ?? '') === '__NONE__'
          : normIp(input.nextNetwork ?? '') === e.nextNetwork),
      expected: e.nextNetwork ?? 'N/A',
    },
  };

  const keys: (keyof SubnetCheckInput)[] = q.includeOptionalFields
    ? ['network', 'mask', 'firstUsable', 'lastUsable', 'broadcast', 'usableHosts', 'wildcard', 'nextNetwork']
    : ['network', 'mask', 'firstUsable', 'lastUsable', 'broadcast', 'usableHosts'];

  return {
    allCorrect: keys.every((k) => fields[k].correct),
    fields,
  };
}

// ---- T28: VLSM Practice ----------------------------------------------------

export interface VlsmPracticeReq {
  id: string;
  name: string;
  hosts: number;
}

export interface VlsmQuestion {
  parentCidr: string;
  requirements: VlsmPracticeReq[];
  canonicalSolution: VlsmAllocation[];
  hints: string[];
}

export interface VlsmPracticeValidation {
  valid: boolean;
  rowIssues: Record<string, string>;
  summaryMessage: string;
}

export function generateVlsmQuestion(
  difficulty: PracticeDifficulty,
  rng: Rng = Math.random,
): VlsmQuestion {
  const parentPrefix = difficulty === 'easy' ? 24 : difficulty === 'medium' ? 23 : 22;
  const rowCount = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  const thirdOctet = randInt(rng, 1, 200) & (parentPrefix === 24 ? 255 : parentPrefix === 23 ? 254 : 252);
  const actualParent = parentPrefix === 24 ? `192.168.${randInt(rng, 1, 250)}.0/24` : `172.16.${thirdOctet}.0/${parentPrefix}`;

  const parentSize = 1 << (32 - parentPrefix);
  const names = ['Engineering', 'Sales', 'Operations', 'Guest Wi-Fi', 'Server DMZ', 'Voice'];
  let remaining = parentSize;
  const generated: VlsmPracticeReq[] = [];

  for (let i = 0; i < rowCount; i++) {
    const reserveForRest = (rowCount - 1 - i) * 4;
    const maxBlock = Math.max(4, Math.min(remaining - reserveForRest, parentSize / 2));
    const maxHostBits = Math.max(2, Math.floor(Math.log2(maxBlock)));
    const hostBits = randInt(rng, 2, maxHostBits);
    const block = 1 << hostBits;
    const maxUsable = block - 2;
    const minUsable = Math.max(2, Math.floor(maxUsable / 2) + 1);
    const hosts = randInt(rng, minUsable, maxUsable);
    generated.push({ id: `vp${i + 1}`, name: names[i], hosts });
    remaining -= block;
  }

  const canonical = calculateVlsm(
    actualParent,
    generated.map((g) => ({ ...g, kind: 'lan' as const })),
  );
  if (!canonical.ok) throw new Error(`Internal VLSM generator failed: ${canonical.message}`);

  // Shuffle presentation order deterministically so learner sorts largest-first
  const shuffled = generated.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const sortedDesc = [...generated].sort((a, b) => b.hosts - a.hosts);
  const hints = [
    `Order requirements from largest host count to smallest: ${sortedDesc.map((r) => `${r.name} (${r.hosts})`).join(', ')}.`,
    `For each requirement, pick the smallest power of 2 >= (hosts + 2). E.g. ${sortedDesc[0].name} needs ${sortedDesc[0].hosts + 2} addresses -> /${32 - ceilLog2BigInt(BigInt(sortedDesc[0].hosts + 2))}.`,
    `Start the largest block at the beginning of ${actualParent}.`,
  ];

  return {
    parentCidr: actualParent,
    requirements: shuffled,
    canonicalSolution: canonical.data.allocations,
    hints,
  };
}

export function validateVlsmSubmission(
  q: VlsmQuestion,
  answersByReqId: Record<string, string>,
  requireLargestFirst = false,
): VlsmPracticeValidation {
  const parent = parseIpv4Cidr(q.parentCidr);
  if (!parent.ok) throw new Error(parent.message);
  const pStart = parent.data.network;
  const pEnd = pStart + (1n << BigInt(32 - parent.data.prefix)) - 1n;

  const rowIssues: Record<string, string> = {};
  const parsedRows: { req: VlsmPracticeReq; start: bigint; end: bigint; prefix: number; cidr: string }[] = [];

  for (const req of q.requirements) {
    const raw = (answersByReqId[req.id] ?? '').trim();
    if (!raw) {
      rowIssues[req.id] = 'Enter a CIDR block (e.g. 192.168.1.0/25).';
      continue;
    }
    const c = parseIpv4Cidr(raw);
    if (!c.ok) {
      rowIssues[req.id] = c.message;
      continue;
    }
    const { ip, prefix, network } = c.data;
    if (ip !== network) {
      rowIssues[req.id] = `Address ${raw} has non-zero host bits; use network ID ${formatIpv4(network)}/${prefix}.`;
      continue;
    }
    if (prefix > 30) {
      rowIssues[req.id] = `LAN subnet must be /30 or larger (got /${prefix}).`;
      continue;
    }
    const size = 1n << BigInt(32 - prefix);
    const end = network + size - 1n;
    const usable = size - 2n;
    if (usable < BigInt(req.hosts)) {
      rowIssues[req.id] = `/${prefix} only provides ${usable.toString()} usable hosts, need ${req.hosts}.`;
      continue;
    }
    if (network < pStart || end > pEnd) {
      rowIssues[req.id] = `${formatIpv4(network)}/${prefix} falls outside parent ${q.parentCidr}.`;
      continue;
    }
    parsedRows.push({ req, start: network, end, prefix, cidr: `${formatIpv4(network)}/${prefix}` });
  }

  for (let i = 0; i < parsedRows.length; i++) {
    for (let j = i + 1; j < parsedRows.length; j++) {
      const a = parsedRows[i];
      const b = parsedRows[j];
      if (a.start <= b.end && b.start <= a.end) {
        rowIssues[a.req.id] = rowIssues[a.req.id] ?? `Overlaps ${b.req.name} (${b.cidr}).`;
        rowIssues[b.req.id] = rowIssues[b.req.id] ?? `Overlaps ${a.req.name} (${a.cidr}).`;
      }
    }
  }

  if (requireLargestFirst && Object.keys(rowIssues).length === 0) {
    const byReqId = new Map(parsedRows.map((p) => [p.req.id, p]));
    for (const sol of q.canonicalSolution) {
      const submitted = byReqId.get(sol.id);
      if (submitted && submitted.cidr !== sol.cidr) {
        rowIssues[sol.id] = `Canonical largest-first expects ${sol.cidr} (got ${submitted.cidr}).`;
      }
    }
  }

  const issueCount = Object.keys(rowIssues).length;
  return {
    valid: issueCount === 0 && parsedRows.length === q.requirements.length,
    rowIssues,
    summaryMessage:
      issueCount === 0
        ? 'Valid VLSM allocation! All subnets fit the parent block, satisfy host capacities, and do not overlap.'
        : `${issueCount} requirement row(s) need adjustment.`,
  };
}

// ---- T29: Binary Conversion Practice ---------------------------------------

export type BinaryPracticeMode = 'dec-to-bin' | 'bin-to-dec' | 'hex' | 'mixed';

export interface BinaryQuestion {
  direction: 'dec-to-bin' | 'bin-to-dec' | 'dec-to-hex' | 'hex-to-dec';
  bitWidth: 8 | 16 | 32;
  promptLabel: string;
  promptValue: string;
  numericValue: bigint;
  expectedCanonical: string;
  weightsBreakdown: string;
}

export function generateBinaryQuestion(
  mode: BinaryPracticeMode,
  bitWidth: 8 | 16 | 32 = 8,
  rng: Rng = Math.random,
): BinaryQuestion {
  const dirs: BinaryQuestion['direction'][] =
    mode === 'dec-to-bin'
      ? ['dec-to-bin']
      : mode === 'bin-to-dec'
        ? ['bin-to-dec']
        : mode === 'hex'
          ? ['dec-to-hex', 'hex-to-dec']
          : ['dec-to-bin', 'bin-to-dec', 'dec-to-hex', 'hex-to-dec'];

  const direction = pick(rng, dirs);
  let val = 0n;
  for (let i = 0; i < bitWidth; i++) {
    val = (val << 1n) | (rng() >= 0.5 ? 1n : 0n);
  }
  if (val === 0n) val = BigInt(randInt(rng, 1, 255));

  const binPadded = val.toString(2).padStart(bitWidth, '0');
  const hexUpper = val.toString(16).toUpperCase().padStart(bitWidth / 4, '0');
  const decStr = val.toString(10);

  const weights: string[] = [];
  for (let i = 0; i < binPadded.length; i++) {
    if (binPadded[i] === '1') {
      const exp = binPadded.length - 1 - i;
      weights.push((1n << BigInt(exp)).toString());
    }
  }
  const weightsBreakdown = `${binPadded} = ${weights.join(' + ') || '0'} = ${decStr} (0x${hexUpper})`;

  if (direction === 'dec-to-bin') {
    return {
      direction,
      bitWidth,
      promptLabel: `Convert ${bitWidth}-bit decimal to binary`,
      promptValue: decStr,
      numericValue: val,
      expectedCanonical: binPadded,
      weightsBreakdown,
    };
  }
  if (direction === 'bin-to-dec') {
    return {
      direction,
      bitWidth,
      promptLabel: `Convert ${bitWidth}-bit binary to decimal`,
      promptValue: binPadded,
      numericValue: val,
      expectedCanonical: decStr,
      weightsBreakdown,
    };
  }
  if (direction === 'dec-to-hex') {
    return {
      direction,
      bitWidth,
      promptLabel: `Convert ${bitWidth}-bit decimal to hexadecimal`,
      promptValue: decStr,
      numericValue: val,
      expectedCanonical: hexUpper,
      weightsBreakdown,
    };
  }
  return {
    direction,
    bitWidth,
    promptLabel: `Convert hexadecimal to decimal`,
    promptValue: `0x${hexUpper}`,
    numericValue: val,
    expectedCanonical: decStr,
    weightsBreakdown,
  };
}

export function checkBinaryAnswer(q: BinaryQuestion, rawAnswer: string): ToolResult<{ correct: boolean }> {
  const s = rawAnswer.trim();
  if (!s) return { ok: false, message: 'Enter an answer first.' };

  if (q.direction === 'dec-to-bin') {
    const clean = s.replace(/\s+/g, '').replace(/^0[bB]/, '');
    if (!/^[01]+$/.test(clean)) return { ok: false, message: 'Enter binary digits (0 and 1 only).' };
    return { ok: true, data: { correct: BigInt(`0b${clean}`) === q.numericValue } };
  }
  if (q.direction === 'dec-to-hex') {
    const clean = s.replace(/^0[xX]/, '');
    if (!/^[0-9a-fA-F]+$/.test(clean)) return { ok: false, message: 'Enter hexadecimal digits (0–9, A–F).' };
    return { ok: true, data: { correct: BigInt(`0x${clean}`) === q.numericValue } };
  }
  if (!/^(0|[1-9][0-9]*)$/.test(s)) return { ok: false, message: 'Enter a nonnegative decimal integer.' };
  return { ok: true, data: { correct: BigInt(s) === q.numericValue } };
}
