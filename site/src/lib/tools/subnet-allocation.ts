import { ipv4RangeIntervalsToCidrs } from './cidr';
import { formatIpv4, parseIpv4Cidr, prefixToMask } from './ipv4';
import type { ToolResult } from './types';

export function ceilLog2BigInt(n: bigint): number {
  if (n <= 1n) return 0;
  let k = 0;
  let p = 1n;
  while (p < n) {
    p <<= 1n;
    k++;
  }
  return k;
}

// ---- T04: FLSM Calculator --------------------------------------------------

export interface FlsmPlan {
  parentCidr: string;
  parentPrefix: number;
  parentStart: bigint;
  childPrefix: number;
  borrowedBits: number;
  requestedMode: 'subnets' | 'hosts' | 'both';
  requestedSubnets: string | null;
  requestedHosts: string | null;
  availableSubnets: bigint;
  availableSubnetsStr: string;
  childBlockSize: bigint;
  childBlockSizeStr: string;
  usableHostsPerSubnet: string;
  childMask: string;
  childWildcard: string;
  p2pMode: boolean;
}

export interface FlsmRow {
  index: string;
  network: string;
  cidr: string;
  firstUsable: string;
  lastUsable: string;
  broadcast: string | null;
  usableHosts: string;
}

export function calculateFlsm(options: {
  parentCidr: string;
  mode: 'subnets' | 'hosts' | 'both';
  subnetCount?: string;
  minHosts?: string;
  allowP2p?: boolean;
}): ToolResult<FlsmPlan> {
  const parentRes = parseIpv4Cidr(options.parentCidr);
  if (!parentRes.ok) return { ...parentRes, field: 'parent' };

  const { ip, prefix: parentPrefix, network: parentStart } = parentRes.data;
  const warnings: string[] = [];
  const normParent = `${formatIpv4(parentStart)}/${parentPrefix}`;
  if (ip !== parentStart) {
    warnings.push(`Parent ${options.parentCidr.trim()} had host bits set; normalized to ${normParent}.`);
  }

  const maxChildPrefix = options.allowP2p ? 31 : 30;
  let reqSubnets: bigint | null = null;
  let reqHosts: bigint | null = null;
  let minChildPrefixFromSubnets = parentPrefix;
  let maxChildPrefixFromHosts = maxChildPrefix;

  if (options.mode === 'subnets' || options.mode === 'both') {
    const s = (options.subnetCount ?? '').trim();
    if (!/^[1-9][0-9]*$/.test(s)) {
      return { ok: false, field: 'subnets', message: 'Requested subnet count must be a positive integer (>= 1).' };
    }
    reqSubnets = BigInt(s);
    const borrow = ceilLog2BigInt(reqSubnets);
    minChildPrefixFromSubnets = parentPrefix + borrow;
    if (minChildPrefixFromSubnets > maxChildPrefix) {
      return {
        ok: false,
        field: 'subnets',
        message: `Cannot create ${s} ${options.allowP2p ? '/31' : 'LAN (/30 or larger)'} subnets inside /${parentPrefix}. Maximum possible is ${(1n << BigInt(maxChildPrefix - parentPrefix)).toString()}.`,
      };
    }
  }

  if (options.mode === 'hosts' || options.mode === 'both') {
    const h = (options.minHosts ?? '').trim();
    if (!/^[1-9][0-9]*$/.test(h)) {
      return { ok: false, field: 'hosts', message: 'Minimum usable hosts must be a positive integer (>= 1).' };
    }
    reqHosts = BigInt(h);
    if (options.allowP2p && reqHosts <= 2n) {
      maxChildPrefixFromHosts = 31;
    } else {
      const hostBits = ceilLog2BigInt(reqHosts + 2n);
      maxChildPrefixFromHosts = 32 - hostBits;
      if (maxChildPrefixFromHosts > 30) maxChildPrefixFromHosts = 30;
    }
    if (maxChildPrefixFromHosts < parentPrefix) {
      return {
        ok: false,
        field: 'hosts',
        message: `Parent ${normParent} is too small to provide ${h} usable hosts per subnet.`,
      };
    }
  }

  if (options.mode === 'both' && minChildPrefixFromSubnets > maxChildPrefixFromHosts) {
    return {
      ok: false,
      field: 'hosts',
      message: `Both constraints cannot be satisfied simultaneously in ${normParent}: ${reqSubnets?.toString()} subnets need at least /${minChildPrefixFromSubnets}, while ${reqHosts?.toString()} hosts need /${maxChildPrefixFromHosts} or larger.`,
    };
  }

  const childPrefix = options.mode === 'hosts' ? maxChildPrefixFromHosts : minChildPrefixFromSubnets;
  const borrowedBits = childPrefix - parentPrefix;
  const availableSubnets = 1n << BigInt(borrowedBits);
  const childBlockSize = 1n << BigInt(32 - childPrefix);
  const childMask = prefixToMask(childPrefix);
  const childWildcard = childBlockSize - 1n;
  const usable = childPrefix === 31 ? 2n : childBlockSize - 2n;

  if (reqSubnets !== null && availableSubnets > reqSubnets) {
    warnings.push(
      `Requested ${reqSubnets.toString()} subnet(s); binary borrowing (${borrowedBits} bit(s)) yields ${availableSubnets.toString()} equal /${childPrefix} subnets.`,
    );
  }

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      parentCidr: normParent,
      parentPrefix,
      parentStart,
      childPrefix,
      borrowedBits,
      requestedMode: options.mode,
      requestedSubnets: reqSubnets ? reqSubnets.toString() : null,
      requestedHosts: reqHosts ? reqHosts.toString() : null,
      availableSubnets,
      availableSubnetsStr: availableSubnets.toString(),
      childBlockSize,
      childBlockSizeStr: childBlockSize.toString(),
      usableHostsPerSubnet: usable.toString(),
      childMask: formatIpv4(childMask),
      childWildcard: formatIpv4(childWildcard),
      p2pMode: childPrefix === 31,
    },
  };
}

