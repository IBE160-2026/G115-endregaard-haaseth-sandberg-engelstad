// Screenshots of the running app, for checking a design change by eye (npm run shot).
// Starts its own Vite dev server, opens each path in Chromium at desktop and mobile size, and writes
// PNGs to .shots/ (git-ignored).
//   npm run shot                         -> /, /spill/ and /?ramme&seed=1
//   npm run shot -- "/?ramme&seed=7"     -> just that path
//   npm run shot -- --start "/?ramme"    -> clicks Start first, to see the game screen
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const clickStart = args.includes('--start');
const paths = args.filter(a => a !== '--start');
if (paths.length === 0) paths.push('/', '/spill/', '/?ramme&seed=1');

const sizes = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

const server = await createServer({ server: { port: 5180, strictPort: false }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
const browser = await chromium.launch();
mkdirSync('.shots', { recursive: true });

try {
  for (const path of paths) {
    for (const [name, viewport] of Object.entries(sizes)) {
      const page = await browser.newPage({ viewport });
      page.on('pageerror', e => console.error(`  pageerror on ${path}: ${e.message}`));
      await page.goto(base + path, { waitUntil: 'networkidle' });
      // On a phone the game shows its desktop notice and no Start button; that is what gets captured then.
      const start = page.locator('[data-action="start"]');
      if (clickStart && (await start.isVisible())) await start.click();
      // Let entrance animations and the lazy 3D settle.
      await page.waitForTimeout(2500);
      const slug = (path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root') + (clickStart ? '-started' : '');
      const file = `.shots/${slug}-${name}.png`;
      await page.screenshot({ path: file, fullPage: true });
      console.log(file);
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
