---
title: 'Story 2.11: Restyle the app to the "Filmisk" direction'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '635e38f667b64e004361ea40c9eb11cca6e46b2d'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/planlegging/ux-designs/ux-fra-tomt-til-tak-2026-10-31/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `DESIGN.md` is now the "Filmisk" direction (dark frame, cream cards, gold, Instrument Serif + Inter, pill buttons), but `styles.css` still has the light Fluent values, so the game does not look like the landing page.

**Approach:** Set every `:root` token to its `DESIGN.md` value, make the frame regions (top bar, step rail, page, 3D card, start screen background) dark by re-mapping the ink and accent tokens locally, restyle the components named in `DESIGN.md`, self-host the two fonts, and back it with a value test and a contrast test. Story 2.11 in `epics.md`.

## Boundaries & Constraints

**Always:** colours only through tokens; light `gold` only on the frame, `accent` on cream; every status keeps its text label; focus ring visible on both surfaces; `prefers-reduced-motion` respected as today.

**Decision (Oskar, 2026-12-07):** the step title stays inside the cream form card (option B, mockup `stegtittel-forslag.html`), set in `--type-title` (Instrument Serif italic) in `accent-strong`. No layout change; the tests that find it in the form card stay as they are.

**Never:** no change to behaviour, texts, keyboard order, click flows or the landing page (`landing.ts`, `landing3d.ts`); no `prefers-color-scheme`, glass or HUD; no request to fonts.googleapis.com from the game; no new 3D content (stories 2.12, 4.11).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Konsept | `?ramme`, Start, Hopp over | dark top bar and rail with serif key figures and gold meters; cream form and consequence cards; dark 3D card | N/A |
| Height breach | 8 floors | cream InfoBar and red row in the form; on-frame red badge and limit in the 3D card; "1 varsel" in the top bar | "Neste" disabled with its reason |
| Fonts missing | font files fail to load | Georgia / Segoe UI fallbacks, layout unchanged | N/A |
| No WebGL | static drawing | drawing in the `view-*` colours on the dark card | text alternative shows |

</frozen-after-approval>

## Code Map

- `app/src/styles.css` -- `:root` tokens (lines 5–110) and all rules; colours go only through `var(--…)`, no hard-coded hex today. Frame regions: `.top-bar`, `.step-rail`, `.main-grid`, `.view-card` (+ `.view-header/footer/text`), `.start-screen`, `.desktop-notice`, `.dialog-layer`. Components: `.button*` (~820), `.badge*` (~700, ~925), slider/radio/number field (~925–1130), `.chip` (~490), `.adviser-*` (~408), Gantt (~1129), dialog (~1492, 40 % scrim).
- `app/src/styles.test.ts` -- checks token names only and forbids `color-scheme`; extend to values.
- `app/src/ui/scene/building.ts:11-12` -- `WARNING`/`BAD` hex for the limit line and red floors; switch to the on-frame values.
- `app/src/main.ts` -- entry; import the font CSS here (the landing page keeps its own Google Fonts link).
- `app/package.json` -- add `@fontsource/instrument-serif` and `@fontsource/inter` 5.3.1 (OFL-1.1; Vite bundles the woff2 files into `dist`).
- `app/docs/manual-test-plan.md` -- frame rows to rerun.
- Reuse: the `--type-*` shorthand pattern; `.app-frame` scoping so the landing page is untouched.

## Tasks & Acceptance

**Execution:**
- [x] `app/package.json`, `app/src/main.ts` -- add and import the two fontsource packages (Instrument Serif 400 + italic, Inter 400/600) -- self-hosted fonts.
- [x] `app/src/styles.css` -- token values from `DESIGN.md`; `--font-display` Instrument Serif, `--font-text` Inter; local re-map on frame regions (`--ink-primary: var(--ink-frame)`, `--accent: var(--gold)`, status → `*-on-frame`); restyle buttons, badges, chips, eyebrow headers, step rail, key figures, 60 % scrim; header comment without "light mode only".
- [x] `app/src/ui/scene/building.ts` -- on-frame warning and bad colours.
- [x] `app/src/styles.test.ts` -- every colour, radius and spacing token equals `DESIGN.md`; type tokens carry `DESIGN.md`'s size and weight; contrast test for the pairs named in `DESIGN.md` (text ≥ 4.5, controls ≥ 3); no `fonts.googleapis.com` outside `landing.ts`.
- [x] `app/docs/manual-test-plan.md` -- new frame rows (Konsept, warning, Legg frem, start screen) with screenshots.

**Acceptance Criteria:**
- Given `npm test`, `npm run build`, `npm run lint` and `npm run check:bundle`, then all pass, and existing app tests pass unchanged.
- Given the landing page without `?ramme`, then it looks exactly as before.

## Implementation Notes

