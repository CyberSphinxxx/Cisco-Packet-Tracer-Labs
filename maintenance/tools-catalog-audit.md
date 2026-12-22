# Networking tools catalog audit

This review covers the directory at `/tools/` and the 75 individual tool routes. See the [T01–T51 review](original-tools-audit.md) and [T52–T75 engineering notes](engineering-tools.md) for individual model assumptions and reference material.

## Navigation and search

- The homepage and hub share three starting points covering subnetting, IOS and routing. The normal catalog contains each implemented tool once. Featured shortcuts are excluded from counts.
- Nine topics describe the subject. Nine types describe what the tool does. The hub filters, card labels and tool pages use the same registry. For example, the STP topology simulator appears under Cisco configuration with type Simulator.
- The search handles tool IDs, partial names, keywords, common plurals and spelling variations such as Wi-Fi and EUI-64. The highest-ranked group and card come first in the DOM, so visual and keyboard order agree. Enter focuses the first result. Escape clears the query and retains other filters.
- Search terms and selected filters are visible in the hub URL. The controller preserves the existing history state and unrelated parameters. The hub reads these values on Back and reload. Use public search terms. Never put device configuration, credentials or capture contents in a hub query.
- Try `/tools/?category=routing&type=simulator&q=bgp` and `/tools/#cat-operations`. The first view is a filtered directory. The second is a permanent section link that also works with scripts disabled.
- The detail page links to its worked example, related tools and original topic. The example links back to the workspace when scripts are available. Companion links are capped at four per page. Check incoming links as well as outgoing links when changing their order.

## Search engine checks

The hub has a single canonical URL. Its CollectionPage lists the 75 original destinations in the same order as the unfiltered directory. Buttons and dropdowns filter the existing links. Crawlable card and breadcrumb links use ordinary anchors, following [Google’s link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable). Each tool describes its membership in that collection and links back to the relevant static section.

In an isolated build using the production origin, compare the hub and all 75 pages against the registry. Check one H1 and canonical per page, unique titles and descriptions, matching Open Graph URLs and images, breadcrumb destinations, free WebApplication metadata, inbound topic links and one sitemap entry per route. Keep preview noindex and ad controls intact. Local checks cannot predict external rankings.

## Repeating the audit

Run these commands from `site/` with the Playwright Chromium and WebKit browsers available.

```sh
npm test -- tests/unit/tools/catalog.test.ts
npm run build
npm run verify:dist
npm run seo:audit -- --mode local
npm run adsense:audit -- --mode off
npx playwright test --config=playwright.tools.config.ts --workers=3
npx playwright test tests/e2e/tools.spec.ts tests/e2e/search.spec.ts
```

The combined Playwright configuration runs the catalog and both tool suites against desktop Chromium, desktop WebKit and touch-enabled Pixel 7 and 320-pixel iPhone profiles. The static Pagefind index is shared, so exact-name searches run once. Built-in browser emulation and automated accessibility checks cover selected workflows. Physical devices, screen reader sessions and all possible input combinations require additional testing.
