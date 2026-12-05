// Entry point for Fra tomt til tak: real dependencies in, mountApp does the rest (AD-17).
// The v0.5 game was removed in story 1.6 and is kept as the git tag `v0.5`.
import './styles.css';
import { mountApp, type AppDeps } from './ui/app';

const realDeps: AppDeps = {
  now: () => Date.now(),
  seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
  // three and the textures load only when the frame's 3D card asks for them (story 2.4).
  view3d: host => import('./ui/scene/view3d').then(m => m.createView3d(host)),
};

mountApp(document.querySelector<HTMLDivElement>('#app')!, realDeps);
