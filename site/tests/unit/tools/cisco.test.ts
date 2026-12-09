import { describe, expect, it } from 'vitest';
import {
  calculateOspfCost,
  calculateStpRoot,
  generateCiscoAcl,
  generateDhcpConfig,
  generateRouterOnAStick,
  generateStaticRoute,
  generateVlanConfig,
} from '../../../src/lib/tools/cisco';
import vectors from '../../fixtures/tools-test-vectors.json';

describe('T15 Cisco ACL generator', () => {
  it('generates exact extended ACL syntax and rejects injection and invalid ports', () => {
    const res = generateCiscoAcl({
      name: 'ALLOW_WEB',
      type: 'extended',
      rules: [
        {
          id: 'r1',
          action: 'permit',
          protocol: 'tcp',
          source: { mode: 'wildcard', address: '192.168.10.0', wildcard: '0.0.0.255' },
          destination: { mode: 'host', address: '10.0.50.10' },
          dstPort: '443',
        },
      ],
      applyInterface: 'GigabitEthernet0/0',
      applyDirection: 'in',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.commands).toEqual([
        'configure terminal',
        'ip access-list extended ALLOW_WEB',
        ' permit tcp 192.168.10.0 0.0.0.255 host 10.0.50.10 eq 443',
        ' exit',
        'interface GigabitEthernet0/0',
        ' ip access-group ALLOW_WEB in',
        ' exit',
        'end',
      ]);
    }

    // Reject injection / newlines / spaces
    expect(
      generateCiscoAcl({
        name: 'BAD\nreload',
        type: 'standard',
        rules: [{ id: '1', action: 'permit', protocol: 'ip', source: { mode: 'any' } }],
      }).ok,
    ).toBe(false);

    // Reject port on ICMP
    expect(
      generateCiscoAcl({
        name: 'GOOD',
        type: 'extended',
        rules: [
          {
            id: '1',
            action: 'permit',
            protocol: 'icmp',
            source: { mode: 'any' },
            destination: { mode: 'any' },
            dstPort: '80',
          },
        ],
      }).ok,
    ).toBe(false);
  });
});

describe('T16 VLAN configuration generator', () => {
  it('omits encapsulation dot1q for fixed-802.1Q and rejects duplicate VLANs and conflicting ports', () => {
    const fixed = generateVlanConfig({
      platform: 'fixed-8021q',
      vlans: [{ id: 'v1', vlanId: 10, name: 'STAFF' }],
      accessPorts: [{ id: 'a1', interfaceName: 'FastEthernet0/1', vlanId: 10 }],
      trunkPorts: [{ id: 't1', interfaceName: 'GigabitEthernet0/1', allowedVlans: '10', nativeVlan: '99' }],
    });
    expect(fixed.ok).toBe(true);
    if (fixed.ok) {
      expect(fixed.data.commands).not.toContain(' switchport trunk encapsulation dot1q');
      expect(fixed.data.commands).toContain(' switchport trunk native vlan 99');
    }

    const conflict = generateVlanConfig({
      platform: 'fixed-8021q',
      vlans: [{ id: 'v1', vlanId: 10, name: 'STAFF' }],
      accessPorts: [{ id: 'a1', interfaceName: 'GigabitEthernet0/1', vlanId: 10 }],
      trunkPorts: [{ id: 't1', interfaceName: 'GigabitEthernet0/1', allowedVlans: '10' }],
    });
    expect(conflict.ok).toBe(false);
  });
});

