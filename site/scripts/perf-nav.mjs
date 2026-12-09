#!/usr/bin/env node
/**
 * Reproducible local navigation & controller readiness benchmark harness.
 * Serves built output via perf-server.mjs (honoring Cloudflare _headers,
 * ETags, compression, and Speculation-Rules), drives real Playwright Chromium
 * link clicks/taps/history traversal, and records raw runs + aggregated p50/p75/p95.
 *
 * Usage:
 *   node scripts/perf-nav.mjs --mode smoke|full [--dist dist] [--candidate baseline]
 *     [--out ../.local-state/performance/raw/baseline.json]
 *     [--traces-dir ../.local-state/performance/traces/baseline]
 *     [--profiles desktop-fast,mobile-fast,mobile-slow]
 *     [--journeys J01,J02,...] [--runs 5] [--seed 42]
 *     [--include-practice-seed] [--strip-speculation-header] [--live]
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startPerfServer } from './perf-server.mjs';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};

const mode = opt('mode', 'smoke');
const distDir = path.resolve(siteRoot, opt('dist', 'dist'));
const candidate = opt('candidate', 'baseline');
const outPath = path.resolve(siteRoot, opt('out', `../.local-state/performance/raw/${candidate}.json`));
const tracesDir = opt('traces-dir', '') ? path.resolve(siteRoot, opt('traces-dir', '')) : null;
const profileFilter = opt('profiles', '') ? opt('profiles', '').split(',').filter(Boolean) : null;
const journeyFilter = opt('journeys', '') ? opt('journeys', '').split(',').filter(Boolean) : null;
const overrideRuns = opt('runs', '') ? Number(opt('runs', '')) : null;
const seedNum = Number(opt('seed', '20261210'));
const includePracticeSeed = hasFlag('include-practice-seed');
const stripSpeculationHeader = hasFlag('strip-speculation-header');
const runLiveProbe = hasFlag('live');

const PROFILES = {
  'desktop-fast': { id: 'desktop-fast', viewport: [1440, 900], touch: false, network: 'unthrottled', cpuRate: 1 },
  'mobile-fast': { id: 'mobile-fast', viewport: [390, 844], touch: true, network: 'unthrottled', cpuRate: 1 },
  'mobile-slow': {
    id: 'mobile-slow',
    viewport: [390, 844],
    touch: true,
    network: { addedLatencyMs: 150, downloadMbps: 1.6, uploadMbps: 0.75 },
    cpuRate: 4,
  },
};

function getGitRevision() {
  try {
    return execSync('git rev-parse HEAD', { cwd: siteRoot, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function summarizeNumbers(vals) {
  const clean = vals.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!clean.length) return { n: 0, p50: null, p75: null, p95: null, min: null, max: null };
  const r = (x) => Math.round(x * 100) / 100;
  return {
    n: clean.length,
    p50: r(percentile(clean, 0.5)),
    p75: r(percentile(clean, 0.75)),
    p95: r(percentile(clean, 0.95)),
    min: r(clean[0]),
    max: r(clean[clean.length - 1]),
  };
}

/**
 * Test-only instrumentation script injected before page scripts via context.addInitScript.
 * Measures trusted click/intent timestamps, PerformanceNavigationTiming, long tasks,
 * CLS, hard-load LCP, and pageshow.persisted without modifying shipped site assets.
 */
function buildInitInstrumentationScript() {
  return `(() => {
    const perf = {
      docOrigin: performance.timeOrigin,
      longTasks: [],
      cls: 0,
      lcpMs: null,
      pageshowPersisted: null,
      pageshowCount: 0,
      lastIntent: null,
    };
    window.__ptlPerf = perf;

    const recordIntent = (type, target) => {
      const anchor = target && target.closest ? target.closest('a[href]') : null;
      const absMs = performance.timeOrigin + performance.now();
      const payload = {
        type,
        absMs,
        href: anchor ? anchor.getAttribute('href') : null,
      };
      perf.lastIntent = payload;
      try {
        sessionStorage.setItem('__ptl_nav_intent', JSON.stringify(payload));
      } catch {}
    };

    document.addEventListener('pointerdown', (e) => {
      if (e.isTrusted) recordIntent('pointerdown', e.target);
    }, true);
    document.addEventListener('click', (e) => {
      if (e.isTrusted) recordIntent('click', e.target);
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.isTrusted && e.key === 'Enter') recordIntent('keydown', e.target);
    }, true);

    window.addEventListener('pageshow', (e) => {
      perf.pageshowCount += 1;
      perf.pageshowPersisted = Boolean(e.persisted);
      perf.pageshowAbsMs = performance.timeOrigin + performance.now();
    });

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          perf.longTasks.push({ startTime: entry.startTime, duration: entry.duration });
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) perf.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}

    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        if (entries.length) {
          const last = entries[entries.length - 1];
          perf.lcpMs = last.startTime;
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
  })();`;
}

async function applyNetworkAndCpu(client, profile) {
  if (!client) return;
  if (profile.cpuRate && profile.cpuRate > 1) {
    await client.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
  }
  if (profile.network && typeof profile.network === 'object') {
    await client.send('Network.enable');
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: profile.network.addedLatencyMs,
      downloadThroughput: Math.round((profile.network.downloadMbps * 1_000_000) / 8),
      uploadThroughput: Math.round((profile.network.uploadMbps * 1_000_000) / 8),
    });
  }
}

async function clearIntentStorage(page) {
  await page.evaluate(() => {
    try {
      sessionStorage.removeItem('__ptl_nav_intent');
    } catch {}
    if (window.__ptlPerf) window.__ptlPerf.lastIntent = null;
  });
}

