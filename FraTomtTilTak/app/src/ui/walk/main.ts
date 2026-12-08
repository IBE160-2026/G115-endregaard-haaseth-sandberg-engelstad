// Entry point of the walk-around prototype (story 4.12): checks for WebGL first, so a machine without it
// gets a plain message instead of an error, then loads the site (run.ts) with three.js.
import './walk.css';
import { WALK } from '../../content/walk';

function hasWebgl(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

const root = document.getElementById('walk');
if (hasWebgl()) void import('./run');
else if (root) root.innerHTML = `<p class="walk-loading" role="status">${WALK.failed}</p>`;
