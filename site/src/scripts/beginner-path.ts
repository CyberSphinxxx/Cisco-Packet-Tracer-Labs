/** A preview of the curriculum, never a claim that a learner completed a lab. */
export function initBeginnerPath(): () => void {
  const root = document.querySelector<HTMLElement>('[data-beginner-path]');
  if (!root || root.dataset.ready === 'true') return () => {};
  const track = root.querySelector<HTMLElement>('[data-bp-track]')!;
  const items = [...root.querySelectorAll<HTMLElement>('[data-lab-id]')];
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-bp-select]')];
  if (!items.length) return () => {};

  const abort = new AbortController();
  const { signal } = abort;
  const hero = root.closest<HTMLElement>('.hero');
  const toggle = root.querySelector<HTMLButtonElement>('[data-bp-toggle]')!;
  const label = root.querySelector<HTMLElement>('[data-bp-toggle-label]')!;
  const motion = root.querySelector<HTMLElement>('[data-bp-motion]')!;
  const svg = root.querySelector<SVGSVGElement>('.bp-wire')!;
  const line = root.querySelector<SVGPathElement>('[data-bp-line]')!;
  const lit = root.querySelector<SVGPathElement>('[data-bp-lit]')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  const wide = matchMedia('(min-width: 48rem)');
  const storageKey = 'itn-hero-motion';
  let paused = false;
  try {
    paused = sessionStorage.getItem(storageKey) === 'paused';
  } catch {
    /* Storage is optional. */
  }
  let selected = 0;
  let onScreen = true;
  let canAnimate = typeof Element.prototype.animate === 'function';
  let animations: Animation[] = [];
  let points: { x: number; y: number }[] = [];
  let lastBuildKey = '';
  let frame = 0;
  let resizeObs: ResizeObserver | null = null;
  let interObs: IntersectionObserver | null = null;

  const put = (selector: string, value: string) => {
    root.querySelector(selector)!.textContent = value;
  };
  const pad = (i: number) => String(i + 1).padStart(2, '0');
  const path = (nodes: typeof points) =>
    nodes
      .map((p, i) => {
        if (!i) return `M ${p.x} ${p.y}`;
        const previous = nodes[i - 1];
        return wide.matches
          ? `C ${(previous.x + p.x) / 2} ${previous.y}, ${(previous.x + p.x) / 2} ${p.y}, ${p.x} ${p.y}`
          : `C ${previous.x} ${(previous.y + p.y) / 2}, ${p.x} ${(previous.y + p.y) / 2}, ${p.x} ${p.y}`;
      })
      .join(' ');

  const sync = () => {
    const blocked = still.matches || forced.matches || !canAnimate;
    const running = !blocked && !paused && onScreen && !document.hidden;
    animations.forEach((animation) => (running ? animation.play() : animation.pause()));
    root.dataset.motion = running ? 'playing' : 'paused';
    toggle.disabled = blocked;
    label.textContent = still.matches
      ? 'Reduced motion'
      : blocked
        ? 'Static preview'
        : paused
          ? 'Resume animation'
          : 'Pause animation';
    root.querySelector('.bp-toggle-symbol')!.textContent = paused ? '▷' : 'Ⅱ';
    const stopBackground = paused || blocked;
    if (hero) hero.dataset.motionPaused = String(stopBackground);
    document.dispatchEvent(new CustomEvent('hero-motion-change'));
    put('[data-bp-hint]', still.matches ? 'Reduced motion is on · previews still work' : 'Choose a station to preview a lab');
  };

  const highlight = () => {
    lit.setAttribute('d', selected > 0 ? path(points.slice(0, selected + 1)) : '');
    if (points[selected]) {
      track.style.setProperty('--glow-x', `${points[selected].x}px`);
      track.style.setProperty('--glow-y', `${points[selected].y}px`);
    }
  };

  const select = (index: number, announce = false) => {
    selected = index;
    const data = items[index].dataset;
    items.forEach((item, i) => {
      item.dataset.selected = String(i === index);
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
    root.dataset.selectedLab = String(index);
    root.querySelectorAll<HTMLElement>('[data-bp-stage]').forEach((stage) => {
      stage.dataset.active = String(stage.dataset.bpStage === data.bpGroup);
    });
    put('[data-bp-index]', pad(index));
    put('[data-bp-kicker]', `Previewing lab ${index + 1} · ${data.bpGroup}${data.bpMinutes ? ` · ${data.bpMinutes} min` : ''}`);
    put('[data-bp-preview-title]', data.bpTitle!);
    put('[data-bp-description]', data.bpSummary!);
    const open = root.querySelector<HTMLAnchorElement>('[data-bp-open]')!;
    open.href = data.bpUrl!;
    open.replaceChildren(document.createTextNode(`Open lab ${index + 1} `));
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    open.append(arrow);
    if (announce) put('[data-bp-announcement]', `Lab ${index + 1}: ${data.bpTitle}. ${data.bpSummary}`);
    highlight();
  };

  // Attach useful controls before optional animation work, so a missing API
  // cannot leave the curriculum controls disabled.
  buttons.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => select(i, true), { signal });
    items[i].addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType === 'mouse' && !root.querySelector(':focus-visible')) select(i);
      },
      { signal },
    );
    items[i].addEventListener('focusin', () => select(i), { signal });
  });

  toggle.addEventListener(
    'click',
    () => {
      paused = !paused;
      try {
        sessionStorage.setItem(storageKey, paused ? 'paused' : 'playing');
      } catch {
        /* Storage is optional. */
      }
      sync();
    },
    { signal },
  );

  const clear = () => {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    motion.replaceChildren();
  };

  const build = () => {
    if (signal.aborted) return;
    const bounds = track.getBoundingClientRect();
    const key = `${Math.round(bounds.width)}x${Math.round(bounds.height)}:${wide.matches}:${still.matches}:${forced.matches}`;
    if (key === lastBuildKey) return;
    lastBuildKey = key;

    clear();
    points = buttons.map((button) => {
      const node = button.getBoundingClientRect();
      return { x: node.left + node.width / 2 - bounds.left, y: node.top + node.height / 2 - bounds.top };
    });
    const height = wide.matches ? 120 : bounds.height;
    svg.setAttribute('viewBox', `0 0 ${bounds.width} ${height}`);
    line.setAttribute('d', path(points));
    track.dataset.geometry = 'ready';
    highlight();

    if (points.length > 1 && canAnimate && !still.matches && !forced.matches) {
      try {
        const length = line.getTotalLength();
        const duration = (points.length - 1) * 1600;
        // 49 samples keep smooth motion along the Bezier curve at ~2.5x lower startup cost.
        const STEPS = 48;
        const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
          const t = i / STEPS;
          const p = line.getPointAtLength(length * t);
          return { offset: t, transform: `translate(${p.x}px,${p.y}px)`, opacity: Math.min(1, t / 0.035, (1 - t) / 0.035) };
        });
        [8, 6, 4, 3].forEach((size, i) => {
          const dot = document.createElement('span');
          dot.className = 'bp-dot';
          dot.style.width = dot.style.height = `${size}px`;
          dot.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
          motion.append(dot);
          animations.push(
            dot.animate(
              frames.map((fr) => ({ ...fr, opacity: fr.opacity * (1 - i * 0.23) })),
              { duration, iterations: Infinity, delay: -1100 + i * 65, easing: 'linear' },
            ),
          );
        });
        let distance = 0;
        buttons.forEach((button, i) => {
          if (i) {
            const segment = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            segment.setAttribute('d', path(points.slice(i - 1, i + 1)));
            distance += segment.getTotalLength();
          }
          animations.push(
            button.querySelector('.bp-pulse')!.animate(
              [
                { offset: 0, transform: 'scale(.9)', opacity: 0.7 },
                { offset: 0.12, transform: 'scale(1.7)', opacity: 0 },
                { offset: 1, transform: 'scale(1.7)', opacity: 0 },
              ],
              { duration, iterations: Infinity, delay: (distance / length) * duration - 1100, easing: 'ease-out' },
            ),
          );
        });
      } catch {
        canAnimate = false;
        clear();
      }
    }
    sync();
  };

  const resize = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(build);
  };

  const startMotion = () => {
    if (signal.aborted) return;
    if (typeof ResizeObserver === 'function') {
      resizeObs = new ResizeObserver(resize);
      resizeObs.observe(track);
    } else {
      window.addEventListener('resize', resize, { signal });
    }
    wide.addEventListener('change', resize, { signal });
    still.addEventListener('change', resize, { signal });
    forced.addEventListener('change', resize, { signal });
    if (typeof IntersectionObserver === 'function') {
      interObs = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      });
      interObs.observe(track);
    }
    const rect = track.getBoundingClientRect();
    onScreen = rect.bottom > 0 && rect.top < innerHeight;
    resize();
  };

  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener(
    'pagehide',
    () => {
      onScreen = false;
      sync();
    },
    { signal },
  );
  window.addEventListener(
    'pageshow',
    () => {
      const rect = track.getBoundingClientRect();
      onScreen = rect.bottom > 0 && rect.top < innerHeight;
      sync();
    },
    { signal },
  );

  root.dataset.ready = 'true';
  if ((document as Document & { prerendering?: boolean }).prerendering) {
    document.addEventListener('prerenderingchange', startMotion, { once: true, signal });
  } else {
    startMotion();
  }

  return () => {
    cancelAnimationFrame(frame);
    resizeObs?.disconnect();
    interObs?.disconnect();
    clear();
    abort.abort();
    delete root.dataset.ready;
  };
}