async function waitForPageReady(page, expectedPathPrefix, readyKind, timeoutMs) {
  // Stage 1: wait for meaningful content (destination URL + visible H1)
  await page.waitForFunction(
    ({ expectedPath }) => {
      if (expectedPath && location.pathname !== expectedPath) return false;
      if (document.readyState === 'loading') return false;
      const main = document.querySelector('main');
      const h1 = main?.querySelector('h1') ?? document.querySelector('h1');
      if (!h1 || !h1.textContent?.trim()) return false;
      const r = h1.getBoundingClientRect();
      return r.width > 0 || r.height > 0;
    },
    { expectedPath: expectedPathPrefix },
    { timeout: timeoutMs },
  );

  // Double-rAF paint proxy for meaningful content
  const contentAbsMs = await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve(performance.timeOrigin + performance.now());
          });
        });
      }),
  );

  // Stage 2: wait for route-specific interactive readiness
  if (readyKind !== 'main') {
    await page.waitForFunction(
      ({ kind }) => {
        if (kind === 'tool-ready') {
          const ws = document.querySelector('[data-tool-workspace][data-ready="true"]');
          if (!ws) return false;
          return Boolean(ws.querySelector('input, select, button, textarea'));
        } else if (kind === 'explorer-ready') {
          return Boolean(document.querySelector('[data-network-explorer][data-ready="true"]'));
        } else if (kind === 'practice-hub') {
          const hub = document.querySelector('[data-practice-hub]');
          return Boolean(hub && hub.querySelector('[data-prac-status]'));
        } else if (kind === 'practice-ccna') {
          return Boolean(document.querySelector('[data-ccna-page] [data-bp-tab]'));
        } else if (kind === 'set-controls-ready') {
          const btn = document.querySelector('[data-launch-start]');
          return Boolean(btn && !btn.disabled);
        }
        return true;
      },
      { kind: readyKind },
      { timeout: timeoutMs },
    );
  }

  // Double-rAF paint proxy for interactive readiness + extract timing metrics
  return page.evaluate(
    (cAbsMs) =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const interactiveAbsMs = performance.timeOrigin + performance.now();
            let intent = null;
            try {
              const raw = sessionStorage.getItem('__ptl_nav_intent');
              if (raw) {
                intent = JSON.parse(raw);
                sessionStorage.removeItem('__ptl_nav_intent');
              }
            } catch {}
            if (!intent && window.__ptlPerf?.lastIntent) intent = window.__ptlPerf.lastIntent;

            const nav = performance.getEntriesByType('navigation')[0];
            const res = performance.getEntriesByType('resource');
            const perf = window.__ptlPerf || {};
            const transferBytes =
              (nav ? nav.transferSize : 0) + res.reduce((acc, e) => acc + (e.transferSize || 0), 0);
            const decodedBytes =
              (nav ? nav.decodedBodySize : 0) + res.reduce((acc, e) => acc + (e.decodedBodySize || 0), 0);

            resolve({
              pathname: location.pathname,
              title: document.title,
              h1: document.querySelector('h1')?.textContent?.trim() ?? '',
              docOrigin: performance.timeOrigin,
              contentAbsMs: cAbsMs,
              interactiveAbsMs,
              intentAbsMs: intent?.absMs ?? null,
              intentType: intent?.type ?? null,
              navType: nav?.type ?? null,
              activationStartMs: nav ? Math.round((nav.activationStart || 0) * 100) / 100 : null,
              ttfbMs: nav ? Math.round(Math.max(0, nav.responseStart - (nav.activationStart || 0)) * 100) / 100 : null,
              domInteractiveMs: nav ? Math.round(nav.domInteractive * 100) / 100 : null,
              loadEventEndMs: nav ? Math.round(nav.loadEventEnd * 100) / 100 : null,
              lcpMs: perf.lcpMs != null ? Math.round(perf.lcpMs * 100) / 100 : null,
              cls: Math.round((perf.cls || 0) * 10000) / 10000,
              longTaskCount: Array.isArray(perf.longTasks) ? perf.longTasks.length : 0,
              transferBytes,
              decodedBytes,
              resourceCount: res.length + 1,
              bfcachePersisted: perf.pageshowPersisted,
              pageshowAbsMs: perf.pageshowAbsMs ?? null,
            });
          });
        });
      }),
    contentAbsMs,
  );
}

/**
 * Find a visible anchor matching targetPath (or dynamic selector) and ensure it is scrolled into view
 * BEFORE starting the timed click/hover measurement.
 */
