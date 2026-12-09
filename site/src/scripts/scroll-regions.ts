/** Explain horizontal overflow only when a table actually needs scrolling. */
export function initScrollRegions(): () => void {
  const regions = [...document.querySelectorAll<HTMLElement>('.table-scroll')];
  if (!regions.length) return () => {};

  const abort = new AbortController();
  const { signal } = abort;
  let frame = 0;
  let observer: ResizeObserver | null = null;

  const measureAndUpdate = () => {
    frame = 0;
    // Phase 1: batch all layout reads
    const measurements = regions.map((region) => {
      const hint = region.parentElement?.querySelector<HTMLElement>('.table-hint') ?? null;
      if (!hint) return null;
      const horizontal = region.scrollWidth > region.clientWidth + 1;
      const vertical = region.scrollHeight > region.clientHeight + 1;
      return { region, hint, horizontal, vertical };
    });

    // Phase 2: batch DOM writes only when values changed
    for (const m of measurements) {
      if (!m) continue;
      const { region, hint, horizontal, vertical } = m;
      const overflowing = horizontal || vertical;
      const text =
        horizontal && vertical
          ? 'More columns and rows · swipe, scroll, or focus the table and use the arrow keys.'
          : horizontal
            ? 'More columns off-screen · swipe, scroll, or focus the table and use the arrow keys.'
            : 'More rows below · scroll inside the table or focus it and use the arrow keys.';

      if (hint.textContent !== text) hint.textContent = text;
      if (hint.hidden !== !overflowing) hint.hidden = !overflowing;
      const nextStr = String(overflowing);
      if (region.dataset.overflow !== nextStr) region.dataset.overflow = nextStr;
      if (overflowing) {
        if (region.getAttribute('aria-describedby') !== hint.id) region.setAttribute('aria-describedby', hint.id);
      } else if (region.hasAttribute('aria-describedby')) {
        region.removeAttribute('aria-describedby');
      }
    }
  };

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(measureAndUpdate);
  };

  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(schedule);
    for (const region of regions) {
      observer.observe(region);
      const table = region.querySelector('table');
      if (table) observer.observe(table);
    }
  } else {
    window.addEventListener('resize', schedule, { signal });
  }
  measureAndUpdate();

  return () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    abort.abort();
  };
}
