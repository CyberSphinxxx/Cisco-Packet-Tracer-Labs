/**
 * Lazy-loads the category controller matching the current tool workspace.
 * Avoids shipping all 30 tool controllers on every page.
 */
async function bootTool(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-tool-workspace]');
  if (!root) return;
  const slug = root.dataset.toolSlug ?? '';
  const category = root.dataset.toolCategory ?? '';

  try {
    root.replaceChildren();
    if (category === 'ipv4') {
      const mod = await import('./ipv4-tools.ts');
      mod.mountIpv4Tool(root, slug);
    } else if (category === 'ipv6') {
      const mod = await import('./ipv6-tools.ts');
      mod.mountIpv6Tool(root, slug);
    } else if (category === 'cisco') {
      const mod = await import('./cisco-tools.ts');
      mod.mountCiscoTool(root, slug);
    } else if (category === 'utilities') {
      const mod = await import('./utility-tools.ts');
      mod.mountUtilityTool(root, slug);
    } else if (category === 'practice') {
      const mod = await import('./practice-tools.ts');
      mod.mountPracticeTool(root, slug);
    } else if (category === 'planning') {
      const mod = await import('./planner-tool.ts');
      mod.mountPlannerTool(root, slug);
    }
    root.setAttribute('data-ready', 'true');
  } catch (err) {
    root.replaceChildren();
    const p = document.createElement('p');
    p.className = 'tool-banner tool-banner-err';
    p.textContent = 'Could not load the interactive tool controls. Reload the page or check your browser console.';
    root.appendChild(p);
    console.error('Tool controller failed to load:', err);
  }
}

void bootTool();