async function locateVisibleLink(page, stepDef) {
  const selectorInfo = await page.evaluate((def) => {
    const norm = (href) => {
      try {
        return new URL(href, location.href).pathname;
      } catch {
        return '';
      }
    };
    const isVisible = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      const st = getComputedStyle(el);
      return st.display !== 'none' && st.visibility !== 'hidden';
    };

    const all = [...document.querySelectorAll('a[href]')];
    let matches = [];
    if (def.dynamic === 'first-lab') {
      matches = all.filter((a) => a.closest('[data-lab-list]') && norm(a.getAttribute('href')).startsWith('/labs/'));
    } else if (def.dynamic === 'next-lab') {
      matches = all.filter((a) => a.classList.contains('pn-next') || a.getAttribute('rel') === 'next');
    } else if (def.dynamic === 'first-published-set') {
      matches = all.filter((a) => norm(a.getAttribute('href')).startsWith('/practice/sets/'));
    } else if (def.dynamic === 'first-related-link') {
      matches = all.filter((a) => {
        const p = norm(a.getAttribute('href'));
        if (!p.startsWith('/') || p === location.pathname || p.startsWith('/search/')) return false;
        return Boolean(a.closest('.related-resources, .tool-related, .seo-related-grid, .print-actions, article')) || p.startsWith('/references/');
      });
    } else {
      matches = all.filter((a) => norm(a.getAttribute('href')) === def.targetPath);
    }

    const visibleMain = matches.find((a) => a.closest('main') && isVisible(a));
    const visibleAny = matches.find((a) => isVisible(a));
    const chosen = visibleMain || visibleAny || null;
    if (!chosen) return { found: false, needsMenu: matches.some((a) => a.closest('#site-nav')) };

    chosen.setAttribute('data-perf-target', '1');
    chosen.scrollIntoView({ block: 'center', behavior: 'instant' });
    return { found: true, targetPath: norm(chosen.getAttribute('href')) };
  }, stepDef);

  if (!selectorInfo.found && selectorInfo.needsMenu) {
    const menuBtn = page.locator('.menu-toggle');
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
      await page.waitForTimeout(50);
      return locateVisibleLink(page, stepDef);
    }
  }
  if (!selectorInfo.found) {
    throw new Error(`No visible link found for step ${JSON.stringify(stepDef)} on ${page.url()}`);
  }
  return selectorInfo.targetPath;
}

const JOURNEY_DEFS = {
  J01: {
    id: 'J01',
    name: 'Home to tools',
    start: '/',
    steps: [
      { targetPath: '/tools/', ready: 'main' },
      { targetPath: '/tools/ipv4-subnet-calculator/', ready: 'tool-ready' },
    ],
  },
  J02: {
    id: 'J02',
    name: 'Tool switching',
    start: '/tools/',
    steps: [
      { targetPath: '/tools/vlsm-calculator/', ready: 'tool-ready' },
      { targetPath: '/tools/', ready: 'main' },
      { targetPath: '/tools/ipv6-cidr-calculator/', ready: 'tool-ready' },
    ],
  },
  J03: {
    id: 'J03',
    name: 'Cisco tool',
    start: '/tools/',
    steps: [{ targetPath: '/tools/cisco-acl-generator/', ready: 'tool-ready' }],
  },
  J04: {
    id: 'J04',
    name: 'Practice track',
    start: '/',
    steps: [
      { targetPath: '/practice/', ready: 'practice-hub' },
      { targetPath: '/practice/ccna/', ready: 'practice-ccna' },
      { targetPath: '/practice/ccna/v1-1/', ready: 'main' },
    ],
  },
  J05: {
    id: 'J05',
    name: 'Practice set detail',
    start: '/practice/',
    steps: [{ dynamic: 'first-published-set', ready: 'set-controls-ready' }],
  },
  J07: {
    id: 'J07',
    name: 'Labs and guide',
    start: '/',
    steps: [
      { targetPath: '/labs/', ready: 'main' },
      { dynamic: 'first-lab', ready: 'main' },
      { dynamic: 'next-lab', ready: 'main' },
    ],
  },
  J08: {
    id: 'J08',
    name: 'Guide to related resource',
    start: '/docs/binary-subnet-math/',
    steps: [{ dynamic: 'first-related-link', ready: 'main' }],
  },
  J09: {
    id: 'J09',
    name: 'Explorer',
    start: '/',
    steps: [
      { targetPath: '/network-explorer/', ready: 'explorer-ready' },
      { targetPath: '/', ready: 'main' },
    ],
  },
  J10: {
    id: 'J10',
    name: 'Topics/reference',
    start: '/topics/',
    steps: [
      { targetPath: '/topics/subnetting/', ready: 'main' },
      { dynamic: 'first-related-link', ready: 'main' },
    ],
  },
  J11: {
    id: 'J11',
    name: 'Privacy and contact',
    start: '/',
    steps: [
      { targetPath: '/privacy/', ready: 'main' },
      { targetPath: '/contact/', ready: 'main' },
    ],
  },
  J12: {
    id: 'J12',
    name: 'History traversal',
    start: '/',
    steps: [
      { targetPath: '/tools/', ready: 'main' },
      { targetPath: '/tools/ipv4-subnet-calculator/', ready: 'tool-ready' },
      { action: 'back', targetPath: '/tools/', ready: 'main' },
      { action: 'back', targetPath: '/', ready: 'main' },
      { action: 'forward', targetPath: '/tools/', ready: 'main' },
    ],
  },
  J13: {
    id: 'J13',
    name: 'Search dialog to result',
    start: '/',
    steps: [{ action: 'search-open-and-pick', query: 'subnetting', ready: 'main' }],
  },
};

