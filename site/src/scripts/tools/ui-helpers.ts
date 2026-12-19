/**
 * Shared safe DOM helpers, validation error binding, clipboard copy, and local exports.
 * Never assigns untrusted user strings to innerHTML.
 */

export function baseUrl(path: string): string {
  const base = document.documentElement.dataset.base ?? '/';
  const b = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${b}${path.startsWith('/') ? path : `/${path}`}`;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function clearEl(node: Element): void {
  node.replaceChildren();
}

export function setFieldError(
  input: HTMLElement | null,
  errorEl: HTMLElement | null,
  message: string,
): void {
  if (input) {
    input.setAttribute('aria-invalid', 'true');
    if (errorEl?.id) input.setAttribute('aria-describedby', errorEl.id);
  }
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }
}

export function clearFieldErrors(root: ParentNode): void {
  for (const field of root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')) {
    field.removeAttribute('aria-invalid');
  }
  for (const err of root.querySelectorAll<HTMLElement>('[data-field-error]')) {
    err.textContent = '';
    err.hidden = true;
  }
}

export async function copyTextWithFeedback(
  text: string,
  button: HTMLButtonElement,
  statusEl?: HTMLElement | null,
): Promise<boolean> {
  const original = button.dataset.origLabel ?? button.textContent ?? 'Copy';
  button.dataset.origLabel = original;
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
    if (statusEl) statusEl.textContent = 'Clipboard API unavailable; select and copy the text manually.';
    button.textContent = 'Select text manually';
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
    if (statusEl) statusEl.textContent = 'Copied to clipboard.';
    window.setTimeout(() => {
      button.textContent = original;
    }, 1800);
    return true;
  } catch {
    button.textContent = 'Copy blocked';
    if (statusEl) statusEl.textContent = 'Clipboard permission denied; select and copy the text manually.';
    window.setTimeout(() => {
      button.textContent = original;
    }, 2200);
    return false;
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = new Blob([content], { type: mime });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = safeName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export interface KvEntry {
  label: string;
  value: string;
}

export function renderKvGrid(entries: KvEntry[]): HTMLDListElement {
  const dl = el('dl', 'tool-kv-grid');
  for (const item of entries) {
    const box = el('div', 'tool-kv');
    box.append(el('dt', undefined, item.label), el('dd', undefined, item.value));
    dl.appendChild(box);
  }
  return dl;
}

export function markStale(panel: HTMLElement, statusEl: HTMLElement | null, message = 'Inputs changed — recalculate to refresh results.'): void {
  panel.classList.add('tool-stale');
  if (statusEl) statusEl.textContent = message;
}

export function clearStale(panel: HTMLElement): void {
  panel.classList.remove('tool-stale');
}

/** Keep long configuration lines intact, with a keyboard-accessible scroll area. */
export function toolCode(text: string): HTMLPreElement {
  const pre = el('pre', 'tool-code', text);
  pre.tabIndex = 0;
  return pre;
}
