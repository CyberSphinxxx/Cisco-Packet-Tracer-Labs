import { registerRouteController, type ControllerContext } from '../../lib/navigation/lifecycle';
import { abandonAttempt, createAttempt } from '../../lib/practice/attempt';
import { getPracticeStore, loadPrefs, savePrefs } from '../../lib/practice/storage';
import type { AttemptMode, BookmarkRecord, ManualLabCompletion, PublicSetPayload } from '../../lib/practice/types';
import { initOfflineBox } from './offline';
import { appUrl, formatShortDate, newAttemptId, newSeed } from './ui-shared';

async function initSetDetail(ctx: ControllerContext) {
  const root = document.querySelector<HTMLElement>('[data-set-detail]');
  if (!root) return;
  const { signal, isCurrent } = ctx;

  const slug = root.dataset.setSlug!;
  const setId = root.dataset.setId!;
  const setTitle = root.dataset.setTitle!;
  const setVersion = Number(root.dataset.setVersion ?? '1');
  const dataUrl = root.dataset.dataUrl!;
  const blueprint = (root.dataset.blueprint || null) as PublicSetPayload['blueprint'];

  const startBtn = root.querySelector<HTMLButtonElement>('[data-launch-start]')!;
  const resumeBox = root.querySelector<HTMLElement>('[data-detail-resume]')!;
  const resumeLink = root.querySelector<HTMLAnchorElement>('[data-detail-resume-link]')!;
  const resumeMeta = root.querySelector<HTMLElement>('[data-detail-resume-meta]')!;
  const restartBtn = root.querySelector<HTMLButtonElement>('[data-detail-restart]')!;
  const errorBox = root.querySelector<HTMLElement>('[data-detail-error]')!;
  const bmBtn = root.querySelector<HTMLButtonElement>('[data-detail-bookmark]')!;

  const shuffleQEl = root.querySelector<HTMLInputElement>('[data-opt-shuffle-q]')!;
  const shuffleOEl = root.querySelector<HTMLInputElement>('[data-opt-shuffle-o]')!;
  const strictEl = root.querySelector<HTMLInputElement>('[data-opt-strict]')!;
  const accEl = root.querySelector<HTMLSelectElement>('[data-opt-accom]')!;
  const modeRadios = [...root.querySelectorAll<HTMLInputElement>('input[name="launch-mode"]')];

  const prefs = loadPrefs();
  for (const r of modeRadios) {
    if (r.value === prefs.preferredMode) r.checked = true;
  }
  accEl.value = String(prefs.accommodatedMultiplier);

  const manualChecks = [...root.querySelectorAll<HTMLInputElement>('[data-manual-lab-step]')];
  const manualKey = `manual:${setId}`;
  const setBmKey = `set:${setId}`;
  const store = await getPracticeStore();
  if (!isCurrent()) return;
  const [attempts, initialBookmark, existingManual] = await Promise.all([
    store.listAttemptsBySet(setId),
    store.hasBookmark(setBmKey),
    manualChecks.length > 0 ? store.getManualLab(manualKey) : Promise.resolve(null),
  ]);
  if (!isCurrent()) return;
  const activeAttempt = attempts.find((a) => a.status === 'active');

  if (activeAttempt) {
    resumeBox.hidden = false;
    resumeLink.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(activeAttempt.id)}`);
    resumeMeta.textContent = `Question ${activeAttempt.cursor + 1} of ${activeAttempt.questionOrder.length} · Last saved ${formatShortDate(activeAttempt.lastSavedAt)}`;
  }

  // Bookmark set button
  let isBookmarked = initialBookmark;
  const syncBmButton = () => {
    bmBtn.textContent = isBookmarked ? 'Bookmarked' : 'Bookmark set';
    bmBtn.setAttribute('aria-pressed', String(isBookmarked));
  };
  syncBmButton();
  bmBtn.addEventListener(
    'click',
    async () => {
      if (isBookmarked) {
        await store.deleteBookmark(setBmKey);
        isBookmarked = false;
      } else {
        const bm: BookmarkRecord = {
          key: setBmKey,
          kind: 'set',
          setId,
          setSlug: slug,
          setVersion,
          title: setTitle,
          blueprint,
          createdAt: Date.now(),
        };
        await store.saveBookmark(bm);
        isBookmarked = true;
      }
      if (isCurrent()) syncBmButton();
    },
    { signal },
  );

  initOfflineBox(root, { slug, title: setTitle, dataUrl });

  // Manual Packet Tracer lab checklist persistence (strictly separate from scored items)
  if (manualChecks.length > 0) {
    const checkedSet = new Set(existingManual?.checkedSteps ?? []);
    for (const cb of manualChecks) {
      cb.checked = checkedSet.has(cb.value);
      cb.addEventListener(
        'change',
        async () => {
          if (cb.checked) checkedSet.add(cb.value);
          else checkedSet.delete(cb.value);
          const rec: ManualLabCompletion = {
            key: manualKey,
            setId,
            labId: cb.dataset.labId ?? '',
            completedAt: Date.now(),
            checkedSteps: [...checkedSet],
          };
          await store.saveManualLab(rec);
        },
        { signal },
      );
    }
  }

  const launchNew = async (abandonExisting: boolean) => {
    errorBox.hidden = true;
    startBtn.disabled = true;
    restartBtn.disabled = true;
    startBtn.textContent = 'Preparing…';
    try {
      const resp = await fetch(dataUrl, { credentials: 'same-origin' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading set payload.`);
      const payload = (await resp.json()) as PublicSetPayload;

      if (abandonExisting && activeAttempt) {
        await store.saveAttempt(abandonAttempt(activeAttempt, Date.now()), true);
      }

      const chosenMode = (modeRadios.find((r) => r.checked)?.value ?? 'study') as AttemptMode;
      const multRaw = Number(accEl.value);
      const accommodatedMultiplier: 1 | 1.5 | 2 = multRaw === 1.5 ? 1.5 : multRaw === 2 ? 2 : 1;

      if (chosenMode === 'study' || chosenMode === 'timed' || chosenMode === 'untimed') {
        savePrefs({ ...loadPrefs(), preferredMode: chosenMode, accommodatedMultiplier });
      }

      const attempt = createAttempt(
        payload,
        payload.contentHash,
        {
          id: newAttemptId(),
          mode: chosenMode,
          seed: newSeed(),
          shuffleQuestions: shuffleQEl.checked,
          shuffleOptions: shuffleOEl.checked,
          strictForwardOnly: strictEl.checked,
          accommodatedMultiplier,
        },
        Date.now(),
      );

      await store.saveSnapshot({
        snapshotKey: attempt.snapshotKey,
        setId: payload.id,
        setVersion: payload.setVersion,
        contentHash: payload.contentHash,
        savedAt: Date.now(),
        set: payload,
      });

      const saved = await store.saveAttempt(attempt, true);
      if (!saved.ok && !saved.conflict) {
        throw new Error(saved.error);
      }
      location.href = appUrl(`/practice/session/?attempt=${encodeURIComponent(attempt.id)}`);
    } catch (err) {
      errorBox.textContent = `Could not start session: ${(err as Error).message}`;
      errorBox.hidden = false;
      startBtn.disabled = false;
      restartBtn.disabled = false;
      startBtn.textContent = 'Start new session';
    }
  };

  startBtn.addEventListener('click', () => void launchNew(false), { signal });
  restartBtn.addEventListener('click', () => void launchNew(true), { signal });
}

if (typeof document !== 'undefined') {
  registerRouteController('practice-set-detail', (ctx) => {
    void initSetDetail(ctx);
  });
}
