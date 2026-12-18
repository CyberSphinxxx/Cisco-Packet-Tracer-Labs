/**
 * Static slug-to-module registry for tool workspaces.
 * Keeps meaningful server-rendered placeholder content visible until the
 * target module resolves, then swaps atomically with generation-token +
 * AbortSignal stale-mount protection and accessible retry on failure.
 */
import { registerRouteController } from '../../lib/navigation/lifecycle';

type ToolMounter = (root: HTMLElement, slug: string) => void;

const CATEGORY_LOADERS: Record<string, () => Promise<ToolMounter>> = {
  ipv4: async () => (await import('./ipv4-tools')).mountIpv4Tool,
  ipv6: async () => (await import('./ipv6-tools')).mountIpv6Tool,
  cisco: async () => (await import('./cisco-tools')).mountCiscoTool,
  utilities: async () => (await import('./utility-tools')).mountUtilityTool,
  practice: async () => (await import('./practice-tools')).mountPracticeTool,
  planning: async () => (await import('./planner-tool')).mountPlannerTool,
};

const SLUG_OVERRIDES: Record<string, () => Promise<ToolMounter>> = {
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
  'json-yaml-rest-inspector': async () => (await import('./protocol-ui-tools')).mountProtocolTool,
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
    mountFn(staging, slug);
    if (isStale()) return () => {};

    root.replaceChildren(...staging.childNodes);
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
