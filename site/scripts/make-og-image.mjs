#!/usr/bin/env node
/**
 * Deterministically generates 1200x630 PNG social preview cards into public/og-default.png
 * and public/og/*.png using locally installed Playwright Chromium and self-hosted fonts.
 * Run: `node scripts/make-og-image.mjs` (or `npm run make:og`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const ogDir = path.join(root, 'public', 'og');
fs.mkdirSync(ogDir, { recursive: true });

const font = (p) => fs.readFileSync(new URL(`../node_modules/${p}`, import.meta.url)).toString('base64');
const sans = font('@fontsource-variable/instrument-sans/files/instrument-sans-latin-wdth-normal.woff2');
const mono = font('@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2');
const logoLight = fs.readFileSync(path.join(root, 'public', 'brand', 'logo-light.svg')).toString('base64');

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function renderHtml({ kicker, title, chip, note, accent = '#137a3f', chipBg = '#e6f8ee' }) {
  const titleSize = title.length > 44 ? 54 : title.length > 30 ? 64 : 74;
  return `<!doctype html><html><head><style>
@font-face{font-family:S;src:url(data:font/woff2;base64,${sans}) format('woff2');font-weight:400 700;font-stretch:75% 100%}
@font-face{font-family:M;src:url(data:font/woff2;base64,${mono}) format('woff2');font-weight:400}
html,body{margin:0;width:1200px;height:630px}
body{background:#fbfaf7;color:#16181d;font-family:S;box-sizing:border-box;padding:76px 88px;position:relative;overflow:hidden;
  background-image:radial-gradient(circle,#e7e3da 1.4px,transparent 1.7px);background-size:24px 24px}
.top{display:flex;align-items:center;justify-content:space-between;gap:24px}
.brand{display:flex;align-items:center}
.brand-logo{display:block;height:44px;width:auto}
.kicker{font-family:M;font-size:20px;color:#4b515c;text-transform:uppercase;letter-spacing:.08em}
h1{margin:54px 0 0;font-size:${titleSize}px;line-height:1.06;letter-spacing:-2.6px;font-weight:700;font-stretch:92%;max-width:1000px}
.tag{display:inline-block;margin-top:34px;font-family:M;font-size:22px;padding:8px 16px;border-radius:8px;background:${chipBg};color:${accent}}
.note{position:absolute;left:88px;right:88px;bottom:52px;font-family:M;font-size:19px;color:#5c616a}
</style></head><body>
<div class="top">
  <div class="brand"><img class="brand-logo" src="data:image/svg+xml;base64,${logoLight}" alt="NetWaypoint" /></div>
  <div class="kicker">${esc(kicker)}</div>
</div>
<h1>${esc(title)}</h1>
<span class="tag">${esc(chip)}</span>
<div class="note">${esc(note)}</div>
</body></html>`;
}

/** @type {{ outPath: string; kicker: string; title: string; chip: string; note: string; accent?: string; chipBg?: string }[]} */
const cards = [
  {
    outPath: path.join(ogDir, 'tools.png'),
    kicker: 'BROWSER SUITE',
    title: '75 Interactive Networking Tools',
    chip: 'IPv4 · IPv6 · Cisco IOS · Routing · Traffic · Planning',
    note: 'Calculate subnets, simulate BGP and OSPF, analyze packets and design networks in your browser.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'labs.png'),
    kicker: 'HANDS-ON TOPOLOGIES',
    title: '101 Cisco Packet Tracer Labs with .pkt Files',
    chip: 'Starter + Completed .pkt · Configs · Verification',
    note: 'Step-by-step topologies across switching, routing, IP addressing, services, security, and wireless.',
  },
  {
    outPath: path.join(ogDir, 'docs.png'),
    kicker: 'REFERENCE GUIDES',
    title: 'Networking & Cisco IOS Reference Guides',
    chip: 'OSI/TCP-IP · Subnet Math · IOS Commands',
    note: 'Original conceptual guides and Packet Tracer setup documentation.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'paths.png'),
    kicker: 'CURATED PROGRESSIONS',
    title: 'Guided Networking & CCNA Learning Paths',
    chip: 'Beginner · BSIT · CCNA-Aligned',
    note: 'Ordered sequences of Packet Tracer labs and prerequisite guides.',
  },
  {
    outPath: path.join(ogDir, 'explorer.png'),
    kicker: 'INTERACTIVE ATLAS',
    title: 'Network Explorer: Packet Flow Visualizer',
    chip: 'DNS · DHCP · HTTPS · VLAN · NAT · SSH',
    note: '18 animated packet conversations with device inspection and readable transcripts.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'topics.png'),
    kicker: 'CURATED CLUSTERS',
    title: '24 Core Networking Topic Hubs',
    chip: 'Learn → Calculate → Practice → Lab',
    note: 'Unified study tracks connecting concepts, calculators, assessments, and Packet Tracer labs.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'references.png'),
    kicker: 'PRINTABLE CHEAT SHEETS',
    title: '24 Original Networking Reference Sheets',
    chip: 'CIDR · IPv6 · VLAN · OSPF · EIGRP · ACL · Ports',
    note: 'Printer-friendly standards tables, IOS verification commands, and checklists.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'projects.png'),
    kicker: 'MULTI-DEVICE TOPOLOGIES',
    title: '10 Packet Tracer Capstone Projects',
    chip: 'Starter + Completed .pkt · Configs · Verification',
    note: 'End-to-end multi-device network designs tested in Cisco Packet Tracer with starter files.',
  },
  {
    outPath: path.join(ogDir, 'commands.png'),
    kicker: 'INTERACTIVE CLI REFERENCE',
    title: '30 Cisco IOS Show Command Explorers',
    chip: 'Annotated Outputs · Fault Clues · Labs',
    note: 'Inspect every field of show ip route, show interfaces trunk, show spanning-tree, and more.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'troubleshoot.png'),
    kicker: 'SYMPTOM TO ROOT CAUSE',
    title: '16 Interactive Troubleshooting Playbooks',
    chip: 'Checklist · CLI Diagnostics · Packet Tracer Tickets',
    note: 'Step-by-step triage checklists for VLANs, OSPF, DHCP relay, NAT, SSH, and IPv6 faults.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'certifications.png'),
    kicker: 'BLUEPRINT TRACKERS',
    title: 'CCNA, CCST & Network+ Study Checklists',
    chip: 'Domain Checklists · Labs · Calculators · Mocks',
    note: 'Browser-local readiness tracking with JSON backup and exam-mapped Packet Tracer labs.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'glossary.png'),
    kicker: 'NETWORKING A–Z',
    title: '64 Essential Networking & Cisco IOS Terms',
    chip: 'Instant Search · Clear Definitions · Labs',
    note: 'Practical terminology from 802.1Q, APIPA, and BGP to VLSM and Wildcard Masks.',
    accent: '#1554a1',
    chipBg: '#e8f1fd',
  },
  {
    outPath: path.join(ogDir, 'practice.png'),
    kicker: 'PRACTICE CENTER',
    title: '67 Networking Practice Sets & Mocks',
    chip: '1,480 Scored Items · Graded in Browser',
    note: 'CCNA v1.1 & v2.0, CCST 100-150, Network+ N10-009, courses, drills, skills, and troubleshooting.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-network-plus.png'),
    kicker: 'NETWORK+ N10-009',
    title: 'Vendor-Neutral Network+ Practice Track',
    chip: '6 Sets · 180 Items · Domains 1–5 + Mock',
    note: 'Original vendor-neutral drills covering cloud, fiber/copper media, operations, IAM, and diagnostics.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-ccst.png'),
    kicker: 'CCST 100-150',
    title: 'Cisco Certified Support Technician Networking',
    chip: '6 Sets · 150 Items · Entry-Level Readiness',
    note: 'Standards, addressing, endpoints, media, switching/routing infrastructure, and troubleshooting.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-ccna.png'),
    kicker: 'CCNA 200-301',
    title: 'Versioned CCNA v1.1 & v2.0 Practice Exams',
    chip: 'v1.1 (through 2027-02-02) · v2.0 (from 2027-02-03)',
    note: 'Full 80-item mocks and 20-item domain assessments kept cleanly separated by blueprint.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-courses.png'),
    kicker: 'COURSE TRACKS',
    title: 'ITN, SRWE & ENSA Practice Assessments',
    chip: '6 Sets · 150 Items · Unofficial Study Alignment',
    note: 'Original milestone assessments aligned to core networking course tiers.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-topics.png'),
    kicker: 'TOPIC QUIZZES',
    title: '14 Focused Networking Topic Drills',
    chip: '15 Items Each · Study & Timed Modes',
    note: 'Targeted active recall for IPv4, IPv6, VLSM, VLANs, STP, OSPF, DHCP, NAT, ACLs, Wi-Fi, and WAN.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-skills.png'),
    kicker: 'SKILLS ASSESSMENTS',
    title: 'Structured Networking Skills Tasks',
    chip: '9 Scenarios · Multi-Part Browser Grading',
    note: 'Topology and CLI configuration tasks paired with hands-on Packet Tracer labs.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
  {
    outPath: path.join(ogDir, 'practice-troubleshooting.png'),
    kicker: 'INCIDENT DIAGNOSIS',
    title: 'Network Troubleshooting Practice Cases',
    chip: '9 Cases · Topology & CLI Exhibits',
    note: 'Step-by-step fault diagnosis covering gateways, VLANs, LACP, OSPF, DHCP, NAT, FHRP, WAN, and ACLs.',
    accent: '#9c4215',
    chipBg: '#fff1e8',
  },
];

