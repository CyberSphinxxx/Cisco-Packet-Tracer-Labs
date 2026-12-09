import { isRouterEligiblePath as coreEligible, resolveNavMode as coreResolve } from './mode-core.mjs';

export type NavMode = 'native' | 'router';

export const resolveNavMode = coreResolve as (env?: Record<string, string | undefined>) => NavMode;
export const isRouterEligiblePath = coreEligible as (pathname: string, base?: string) => boolean;
