import { copyTextWithFeedback, el } from './ui-helpers';

/**
 * Reads initial shareable query parameters cleanly without ever modifying
 * <link rel="canonical">. Parameter values are truncated strictly to safe length.
 */
export function readShareParam(name: string, maxLen = 180): string | null {
  if (typeof location === 'undefined') return null;
  const val = new URLSearchParams(location.search).get(name);
  if (val == null) return null;
  const clean = val.trim();
  return clean ? clean.slice(0, maxLen) : null;
}

/**
 * Appends a "Copy share link" button to any tool action bar, serializing
 * current input fields into query parameters on click.
 */
export function attachShareButton(
  container: HTMLElement,
  getParams: () => Record<string, string>,
  statusEl?: HTMLElement | null,
): HTMLButtonElement {
  const btn = el('button', 'btn tool-btn-sm', 'Copy share link');
  btn.type = 'button';
  btn.setAttribute('data-copy-share', '');
  btn.addEventListener('click', () => {
    const u = new URL(location.href);
    u.search = '';
    const params = getParams();
    for (const [k, v] of Object.entries(params)) {
      if (v.trim()) u.searchParams.set(k, v.trim().slice(0, 180));
    }
    void copyTextWithFeedback(u.toString(), btn, statusEl);
  });
  container.appendChild(btn);
  return btn;
}
