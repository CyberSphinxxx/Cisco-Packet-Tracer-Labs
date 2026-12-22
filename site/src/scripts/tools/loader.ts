/**
 * Static slug-to-module registry for tool workspaces.
 * Keeps meaningful server-rendered placeholder content visible until the
 * target module resolves, then swaps atomically with generation-token +
 * AbortSignal stale-mount protection and accessible retry on failure.
 */
import { registerRouteController } from '../../lib/navigation/lifecycle';

type ToolMounter = (root: HTMLElement, slug: string, id: string) => void;

function engineering(loadModels: () => Promise<import('../../lib/tools/engineering/model').Suite>) {
  return async (): Promise<ToolMounter> => {
    const [ui, models] = await Promise.all([import('./engineering'), loadModels()]);
    return (root, slug, id) => ui.mountEngineering(root, slug, id, models);
  };
}

const CATEGORY_LOADERS: Record<string, () => Promise<ToolMounter>> = {
  ipv4: async () => (await import('./ipv4-tools')).mountIpv4Tool,
  ipv6: async () => (await import('./ipv6-tools')).mountIpv6Tool,
  cisco: async () => (await import('./cisco-tools')).mountCiscoTool,
  utilities: async () => (await import('./utility-tools')).mountUtilityTool,
  practice: async () => (await import('./practice-tools')).mountPracticeTool,
  planning: engineering(async () => (await import('../../lib/tools/engineering/planning')).planning),
  routing: engineering(async () => (await import('../../lib/tools/engineering/routing')).routing),
  traffic: engineering(async () => (await import('../../lib/tools/engineering/traffic')).traffic),
  operations: engineering(async () => (await import('../../lib/tools/engineering/operations')).operations),
};

const SLUG_OVERRIDES: Record<string, () => Promise<ToolMounter>> = {
  'ip-addressing-planner': async () => (await import('./planner-tool')).mountPlannerTool,
  'ip-address-classifier': async () => {
    const m = await import('./classifier-ui');
    return (root) => m.mountT09Classifier(root);
  },
  'ospf-configuration-generator': async () => (await import('./cisco-advanced-tools')).mountAdvancedCiscoTool,
  'nat-pat-configuration-generator': async () => (await import('./cisco-advanced-tools')).mountAdvancedCiscoTool,
  'acl-packet-evaluator': async () => (await import('./cisco-advanced-tools')).mountAdvancedCiscoTool,
  'routing-table-lpm-simulator': async () => (await import('./cisco-advanced-tools')).mountAdvancedCiscoTool,
  'etherchannel-mismatch-checker': async () => (await import('./cisco-advanced-tools')).mountAdvancedCiscoTool,
  'hsrp-vrrp-generator': async () => (await import('./cisco-advanced-tools')).mountAdvancedCiscoTool,
  'mtu-mss-overhead-calculator': async () => (await import('./protocol-ui-tools')).mountProtocolTool,
  'packet-header-explorer': async () => (await import('./protocol-ui-tools')).mountProtocolTool,
  'wifi-channel-planner': async () => (await import('./protocol-ui-tools')).mountProtocolTool,
  'json-yaml-rest-inspector': async () => {
    const [ui, parser] = await Promise.all([import('./protocol-ui-tools'),import('../../lib/tools/structured-payload')]);
    return root => ui.mountT40JsonYaml(root, parser.convertJsonOrYaml);
  },
  'syslog-ntp-snmp-generator': async () => (await import('./protocol-ui-tools')).mountProtocolTool,
  'ipv6-acl-generator': async () => (await import('./protocol-ui-tools')).mountProtocolTool,
  'ios-config-sanitizer-diff': async () => (await import('./hardening-practice-tools')).mountHardeningPracticeTool,
  'switch-hardening-ssh-generator': async () => (await import('./hardening-practice-tools')).mountHardeningPracticeTool,
  'wildcard-acl-practice': async () => (await import('./hardening-practice-tools')).mountHardeningPracticeTool,
  'ipv6-addressing-practice': async () => (await import('./hardening-practice-tools')).mountHardeningPracticeTool,
  'route-lookup-practice': async () => (await import('./hardening-practice-tools')).mountHardeningPracticeTool,
  'ios-cli-command-practice': async () => (await import('./hardening-practice-tools')).mountHardeningPracticeTool,
  'stp-topology-simulator': async () => (await import('./phase17-ui-tools')).mountPhase17Tool,
  'ios-config-fault-linter': async () => (await import('./phase17-ui-tools')).mountPhase17Tool,
  'visual-subnet-tree-splitter': async () => (await import('./phase17-ui-tools')).mountPhase17Tool,
};