async function runSingleJourney({ browser, server, journey, profile, cacheRegime, runIndex, revision }) {
  const timeoutMs = profile.id === 'mobile-slow' ? 20000 : 10000;
  const context = await browser.newContext({
    viewport: { width: profile.viewport[0], height: profile.viewport[1] },
    hasTouch: profile.touch,
    isMobile: false,
  });
  await context.addInitScript(buildInitInstrumentationScript());

  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));

  const cdp = await context.newCDPSession(page).catch(() => null);
  await applyNetworkAndCpu(cdp, profile);

  const stepRecords = [];
  try {
    // Initial start page setup (not timed as click nav)
    await page.goto(`${server.origin}${journey.start}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await waitForPageReady(page, journey.start, 'main', timeoutMs);

    // For warm-rapid-click, warm destination HTTP cache silently in a separate step if needed?
    // Protocol: "cold context no prior destination cache; warm normal caching, repeated navigation without intentional hover"
    // So for warm-rapid-click we do one unmeasured pass through the journey first (or reuse context), then run the timed pass.
    if (cacheRegime === 'warm-rapid-click') {
      // Warm every step's route via an unmeasured visit in the same context so HTTP cache is populated
      for (const st of journey.steps) {
        if (st.action === 'back' || st.action === 'forward' || st.action === 'search-open-and-pick') continue;
        const pathToWarm = st.targetPath || (await locateVisibleLink(page, st).catch(() => null));
        if (pathToWarm) {
          await page.goto(`${server.origin}${pathToWarm}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
          await waitForPageReady(page, pathToWarm, st.ready, timeoutMs);
        }
      }
      await page.goto(`${server.origin}${journey.start}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      await waitForPageReady(page, journey.start, 'main', timeoutMs);
    }

    for (let sIdx = 0; sIdx < journey.steps.length; sIdx++) {
      const stepDef = journey.steps[sIdx];
      await clearIntentStorage(page);
      server.clearRequests();

      const stepLabel = `${journey.id}-step${sIdx + 1}`;
      let status = 'ok';
      let destMetrics = null;
      let clickToContentMs = null;
      let clickToInteractiveMs = null;
      let clickToFeedbackMs = null;
      let targetPath = stepDef.targetPath ?? null;
      let speculativeRequests = [];
      let navRequests = [];
      const notes = [];

      try {
        if (stepDef.action === 'back' || stepDef.action === 'forward') {
          const t0 = performance.now();
          if (stepDef.action === 'back') await page.goBack({ timeout: timeoutMs });
          else await page.goForward({ timeout: timeoutMs });
          destMetrics = await waitForPageReady(page, stepDef.targetPath, stepDef.ready, timeoutMs);
          const wallMs = Math.round((performance.now() - t0) * 100) / 100;
          clickToContentMs = wallMs;
          clickToInteractiveMs = wallMs;
          clickToFeedbackMs = wallMs;
          notes.push(`history ${stepDef.action} wall-clock elapsed=${wallMs}ms, bfcachePersisted=${destMetrics.bfcachePersisted}`);
        } else if (stepDef.action === 'search-open-and-pick') {
          const trigger = page.locator('[data-search-trigger]').first();
          const tOpen0 = performance.now();
          await trigger.click();
          const input = page.locator('[data-search-dialog] input[type="search"]').first();
          await input.waitFor({ state: 'visible', timeout: timeoutMs });
          const dialogOpenMs = Math.round((performance.now() - tOpen0) * 100) / 100;
          await input.fill(stepDef.query);
          const firstResult = page.locator('[data-search-dialog] [data-search-results] a[href]').first();
          await firstResult.waitFor({ state: 'visible', timeout: timeoutMs });
          const resultHref = await firstResult.getAttribute('href');
          targetPath = new URL(resultHref, server.origin).pathname;

          server.clearRequests();
          const tWall0 = performance.now();
          await firstResult.click();
          destMetrics = await waitForPageReady(page, targetPath, stepDef.ready, timeoutMs);
          const wallMs = Math.round((performance.now() - tWall0) * 100) / 100;
          clickToContentMs =
            destMetrics.intentAbsMs != null
              ? Math.round(Math.max(0, destMetrics.contentAbsMs - destMetrics.intentAbsMs) * 100) / 100
              : wallMs;
          clickToInteractiveMs = clickToContentMs;
          clickToFeedbackMs = dialogOpenMs;
          notes.push(`searchDialogOpenMs=${dialogOpenMs}, query=${stepDef.query}`);
        } else {
          targetPath = await locateVisibleLink(page, stepDef);
          const locator = page.locator('a[data-perf-target="1"]').first();

          if (cacheRegime === 'deliberate-hover-500ms') {
            await locator.hover();
            await page.waitForTimeout(500);
          }

          const preClickReqs = server.getRequests();
          speculativeRequests = preClickReqs.filter((r) => r.secPurpose || r.purpose);
          server.clearRequests();

          const tWall0 = performance.now();
          if (cacheRegime === 'touch-tap') {
            await locator.tap();
          } else {
            await locator.click();
          }
          destMetrics = await waitForPageReady(page, targetPath, stepDef.ready, timeoutMs);
          const wallMs = Math.round((performance.now() - tWall0) * 100) / 100;

          if (destMetrics.intentAbsMs != null) {
            clickToContentMs = Math.round(Math.max(0, destMetrics.contentAbsMs - destMetrics.intentAbsMs) * 100) / 100;
            clickToInteractiveMs = Math.round(Math.max(0, destMetrics.interactiveAbsMs - destMetrics.intentAbsMs) * 100) / 100;
          } else {
            clickToContentMs = wallMs;
            clickToInteractiveMs = wallMs;
            notes.push('fallback to Node wall clock (no in-page intentAbsMs)');
          }
          clickToFeedbackMs =
            destMetrics.ttfbMs != null && destMetrics.activationStartMs === 0
              ? Math.min(clickToContentMs, destMetrics.ttfbMs)
              : clickToContentMs;
          navRequests = server.getRequests();
        }
      } catch (err) {
        status = String(err?.message ?? err).includes('Timeout') ? 'timeout' : 'failed';
        notes.push(`Step error: ${String(err?.message ?? err)}`);
      }

      const specBytes = speculativeRequests.reduce((acc, r) => acc + (r.encodedBytes || 0), 0);
      const serverNavBytes = navRequests.reduce((acc, r) => acc + (r.encodedBytes || 0), 0);
      if (speculativeRequests.length > 0) {
        notes.push(`speculativeRequests=${speculativeRequests.length} (${specBytes}B)`);
      }

      stepRecords.push({
        revision,
        candidate,
        journeyId: journey.id,
        profileId: profile.id,
        cacheRegime,
        run: runIndex,
        step: `${stepLabel}:${targetPath ?? stepDef.action}`,
        status,
        environment: {
          browser: `chromium ${browser.version()}`,
          viewport: profile.viewport,
          serverMode: stripSpeculationHeader ? 'local-perf-server-no-spec' : 'local-perf-server-cf-headers',
          cpuRate: profile.cpuRate,
          network: profile.network,
          clockMethod: 'performance.timeOrigin+performance.now()+double-rAF-proxy',
        },
        metrics: {
          clickToFeedbackMs,
          clickToContentMs,
          clickToInteractiveMs,
          ttfbMs: destMetrics?.ttfbMs ?? null,
          activationStartMs: destMetrics?.activationStartMs ?? null,
          lcpMs: destMetrics?.lcpMs ?? null,
          cls: destMetrics?.cls ?? null,
          interactionLatencyMs: null,
          transferBytes: destMetrics?.transferBytes ?? (serverNavBytes || null),
          decodedBytes: destMetrics?.decodedBytes ?? null,
          speculativeTransferBytes: specBytes,
          longTaskCount: destMetrics?.longTaskCount ?? null,
          resourceCount: destMetrics?.resourceCount ?? null,
          serverTransferBytes: serverNavBytes,
        },
        navType: destMetrics?.navType ?? null,
        bfcachePersisted: destMetrics?.bfcachePersisted ?? null,
        notes: [...notes, ...(consoleErrors.length ? [`consoleErrors=${consoleErrors.length}`] : [])],
      });
    }
  } finally {
    await context.close();
  }
  return stepRecords;
}

/**
 * Seed synthetic Practice Center IndexedDB history and measure hydration + render latency.
 */
async function runPracticeSeedBenchmark({ browser, server, profile, seedProfile, runIndex, revision }) {
  const timeoutMs = profile.id === 'mobile-slow' ? 20000 : 10000;
  const context = await browser.newContext({
    viewport: { width: profile.viewport[0], height: profile.viewport[1] },
    hasTouch: profile.touch,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page).catch(() => null);
  await applyNetworkAndCpu(cdp, profile);

  // Fetch one real set payload from local server so snapshots conform 100% to schema
  await page.goto(`${server.origin}/practice/`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  const sampleSetPayload = await page.evaluate(async () => {
    const r = await fetch('/practice/data/ccna-v1-1-domain-1.json');
    return r.json();
  });

  // Seed IndexedDB in isolated context
  if (seedProfile.attempts > 0 || seedProfile.reviewItems > 0) {
    await page.evaluate(
      ({ cfg, sample }) =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('ptl-practice', 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('attempts')) {
              const s = db.createObjectStore('attempts', { keyPath: 'id' });
              s.createIndex('status', 'status', { unique: false });
              s.createIndex('setId', 'setId', { unique: false });
              s.createIndex('startedAt', 'startedAt', { unique: false });
            }
            if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots', { keyPath: 'snapshotKey' });
            if (!db.objectStoreNames.contains('review')) {
              const s = db.createObjectStore('review', { keyPath: 'key' });
              s.createIndex('dueAt', 'dueAt', { unique: false });
              s.createIndex('setId', 'setId', { unique: false });
            }
            if (!db.objectStoreNames.contains('bookmarks')) {
              const s = db.createObjectStore('bookmarks', { keyPath: 'key' });
              s.createIndex('setId', 'setId', { unique: false });
            }
            if (!db.objectStoreNames.contains('manualLabs')) {
              const s = db.createObjectStore('manualLabs', { keyPath: 'key' });
              s.createIndex('setId', 'setId', { unique: false });
            }
            if (!db.objectStoreNames.contains('downloads')) db.createObjectStore('downloads', { keyPath: 'slug' });
            if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
          };
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction(['attempts', 'snapshots', 'review'], 'readwrite');
            const attStore = tx.objectStore('attempts');
            const snapStore = tx.objectStore('snapshots');
            const revStore = tx.objectStore('review');
            const now = Date.now();

            const snapKeys = [];
            for (let s = 0; s < cfg.snapshots; s++) {
              const sk = `${sample.id}@${sample.setVersion}:synth-${s}`;
              snapKeys.push(sk);
              snapStore.put({
                snapshotKey: sk,
                setId: sample.id,
                setVersion: sample.setVersion,
                contentHash: `synth-${s}`,
                savedAt: now - s * 86400000,
                set: sample,
              });
            }

            const itemIds = sample.items.map((i) => i.id);
            const itemGrades = {};
            for (const id of itemIds) {
              itemGrades[id] = { itemId: id, answered: true, invalid: false, correct: true, partial: false, earnedPoints: 1, possiblePoints: 1 };
            }

            for (let a = 0; a < cfg.attempts; a++) {
              const isActive = a === 0;
              const ts = now - a * 3600_000;
              attStore.put({
                id: `synth-att-${a}`,
                setId: sample.id,
                setSlug: sample.slug,
                setTitle: sample.title,
                setVersion: sample.setVersion,
                contentHash: sample.contentHash,
                snapshotKey: snapKeys[a % Math.max(1, snapKeys.length)] ?? `${sample.id}@1:synth-0`,
                track: sample.track,
                kind: sample.kind,
                blueprint: sample.blueprint,
                mode: 'study',
                status: isActive ? 'active' : 'submitted',
                seed: 1000 + a,
                shuffleQuestions: false,
                shuffleOptions: true,
                strictForwardOnly: false,
                accommodatedTiming: false,
                questionOrder: itemIds,
                optionOrders: {},
                matchingRightOrders: {},
                responses: {},
                checkedIds: [],
                flaggedIds: [],
                hintUsage: {},
                cursor: 0,
                startedAt: ts,
                lastSavedAt: ts + 60_000,
                deadlineAt: null,
                pausedAt: null,
                accumulatedPauseMs: 0,
                completedAt: isActive ? null : ts + 120_000,
                gradePolicyVersion: 1,
                revision: 1,
                itemGrades: isActive ? undefined : itemGrades,
                summary: isActive
                  ? undefined
                  : {
                      earnedPoints: itemIds.length,
                      possiblePoints: itemIds.length,
                      percent: 100,
                      correctCount: itemIds.length,
                      partialCount: 0,
                      incorrectCount: 0,
                      unansweredCount: 0,
                      totalItems: itemIds.length,
                      durationMs: 120_000,
                      domainBreakdown: [
                        {
                          domainId: '1',
                          label: 'Network Fundamentals',
                          earnedPoints: itemIds.length,
                          possiblePoints: itemIds.length,
                          itemCount: itemIds.length,
                          correctCount: itemIds.length,
                          accuracyPercent: 100,
                        },
                      ],
                    },
              });
            }

            for (let r = 0; r < cfg.reviewItems; r++) {
              const due = r < Math.floor(cfg.reviewItems * 0.2);
              revStore.put({
                key: `${sample.id}:v1:item-${r}`,
                setId: sample.id,
                setSlug: sample.slug,
                setVersion: sample.setVersion,
                itemId: itemIds[r % itemIds.length],
                blueprint: sample.blueprint,
                primaryDomain: '1',
                lastOutcome: due ? 'incorrect' : 'correct',
                streak: due ? 0 : 2,
                intervalDays: due ? 1 : 7,
                lastAttemptAt: now - 86400000,
                dueAt: due ? now - 1000 : now + 7 * 86400000,
                archived: false,
              });
            }

            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onerror = () => reject(tx.error);
          };
        }),
      { cfg: seedProfile, sample: sampleSetPayload },
    );
  }

  const routes = [
    { path: '/practice/', waitSel: '[data-practice-hub]' },
    { path: '/practice/ccna/', waitSel: '[data-ccna-page]' },
    { path: '/practice/sets/ccna-v1-1-domain-1/', waitSel: '[data-set-detail]' },
    { path: '/practice/progress/', waitSel: '[data-progress-root]' },
  ];

  const results = [];
  for (const r of routes) {
    const t0 = performance.now();
    await page.goto(`${server.origin}${r.path}`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    if (seedProfile.attempts > 0 && r.path === '/practice/') {
      await page.waitForFunction(() => !document.querySelector('[data-hub-resume]')?.hasAttribute('hidden'), null, { timeout: timeoutMs });
    } else if (seedProfile.attempts > 0 && r.path === '/practice/progress/') {
      await page.waitForFunction(() => (document.querySelector('[data-prog-kpis]')?.children.length ?? 0) > 0, null, { timeout: timeoutMs });
    } else if (seedProfile.attempts > 0 && r.path === '/practice/sets/ccna-v1-1-domain-1/') {
      await page.waitForFunction(() => !document.querySelector('[data-detail-resume]')?.hasAttribute('hidden'), null, { timeout: timeoutMs });
    } else if (seedProfile.attempts > 0 && r.path === '/practice/ccna/') {
      await page.waitForFunction(() => (document.querySelector('[data-domain-acc="1"]')?.textContent ?? '') !== 'Not yet attempted', null, { timeout: timeoutMs });
    } else {
      await page.waitForSelector(r.waitSel, { timeout: timeoutMs });
    }
    const elapsedMs = Math.round((performance.now() - t0) * 100) / 100;
    const snap = await page.evaluate(() => ({
      longTaskCount: window.__ptlPerf?.longTasks?.length ?? null,
    }));
    results.push({
      revision,
      candidate,
      journeyId: `PRAC-SEED-${seedProfile.id}`,
      profileId: profile.id,
      cacheRegime: `seeded-${seedProfile.id}`,
      run: runIndex,
      step: r.path,
      status: 'ok',
      environment: {
        browser: `chromium ${browser.version()}`,
        viewport: profile.viewport,
        serverMode: 'local-perf-server-cf-headers',
        cpuRate: profile.cpuRate,
        network: profile.network,
        clockMethod: 'node-monotonic-goto-to-hydrated-selector',
      },
      metrics: {
        clickToFeedbackMs: null,
        clickToContentMs: elapsedMs,
        clickToInteractiveMs: elapsedMs,
        ttfbMs: null,
        activationStartMs: null,
        lcpMs: null,
        cls: null,
        interactionLatencyMs: null,
        transferBytes: null,
        decodedBytes: null,
        speculativeTransferBytes: 0,
        longTaskCount: snap.longTaskCount,
        resourceCount: null,
      },
      navType: 'navigate',
      bfcachePersisted: false,
      notes: [`attempts=${seedProfile.attempts}, snapshots=${seedProfile.snapshots}, reviewItems=${seedProfile.reviewItems}`],
    });
  }

  await context.close();
  return results;
}

async function captureRepresentativeTrace({ browser, server, journeyId, profileId, cacheRegime, outDir }) {
  fs.mkdirSync(outDir, { recursive: true });
  const profile = PROFILES[profileId];
  const journey = JOURNEY_DEFS[journeyId];
  const context = await browser.newContext({
    viewport: { width: profile.viewport[0], height: profile.viewport[1] },
    hasTouch: profile.touch,
  });
  await context.addInitScript(buildInitInstrumentationScript());
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await applyNetworkAndCpu(cdp, profile);

  await page.goto(`${server.origin}${journey.start}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await waitForPageReady(page, journey.start, 'main', 20000);

  if (cacheRegime === 'warm-rapid-click') {
    for (const st of journey.steps) {
      if (!st.targetPath) continue;
      await page.goto(`${server.origin}${st.targetPath}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await waitForPageReady(page, st.targetPath, st.ready, 20000);
    }
    await page.goto(`${server.origin}${journey.start}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await waitForPageReady(page, journey.start, 'main', 20000);
  }

  await cdp.send('Tracing.start', {
    categories: ['devtools.timeline', 'v8.execute', 'blink.user_timing', 'loading', 'disabled-by-default-devtools.timeline'].join(','),
  });
  const traceEvents = [];
  cdp.on('Tracing.dataCollected', (ev) => {
    if (ev.value) traceEvents.push(...ev.value);
  });

  for (let i = 0; i < journey.steps.length; i++) {
    const st = journey.steps[i];
    if (st.action) continue;
    const tPath = await locateVisibleLink(page, st);
    await page.locator('a[data-perf-target="1"]').first().click();
    await waitForPageReady(page, tPath, st.ready, 20000);
    await page.screenshot({ path: path.join(outDir, `${journeyId}-${profileId}-${cacheRegime}-step${i + 1}.png`) });
  }

  const traceDone = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  await traceDone;
  fs.writeFileSync(path.join(outDir, `${journeyId}-${profileId}-${cacheRegime}.trace.json`), JSON.stringify({ traceEvents }));
  await context.close();
}

function buildExecutionPlan() {
  const plan = [];
  const principalJourneys = ['J01', 'J02', 'J04', 'J07', 'J09', 'J12'];
  const targetedJourneys = ['J03', 'J05', 'J08', 'J10', 'J11', 'J13'];

  if (mode === 'smoke') {
    const runs = overrideRuns ?? 2;
    for (const jid of ['J01', 'J04', 'J09', 'J12']) {
      for (const pid of ['desktop-fast', 'mobile-slow']) {
        const regime = jid === 'J12' ? 'back-forward' : pid === 'desktop-fast' ? 'warm-rapid-click' : 'cold-no-intentional-warmup';
        plan.push({ journeyId: jid, profileId: pid, cacheRegime: regime, runs });
      }
    }
    plan.push({ journeyId: 'J01', profileId: 'desktop-fast', cacheRegime: 'deliberate-hover-500ms', runs });
    plan.push({ journeyId: 'J13', profileId: 'desktop-fast', cacheRegime: 'warm-rapid-click', runs: 1 });
  } else {
    const principalRuns = overrideRuns ?? 5;
    const targetedRuns = overrideRuns ?? 3;
    for (const jid of principalJourneys) {
      for (const pid of ['desktop-fast', 'mobile-fast', 'mobile-slow']) {
        if (jid === 'J12') {
          plan.push({ journeyId: jid, profileId: pid, cacheRegime: 'back-forward', runs: principalRuns });
        } else {
          plan.push({ journeyId: jid, profileId: pid, cacheRegime: 'cold-no-intentional-warmup', runs: principalRuns });
          plan.push({ journeyId: jid, profileId: pid, cacheRegime: 'warm-rapid-click', runs: principalRuns });
          if (pid === 'desktop-fast' && (jid === 'J01' || jid === 'J04')) {
            plan.push({ journeyId: jid, profileId: pid, cacheRegime: 'deliberate-hover-500ms', runs: principalRuns });
          }
          if (pid === 'mobile-fast' && jid === 'J01') {
            plan.push({ journeyId: jid, profileId: pid, cacheRegime: 'touch-tap', runs: principalRuns });
          }
        }
      }
    }
    for (const jid of targetedJourneys) {
      for (const pid of ['desktop-fast', 'mobile-slow']) {
        plan.push({ journeyId: jid, profileId: pid, cacheRegime: 'warm-rapid-click', runs: targetedRuns });
      }
    }
  }

  return plan.filter((item) => {
    if (profileFilter && !profileFilter.includes(item.profileId)) return false;
    if (journeyFilter && !journeyFilter.includes(item.journeyId)) return false;
    return true;
  });
}

function summarizeRuns(runs) {
  const groups = new Map();
  for (const r of runs) {
    const key = `${r.journeyId}|${r.profileId}|${r.cacheRegime}|${r.step}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const summary = [];
  for (const [key, list] of groups.entries()) {
    const [journeyId, profileId, cacheRegime, step] = key.split('|');
    const okList = list.filter((x) => x.status === 'ok');
    summary.push({
      journeyId,
      profileId,
      cacheRegime,
      step,
      n: list.length,
      ok: okList.length,
      timeouts: list.filter((x) => x.status === 'timeout').length,
      failures: list.filter((x) => x.status === 'failed').length,
      clickToContentMs: summarizeNumbers(okList.map((x) => x.metrics.clickToContentMs)),
      clickToInteractiveMs: summarizeNumbers(okList.map((x) => x.metrics.clickToInteractiveMs)),
      ttfbMs: summarizeNumbers(okList.map((x) => x.metrics.ttfbMs)),
      transferBytes: summarizeNumbers(okList.map((x) => x.metrics.transferBytes)),
      speculativeTransferBytes: summarizeNumbers(okList.map((x) => x.metrics.speculativeTransferBytes)),
      longTaskCount: summarizeNumbers(okList.map((x) => x.metrics.longTaskCount)),
      bfcachePersistedCount: okList.filter((x) => x.bfcachePersisted === true).length,
    });
  }
  return summary;
}

async function main() {
  if (!fs.existsSync(distDir)) {
    console.error(`perf-nav: dist not found at ${distDir}`);
    process.exit(1);
  }

  const server = await startPerfServer({ distDir, stripSpeculationHeader });
  const browser = await chromium.launch({ headless: true });
  const revision = getGitRevision();
  const plan = buildExecutionPlan();
  const allRuns = [];

  console.log(`perf-nav: mode=${mode}, candidate=${candidate}, origin=${server.origin}, rules=${server.rulesCount}, plannedGroups=${plan.length}`);

  try {
    for (const group of plan) {
      const journey = JOURNEY_DEFS[group.journeyId];
      const profile = PROFILES[group.profileId];
      for (let runIdx = 1; runIdx <= group.runs; runIdx++) {
        const stepRuns = await runSingleJourney({
          browser,
          server,
          journey,
          profile,
          cacheRegime: group.cacheRegime,
          runIndex: runIdx,
          revision,
        });
        allRuns.push(...stepRuns);
      }
      const okSteps = allRuns.filter((r) => r.journeyId === group.journeyId && r.profileId === group.profileId && r.cacheRegime === group.cacheRegime && r.status === 'ok').length;
      console.log(`  done ${group.journeyId} ${group.profileId} ${group.cacheRegime} (runs=${group.runs}, okSteps=${okSteps})`);
    }

    if (includePracticeSeed) {
      const seeds = [
        { id: 'new', attempts: 0, snapshots: 0, reviewItems: 0 },
        { id: 'moderate', attempts: 20, snapshots: 10, reviewItems: 100 },
        { id: 'large', attempts: 200, snapshots: 50, reviewItems: 1000 },
      ];
      const seedRuns = mode === 'smoke' ? 1 : overrideRuns ?? 3;
      for (const s of seeds) {
        for (const pid of ['desktop-fast', 'mobile-slow']) {
          for (let r = 1; r <= seedRuns; r++) {
            const res = await runPracticeSeedBenchmark({
              browser,
              server,
              profile: PROFILES[pid],
              seedProfile: s,
              runIndex: r,
              revision,
            });
            allRuns.push(...res);
          }
        }
        console.log(`  done PRAC-SEED-${s.id}`);
      }
    }

    if (tracesDir) {
      await captureRepresentativeTrace({ browser, server, journeyId: 'J01', profileId: 'mobile-slow', cacheRegime: 'cold-no-intentional-warmup', outDir: tracesDir });
      await captureRepresentativeTrace({ browser, server, journeyId: 'J01', profileId: 'mobile-slow', cacheRegime: 'warm-rapid-click', outDir: tracesDir });
      await captureRepresentativeTrace({ browser, server, journeyId: 'J04', profileId: 'mobile-slow', cacheRegime: 'warm-rapid-click', outDir: tracesDir });
      console.log(`  captured non-timed traces & screenshots -> ${tracesDir}`);
    }
  } finally {
    await browser.close();
    await server.close();
  }

  let liveProbe = null;
  if (runLiveProbe) {
    liveProbe = [];
    for (const u of ['https://itnetworking.pages.dev/', 'https://itnetworking.pages.dev/tools/', 'https://itnetworking.pages.dev/speculation-rules.json']) {
      const t0 = performance.now();
      try {
        const resp = await fetch(u);
        await resp.arrayBuffer();
        liveProbe.push({
          url: u,
          status: resp.status,
          totalMs: Math.round((performance.now() - t0) * 100) / 100,
          cacheControl: resp.headers.get('cache-control'),
          speculationRules: resp.headers.get('speculation-rules'),
        });
      } catch (e) {
        liveProbe.push({ url: u, error: String(e?.message ?? e) });
      }
    }
  }

  const summary = summarizeRuns(allRuns);
  const output = {
    generatedAt: new Date().toISOString(),
    revision,
    candidate,
    mode,
    seed: seedNum,
    distDir: path.relative(siteRoot, distDir) || '.',
    serverMode: stripSpeculationHeader ? 'local-perf-server-no-spec' : 'local-perf-server-cf-headers',
    limitations: [
      'Local loopback server emulating _headers; does not measure Cloudflare edge POP latency or real mobile device hardware.',
      'clickToContentMs and clickToInteractiveMs use double-rAF paint proxy after destination H1 visibility and interactive readiness.',
      'Playwright headless Chromium attaches DevTools/CDP, which causes PrerenderingDisabledByDevTools (Chromium falls back to PrefetchResponseUsed) and disables BFCache (pageshow.persisted=false).',
      'CDP Network.emulateNetworkConditions throttles overall transfer/round-trip time in wall-clock (verified on mobile-slow), while PerformanceNavigationTiming.responseStart on loopback remains small.',
    ],
    liveProbe,
    summary,
    runs: allRuns,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));

  console.log(`\nperf-nav complete: ${allRuns.length} step records -> ${outPath}`);
  for (const row of summary) {
    console.log(
      `  ${row.journeyId.padEnd(18)} ${row.profileId.padEnd(12)} ${row.cacheRegime.padEnd(26)} ${row.step.padEnd(38)} ok=${row.ok}/${row.n} c_p50=${row.clickToContentMs.p50}ms i_p50=${row.clickToInteractiveMs.p50}ms i_p75=${row.clickToInteractiveMs.p75}ms specB=${row.speculativeTransferBytes.p50} txB=${row.transferBytes.p50}`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