export function getFlsmRow(plan: FlsmPlan, index: bigint): FlsmRow {
  const start = plan.parentStart + index * plan.childBlockSize;
  const end = start + plan.childBlockSize - 1n;
  const is31 = plan.childPrefix === 31;
  return {
    index: (index + 1n).toString(),
    network: formatIpv4(start),
    cidr: `${formatIpv4(start)}/${plan.childPrefix}`,
    firstUsable: formatIpv4(is31 ? start : start + 1n),
    lastUsable: formatIpv4(is31 ? end : end - 1n),
    broadcast: is31 ? null : formatIpv4(end),
    usableHosts: plan.usableHostsPerSubnet,
  };
}

export function getFlsmPage(plan: FlsmPlan, pageOneBased: bigint, pageSize = 50): {
  rows: FlsmRow[];
  page: bigint;
  totalPages: bigint;
} {
  const safeSize = BigInt(Math.max(1, Math.min(100, pageSize)));
  const totalPages = (plan.availableSubnets + safeSize - 1n) / safeSize;
  const page = pageOneBased < 1n ? 1n : pageOneBased > totalPages ? totalPages : pageOneBased;
  const startIdx = (page - 1n) * safeSize;
  const endIdx = startIdx + safeSize < plan.availableSubnets ? startIdx + safeSize : plan.availableSubnets;
  const rows: FlsmRow[] = [];
  for (let i = startIdx; i < endIdx; i++) {
    rows.push(getFlsmRow(plan, i));
  }
  return { rows, page, totalPages };
}

// ---- T05: VLSM Calculator --------------------------------------------------

export interface VlsmRequirement {
  id: string;
  name: string;
  hosts: number;
  kind: 'lan' | 'p2p';
}

export interface VlsmAllocation {
  id: string;
  name: string;
  originalOrder: number;
  kind: 'lan' | 'p2p';
  requestedHosts: number;
  usableHosts: string;
  totalAddresses: string;
  unusedCapacity: string;
  prefix: number;
  cidr: string;
  network: string;
  mask: string;
  wildcard: string;
  firstUsable: string;
  lastUsable: string;
  broadcast: string | null;
  start: bigint;
  end: bigint;
}

export interface VlsmPlanResult {
  parentCidr: string;
  parentTotal: string;
  allocatedTotal: string;
  remainingTotal: string;
  allocations: VlsmAllocation[];
  remainingCidrs: string[];
  segments: { label: string; kind: 'used' | 'free'; size: bigint; percent: number }[];
}

