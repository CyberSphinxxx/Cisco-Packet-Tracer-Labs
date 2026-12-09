import { describe, expect, it } from 'vitest';
import { isRouterEligiblePath, resolveNavMode } from '../../src/lib/navigation/mode-core.mjs';

describe('navigation mode & router eligibility contract', () => {
  it('resolves PTL_NAV_MODE fail-closed and defaults to native', () => {
    expect(resolveNavMode({})).toBe('native');
    expect(resolveNavMode({ PTL_NAV_MODE: '' })).toBe('native');
    expect(resolveNavMode({ PTL_NAV_MODE: 'native' })).toBe('native');
    expect(() => resolveNavMode({ PTL_NAV_MODE: 'ROUTER' })).toThrow(/Invalid PTL_NAV_MODE/);
    expect(() => resolveNavMode({ PTL_NAV_MODE: 'spa' })).toThrow(/Invalid PTL_NAV_MODE/);
    expect(() => resolveNavMode({ PTL_NAV_MODE: 'auto' })).toThrow(/Invalid PTL_NAV_MODE/);
  });

  it('keeps public read-only/calculator routes router-eligible and protected/stateful routes native', () => {
    expect(isRouterEligiblePath('/')).toBe(true);
    expect(isRouterEligiblePath('/tools/')).toBe(true);
    expect(isRouterEligiblePath('/tools/ipv4-subnet-calculator/')).toBe(true);
    expect(isRouterEligiblePath('/labs/')).toBe(true);
    expect(isRouterEligiblePath('/labs/network-fundamentals/ios-navigation-and-initial-config/')).toBe(true);
    expect(isRouterEligiblePath('/docs/binary-subnet-math/')).toBe(true);
    expect(isRouterEligiblePath('/topics/subnetting/')).toBe(true);
    expect(isRouterEligiblePath('/practice/')).toBe(true);
    expect(isRouterEligiblePath('/practice/ccna/')).toBe(true);
    expect(isRouterEligiblePath('/practice/sets/ccna-v1-1-domain-1/')).toBe(true);

    // Strictly native boundaries
    expect(isRouterEligiblePath('/practice/session/')).toBe(false);
    expect(isRouterEligiblePath('/practice/results/')).toBe(false);
    expect(isRouterEligiblePath('/practice/progress/')).toBe(false);
    expect(isRouterEligiblePath('/tools/password-generator/')).toBe(false);
    expect(isRouterEligiblePath('/search/')).toBe(false);
    expect(isRouterEligiblePath('/network-explorer/')).toBe(false);
    expect(isRouterEligiblePath('/404/')).toBe(false);
    expect(isRouterEligiblePath('/labs/x/starter.pkt')).toBe(false);

    // Sub-base normalization
    expect(isRouterEligiblePath('/sub/tools/', '/sub/')).toBe(true);
    expect(isRouterEligiblePath('/sub/practice/session/', '/sub/')).toBe(false);
    expect(isRouterEligiblePath('/sub/network-explorer/', '/sub/')).toBe(false);
    expect(isRouterEligiblePath('/tools/', '/sub/')).toBe(false);
  });
});
