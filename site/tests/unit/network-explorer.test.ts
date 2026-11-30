import { describe, expect, it } from 'vitest';
import { networkDevices, networkScenes, networkScenarios, scenarioScene, scenarioCheck, packetKeyframes, routePoints, devicePosition, deviceConfiguration, packetProfile } from '../../src/lib/network-explorer';
import { realRepo } from '../helpers/repo';

describe('network teaching model', () => {
  it('only sends packets over actual connections and links to existing labs', () => {
    const labs = realRepo().labs;
    for (const item of [...networkDevices, ...networkScenarios]) expect(labs.some((lab) => lab.slug === item.labSlug), item.labSlug).toBe(true);
    for (const scenario of networkScenarios) for (const step of scenario.steps) for (const route of step.routes) {
      const scene = scenarioScene(scenario);
      expect(route.length).toBeGreaterThan(1);
      for (const id of route) expect(scene.nodes, `${scenario.id}: ${id} must be visible`).toContain(id);
      for (let i = 1; i < route.length; i++) {
        expect(scene.links.some(([a, b]) => (a === route[i - 1] && b === route[i]) || (b === route[i - 1] && a === route[i])), `${scenario.id}: ${route}`).toBe(true);
      }
    }
  });

  it('gives every lesson a valid knowledge check and every scene a coherent device layout', () => {
    expect(networkScenarios.length).toBeGreaterThanOrEqual(18);
    expect(new Set(networkScenarios.map((s) => s.id)).size).toBe(networkScenarios.length);
    expect(new Set(networkDevices.map((d) => d.id)).size).toBe(networkDevices.length);
    for (const scenario of networkScenarios) {
      const check = scenarioCheck(scenario);
      expect(check.question.length).toBeGreaterThan(10);
      expect(check.choices.length).toBeGreaterThanOrEqual(3);
      expect(check.answer).toBeGreaterThanOrEqual(0);
      expect(check.answer).toBeLessThan(check.choices.length);
      expect(check.explanation.length).toBeGreaterThan(30);
    }
    for (const scene of Object.values(networkScenes)) {
      expect(new Set(scene.nodes).size).toBe(scene.nodes.length);
      for (const id of scene.nodes) {
        const [x, y] = devicePosition(id, scene);
        expect(x).toBeGreaterThanOrEqual(10); expect(x).toBeLessThanOrEqual(85);
        expect(y).toBeGreaterThanOrEqual(25); expect(y).toBeLessThanOrEqual(85);
      }
      for (const link of scene.links) for (const id of link) expect(scene.nodes).toContain(id);
    }
  });

  it('uses scene-specific address views and keeps link-only exchanges out of the IP stack', () => {
    const server = networkDevices.find((d) => d.id === 'web')!;
    expect(deviceConfiguration(server, networkScenes.published).address).toBe('192.0.2.80 /24');
    expect(deviceConfiguration(server, networkScenes.office).address).toBe('198.51.100.80 /24');
    const wireless = networkScenarios.find((s) => s.id === 'wireless')!;
    expect(packetProfile(wireless.steps[0]).transport).toBe('No TCP or UDP header');
    expect(packetProfile(networkScenarios.find((s) => s.id === 'ping')!.steps[0]).network).toBe('Local-link exchange');
    expect(packetProfile(networkScenarios.find((s) => s.id === 'ipv6')!.steps[0]).network).toBe('IPv6');
  });

  it('keeps LAN broadcasts inside the router and denied requests away from the web server', () => {
    for (const scenario of networkScenarios.filter((s) => s.id === 'dhcp' || s.id === 'ping')) {
      for (const step of scenario.steps) for (const route of step.routes) {
        expect(route).not.toContain('dns');
        expect(route).not.toContain('web');
      }
    }
    const denied = networkScenarios.find((s) => s.id === 'acl')!;
    expect(denied.steps.some((step) => step.blocked)).toBe(true);
    for (const step of denied.steps) for (const route of step.routes) expect(route).not.toContain('web');
  });

  it('moves packets in route order at a constant speed without jumping over the switch', () => {
    const route = ['dns', 'router', 'switch', 'client'] as const;
    const points = routePoints([...route]);
    const frames = packetKeyframes([...route]);
    expect(frames[0].offset).toBe(0);
    expect(frames.at(-1)!.offset).toBe(1);
    expect(frames[0].transform).toBe(`translate(${points[0].x}px, ${points[0].y}px)`);
    expect(frames.at(-1)!.transform).toBe(`translate(${points.at(-1)!.x}px, ${points.at(-1)!.y}px)`);
    const speeds = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y) / (Number(frames[i + 1].offset) - Number(frames[i].offset)));
    for (const speed of speeds) expect(speed).toBeCloseTo(speeds[0]);
  });
});