export function calculateVlsm(parentCidrRaw: string, requirements: VlsmRequirement[]): ToolResult<VlsmPlanResult> {
  const parentRes = parseIpv4Cidr(parentCidrRaw);
  if (!parentRes.ok) return { ...parentRes, field: 'parent' };

  if (requirements.length === 0) {
    return { ok: false, message: 'Add at least one subnet requirement row.' };
  }
  if (requirements.length > 200) {
    return { ok: false, message: 'Limit VLSM requirement rows to 200.' };
  }

  const { ip, prefix: parentPrefix, network: parentStart } = parentRes.data;
  const parentSize = 1n << BigInt(32 - parentPrefix);
  const parentEnd = parentStart + parentSize - 1n;
  const normParent = `${formatIpv4(parentStart)}/${parentPrefix}`;

  const warnings: string[] = [];
  if (ip !== parentStart) {
    warnings.push(`Parent ${parentCidrRaw.trim()} had host bits set; normalized to ${normParent}.`);
  }

  const sized = requirements.map((req, idx) => {
    const cleanName = req.name.trim() || `Subnet ${idx + 1}`;
    if (!Number.isInteger(req.hosts) || req.hosts < 1 || req.hosts > 0xffff_fffe) {
      return { err: { ok: false as const, field: req.id, message: `${cleanName}: hosts must be a positive integer.` } };
    }
    if (req.kind === 'p2p') {
      if (req.hosts !== 2) {
        return {
          err: {
            ok: false as const,
            field: req.id,
            message: `${cleanName}: P2P (/31) mode requires exactly 2 endpoints (got ${req.hosts}). Use LAN mode for other host counts.`,
          },
        };
      }
      return { req, cleanName, idx, prefix: 31, blockSize: 2n, usable: 2n };
    }
    const hostBits = ceilLog2BigInt(BigInt(req.hosts) + 2n);
    const childPrefix = 32 - hostBits;
    const blockSize = 1n << BigInt(hostBits);
    return { req, cleanName, idx, prefix: childPrefix, blockSize, usable: blockSize - 2n };
  });

  for (const s of sized) {
    if ('err' in s && s.err) return s.err;
  }

  type ValidSized = Exclude<(typeof sized)[number], { err: unknown }>;
  const valid = (sized as ValidSized[]).slice().sort((a, b) => {
    if (b.blockSize !== a.blockSize) return b.blockSize > a.blockSize ? 1 : -1;
    return a.idx - b.idx;
  });

  let cursor = parentStart;
  let allocatedTotal = 0n;
  const allocations: VlsmAllocation[] = [];

  for (const item of valid) {
    const rem = cursor % item.blockSize;
    const alignedStart = rem === 0n ? cursor : cursor + (item.blockSize - rem);
    const end = alignedStart + item.blockSize - 1n;
    if (end > parentEnd) {
      return {
        ok: false,
        message: `Insufficient address space in ${normParent}: "${item.cleanName}" (${item.req.hosts} hosts -> /${item.prefix}) exceeds parent boundary ${formatIpv4(parentEnd)}.`,
      };
    }

    const mask = prefixToMask(item.prefix);
    const wildcard = item.blockSize - 1n;
    const is31 = item.prefix === 31;
    allocations.push({
      id: item.req.id,
      name: item.cleanName,
      originalOrder: item.idx + 1,
      kind: item.req.kind,
      requestedHosts: item.req.hosts,
      usableHosts: item.usable.toString(),
      totalAddresses: item.blockSize.toString(),
      unusedCapacity: (item.usable - BigInt(item.req.hosts)).toString(),
      prefix: item.prefix,
      cidr: `${formatIpv4(alignedStart)}/${item.prefix}`,
      network: formatIpv4(alignedStart),
      mask: formatIpv4(mask),
      wildcard: formatIpv4(wildcard),
      firstUsable: formatIpv4(is31 ? alignedStart : alignedStart + 1n),
      lastUsable: formatIpv4(is31 ? end : end - 1n),
      broadcast: is31 ? null : formatIpv4(end),
      start: alignedStart,
      end,
    });
    allocatedTotal += item.blockSize;
    cursor = end + 1n;
  }

  const remainingTotal = parentSize - allocatedTotal;
  const remainingCidrs =
    cursor <= parentEnd ? ipv4RangeIntervalsToCidrs(cursor, parentEnd).map((c) => c.cidr) : [];

  const segments: VlsmPlanResult['segments'] = [];
  for (const a of allocations) {
    const pct = Number((a.end - a.start + 1n) * 10000n / parentSize) / 100;
    segments.push({ label: `${a.name} (${a.cidr})`, kind: 'used', size: a.end - a.start + 1n, percent: pct });
  }
  if (remainingTotal > 0n) {
    const pct = Number((remainingTotal * 10000n) / parentSize) / 100;
    segments.push({ label: `Unallocated (${remainingTotal.toString()} addr)`, kind: 'free', size: remainingTotal, percent: pct });
  }

  return {
    ok: true,
    warnings: warnings.length ? warnings : undefined,
    data: {
      parentCidr: normParent,
      parentTotal: parentSize.toString(),
      allocatedTotal: allocatedTotal.toString(),
      remainingTotal: remainingTotal.toString(),
      allocations,
      remainingCidrs,
      segments,
    },
  };
}
