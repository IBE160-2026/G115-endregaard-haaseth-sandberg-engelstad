// Entry point for Fra tomt til tak: real dependencies in, mountApp does the rest (AD-17).
// The v0.5 game was removed in story 1.6 and is kept as the git tag `v0.5`.
// Story 2.11: the two fonts are served from the app (@fontsource, SIL Open Font License), never from Google.
// Latin covers æ, ø and å. The landing page keeps its own font link.
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './styles.css';
import { createAdviser } from './ai/ask';
import { PREPARED } from './ai/prepared';
import { mountApp, type AppDeps } from './ui/app';

const realDeps: AppDeps = {
  now: () => Date.now(),
  seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
  // three and the textures load only when the frame's 3D card asks for them (story 2.4).
  // Story 4.6: the stage 2 playback clock.
  clock: {
    every(ms, fn) {
      const id = setInterval(fn, ms);
      return () => clearInterval(id);
    },
  },
  // Story 4.11 part B: the event card opens 1.5 s after the call-out.
  delay(ms, fn) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
  view3d: host => import('./ui/scene/view3d').then(m => m.createView3d(host)),
  // Story 3.9: one adviser session per playthrough. It talks only to /api/adviser on this site and holds no
  // key; with no key the status route says not live and every answer is prepared.
  adviser: () =>
    createAdviser({ fetch: globalThis.fetch.bind(globalThis), prepared: PREPARED, playthroughId: playthroughId() }),
};

/**
 * A random id for the server's per-playthrough limit: 32 hex characters. getRandomValues, unlike randomUUID, also
 * works on plain http (a dev server opened from another machine on the network).
 */
function playthroughId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
}

mountApp(document.querySelector<HTMLDivElement>('#app')!, realDeps);