- Implemented in the session (no implementation subagent) in worktree `../G115-2-11`, branch `feat/2-11-restyle-filmisk` from `main` (`635e38f`).
- `styles.css`: `:root` has every DESIGN.md value (frame, cream, accent, status, on-frame status, `view-*`, type, radius; card shadow none, float shadow and 60 % scrim from DESIGN.md). One re-map block makes `.top-bar`, `.step-rail` and `.view-card` dark (ink, surface, border, accent → gold, status → on-frame); every other rule keeps its tokens. Restyled: project name, key-figure labels (eyebrow) and 3 px meters, log button pill, step rail (hairline rows, serif numbers, gold rule and italic number on the current step, green number when done), adviser avatar and name, chips, badges (outlined pills), buttons (dark pills; secondary as an underlined link; disabled text in `ink-secondary`), number field on `surface-sunken`, card headings (plot, consequence caption, Gantt, 3D title) as eyebrows, step and dialog titles in `accent-strong`, the over-limit floor in the static drawing.
- Step title stays in the form card (decision B).
- `main.ts` imports the Latin subsets of Instrument Serif 400/italic and Inter 400/600 from @fontsource 5.3.1; the build ships four woff2 files. The landing page is unchanged.
- `building.ts`: the limit line and red floors use the on-frame colours.
- `styles.test.ts`: values for colours, radius and spacing (the first parser missed values starting with `#` and passed vacuously; fixed and checked by changing a token), size, weight and family for type, 23 text and 4 control contrast pairs, no gold outside the frame regions, no Google Fonts outside the landing page.
- Checked in headless Chrome at 1440 × 900 (start, meeting, Konsept, 8 floors): fonts loaded from the app, the look matches variant B.
- Review patches: disabled secondary buttons stay text links; a test for the frame re-map; the question bubble in the contrast list; the Gantt critical path in `ink-primary`.
- Verified: `npm test` 1047 passed and 29 todo (`api/_lib/deploy.test.js` failed once in a full run and passed alone, not touched here); `tsc`, `npm run build`, `check:bundle` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

Review run in the session by one reviewer through the three lenses (blind, edge case, verification gap), no subagents. Diff 48 kB, so at least 7 blind findings.

| # | Lens | Finding | Verdict | Route / evidence |
|---|------|---------|---------|------------------|
| 1 | Blind, edge | A disabled secondary button (milestone "Fjern" and "Legg til milepæl" at the limit, `schedule.ts:128,151`) gets the disabled pill fill while keeping the link's square corners and small padding: a grey box | medium | patch: `.button-secondary[aria-disabled]` stays a greyed text link |
| 2 | Verification gap | Nothing checks that the top bar, rail and 3D card are dark: deleting the re-map block leaves dark text on the dark frame and every test passes | medium | patch: a test checks the block maps ink, surface, border, accent and status tokens to the frame tokens |
| 3 | Verification gap | The contrast list misses the student's question bubble (`accent-strong` on `accent-subtle`, 4.94:1) | low | patch: pair added |
| 4 | Blind | The Gantt critical path uses `accent-strong`; DESIGN.md's `gantt-critical` says `ink-primary` | low | patch: one token |
| 5 | Blind | The landing page now also gets the @fontsource `@font-face` rules through `main.ts`, next to its Google link | false | same families and glyphs, so nothing changes on the page; `landing.ts` is untouched |
| 6 | Blind | Badges grew a border and might change height | false | padding went from 2px to 1px with a 1px border: same height (screenshot 03) |
| 7 | Blind | The underlined secondary button sits lower than the primary pill in the action row | false | the row aligns them on the text baseline; screenshot 02 shows "Neste" and "Hopp over" in line |
| 8 | Edge | `--type-display` (52 px) could wrap a long meeting heading in the 420 px card | low | rejected: "Møte på brakka" fits on one line (screenshot 02); wrapping a longer heading is acceptable and the fix would be a new rule |
| 9 | Edge | The skip link on the dark page could be unreadable | false | it uses `accent` (#8a6a2f) with white text, 5.0:1, outside the re-mapped regions |
| 10 | Blind | The first value parser skipped colours starting with `#`, so the value test passed vacuously | high | fixed before review (Implementation Notes); a count check now fails an empty parse |

## Design Notes

Frame regions re-map tokens instead of rewriting rules, so one rule serves both surfaces:

```css
.app-frame .top-bar, .app-frame .step-rail, .app-frame .view-card {
  --ink-primary: var(--ink-frame); --ink-secondary: var(--ink-frame-secondary);
  --accent: var(--gold); --on-accent: var(--on-gold);
  --bad: var(--bad-on-frame); --good: var(--good-on-frame); --warning: var(--warning-on-frame);
}
```

## Verification

**Commands:**
- `npm test` -- all pass, including the new value and contrast tests
- `npm run build && npm run check:bundle` -- OK
- `npm run lint` -- clean (or Biome blocked locally: CI decides)

**Manual checks:**
- `npm run dev`, `?ramme`: Konsept, 8 floors, Tidsplan, Risiko, Legg frem and the dialog look like the mockup's variant B; Tab shows a visible focus ring on frame and cards.
