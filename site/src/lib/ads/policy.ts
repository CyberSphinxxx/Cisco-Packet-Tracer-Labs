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
export const DENIED_TOOL_SLUGS = new Set<string>(['password-generator', 'cisco-acl-generator']);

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

export function stripBasePath(pathname: string, base = '/'): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  const normBase = (base || '/').replace(/\/?$/, '/');
  let rel = clean;
  if (normBase !== '/' && rel.startsWith(normBase)) {
    rel = `/${rel.slice(normBase.length)}`;
  } else if (normBase !== '/' && rel === normBase.slice(0, -1)) {
    rel = '/';
  }
  const collapsed = rel.replace(/\/+/g, '/');
  return collapsed.endsWith('/') ? collapsed : `${collapsed}/`;
}

/**
 * Deny-by-default placement evaluator.
 * Returns `allowed: true` ONLY in local `mock` mode on explicitly allowlisted,
 * non-flagged routes. Off, verify, unknown routes, security-flagged content, and
 * protected routes always return `allowed: false`.
 */
export function evaluateAdPlacement(input: PlacementEvaluationInput): PlacementDecision {
  const { placementId, routeKind, pathname, base = '/', contentFlags, adConfig } = input;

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

  switch (placementId) {
    case 'home-below-features':
      return path === '/'
        ? { allowed: true, reason: 'allowlisted-home' }
        : { allowed: false, reason: `unexpected-home-path:${path}` };

    case 'tools-hub-after-grid':
      return path === '/tools/'
        ? { allowed: true, reason: 'allowlisted-tools-hub' }
        : { allowed: false, reason: `denied-hub-path:${path}` };

    case 'practice-hub-after-tracks':
      return path === '/practice/'
        ? { allowed: true, reason: 'allowlisted-practice-hub' }
        : { allowed: false, reason: `denied-practice-path:${path}` };

    case 'tool-below-guide': {
      const m = /^\/tools\/([a-z0-9-]+)\/$/.exec(path);
      if (!m) return { allowed: false, reason: `unrecognized-tool-path:${path}` };
      if (DENIED_TOOL_SLUGS.has(m[1])) {
        return { allowed: false, reason: `denied-tool:${m[1]}` };
      }
      return { allowed: true, reason: 'allowlisted-tool' };
    }

    case 'lab-after-guide': {
      const m = /^\/labs\/([a-z0-9-]+)\/([a-z0-9-]+)\/$/.exec(path);
      if (!m) return { allowed: false, reason: `unrecognized-lab-path:${path}` };
      if (DENIED_LAB_CATEGORIES.has(m[1])) {
        return { allowed: false, reason: `denied-lab-category:${m[1]}` };
      }
      return { allowed: true, reason: 'allowlisted-lab' };
    }

    case 'doc-after-guide': {
      const m = /^\/docs\/([a-z0-9-]+)\/$/.exec(path);
      if (!m) return { allowed: false, reason: `unrecognized-doc-path:${path}` };
      if (DENIED_DOC_SLUGS.has(m[1])) {
        return { allowed: false, reason: `denied-doc:${m[1]}` };
      }
      return { allowed: true, reason: 'allowlisted-doc' };
    }

    default:
      return { allowed: false, reason: 'unclassified-placement' };
  }
}
