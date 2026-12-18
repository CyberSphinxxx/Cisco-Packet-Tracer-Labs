import { formatIpv4, parseIpv4Cidr } from './ipv4';

export interface SubnetTreeNode {
  id: string;
  networkInt: number;
  prefix: number;
  label: string;
  children?: [SubnetTreeNode, SubnetTreeNode];
}

export interface SubnetTreeLeafRow {
  id: string;
  cidr: string;
  network: string;
  broadcast: string | null;
  firstUsable: string;
  lastUsable: string;
  usableHosts: number;
  mask: string;
  wildcard: string;
  label: string;
  canSplit: boolean;
  canJoin: boolean;
  parentId: string | null;
}

export function createRootSubnetNode(rawCidr: string): { ok: true; node: SubnetTreeNode } | { ok: false; message: string } {
  const parsed = parseIpv4Cidr(rawCidr);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  if (parsed.data.prefix > 31) return { ok: false, message: 'Parent CIDR must be /0 to /31 so blocks can be split.' };
  const net = Number(parsed.data.network);
  return {
    ok: true,
    node: { id: 'root', networkInt: net, prefix: parsed.data.prefix, label: 'Root Pool' },
  };
}

export function splitSubnetNode(root: SubnetTreeNode, targetId: string): SubnetTreeNode {
  if (root.children) {
    return {
      ...root,
      children: [splitSubnetNode(root.children[0], targetId), splitSubnetNode(root.children[1], targetId)],
    };
  }
  if (root.id !== targetId || root.prefix >= 32) return root;
  const childPrefix = root.prefix + 1;
  const step = 2 ** (32 - childPrefix);
  return {
    ...root,
    children: [
      { id: `${root.id}.0`, networkInt: root.networkInt, prefix: childPrefix, label: `${root.label} A` },
      { id: `${root.id}.1`, networkInt: (root.networkInt + step) >>> 0, prefix: childPrefix, label: `${root.label} B` },
    ],
  };
}

export function joinSubnetParent(root: SubnetTreeNode, parentId: string): SubnetTreeNode {
  if (!root.children) return root;
  if (root.id === parentId) {
    return { id: root.id, networkInt: root.networkInt, prefix: root.prefix, label: root.label };
  }
  return {
    ...root,
    children: [joinSubnetParent(root.children[0], parentId), joinSubnetParent(root.children[1], parentId)],
  };
}

export function setSubnetNodeLabel(root: SubnetTreeNode, targetId: string, label: string): SubnetTreeNode {
  if (root.id === targetId) return { ...root, label: label.slice(0, 48) };
  if (!root.children) return root;
  return {
    ...root,
    children: [setSubnetNodeLabel(root.children[0], targetId, label), setSubnetNodeLabel(root.children[1], targetId, label)],
  };
}

export function flattenSubnetTree(root: SubnetTreeNode, parentId: string | null = null, canJoin = false): SubnetTreeLeafRow[] {
  if (root.children) {
    const bothLeaves = !root.children[0].children && !root.children[1].children;
    return [
      ...flattenSubnetTree(root.children[0], root.id, bothLeaves),
      ...flattenSubnetTree(root.children[1], root.id, bothLeaves),
    ];
  }

  const hostBits = 32 - root.prefix;
  const size = 2 ** hostBits;
  const maskInt = root.prefix === 0 ? 0 : (0xffffffff << hostBits) >>> 0;
  const wildInt = (~maskInt) >>> 0;
  const bcastInt = root.prefix >= 31 ? null : (root.networkInt + size - 1) >>> 0;
  const firstInt = root.prefix >= 31 ? root.networkInt : (root.networkInt + 1) >>> 0;
  const lastInt = root.prefix === 32 ? root.networkInt : root.prefix === 31 ? (root.networkInt + 1) >>> 0 : (bcastInt! - 1) >>> 0;
  const usableHosts = root.prefix === 32 ? 1 : root.prefix === 31 ? 2 : Math.max(0, size - 2);

  return [
    {
      id: root.id,
      cidr: `${formatIpv4(BigInt(root.networkInt))}/${root.prefix}`,
      network: formatIpv4(BigInt(root.networkInt)),
      broadcast: bcastInt !== null ? formatIpv4(BigInt(bcastInt)) : null,
      firstUsable: formatIpv4(BigInt(firstInt)),
      lastUsable: formatIpv4(BigInt(lastInt)),
      usableHosts,
      mask: formatIpv4(BigInt(maskInt)),
      wildcard: formatIpv4(BigInt(wildInt)),
      label: root.label,
      canSplit: root.prefix < 32,
      canJoin,
      parentId,
    },
  ];
}
