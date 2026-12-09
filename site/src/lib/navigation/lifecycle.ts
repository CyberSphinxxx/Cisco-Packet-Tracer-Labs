/**
 * Single unified client controller lifecycle registry for both native and
 * ClientRouter navigation modes.
 *
 * Guarantees:
 * - Every controller initializes at most once per mounted document body.
 * - Pending async work can check `signal.aborted` / `isCurrent()`.
 * - Under `router` mode, `astro:before-swap` tears down all active controllers
 *   only when a real swap commits; `astro:after-swap` restores theme/js state
 *   before paint; `astro:page-load` mounts the new document's controllers.
 * - Under `router` mode, links targeting non-eligible/protected boundaries are
 *   tagged `data-astro-reload` before navigation so they execute hard native loads.
 */
import { isRouterEligiblePath } from './mode';
import { normalizeBase } from './policy';

export interface ControllerContext {
  signal: AbortSignal;
  generation: number;
  isCurrent: () => boolean;
}

export type ControllerDisposer = () => void;
export type ControllerMountFn = (ctx: ControllerContext) => ControllerDisposer | void;

interface ActiveCycle {
  body: HTMLElement;
  generation: number;
  abort: AbortController;
  disposers: ControllerDisposer[];
  mountedIds: Set<string>;
}

interface RegistryState {
  controllers: Map<string, ControllerMountFn>;
  active: ActiveCycle | undefined;
  seq: number;
  booted: boolean;
}

const STATE_KEY = '__ptlLifecycleState';

function getState(): RegistryState {
  const g = globalThis as Record<string, unknown>;
  if (!g[STATE_KEY]) {
    g[STATE_KEY] = {
      controllers: new Map<string, ControllerMountFn>(),
      active: undefined,
      seq: 0,
      booted: false,
    } satisfies RegistryState;
  }
  return g[STATE_KEY] as RegistryState;
}

export function isRouterModeActive(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.navMode === 'router';
}

function runController(id: string, mountFn: ControllerMountFn, cycle: ActiveCycle): void {
  if (cycle.mountedIds.has(id) || cycle.abort.signal.aborted) return;
  cycle.mountedIds.add(id);
  const ctx: ControllerContext = {
    signal: cycle.abort.signal,
    generation: cycle.generation,
    isCurrent: () => !cycle.abort.signal.aborted && getState().active === cycle && cycle.body.isConnected,
  };
  try {
    const disposer = mountFn(ctx);
    if (typeof disposer === 'function') {
      if (cycle.abort.signal.aborted) {
        disposer();
      } else {
        cycle.disposers.push(disposer);
      }
    }
  } catch (err) {
    console.error(`Lifecycle mount error (${id}):`, err);
  }
}

export function unmountActiveCycle(): void {
  const state = getState();
  const prev = state.active;
  if (!prev) return;
  state.active = undefined;
  prev.abort.abort();
  for (let i = prev.disposers.length - 1; i >= 0; i -= 1) {
    try {
      prev.disposers[i]();
    } catch (err) {
      console.error('Lifecycle dispose error:', err);
    }
  }
  prev.disposers.length = 0;
}

function ensureActiveCycle(): ActiveCycle | undefined {
  if (typeof document === 'undefined' || !document.body) return undefined;
  if ((document as Document & { prerendering?: boolean }).prerendering) return undefined;
  const state = getState();
  if (state.active && state.active.body === document.body) {
    return state.active;
  }
  unmountActiveCycle();
  const cycle: ActiveCycle = {
    body: document.body,
    generation: ++state.seq,
    abort: new AbortController(),
    disposers: [],
    mountedIds: new Set<string>(),
  };
  state.active = cycle;
  return cycle;
}

export function mountCurrentDocument(): void {
  const cycle = ensureActiveCycle();
  if (!cycle) return;
  const state = getState();
  for (const [id, fn] of state.controllers.entries()) {
    runController(id, fn, cycle);
  }
}

export function registerRouteController(id: string, mountFn: ControllerMountFn): void {
  bootLifecycleRegistry();
  const state = getState();
  state.controllers.set(id, mountFn);
  const cycle = ensureActiveCycle();
  if (cycle) {
    runController(id, mountFn, cycle);
  }
}

function syncThemeBeforePaint(rootEl: HTMLElement = document.documentElement): void {
  rootEl.classList.remove('no-js');
  rootEl.classList.add('js');
  try {
    const saved = localStorage.getItem('ptl-theme');
    if (saved === 'light' || saved === 'dark') {
      rootEl.dataset.theme = saved;
    } else {
      delete rootEl.dataset.theme;
    }
  } catch {
    // storage unavailable
  }
}

export function bootLifecycleRegistry(): void {
  if (typeof document === 'undefined') return;
  const state = getState();
  if (state.booted) return;
  state.booted = true;

  const startOrMount = () => mountCurrentDocument();

  if ((document as Document & { prerendering?: boolean }).prerendering) {
    document.addEventListener('prerenderingchange', startOrMount, { once: true });
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startOrMount, { once: true });
  }

  if (isRouterModeActive()) {
    // Enforce native hard navigations across protected / non-router boundaries
    document.addEventListener(
      'click',
      (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const anchor = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
        if (!anchor || anchor.hasAttribute('download') || anchor.hasAttribute('data-astro-reload')) return;
        const target = (anchor.getAttribute('target') ?? '').trim().toLowerCase();
        if (target && target !== '_self') return;
        const href = anchor.getAttribute('href');
        if (!href || href.startsWith('#')) return;
        try {
          const resolved = new URL(href, location.href);
          if (resolved.origin !== location.origin) return;
          const base = normalizeBase(document.documentElement.dataset.base ?? '/');
          if (!isRouterEligiblePath(resolved.pathname, base)) {
            anchor.setAttribute('data-astro-reload', '');
          }
        } catch {
          anchor.setAttribute('data-astro-reload', '');
        }
      },
      true,
    );

    document.addEventListener('astro:before-swap', () => {
      const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
      if (dialog?.open) dialog.close();
      unmountActiveCycle();
    });

    document.addEventListener('astro:after-swap', () => {
      syncThemeBeforePaint();
    });

    document.addEventListener('astro:page-load', () => {
      mountCurrentDocument();
    });
  }
}

export function resetLifecycleForTests(): void {
  unmountActiveCycle();
  const state = getState();
  state.controllers.clear();
  state.booted = false;
  state.seq = 0;
}
