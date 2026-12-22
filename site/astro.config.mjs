// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from './integrations/sitemap.mjs';
import { assertAdConfig } from './src/lib/ads/config-core.mjs';
import { resolveNavMode } from './src/lib/navigation/mode-core.mjs';

// Canonical content lives one level above site/. Resolve it from this file's
// own location (works on Windows and Linux) and hand it to the content
// module through the environment, because bundled chunks move at build time.
process.env.PTL_REPO_ROOT ??= fileURLToPath(new URL('..', import.meta.url));

// The production origin is an owner decision. Without PTL_SITE_URL the build
// emits no canonical URLs or sitemap and asks crawlers not to index it.
const rawSite = process.env.PTL_SITE_URL?.trim() || undefined;
const site = (() => {
  if (!rawSite) return undefined;
  const parsed = new URL(rawSite);
  if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(`PTL_SITE_URL must be a plain http(s) origin without credentials/query/hash, got "${rawSite}"`);
  }
  return parsed.origin;
})();

// Mirrors src/lib/seo.ts: preview branches and PTL_INDEXING=false are never indexable.
const indexable = () =>
  Boolean(site) &&
  process.env.PTL_INDEXING !== 'false' &&
  (!process.env.CF_PAGES_BRANCH || process.env.CF_PAGES_BRANCH === (process.env.PTL_PRODUCTION_BRANCH ?? 'main'));

if (process.env.PTL_REQUIRE_PRODUCTION_SEO === 'true' && !indexable()) {
  throw new Error(
    `PTL_REQUIRE_PRODUCTION_SEO=true failed: site=${site ?? 'unset'}, PTL_INDEXING=${process.env.PTL_INDEXING ?? 'unset'}, CF_PAGES_BRANCH=${process.env.CF_PAGES_BRANCH ?? 'unset'}`,
  );
}

// Fail closed on invalid, missing-client verify, non-canonical verify, or production mock ad configurations.
assertAdConfig(process.env, site);
resolveNavMode(process.env);

export default defineConfig({
  site,
  base: process.env.PTL_BASE || '/',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: [sitemap({ indexable })],
  vite: {
    server: { fs: { allow: ['..'] } },
    // The sandbox uses the same project validator in the page and its worker.
    optimizeDeps: { include: ['astro/zod'] },
    plugins: [{
      name: 'netwaypoint-dev-lab-files',
      // Astro dev applies trailingSlash to the dynamic [...file] endpoint.
      // Keep download URLs identical to the static build. The existing
      // endpoint still handles the allowlist and serves the original bytes.
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url) req.url = req.url.replace(
            /^(\/(?:[^/?]+\/)*labs\/[^/?]+\/[^/?]+\/(?:assets|configs)\/[^/?]+\.(?:pkt|png|txt))(?=\?|$)/i, '$1/',
          );
          next();
        });
      },
    }],
    // Emit every bundled script as a file (never inlined) so the CSP only has
    // to trust the single explicitly marked inline theme script.
    // Phase 02 A/B confirmed shared stylesheet (20.5 KB br) beats cssCodeSplit:true:
    // splitting regressed mobile-slow section entries by +95 to +211ms due to extra blocking CSS requests.
    build: { assetsInlineLimit: 0, cssCodeSplit: false },
  },
});
