/**
 * Progressive enhancement only. Every page is complete and navigable without
 * JavaScript; these behaviours add a theme toggle, a collapsible mobile menu,
 * copy buttons on code blocks, scroll overflow hints, and budgeted prefetch.
 */

import { isRouterModeActive, registerRouteController } from '../lib/navigation/lifecycle';
import { initNavigationPrefetch } from '../lib/navigation/prefetch';
import { bootstrapNetworkExplorer } from './network-explorer-loader';
import { initScrollRegions } from './scroll-regions';

const THEME_KEY = 'ptl-theme';

function storedTheme(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function resolvedTheme(): 'light' | 'dark' {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === 'light' || explicit === 'dark') return explicit;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncThemeUi() {
  const theme = resolvedTheme();
  document.documentElement.dataset.resolvedTheme = theme;
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

export function initTheme(): () => void {
  const abort = new AbortController();
  const { signal } = abort;
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    btn.hidden = false;
    btn.addEventListener(
      'click',
      () => {
        const next = resolvedTheme() === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {
          /* storage unavailable: theme still applies for this page view */
        }
        syncThemeUi();
      },
      { signal },
    );
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener(
    'change',
    () => {
      if (!storedTheme()) syncThemeUi();
    },
    { signal },
  );
  syncThemeUi();
  return () => abort.abort();
}

export function initMenu(): () => void {
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) return () => {};
  const abort = new AbortController();
  const { signal } = abort;
  toggle.hidden = false;
  const setOpen = (open: boolean, returnFocus = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
    if (open) nav.querySelector<HTMLAnchorElement>('a')?.focus();
    else if (returnFocus) toggle.focus();
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'), { signal });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, true);
    },
    { signal },
  );
  nav.addEventListener(
    'click',
    (e) => {
      if ((e.target as HTMLElement).closest('a')) setOpen(false);
    },
    { signal },
  );
  document.addEventListener(
    'click',
    (e) => {
      const t = e.target as Node;
      if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(t) && !toggle.contains(t)) setOpen(false);
    },
    { signal },
  );
  return () => abort.abort();
}

export function initCopyButtons(): () => void {
  if (!navigator.clipboard) return () => {};
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.copy-code')];
  if (!buttons.length) return () => {};
  const abort = new AbortController();
  const { signal } = abort;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  for (const btn of buttons) {
    const code = btn.parentElement?.querySelector('pre code');
    if (!code) continue;
    const withPrompts = Boolean(code.querySelector('.ios-prompt'));
    const label = withPrompts ? 'Copy commands' : 'Copy';
    btn.textContent = label;
    btn.hidden = false;
    btn.setAttribute('aria-label', withPrompts ? 'Copy commands to clipboard, without prompts' : 'Copy code to clipboard');
    btn.addEventListener(
      'click',
      async () => {
        let text = code.textContent ?? '';
        if (withPrompts) {
          const clone = code.cloneNode(true) as Element;
          for (const p of clone.querySelectorAll('.ios-prompt')) {
            const next = p.nextSibling;
            if (next?.nodeType === Node.TEXT_NODE) next.textContent = (next.textContent ?? '').replace(/^ /, '');
            p.remove();
          }
          text = clone.textContent ?? '';
        }
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = 'Copied';
          btn.dataset.state = 'copied';
        } catch {
          btn.textContent = 'Copy failed';
        }
        const tid = globalThis.setTimeout(() => {
          timers.delete(tid);
          btn.textContent = label;
          delete btn.dataset.state;
        }, 2000);
        timers.add(tid);
      },
      { signal },
    );
  }
  return () => {
    for (const tid of timers) clearTimeout(tid);
    timers.clear();
    abort.abort();
  };
}

/**
 * Progressive enhancement coordinator routed through the unified lifecycle registry:
 * - Mounts once per page load (native) or per view-transition swap (`router` mode).
 * - In native mode, `initNavigationPrefetch()` adds intent fallback when
 *   Speculation-Rules delivery is absent or unsupported.
 */
bootstrapNetworkExplorer();
registerRouteController('site-chrome', () => {
  const disposers: (() => void)[] = [
    initTheme(),
    initMenu(),
    initCopyButtons(),
    initScrollRegions(),
  ];
  if (!isRouterModeActive()) {
    disposers.push(initNavigationPrefetch());
  }
  return () => {
    for (const d of disposers) d();
  };
});
