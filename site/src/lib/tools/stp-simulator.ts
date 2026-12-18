export type StpCostStandard = 'short' | 'long';

export interface StpNodeInput {
  id: string;
  name: string;
  priority: number;
  mac: string;
}

export interface StpLinkInput {
  id: string;
  a: string;
  aPort: string;
  b: string;
  bPort: string;
  bandwidthMbps: number;
  customCost?: number;
}

export interface StpPortOutcome {
  nodeId: string;
  port: string;
  peerId: string;
  peerPort: string;
  linkCost: number;
  role: 'Root' | 'Designated' | 'Alternate';
  state: 'FWD' | 'BLK';
  reason: string;
}

export interface StpSimulationResult {
  rootId: string;
  rootName: string;
  rootBid: string;
  vlanId: number;
  standard: StpCostStandard;
  nodeCosts: { nodeId: string; name: string; bid: string; isRoot: boolean; rootPathCost: number; rootPort: string | null }[];
  portOutcomes: StpPortOutcome[];
}

export function normalizeStpMac(raw: string): string {
  const hex = raw.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  if (hex.length !== 12) return '0000.0000.ffff';
  return `${hex.slice(0, 4)}.${hex.slice(4, 8)}.${hex.slice(8, 12)}`;
}

export function defaultStpCost(bandwidthMbps: number, standard: StpCostStandard): number {
  if (standard === 'long') {
    if (bandwidthMbps >= 100000) return 200;
    if (bandwidthMbps >= 10000) return 2000;
    if (bandwidthMbps >= 1000) return 20000;
    if (bandwidthMbps >= 100) return 200000;
    return 2000000;
  }
  if (bandwidthMbps >= 10000) return 2;
  if (bandwidthMbps >= 1000) return 4;
  if (bandwidthMbps >= 100) return 19;
  return 100;
}

function compareBid(aPri: number, aMac: string, bPri: number, bMac: string): number {
  if (aPri !== bPri) return aPri - bPri;
  const ma = aMac.replace(/\./g, '');
  const mb = bMac.replace(/\./g, '');
  return ma < mb ? -1 : ma > mb ? 1 : 0;
}