let mountSeq = 0;

function renderLoadFailure(root: HTMLElement, onRetry: () => void): void {
  const box = document.createElement('div');
  box.className = 'tool-banner tool-banner-err';
  box.setAttribute('role', 'alert');

  const msg = document.createElement('p');
  msg.style.margin = '0 0 var(--sp-2)';
  msg.textContent = 'Could not load the interactive tool controls. Check your connection and try again.';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'btn tool-btn-sm';
  retryBtn.setAttribute('data-tool-retry', '');
  retryBtn.textContent = 'Retry';
  retryBtn.addEventListener('click', onRetry);

  box.append(msg, retryBtn);
  root.replaceChildren(box);
}

export async function mountToolWorkspace(
  targetRoot?: HTMLElement | null,
  signal?: AbortSignal,
): Promise<() => void> {
  const root = targetRoot ?? document.querySelector<HTMLElement>('[data-tool-workspace]');
  if (!root) return () => {};
  if (signal?.aborted) return () => {};

  const slug = root.dataset.toolSlug ?? '';
  const category = root.dataset.toolCategory ?? '';
  const token = String(++mountSeq);
  let disposeRegions = () => {};
  root.dataset.mountToken = token;

  const isStale = () => signal?.aborted || !root.isConnected || root.dataset.mountToken !== token;
  const loader = SLUG_OVERRIDES[slug] ?? CATEGORY_LOADERS[category];

  if (!loader) {
    const p = document.createElement('p');
    p.className = 'tool-banner tool-banner-err';
    p.textContent = `Tool "${slug}" controller not found.`;
    root.replaceChildren(p);
    return () => {};
  }

  try {
    const mountFn = await loader();
    if (isStale()) return () => {};

    // Build into an off-DOM container so the stable placeholder stays visible
    // until all DOM nodes are constructed, then swap atomically.
    const staging = document.createElement('div');
    mountFn(staging, slug, root.dataset.toolId ?? '');
    if (isStale()) return () => {};

    root.replaceChildren(...staging.childNodes);
    // Tables and command output can overflow their panels on narrow screens.
    // Controllers replace those nodes after edits, resets and pagination.
    if (/^T(?:0[1-9]|[1-4]\d|5[01])$/.test(root.dataset.toolId ?? '')) {
      root.classList.add('original-tool');
      const makeScrollable = (node: Element) => {
        if (node.matches('.tool-table-wrap, pre') && !node.hasAttribute('tabindex')) {
          node.setAttribute('tabindex', '0');
          // Output blocks are groups inside the results panel, not page landmarks.
          const cli = node.closest('.tool-cli');
          const preceding = (cli ?? node).previousElementSibling;
          const heading = cli?.querySelector('.tool-cli-head span') ??
            (preceding?.matches('h2, h3, h4') ? preceding : node.querySelector('caption'));
          if (!node.hasAttribute('role')) node.setAttribute('role', 'group');
          if (!node.hasAttribute('aria-label') && !node.hasAttribute('aria-labelledby')) {
            const fallback = node.matches('pre') ? 'Formatted output' : 'Results table';
            node.setAttribute('aria-label', heading?.textContent?.trim() || fallback);
          }
        }
      };
      const discover = (node: Element) => {
        makeScrollable(node);
        node.querySelectorAll('.tool-table-wrap, pre').forEach(makeScrollable);
      };
      discover(root);
      const observer = new MutationObserver((changes) => {
        for (const change of changes) {
          for (const node of change.addedNodes) if (node instanceof Element) discover(node);
        }
      });
      observer.observe(root, { childList: true, subtree: true });
      disposeRegions = () => observer.disconnect();
    }
    root.setAttribute('data-ready', 'true');
  } catch (err) {
    if (isStale()) return () => {};
    root.removeAttribute('data-ready');
    renderLoadFailure(root, () => {
      void mountToolWorkspace(root, signal);
    });
    console.error('Tool controller failed to load:', err);
  }

  return () => {
    disposeRegions();
    if (root.dataset.mountToken === token) {
      root.dataset.mountToken = '';
    }
  };
}

if (typeof document !== 'undefined') {
  registerRouteController('tools-workspace', ({ signal }) => {
    let innerDispose: (() => void) | undefined;
    void mountToolWorkspace(undefined, signal).then((d) => {
      if (signal.aborted) d();
      else innerDispose = d;
    });
    return () => {
      innerDispose?.();
    };
  });
}
