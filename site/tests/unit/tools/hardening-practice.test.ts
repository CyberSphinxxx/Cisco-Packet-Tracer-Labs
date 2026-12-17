import { describe, expect, it } from 'vitest';
import {
  checkCliRecallAnswer,
  checkIpv6DrillAnswer,
  checkWildcardAclAnswer,
  generateCliRecallDrill,
  generateIpv6Drill,
  generateRouteLookupDrill,
  generateSwitchHardeningConfig,
  generateWildcardAclDrill,
  sanitizeAndDiffIosConfig,
} from '../../../src/lib/tools/hardening-practice';

describe('T43-T48 hardening & practice pure tools', () => {
  it('T43 redacts secrets cleanly and preserves RFC1918/doc IPs while computing line diffs', () => {
    const res = sanitizeAndDiffIosConfig({
      runningConfig: [
        'hostname R1',
        'enable secret 9 mySecretHash',
        'username ops privilege 15 secret TopSecret99',
        'snmp-server community PrivateRO RO',
        'interface Gi0/0',
        ' ip address 192.0.2.1 255.255.255.0',
        'line vty 0 4',
        ' transport input telnet ssh',
      ].join('\n'),
      targetConfig: [
        'hostname R1',
        'enable secret <HASH>',
        'username ops privilege 15 secret <SECRET>',
        'snmp-server community <RO> RO',
        'interface Gi0/0',
        ' ip address 192.0.2.1 255.255.255.0',
        'line vty 0 4',
        ' transport input ssh',
      ].join('\n'),
      redactPublicIps: false,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.totalRedactions).toBeGreaterThanOrEqual(4);
    expect(res.data.sanitizedRunning).not.toContain('mySecretHash');
    expect(res.data.sanitizedRunning).not.toContain('TopSecret99');
    expect(res.data.sanitizedRunning).not.toContain('PrivateRO');
    expect(res.data.sanitizedRunning).toContain('192.0.2.1');
    expect(res.data.addedCount).toBeGreaterThanOrEqual(1);
    expect(res.data.removedCount).toBeGreaterThanOrEqual(1);
  });

  it('T44 generates switch hardening script with SSHv2, Port Security, and BPDU Guard', () => {
    const res = generateSwitchHardeningConfig({
      hostname: 'SW-EDGE-1',
      domainName: 'corp.local',
      adminUsername: 'secadmin',
      managementVlan: 99,
      managementIpCidr: '10.99.0.10/24',
      defaultGateway: '10.99.0.1',
      rsaModulus: 2048,
      execTimeoutMinutes: 10,
      accessPortRange: 'Fa0/1-12',
      accessVlan: 10,
      enablePortSecurity: true,
      enableBpduGuard: true,
      unusedPortRange: 'Fa0/13-24',
      bannerText: 'Lab Use Only',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const joined = res.data.commands.join('\n');
    expect(joined).toContain('crypto key generate rsa modulus 2048');
    expect(joined).toContain('ip ssh version 2');
    expect(joined).toContain('transport input ssh');
    expect(joined).toContain('spanning-tree bpduguard enable');
    expect(joined).toContain('switchport port-security mac-address sticky');
  });

  it('T45 generates deterministic wildcard drills and validates equivalent wildcard inputs', () => {
    let idx = 0;
    const seq = [0.0, 0.2, 0.4, 0.6, 0.8, 0.9];
    const rng = () => seq[idx++ % seq.length];
    const q = generateWildcardAclDrill('easy', rng);
    const ok = checkWildcardAclAnswer(q, q.expectedWildcard, q.expectedNetwork);
    expect(ok.allCorrect).toBe(true);
    const bad = checkWildcardAclAnswer(q, '255.255.255.0', '0.0.0.0');
    expect(bad.wildcardOk).toBe(false);
  });

  it('T46 generates and grades IPv6 compression, expansion, EUI-64, and scope prompts', () => {
    let c = 0;
    for (let i = 0; i < 8; i++) {
      const q = generateIpv6Drill(() => {
        c = (c + 0.13) % 1;
        return c;
      });
      const pass = checkIpv6DrillAnswer(q, q.expectedAnswer);
      expect(pass.correct).toBe(true);
    }
  });

  it('T47 strictly prefers Longest Prefix Match over lower Administrative Distance', () => {
    // When rnd picks use27Instead=false (/26 matches .10-.60), OSPF /26 beats static /24!
    let step = 0;
    const q = generateRouteLookupDrill(() => (step++ % 3 === 0 ? 0.1 : 0.2));
    expect(q.winnerId).toBe('R-MORE-SPECIFIC');
  });

  it('T48 filters CLI drill bank and grades exact canonical commands cleanly', () => {
    const q = generateCliRecallDrill('security', () => 0);
    expect(q.category).toBe('security');
    expect(checkCliRecallAnswer(q, q.canonicalCommand.toUpperCase()).correct).toBe(true);
    expect(checkCliRecallAnswer(q, 'show something wrong').correct).toBe(false);
  });
});
