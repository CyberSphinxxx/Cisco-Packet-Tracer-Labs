import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import inventory from '../../../../maintenance/policies/advertising-inventory.json';
import type { RouteKind } from '../seo';
import type { AdConfig } from './config';

export type AdPlacementId =
  | 'home-below-features'
  | 'tools-hub-after-grid'
  | 'tool-below-guide'
  | 'lab-after-guide'
  | 'doc-after-guide'
  | 'practice-hub-after-tracks';

export interface ContentSafetyFlags {
  securityFlag?: boolean;
  unreviewed?: boolean;
  thin?: boolean;
}

export interface PlacementEvaluationInput {
  placementId: AdPlacementId;
  routeKind: RouteKind;
  pathname: string;
  base?: string;
  contentFlags?: ContentSafetyFlags;
  adConfig: AdConfig;
  repoRoot?: string;
}

export interface PlacementDecision {
  allowed: boolean;
  reason: string;
}

export const DENIED_ROUTE_KINDS = new Set<RouteKind>([
  'legal',
  'about',
  'search',
  'session',
  'personal',
  '404',
  'explorer',
  'practice-set',
  'practice-collection',
  'lab-verification',
  'project-verification',
  'project',
  'path',
  'topic',
  'reference',
]);

/** Tools excluded from advertising (credential tools and security configuration generators pending owner review). */
export const DENIED_TOOL_SLUGS = new Set<string>([
  'password-generator',
  'cisco-acl-generator',
  'switch-hardening-ssh-generator',
]);

/** Docs excluded from advertising (meta, provenance, installation, and index pages). */
export const DENIED_DOC_SLUGS = new Set<string>([
  'provenance-and-licensing',
  'migration-map',
  'coverage-matrix',
  'lab-index',
  'getting-started',
  'installation',
]);

/** Lab categories excluded pending owner policy review. */
export const DENIED_LAB_CATEGORIES = new Set<string>(['network-security']);

const PLACEMENT_TO_ROUTE_KIND: Record<AdPlacementId, RouteKind> = {
  'home-below-features': 'home',
  'tools-hub-after-grid': 'hub',
  'tool-below-guide': 'tool',
  'lab-after-guide': 'lab',
  'doc-after-guide': 'guide',
  'practice-hub-after-tracks': 'practice-hub',
};

function stripBasePath(pathname: string, base: string): string {
  const clean = pathname.split(/[?#]/, 1)[0];
  const normBase = (base || '/').replace(/\/?$/, '/');
  if (!clean.startsWith(normBase)) return '';
  const route = `/${clean.slice(normBase.length)}`;
  return route.endsWith('/') ? route : `${route}/`;
}

/**
 * Deny-by-default placement evaluator.
 * Returns `allowed: true` ONLY in local `mock` mode on explicitly allowlisted,
 * non-flagged routes. Off, verify, unknown routes, security-flagged content, and
 * protected routes always return `allowed: false`.
 */
export function evaluateAdPlacement(input: PlacementEvaluationInput): PlacementDecision {
  const { placementId, routeKind, pathname, base = '/', contentFlags, adConfig, repoRoot = process.env.PTL_REPO_ROOT } = input;

  if (adConfig.error || adConfig.mode !== 'mock' || !adConfig.allowMockSlots) {
    return { allowed: false, reason: `ads-disabled-in-mode:${adConfig.mode}` };
  }

  if (contentFlags?.securityFlag) {
    return { allowed: false, reason: 'content-security-flag' };
  }
  if (contentFlags?.unreviewed || contentFlags?.thin) {
    return { allowed: false, reason: 'content-quality-flag' };
  }

  if (DENIED_ROUTE_KINDS.has(routeKind)) {
    return { allowed: false, reason: `denied-route-kind:${routeKind}` };
  }

  const expectedKind = PLACEMENT_TO_ROUTE_KIND[placementId];
  if (!expectedKind || expectedKind !== routeKind) {
    return { allowed: false, reason: `placement-kind-mismatch:${placementId}:${routeKind}` };
  }

  const path = stripBasePath(pathname, base);

  const [, section, firstSlug] = path.split('/');
  if ((section === 'tools' && DENIED_TOOL_SLUGS.has(firstSlug)) ||
      (section === 'docs' && DENIED_DOC_SLUGS.has(firstSlug)) ||
      (section === 'labs' && DENIED_LAB_CATEGORIES.has(firstSlug))) {
    return { allowed: false, reason: 'excluded-content' };
  }

  const review = inventory.reviewedRoutes.find((route) => route.pathname === path);
  if (!review || review.status !== 'reviewed' || review.routeKind !== routeKind || review.placementId !== placementId) {
    return { allowed: false, reason: 'route-not-reviewed' };
  }
  if (!repoRoot || review.sources.length === 0) {
    return { allowed: false, reason: 'missing-reviewed-content' };
  }
  try {
    for (const source of review.sources) {
      const text = readFileSync(resolve(repoRoot, source.path), 'utf8').replace(/\r\n/g, '\n');
      if (createHash('sha256').update(text).digest('hex') !== source.sha256) {
        return { allowed: false, reason: 'content-review-outdated' };
      }
    }
  } catch {
    return { allowed: false, reason: 'missing-reviewed-content' };
  }
  return { allowed: true, reason: 'reviewed-route-and-placement' };
}