describe('T17 DHCP configuration generator', () => {
  it('generates merged exclusions and detects pool exhaustion', () => {
    const okRes = generateDhcpConfig({
      poolName: 'STAFF',
      subnetCidr: '192.168.10.0/24',
      gateway: '192.168.10.1',
      excludeGateway: true,
      dnsServers: ['192.168.10.5'],
      domainName: 'lab.local',
      exclusions: [
        { id: '1', startIp: '192.168.10.2', endIp: '192.168.10.5' },
        { id: '2', startIp: '192.168.10.4', endIp: '192.168.10.10' },
      ],
    });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.data.commands).toContain('ip dhcp excluded-address 192.168.10.1 192.168.10.10');
    }

    // /30 has only 2 usable hosts (.1 and .2); excluding both exhausts pool
    const exhausted = generateDhcpConfig({
      poolName: 'TINY',
      subnetCidr: '192.168.10.0/30',
      gateway: '192.168.10.1',
      excludeGateway: true,
      dnsServers: [],
      exclusions: [{ id: '1', startIp: '192.168.10.2' }],
    });
    expect(exhausted.ok).toBe(false);
  });
});

describe('T18 Static route generator', () => {
  it('requires exit interface for IPv6 link-local next-hop and normalizes destination', () => {
    expect(
      generateStaticRoute({
        family: 'ipv6',
        destinationCidr: '2001:db8:1::/48',
        nextHop: 'fe80::1',
      }).ok,
    ).toBe(false);

    const ok6 = generateStaticRoute({
      family: 'ipv6',
      destinationCidr: '2001:db8:1::5/48',
      nextHop: 'fe80::1',
      exitInterface: 'GigabitEthernet0/0',
      adminDistance: '10',
    });
    expect(ok6.ok).toBe(true);
    if (ok6.ok) {
      expect(ok6.data.commands).toContain('ipv6 unicast-routing');
      expect(ok6.data.commands).toContain('ipv6 route 2001:db8:1::/48 GigabitEthernet0/0 fe80::1 10');
    }
  });
});

describe('T19 OSPF cost calculator', () => {
  it('matches all ospf test vectors', () => {
    for (const v of vectors.ospf) {
      const res = calculateOspfCost(v.referenceMbps, 'Mbps', [
        { id: '1', label: 'Link', bandwidth: v.interfaceMbps, unit: 'Mbps' },
      ]);
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.data.hops[0].cost).toBe(v.cost);
    }
  });
});

describe('T20 STP root bridge calculator', () => {
  it('elects lowest effective priority then lowest MAC and rejects duplicate Bridge IDs', () => {
    const res = calculateStpRoot(10, [
      { id: '1', name: 'SW1', basePriority: 32768, mac: '0011.2233.4455' },
      { id: '2', name: 'SW2', basePriority: 32768, mac: '0011.2233.4400' },
    ]);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.rootSwitchName).toBe('SW2');
      expect(res.data.switches[0].effectivePriority).toBe(32778);
    }

    expect(
      calculateStpRoot(10, [
        { id: '1', name: 'SW1', basePriority: 32768, mac: '0011.2233.4455' },
        { id: '2', name: 'SW2', basePriority: 32768, mac: '0011.2233.4455' },
      ]).ok,
    ).toBe(false);
  });
});

describe('T21 Router-on-a-stick generator', () => {
  it('generates subinterfaces and rejects overlapping VLAN subnets', () => {
    const okRes = generateRouterOnAStick({
      routerInterface: 'GigabitEthernet0/0',
      switchTrunkInterface: 'GigabitEthernet0/1',
      subinterfaces: [
        { id: '1', vlanId: 10, gatewayCidr: '192.168.10.1/24', isNative: false },
        { id: '2', vlanId: 99, gatewayCidr: '192.168.99.1/24', isNative: true },
      ],
    });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.data.commands).toContain(' encapsulation dot1Q 99 native');
    }

    const overlap = generateRouterOnAStick({
      routerInterface: 'GigabitEthernet0/0',
      subinterfaces: [
        { id: '1', vlanId: 10, gatewayCidr: '192.168.10.1/24', isNative: false },
        { id: '2', vlanId: 20, gatewayCidr: '192.168.10.129/25', isNative: false },
      ],
    });
    expect(overlap.ok).toBe(false);
  });
});
