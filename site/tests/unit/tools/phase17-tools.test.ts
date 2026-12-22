import { describe, expect, it } from 'vitest';
import { simulateStpTopology } from '../../../src/lib/tools/stp-simulator';
import { lintIosConfig } from '../../../src/lib/tools/ios-linter';
import {
  createRootSubnetNode,
  flattenSubnetTree,
  joinSubnetParent,
  splitSubnetNode,
} from '../../../src/lib/tools/subnet-tree';

describe('T49 STP topology simulator', () => {
  it('elects lowest BID root bridge and blocks loop port by cost', () => {
    const res = simulateStpTopology(
      [
        { id: 'SW1', name: 'SW1', priority: 24576, mac: '0001.4210.1a01' },
        { id: 'SW2', name: 'SW2', priority: 32768, mac: '0001.4210.2b02' },
        { id: 'SW3', name: 'SW3', priority: 32768, mac: '0001.4210.0a03' },
      ],
      [
        { id: 'L1', a: 'SW1', aPort: 'Gi0/1', b: 'SW2', bPort: 'Gi0/1', bandwidthMbps: 1000 },
        { id: 'L2', a: 'SW1', aPort: 'Gi0/2', b: 'SW3', bPort: 'Gi0/1', bandwidthMbps: 1000 },
        { id: 'L3', a: 'SW2', aPort: 'Fa0/24', b: 'SW3', bPort: 'Fa0/24', bandwidthMbps: 100 },
      ],
      10,
      'short',
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.rootId).toBe('SW1');
    expect(res.data.rootBid).toBe('24586.0001.4210.1a01');
    const blocked = res.data.portOutcomes.filter((p) => p.state === 'BLK');
    expect(blocked).toHaveLength(1);
    expect(blocked[0].nodeId).toBe('SW2');
    expect(blocked[0].port).toBe('Fa0/24');
  });
});

describe('T50 Cisco IOS config fault linter', () => {
  it('flags shutdown interfaces, missing ipv6 unicast-routing, NAT asymmetry, and mask bugs', () => {
    const sample = `
hostname R1
interface Gi0/0
 ip address 192.168.10.1 255.255.255.0
 ipv6 address 2001:db8:10::1/64
 shutdown
ip nat inside source list 1 interface Gi0/1 overload
access-list 1 permit 192.168.10.0 255.255.255.0
`;
    const res = lintIosConfig(sample);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.hostname).toBe('R1');
    expect(res.data.errorCount).toBeGreaterThanOrEqual(3);
    expect(res.data.findings.some(f=>f.id.startsWith('acl-mask') && f.severity==='warning')).toBe(true);
    expect(res.data.findings.some((f) => f.id === 'ipv6-unicast')).toBe(true);
    expect(res.data.findings.some((f) => f.id === 'nat-roles')).toBe(true);
  });
});

describe('T51 visual subnet split/join tree', () => {
  it('splits /24 into /25 and /26 leaves and joins siblings back cleanly', () => {
    const init = createRootSubnetNode('192.168.10.0/24');
    expect(init.ok).toBe(true);
    if (!init.ok) return;
    let tree = splitSubnetNode(init.node, 'root');
    tree = splitSubnetNode(tree, 'root.1');
    let leaves = flattenSubnetTree(tree);
    expect(leaves.map((l) => l.cidr)).toEqual(['192.168.10.0/25', '192.168.10.128/26', '192.168.10.192/26']);
    expect(leaves[1].usableHosts).toBe(62);
    tree = joinSubnetParent(tree, 'root.1');
    leaves = flattenSubnetTree(tree);
    expect(leaves.map((l) => l.cidr)).toEqual(['192.168.10.0/25', '192.168.10.128/25']);
  });
});
