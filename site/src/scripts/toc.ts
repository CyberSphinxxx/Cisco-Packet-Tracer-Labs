/** Compact nested outlines, with scrollspy revealing the current subsection. */
import { registerRouteController } from '../lib/navigation/lifecycle';

function setExpanded(group: HTMLElement, expanded: boolean) {
  const button = group.querySelector<HTMLButtonElement>('[data-toc-expand]');
  const children = group.querySelector<HTMLOListElement>('[data-toc-children]');
  if (!button || !children) return;
  button.setAttribute('aria-expanded', String(expanded));
  button.setAttribute('aria-label', `${expanded ? 'Hide' : 'Show'} subsections: ${button.dataset.sectionLabel}`);
  children.hidden = !expanded;
}

export function initToc(): () => void {
  const groups = [...document.querySelectorAll<HTMLElement>('[data-toc-group]')];
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc-sidebar a[href^="#"]')];
  if (!groups.length && !links.length) return () => {};

  const abort = new AbortController();
  const { signal } = abort;
  let rafId = 0;

  for (const group of groups) {
    const button = group.querySelector<HTMLButtonElement>('[data-toc-expand]');
    if (!button) continue;
    button.hidden = false;
    setExpanded(group, false);
    button.addEventListener(
      'click',
      () => {
        const expand = button.getAttribute('aria-expanded') !== 'true';
        group.dataset.manual = String(expand);
        setExpanded(group, expand);
      },
      { signal },
    );
  }

  const targets = links
    .map((a) => ({ a, el: document.getElementById(decodeURIComponent(a.hash.slice(1))) }))
    .filter((t): t is { a: HTMLAnchorElement; el: HTMLElement } => t.el !== null);

  if (targets.length) {
    let scheduled = false;
    let currentLink: HTMLAnchorElement | null = null;
    const update = () => {
      scheduled = false;
      const line = 140; // px below the viewport top (sticky header + breathing room)
      let current = targets[0];
      for (const t of targets) {
        if (t.el.getBoundingClientRect().top - line <= 0) current = t;
        else break;
      }
      if (current.a === currentLink) return;
      currentLink?.removeAttribute('aria-current');
      current.a.setAttribute('aria-current', 'true');
      currentLink = current.a;
      const group = current.a.closest<HTMLElement>('[data-toc-group]');
      document.querySelectorAll<HTMLElement>('.toc-sidebar [data-toc-group]').forEach((other) => {
        other.dataset.current = String(other === group);
        if (other.dataset.manual !== undefined) return;
        setExpanded(other, other === group);
      });
      const scroller = current.a.closest<HTMLElement>('.toc-scroll');
      if (scroller && !scroller.contains(document.activeElement)) {
        const outer = scroller.getBoundingClientRect();
        const entry = current.a.getBoundingClientRect();
        if (entry.bottom > outer.bottom) scroller.scrollTop += entry.bottom - outer.bottom + 8;
        else if (entry.top < outer.top) scroller.scrollTop -= outer.top - entry.top + 8;
      }
    };
    const onScroll = () => {
      if (!scheduled) {
        scheduled = true;
        rafId = requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true, signal });
    window.addEventListener('resize', onScroll, { signal });
    update();
  }

  return () => {
    cancelAnimationFrame(rafId);
    abort.abort();
  };
}

if (typeof document !== 'undefined') {
  registerRouteController('toc', () => initToc());
}
