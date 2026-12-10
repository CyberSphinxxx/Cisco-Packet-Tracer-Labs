import { networkDevices, networkScenarios, packetKeyframes, routePoints, scenarioScene, scenarioCategory, scenarioCheck, categoryColors, devicePosition, deviceConfiguration, packetProfile, type DeviceId } from '../lib/network-explorer';

export function initNetworkExplorer() {
  const root = document.querySelector<HTMLElement>('[data-network-explorer]');
  if (!root || root.dataset.ready === 'true') return;
  mountNetworkExplorer(root);
  root.dataset.ready = 'true';
}

function mountNetworkExplorer(root: HTMLElement) {
  const get = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = <T extends Element = HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
  const playButton = get<HTMLButtonElement>('[data-play]');
  const previous = get<HTMLButtonElement>('[data-previous]');
  const next = get<HTMLButtonElement>('[data-next]');
  const speedSelect = get<HTMLSelectElement>('[data-speed]');
  const stepList = get<HTMLOListElement>('[data-step-list]');
  const routeGroup = get<SVGGElement>('[data-active-routes]');
  const packetGroup = get<SVGGElement>('[data-packets]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let canAnimate = typeof Element.prototype.animate === 'function';
  const svgNS = 'http://www.w3.org/2000/svg';
  let scenario = networkScenarios[0];
  let scene = scenarioScene(scenario);
  let selectedDevice: DeviceId = 'client';
  let category = 'all';
  let answered = false;
  let index = 0;
  let playing = false;
  let completed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline = 0;
  let remaining = 0;
  let animations: Animation[] = [];

  const write = (selector: string, value: string) => { get(selector).textContent = value; };
  const clearTimer = () => { clearTimeout(timer); timer = undefined; };
  function clearMotion() {
    clearTimer();
    animations.forEach((animation) => animation.cancel());
    animations = [];
    packetGroup.replaceChildren();
    remaining = 0;
  }

  function updateControls() {
    previous.disabled = index === 0;
    next.disabled = index === scenario.steps.length - 1;
    playButton.disabled = reducedMotion.matches;
    speedSelect.disabled = reducedMotion.matches;
    write('[data-play-label]', reducedMotion.matches ? 'Use step controls' : playing ? 'Pause' : completed ? 'Replay conversation' : 'Play conversation');
    playButton.setAttribute('aria-label', reducedMotion.matches ? 'Use step controls' : playing ? 'Pause conversation' : completed ? 'Replay conversation' : 'Play conversation');
    playButton.querySelector('path')?.setAttribute('d', playing ? 'M5 3h4v14H5ZM12 3h4v14h-4Z' : 'm6 3 11 7-11 7Z');
    write('[data-playback-state]', reducedMotion.matches ? 'Manual stepping' : completed ? 'Complete' : playing ? `Playing · ${index + 1}/${scenario.steps.length}` : remaining > 0 ? 'Paused' : 'Ready to play');
    get('[data-motion-note]').toggleAttribute('hidden', !reducedMotion.matches && canAnimate);
    write('[data-motion-note]', reducedMotion.matches
      ? 'Reduced motion is on. Routes stay highlighted; use Next step or the sequence below to move through the conversation.'
      : 'Packet animation is unavailable in this browser. Play still advances the highlighted routes and explanations; step controls also work.');
    root!.dataset.playing = String(playing);
    root!.dataset.currentStep = String(index);
    root!.dataset.currentScenario = scenario.id;
    get('[data-progress]').setAttribute('aria-valuemax', String(scenario.steps.length));
    get('[data-progress]').setAttribute('aria-valuenow', String(index + 1));
    get('[data-progress]').setAttribute('aria-valuetext', `Step ${index + 1} of ${scenario.steps.length}`);
    get('[data-progress-fill]').style.transform = `scaleX(${(index + 1) / scenario.steps.length})`;
    get('[data-completion]').hidden = !completed;
    if (completed) write('[data-completion]', scenario.result);
  }

  function renderStep() {
    const step = scenario.steps[index];
    write('[data-step-counter]', `STEP ${index + 1} OF ${scenario.steps.length}`);
    write('[data-step-title]', step.title);
    write('[data-step-protocol]', step.protocol);
    write('[data-step-description]', step.description);
    write('[data-step-packet]', step.packet);
    routeGroup.replaceChildren(...step.routes.map((route) => {
      const line = document.createElementNS(svgNS, 'polyline');
      line.setAttribute('points', routePoints(route, scene).map((point) => `${point.x},${point.y}`).join(' '));
      line.setAttribute('class', `nx-route${step.blocked ? ' is-blocked' : ''}`);
      return line;
    }));
    get('[data-drop-marker]').hidden = !step.blocked;
    if (step.blocked) {
      const route = step.routes[0];
      const endpoint = route[route.length - 1];
      const [x, y] = devicePosition(endpoint, scene);
      get('[data-drop-marker]').style.left = `${x + 4}%`;
      get('[data-drop-marker]').style.top = `${y + 9}%`;
    }
    all<HTMLButtonElement>('[data-device]').forEach((button) => {
      const id = button.dataset.device as DeviceId;
      const active = step.routes.some((route) => route.includes(id));
      button.dataset.active = String(active);
      const sending = step.routes.some((route) => route[0] === id);
      const receiving = step.routes.some((route) => route[route.length - 1] === id);
      const activity = get(`[data-node-activity="${id}"]`);
      activity.hidden = !sending && !receiving;
      activity.textContent = sending ? 'Source' : step.blocked && receiving ? 'Blocked' : 'Target';
      const device = networkDevices.find((d) => d.id === id)!;
      button.setAttribute('aria-label', `${activity.hidden ? '' : `${activity.textContent} `}${device.diagramLabel ?? device.name} ${device.label}: inspect component`);
      const config = deviceConfiguration(device, scene, scenario);
      write(`[data-device-address="${id}"]`, id === 'client' && step.clientAddress ? step.clientAddress : config.address);
      write(`[data-device-detail="${id}"]`, config.detail);
    });
    all<HTMLButtonElement>('[data-step]').forEach((button) => {
      if (Number(button.dataset.step) === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    // A DHCP client is unconfigured until the ACK; it must not appear to own a lease earlier.
    if (scenario.id === 'dhcp' && index < 3) write('[data-device-address="client"]', 'No lease yet · 0.0.0.0');
    const profile = packetProfile(step);
    const deviceName = (id: DeviceId) => networkDevices.find((d) => d.id === id)!.name;
    write('[data-packet-from]', [...new Set(step.routes.map((route) => deviceName(route[0])))].join(', '));
    write('[data-packet-to]', [...new Set(step.routes.map((route) => deviceName(route[route.length - 1])))].join(', '));
    write('[data-profile-layer]', profile.layer);
    write('[data-profile-delivery]', profile.delivery);
    write('[data-profile-transport]', profile.transport);
    write('[data-profile-network]', profile.network);
    write('[data-layer-application]', step.protocol);
    write('[data-profile-link]', step.routes.some((route) => route.includes('ap')) ? '802.11 on the radio hop · Ethernet on the wired side' : 'Ethernet · headers change at routed hops');
    write('[data-trail-count]', `${index + 1} ${index === 0 ? 'event' : 'events'}`);
    get('[data-event-list]').replaceChildren(...scenario.steps.slice(0, index + 1).map((item, i) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.eventStep = String(i);
      if (i === index) button.setAttribute('aria-current', 'step');
      const number = document.createElement('span');
      number.textContent = String(i + 1).padStart(2, '0');
      const label = document.createElement('strong');
      label.textContent = item.protocol;
      const status = document.createElement('span');
      status.textContent = i === index ? 'Current' : 'Earlier';
      button.append(number, label, status);
      li.append(button);
      return li;
    }));
    updateControls();
  }

  function inspectDevice(id: DeviceId) {
    selectedDevice = id;
    all('[data-device-panel]').forEach((panel) => { panel.hidden = panel.dataset.devicePanel !== id; });
    all<HTMLButtonElement>('[data-device]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.device === id)));
  }

  function renderScene() {
    scene = scenarioScene(scenario);
    write('[data-scene-title]', scene.title);
    const left = scenario.zoneLabels?.left ?? scene.left;
    const right = scenario.zoneLabels?.right ?? scene.right;
    write('[data-left-zone]', left[0]); write('[data-left-subnet]', left[1]);
    write('[data-right-zone]', right[0]); write('[data-right-subnet]', right[1]);
    write('[data-scene-hint]', `${scene.nodes.length} components in this scene. Select one to inspect.`);
    all<HTMLButtonElement>('[data-device]').forEach((button) => {
      const id = button.dataset.device as DeviceId;
      button.hidden = !scene.nodes.includes(id);
      const [x, y] = devicePosition(id, scene);
      button.style.setProperty('--node-x', `${x}%`);
      button.style.setProperty('--node-y', `${y}%`);
    });
    get('[data-base-links]').replaceChildren(...scene.links.map((link) => {
      const line = document.createElementNS(svgNS, 'polyline');
      line.setAttribute('points', routePoints(link, scene).map((p) => `${p.x},${p.y}`).join(' '));
      line.setAttribute('class', `nx-link${link.includes('ap') && link.includes('laptop') ? ' nx-wireless-link' : ''}`);
      return line;
    }));
    inspectDevice(scene.nodes.includes(selectedDevice) ? selectedDevice : scene.nodes[0]);
  }

  function resetQuestion() {
    answered = false;
    const feedback = get('[data-check-feedback]');
    feedback.hidden = true;
    delete feedback.dataset.result;
    get('[data-check-reset]').hidden = true;
    all<HTMLButtonElement>('[data-answer]').forEach((button) => { button.setAttribute('aria-pressed', 'false'); button.removeAttribute('aria-disabled'); delete button.dataset.result; });
  }

  function renderQuestion() {
    const check = scenarioCheck(scenario);
    write('[data-check-topic]', scenarioCategory(scenario));
    write('[data-check-question]', check.question);
    get('[data-check-choices]').replaceChildren(...check.choices.map((choice, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.answer = String(i); button.setAttribute('aria-pressed', 'false');
      const letter = document.createElement('span'); letter.setAttribute('aria-hidden', 'true'); letter.textContent = String.fromCharCode(65 + i);
      button.append(letter, document.createTextNode(choice));
      return button;
    }));
    resetQuestion();
  }

  function pause() {
    if (!playing) return;
    remaining = Math.max(1, deadline - performance.now());
    clearTimer();
    animations.forEach((animation) => animation.pause());
    playing = false;
    updateControls();
  }

  function goTo(step: number) {
    clearMotion();
    playing = false;
    index = Math.max(0, Math.min(scenario.steps.length - 1, step));
    completed = index === scenario.steps.length - 1;
    renderStep();
  }

  function schedule() {
    deadline = performance.now() + remaining;
    timer = setTimeout(() => {
      clearMotion();
      if (index < scenario.steps.length - 1) {
        index += 1;
        renderStep();
        startStep();
      } else {
        playing = false;
        completed = true;
        updateControls();
      }
    }, remaining);
  }

  function startStep() {
    const speed = Number(speedSelect.value);
    remaining = 4200 / speed;
    const routes = scenario.steps[index].routes;
    const lengths = routes.map((route) => routePoints(route, scene).reduce((total, p, i, points) => i === 0 ? total : total + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y), 0));
    const maxLength = Math.max(...lengths);
    animations = [];
    if (canAnimate) for (const [i, route] of routes.entries()) {
      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('r', '6');
      dot.setAttribute('class', 'nx-packet-dot');
      const first = routePoints(route, scene)[0];
      dot.style.transform = `translate(${first.x}px, ${first.y}px)`;
      packetGroup.append(dot);
      try {
        animations.push(dot.animate(packetKeyframes(route, scene), { duration: (3200 / speed) * (lengths[i] / maxLength), delay: 200 / speed, fill: 'both', easing: 'linear' }));
      } catch {
        canAnimate = false;
        animations.forEach((animation) => animation.cancel());
        animations = [];
        packetGroup.replaceChildren();
        break;
      }
    }
    schedule();
    updateControls();
  }

  function play() {
    if (reducedMotion.matches) return;
    if (completed) goTo(0);
    playing = true;
    if (remaining > 0) {
      animations.forEach((animation) => animation.play());
      schedule();
      updateControls();
    } else startStep();
  }

  function chooseScenario(id: string, updateUrl = true) {
    const selected = networkScenarios.find((item) => item.id === id);
    if (!selected) return;
    scenario = selected;
    root!.dataset.category = scenarioCategory(scenario);
    root!.style.setProperty('--conversation-accent', categoryColors[scenarioCategory(scenario)]);
    write('[data-current-title]', scenario.title); write('[data-current-summary]', scenario.summary);
    write('[data-current-category]', scenarioCategory(scenario)); write('[data-current-level]', scenario.difficulty ?? 'Start here');
    write('[data-share]', 'Copy lesson link');
    if (updateUrl) { const address = new URL(location.href); address.searchParams.set('scenario', id); history.replaceState(null, '', address); }
    all<HTMLButtonElement>('[data-scenario]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.scenario === id)));
    write('[data-scenario-title]', scenario.title);
    write('[data-assumptions]', scenario.assumptions);
    get('[data-command-note]').hidden = !scenario.command;
    write('[data-command]', scenario.command ?? '');
    const source = get<HTMLAnchorElement>('[data-source-reference]'); source.hidden = !scenario.source;
    if (scenario.source) { source.href = scenario.source.href; source.textContent = scenario.source.label; }
    const scenarioButton = all<HTMLButtonElement>('[data-scenario]').find((button) => button.dataset.scenario === id)!;
    get<HTMLAnchorElement>('[data-practice]').href = scenarioButton.dataset.labUrl!;
    stepList.replaceChildren(...scenario.steps.map((step, i) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.step = String(i);
      const number = document.createElement('span');
      number.className = 'nx-step-number';
      number.setAttribute('aria-hidden', 'true');
      number.textContent = String(i + 1);
      const title = document.createElement('span');
      title.textContent = step.title;
      button.append(number, title);
      li.append(button);
      return li;
    }));
    renderScene();
    renderQuestion();
    goTo(0);
  }

  function filterLessons() {
    const query = get<HTMLInputElement>('[data-lesson-search]').value.trim().toLowerCase();
    let count = 0;
    all<HTMLButtonElement>('[data-scenario]').forEach((button) => {
      const lesson = networkScenarios.find((item) => item.id === button.dataset.scenario)!;
      const matches = (category === 'all' || scenarioCategory(lesson) === category) && `${lesson.label} ${lesson.summary} ${lesson.concept ?? ''} ${scenarioCategory(lesson)}`.toLowerCase().includes(query);
      button.hidden = !matches; if (matches) count += 1;
    });
    write('[data-library-status]', `${count} of ${networkScenarios.length} conversations`);
    get('[data-library-empty]').hidden = count !== 0;
    all<HTMLButtonElement>('[data-category]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.category === category)));
  }

  all<HTMLButtonElement>('button[disabled]').forEach((button) => { button.disabled = false; });
  speedSelect.disabled = false;
  all<HTMLButtonElement>('[data-scenario]').forEach((button) => button.addEventListener('click', () => {
    chooseScenario(button.dataset.scenario!);
    if (matchMedia('(max-width: 58rem)').matches) { get<HTMLDetailsElement>('[data-library]').open = false; get('[data-current-title]').focus(); }
  }));
  all<HTMLButtonElement>('[data-device]').forEach((button) => button.addEventListener('click', () => {
    inspectDevice(button.dataset.device as DeviceId);
    // The selected control retains focus; the panel is the next named region to inspect.
  }));
  stepList.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-step]');
    if (button) goTo(Number(button.dataset.step));
  });
  get('[data-event-list]').addEventListener('click', (event) => { const button = (event.target as Element).closest<HTMLButtonElement>('[data-event-step]'); if (button) goTo(Number(button.dataset.eventStep)); });
  get('[data-lesson-search]').addEventListener('input', filterLessons);
  all<HTMLButtonElement>('[data-category]').forEach((button) => button.addEventListener('click', () => { category = button.dataset.category!; filterLessons(); }));
  get('[data-clear-filter]').addEventListener('click', () => { category = 'all'; get<HTMLInputElement>('[data-lesson-search]').value = ''; filterLessons(); get('[data-lesson-search]').focus(); });
  get('[data-check-choices]').addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-answer]');
    if (!button || answered) return;
    answered = true;
    const check = scenarioCheck(scenario);
    const correct = Number(button.dataset.answer) === check.answer;
    all<HTMLButtonElement>('[data-answer]').forEach((answer) => {
      answer.setAttribute('aria-pressed', String(answer === button));
      answer.setAttribute('aria-disabled', 'true');
      if (Number(answer.dataset.answer) === check.answer) answer.dataset.result = 'correct';
      else if (answer === button) answer.dataset.result = 'incorrect';
    });
    const feedback = get('[data-check-feedback]');
    feedback.dataset.result = correct ? 'correct' : 'incorrect';
    write('[data-check-feedback]', `${correct ? 'Correct.' : 'Not quite.'} ${check.explanation}`);
    feedback.hidden = false;
    get('[data-check-reset]').hidden = false;
  });
  get('[data-check-reset]').addEventListener('click', () => { resetQuestion(); get('[data-answer]').focus(); });
  get('[data-share]').addEventListener('click', async () => {
    const address = new URL(location.href); address.searchParams.set('scenario', scenario.id); history.replaceState(null, '', address);
    try { await navigator.clipboard.writeText(address.href); write('[data-share]', 'Lesson link copied'); }
    catch { write('[data-share]', 'Copy the link from your address bar'); }
  });
  get('.nx-workspace').addEventListener('keydown', (event) => {
    if ((event.target as Element).closest('button, input, select, a, summary')) return;
    if (event.key === ' ' || event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      if (event.key === ' ') playing ? pause() : play();
      else goTo(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  playButton.addEventListener('click', () => playing ? pause() : play());
  previous.addEventListener('click', () => goTo(index - 1));
  next.addEventListener('click', () => goTo(index + 1));
  get('[data-restart]').addEventListener('click', () => { goTo(0); if (!reducedMotion.matches) play(); });
  speedSelect.addEventListener('change', () => {
    const wasPlaying = playing;
    goTo(index);
    if (wasPlaying) play();
  });
  if (typeof reducedMotion.addEventListener === 'function') reducedMotion.addEventListener('change', () => goTo(index));
  else if ('onchange' in reducedMotion) reducedMotion.onchange = () => goTo(index);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  // No background playback; returning to the diagram leaves the user in control.
  if (typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause(); }, { threshold: 0 });
    observer.observe(get('.nx-workspace'));
  }
  get<HTMLDetailsElement>('[data-library]').open = !matchMedia('(max-width: 58rem)').matches;
  const requested = new URLSearchParams(location.search).get('scenario');
  chooseScenario(networkScenarios.some((item) => item.id === requested) ? requested! : networkScenarios[0].id, Boolean(requested));
  window.addEventListener('popstate', () => { const id = new URLSearchParams(location.search).get('scenario'); chooseScenario(networkScenarios.some((item) => item.id === id) ? id! : networkScenarios[0].id, false); });
}
