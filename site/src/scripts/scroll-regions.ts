/** Explain horizontal overflow only when a table actually needs scrolling. */
export function initScrollRegions() {
  const regions = [...document.querySelectorAll<HTMLElement>('.table-scroll')];
  const update = (region: HTMLElement) => {
    const hint = region.parentElement?.querySelector<HTMLElement>('.table-hint');
    if (!hint) return;
    const horizontal = region.scrollWidth > region.clientWidth + 1;
    const vertical = region.scrollHeight > region.clientHeight + 1;
    const overflowing = horizontal || vertical;
    hint.textContent = horizontal && vertical
      ? 'More columns and rows · swipe, scroll, or focus the table and use the arrow keys.'
      : horizontal ? 'More columns off-screen · swipe, scroll, or focus the table and use the arrow keys.'
      : 'More rows below · scroll inside the table or focus it and use the arrow keys.';
    hint.hidden = !overflowing;
    region.dataset.overflow = String(overflowing);
    if (overflowing) region.setAttribute('aria-describedby', hint.id);
    else region.removeAttribute('aria-describedby');
  };
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => regions.forEach(update));
    regions.forEach((region) => { observer.observe(region); const table = region.querySelector('table'); if (table) observer.observe(table); });
  } else window.addEventListener('resize', () => regions.forEach(update));
  regions.forEach(update);
}