export function simulateStpTopology(
  nodes: StpNodeInput[],
  links: StpLinkInput[],
  vlanId = 1,
  standard: StpCostStandard = 'short',
): { ok: true; data: StpSimulationResult } | { ok: false; message: string } {
  if (nodes.length < 2) return { ok: false, message: 'Provide at least 2 switches.' };
  const ext = Math.max(0, Math.min(4094, vlanId));
  const normNodes = nodes.map((n) => ({
    ...n,
    effPri: n.priority + ext,
    normMac: normalizeStpMac(n.mac),
  }));

  // 1. Elect Root Bridge: lowest effective priority, then lowest MAC.
  const sortedByBid = [...normNodes].sort((a, b) => compareBid(a.effPri, a.normMac, b.effPri, b.normMac));
  const root = sortedByBid[0];
  const nodeMap = new Map(normNodes.map((n) => [n.id, n]));

  // Build adjacency with costs
  const linkCosts = new Map<string, number>();
  for (const l of links) {
    const cost = l.customCost && l.customCost > 0 ? l.customCost : defaultStpCost(l.bandwidthMbps, standard);
    linkCosts.set(l.id, cost);
  }

  // 2. Dijkstra / shortest Root Path Cost with Cisco tie-breakers (neighbor BID, port string)
  const dist = new Map<string, number>();
  const rootPortMap = new Map<string, { port: string; linkId: string; peerId: string }>();
  for (const n of normNodes) dist.set(n.id, n.id === root.id ? 0 : Infinity);

  const visited = new Set<string>();
  while (visited.size < normNodes.length) {
    let cur: string | null = null;
    for (const n of normNodes) {
      if (visited.has(n.id)) continue;
      const d = dist.get(n.id)!;
      if (d === Infinity) continue;
      if (
        cur === null ||
        d < dist.get(cur)! ||
        (d === dist.get(cur)! &&
          compareBid(nodeMap.get(n.id)!.effPri, nodeMap.get(n.id)!.normMac, nodeMap.get(cur)!.effPri, nodeMap.get(cur)!.normMac) < 0)
      ) {
        cur = n.id;
      }
    }
    if (!cur) break;
    visited.add(cur);

    for (const l of links) {
      if (l.a !== cur && l.b !== cur) continue;
      const peerId = l.a === cur ? l.b : l.a;
      if (visited.has(peerId)) continue;
      const cost = linkCosts.get(l.id)!;
      const cand = dist.get(cur)! + cost;
      const curBest = dist.get(peerId)!;
      const myPortOnPeer = l.a === cur ? l.bPort : l.aPort;
      const prevRp = rootPortMap.get(peerId);
      const prevUpstream = prevRp ? nodeMap.get(prevRp.peerId)! : null;
      const thisUpstream = nodeMap.get(cur)!;

      const better =
        cand < curBest ||
        (cand === curBest &&
          prevUpstream &&
          (compareBid(thisUpstream.effPri, thisUpstream.normMac, prevUpstream.effPri, prevUpstream.normMac) < 0 ||
            (compareBid(thisUpstream.effPri, thisUpstream.normMac, prevUpstream.effPri, prevUpstream.normMac) === 0 &&
              myPortOnPeer.localeCompare(prevRp!.port) < 0)));

      if (better) {
        dist.set(peerId, cand);
        rootPortMap.set(peerId, { port: myPortOnPeer, linkId: l.id, peerId: cur });
      }
    }
  }

  // 3. Per-link port roles (Designated vs Root vs Alternate/Blocked)
  const portOutcomes: StpPortOutcome[] = [];
  for (const l of links) {
    const na = nodeMap.get(l.a);
    const nb = nodeMap.get(l.b);
    if (!na || !nb) continue;
    const cost = linkCosts.get(l.id)!;
    const da = dist.get(na.id)!;
    const db = dist.get(nb.id)!;
    const rpA = rootPortMap.get(na.id);
    const rpB = rootPortMap.get(nb.id);

    const aIsRootPort = rpA?.linkId === l.id;
    const bIsRootPort = rpB?.linkId === l.id;

    // On a segment where one end is a Root Port toward the other, the upstream peer is always Designated.
    // Otherwise compare sender Root Path Cost -> sender BID -> port name.
    let designatedSide: 'a' | 'b';
    if (aIsRootPort && !bIsRootPort) designatedSide = 'b';
    else if (bIsRootPort && !aIsRootPort) designatedSide = 'a';
    else if (da !== db) designatedSide = da < db ? 'a' : 'b';
    else designatedSide = compareBid(na.effPri, na.normMac, nb.effPri, nb.normMac) <= 0 ? 'a' : 'b';

    const roleA: StpPortOutcome['role'] = aIsRootPort ? 'Root' : designatedSide === 'a' ? 'Designated' : 'Alternate';
    const roleB: StpPortOutcome['role'] = bIsRootPort ? 'Root' : designatedSide === 'b' ? 'Designated' : 'Alternate';

    portOutcomes.push({
      nodeId: na.id,
      port: l.aPort,
      peerId: nb.id,
      peerPort: l.bPort,
      linkCost: cost,
      role: roleA,
      state: roleA === 'Alternate' ? 'BLK' : 'FWD',
      reason:
        roleA === 'Root'
          ? `Best Root Path Cost (${da}) toward ${root.name}`
          : roleA === 'Designated'
            ? `Lowest Root Path Cost / BID on segment`
            : `Blocked to prevent L2 loop (peer ${nb.name} wins Designated)`,
    });
    portOutcomes.push({
      nodeId: nb.id,
      port: l.bPort,
      peerId: na.id,
      peerPort: l.aPort,
      linkCost: cost,
      role: roleB,
      state: roleB === 'Alternate' ? 'BLK' : 'FWD',
      reason:
        roleB === 'Root'
          ? `Best Root Path Cost (${db}) toward ${root.name}`
          : roleB === 'Designated'
            ? `Lowest Root Path Cost / BID on segment`
            : `Blocked to prevent L2 loop (peer ${na.name} wins Designated)`,
    });
  }

  return {
    ok: true,
    data: {
      rootId: root.id,
      rootName: root.name,
      rootBid: `${root.effPri}.${root.normMac}`,
      vlanId: ext,
      standard,
      nodeCosts: normNodes.map((n) => ({
        nodeId: n.id,
        name: n.name,
        bid: `${n.effPri}.${n.normMac}`,
        isRoot: n.id === root.id,
        rootPathCost: dist.get(n.id)!,
        rootPort: rootPortMap.get(n.id)?.port ?? null,
      })),
      portOutcomes,
    },
  };
}