// Read the published tools from registry.ts
const registrySrc = fs.readFileSync(path.join(root, 'src', 'lib', 'tools', 'registry.ts'), 'utf8');
for (const block of registrySrc.split(/\{\s*\n\s*id:\s*'/g).slice(1)) {
  const id = block.slice(0, block.indexOf("'"));
  const slug = /slug:\s*'([^']+)'/.exec(block)?.[1];
  const name = /name:\s*'([^']+)'/.exec(block)?.[1];
  const desc = /shortDescription:\s*'([^']+)'/.exec(block)?.[1];
  if (id && slug && name) {
    cards.push({
      outPath: path.join(ogDir, `tool-${slug}.png`),
      kicker: `NETWORKING TOOL · ${id}`,
      title: name,
      chip: `/tools/${slug}/`,
      note: desc ?? 'Browser-based networking tool with worked examples and Packet Tracer labs.',
      accent: '#1554a1',
      chipBg: '#e8f1fd',
    });
  }
}

// Read 12 topics from topics-data.ts
const topicsSrc = fs.readFileSync(path.join(root, 'src', 'lib', 'seo', 'topics-data.ts'), 'utf8');
for (const block of topicsSrc.split(/\{\s*\n\s*slug:\s*'/g).slice(1)) {
  const slug = block.slice(0, block.indexOf("'"));
  const title = /title:\s*'([^']+)'/.exec(block)?.[1];
  const summary = /summary:\s*'([^']+)'/.exec(block)?.[1];
  if (slug && title && !slug.includes(' ')) {
    cards.push({
      outPath: path.join(ogDir, `topic-${slug}.png`),
      kicker: 'TOPIC HUB',
      title,
      chip: 'Learn → Calculate → Practice → Lab',
      note: summary ?? `Curated calculators, practice sets, and Packet Tracer labs for ${title}.`,
    });
  }
}

// Read 12 references from references-data.ts
const refsSrc = fs.readFileSync(path.join(root, 'src', 'lib', 'seo', 'references-data.ts'), 'utf8');
for (const block of refsSrc.split(/\{\s*\n\s*slug:\s*'/g).slice(1)) {
  const slug = block.slice(0, block.indexOf("'"));
  const title = /title:\s*'([^']+)'/.exec(block)?.[1];
  const summary = /summary:\s*'([^']+)'/.exec(block)?.[1];
  if (slug && title) {
    cards.push({
      outPath: path.join(ogDir, `ref-${slug}.png`),
      kicker: 'PRINTABLE CHEAT SHEET',
      title,
      chip: `/references/${slug}/`,
      note: summary ?? 'Standards-referenced HTML networking cheat sheet.',
      accent: '#1554a1',
      chipBg: '#e8f1fd',
    });
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const requested = new Set(process.argv.slice(2));
const selected = requested.size ? cards.filter(c => requested.has(path.basename(c.outPath))) : cards;
for (const c of selected) {
  await page.setContent(renderHtml(c), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: c.outPath });
}
await browser.close();
console.log(`Generated ${selected.length} social preview PNGs in public/ and public/og/`);
