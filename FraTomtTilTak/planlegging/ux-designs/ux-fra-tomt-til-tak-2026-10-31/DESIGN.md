---
title: "DESIGN: Fra tomt til tak"
status: draft
created: 2026-10-31
updated: 2026-12-07
sources:
  - ../../prds/prd-fra-tomt-til-tak-2026-10-31/prd.md
  - ../../briefs/brief-G115-tre-stadier-2026-10-29/brief.md
  - ../../briefs/brief-G115-tre-stadier-2026-10-29/addendum.md
  - ../../../G115_FinalPrompt.md
  - ../../../app/src/landing.ts
  - .working/directions-filmisk.html
name: Fra tomt til tak
description: Desktop web simulator where a newcomer plans and runs an office-building project. Visual direction "Filmisk" - a dark, warm frame with gold and a serif display face (from the landing page), cream content cards, and a photoreal 3D construction site in a framed card.
colors:
  # Frame (dark): page background, top bar, step rail, 3D card
  surface-app: '#0f0e0c'        # page background behind the frame and cards
  surface-bar: '#17150f'        # top bar (targets)
  surface-nav: '#17150f'        # step rail
  frame-raised: '#1f1c16'       # key-figure cards in the top bar
  frame-line: '#2e2a22'         # hairlines on the frame
  frame-line-strong: '#5a5246'  # outlined pills and links on the frame
  ink-frame: '#e9e2d6'          # text on the frame, 14:1 on surface-bar
  ink-frame-secondary: '#a7a197' # labels on the frame, 7:1 on surface-bar
  ink-frame-muted: '#8c857a'    # upcoming steps, footnotes, 5:1 on surface-bar
  gold: '#c8a96a'               # accent on the frame: current step, meters, primary button on the frame, focus ring on the frame
  gold-hover: '#d8bd84'
  on-gold: '#14120e'
  # Content cards (cream)
  surface-card: '#ede6da'       # form, consequence, event, adviser and path cards
  surface-sunken: '#f6f1e8'     # adviser message bubble, number fields
  border-subtle: '#d6cdbd'      # card borders, dividers on cream
  border-row: '#e2dacb'         # table row rules
  border-control: '#b9ae9b'     # inputs, chips
  track: '#c9bfae'              # slider track
  # Ink on cream
  ink-primary: '#14120e'        # 15:1 on surface-card
  ink-secondary: '#6b6458'      # 4.7:1 on surface-card
  ink-body-muted: '#3d3830'
  ink-disabled: '#7d776c'
  # Accent on cream (gold darkened for contrast)
  accent: '#8a6a2f'             # controls on cream: slider fill, selected radio, field underline, focus ring; 4:1 (non-text UI)
  accent-strong: '#6e5424'      # gold text on cream, 5.7:1
  accent-subtle: '#e4d6b8'      # planned Gantt bars, hover fills on cream
  on-accent: '#ffffff'
  # Status on cream
  good: '#2f6b26'
  good-subtle: '#dfe9d2'
  warning: '#9d5d00'
  warning-text: '#7a4f00'
  warning-subtle: '#f6e7c1'
  bad: '#b3261a'
  bad-text: '#a52317'
  bad-subtle: '#f6dcd6'
  bad-border: '#e6b3aa'
  neutral-subtle: '#e2dacb'
  disabled-fill: '#d6cdbd'
  # Status on the frame (top bar, step rail, 3D card), all 7:1 or more on surface-bar
  good-on-frame: '#7fcf72'
  warning-on-frame: '#e9b949'
  bad-on-frame: '#ff8a7a'
  # 3D card background and the static drawing shown without WebGL [ASSUMPTION: values from the dusk sketch]
  view-sky: '#1d2433'
  view-plot: '#26231d'
  view-plot-edge: '#5a5246'
  view-building-front: '#4a4036'
  view-building-side: '#3a322a'
  view-building-roof: '#5a5246'
  view-window: '#f2c779'
typography:
  display:
    fontFamily: 'Instrument Serif, Georgia, serif'
    fontSize: 52px
    fontWeight: '400'
    lineHeight: '1'
  title:
    fontFamily: 'Instrument Serif, Georgia, serif'
    fontSize: 40px
    fontWeight: '400'
    lineHeight: '1'
    note: 'italic, in gold on the frame'
  brand:
    fontFamily: 'Instrument Serif, Georgia, serif'
    fontSize: 22px
    fontWeight: '400'
    lineHeight: '1.1'
    note: 'italic; project name in the top bar, adviser name, step numbers'
  eyebrow:
    fontFamily: 'Inter, Segoe UI, system-ui, sans-serif'
    fontSize: 11px
    fontWeight: '600'
    lineHeight: '1.4'
    note: 'uppercase, letter-spacing .16em; card headers, key-figure labels, table headers'
  card-title:
    fontFamily: 'Inter, Segoe UI, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1.4'
  body:
    fontFamily: 'Inter, Segoe UI, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  adviser-body:
    fontFamily: 'Inter, Segoe UI, system-ui, sans-serif'
    fontSize: 15px
    fontWeight: '400'
    lineHeight: '1.55'
    note: 'adviser messages, one step larger than body so Rådgiver reads easily (story 3.11)'
  caption:
    fontFamily: 'Inter, Segoe UI, system-ui, sans-serif'
    fontSize: 12px
    fontWeight: '400'
    lineHeight: '1.4'
  key-figure:
    fontFamily: 'Instrument Serif, Georgia, serif'
    fontSize: 28px
    fontWeight: '400'
    lineHeight: '1.05'
    note: 'font-variant-numeric: tabular-nums'
  number:
    fontFamily: 'Inter, Segoe UI, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: '600'
    note: 'font-variant-numeric: tabular-nums; used in tables and number fields'
rounded:
  sm: 4px       # cards, inputs, InfoBar, the 3D card, the adviser window
  md: 4px       # adviser message bubbles
  lg: 4px       # key-figure cards and path cards; same as sm in this direction
  full: 9999px  # buttons, chips, badges, avatar, slider thumb
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 20px
  '6': 24px
  '8': 32px
  nav-width: 220px
  form-column: 420px
  adviser-min-height: 340px  # the adviser row never gets lower, so its chips and input stay visible at 720 px (280px below 720 px height)
  key-figure-min: 210px
components:
  button-primary:
    background: '{colors.ink-primary}'
    foreground: '{colors.surface-card}'
    radius: '{rounded.full}'
    padding: '9px 20px'
    typography: '{typography.card-title}'
    note: 'on cream cards; on the frame the primary button is {colors.gold} with {colors.on-gold} text'
  button-secondary:
    background: 'transparent'
    foreground: '{colors.ink-primary}'
    border-bottom: '1px solid {colors.ink-primary}'
    note: 'a text link with an underline, as "Se hvordan det virker" on the landing page'
  button-disabled:
    background: '{colors.disabled-fill}'
    foreground: '{colors.ink-secondary}'
    radius: '{rounded.full}'
  top-bar:
    background: '{colors.surface-bar}'
    border-bottom: '1px solid {colors.frame-line}'
    foreground: '{colors.ink-frame}'
  key-figure-card:
    background: '{colors.frame-raised}'
    border: '1px solid {colors.frame-line}'
    radius: '{rounded.lg}'
    min-width: '{spacing.key-figure-min}'
    label: '{typography.eyebrow} {colors.ink-frame-secondary}'
    value: '{typography.key-figure} {colors.ink-frame}'
    meter-track: '{colors.frame-line}'
    meter-fill: '{colors.gold}'
  step-nav-item-current:
    foreground: '{colors.ink-frame}'
    indicator: '1px top rule {colors.gold}'
    number: '{typography.brand} italic {colors.gold}'
  step-nav-item-done:
    foreground: '{colors.ink-frame-secondary}'
    number: '{colors.good-on-frame} check'
  step-nav-item-upcoming:
    foreground: '{colors.ink-frame-muted}'
    rule: '1px solid {colors.frame-line}'
  card:
    background: '{colors.surface-card}'
    border: '1px solid {colors.border-subtle}'
    radius: '{rounded.sm}'
    padding: '16px 18px'
    header: '{typography.eyebrow} {colors.ink-secondary}'
  number-field:
    background: '{colors.surface-sunken}'
    border: '1px solid {colors.border-control}'
    underline: '2px solid {colors.accent}'
    underline-error: '2px solid {colors.bad}'
    radius: '{rounded.sm}'
    typography: '{typography.number}'
  slider:
    track: '2px {colors.track}'
    fill: '{colors.accent}'
    fill-error: '{colors.bad}'
    thumb: '18px {colors.accent} disc with a 4px halo'
  radio:
    ring: '{colors.ink-secondary}'
    selected: '5px {colors.accent} ring'
  consequence-table:
    header: '{typography.eyebrow} {colors.ink-secondary}, 1px {colors.ink-primary} rule'
    row-rule: '1px solid {colors.border-row}'
    value: '{typography.number}'
    row-error-foreground: '{colors.bad-text}'
  badge-ok:
    foreground: '{colors.good}'
    border: '1px solid currentColor'
    radius: '{rounded.full}'
  badge-warn:
    foreground: '{colors.warning-text}'
    border: '1px solid currentColor'
    radius: '{rounded.full}'
  badge-bad:
    foreground: '{colors.bad-text}'
    border: '1px solid currentColor'
    radius: '{rounded.full}'
  badge-neutral:
    foreground: '{colors.ink-secondary}'
    border: '1px solid currentColor'
    radius: '{rounded.full}'
  infobar-error:
    background: '{colors.bad-subtle}'
    border: '1px solid {colors.bad-border}'
    icon: '{colors.bad}'
    radius: '{rounded.sm}'
  infobar-warning:
    background: '{colors.warning-subtle}'
    border: '1px solid {colors.warning}'
    icon: '{colors.warning}'
    radius: '{rounded.sm}'
  view-3d-card:
    background: '{colors.surface-bar}'
    border: '1px solid {colors.frame-line}'
    header: '{typography.eyebrow} {colors.ink-frame}'
    footer: '{typography.caption} {colors.ink-frame-secondary}'
    radius: '{rounded.sm}'
    limit-line: '1px dashed {colors.warning-on-frame}'
    limit-line-breached: '1.5px dashed {colors.bad-on-frame}'
  adviser-window:
    background: '{colors.surface-card}'
    border: '1px solid {colors.border-subtle}'
    radius: '{rounded.sm}'
    placement: 'the whole right column under the 3D card, about half of the main area height'
    min-height: '{spacing.adviser-min-height}'
    message: '{typography.adviser-body}'
    shadow: '0 18px 48px rgba(0,0,0,.55)'
  adviser-avatar:
    size: '34px'
    radius: '{rounded.full}'
    fallback-background: '{colors.ink-primary}'
    fallback-foreground: '{colors.gold}'
  adviser-message:
    background: '{colors.surface-sunken}'
    border: '1px solid {colors.border-subtle}'
    radius: '{rounded.md}'
    basis-line: '{typography.caption} {colors.ink-secondary}'
  adviser-message-warning:
    background: '{colors.bad-subtle}'
    border-left: '3px solid {colors.bad}'
    radius: '{rounded.md}'
  chip:
    background: 'transparent'
    foreground: '{colors.ink-primary}'
    border: '1px solid {colors.border-control}'
    radius: '{rounded.full}'
    typography: '{typography.caption}'
  path-card:
    background: '{colors.surface-card}'
    border: '1px solid {colors.border-subtle}'
    radius: '{rounded.lg}'
  gantt-bar-plan:
    fill: '{colors.accent-subtle}'
    border: '1px solid {colors.accent}'
  gantt-bar-actual:
    fill: '{colors.accent}'
  gantt-bar-late:
    fill: '{colors.bad}'
  gantt-critical:
    marker: '2px {colors.ink-primary} outline'
  bridge-bar-increase:
    fill: '{colors.bad}'
  bridge-bar-decrease:
    fill: '{colors.good}'
  bridge-bar-total:
    fill: '{colors.ink-secondary}'
---

## Brand & Style

*Fra tomt til tak* looks like a film about a building rising, seen from a site office in the evening. The frame is dark and warm, with gold for what matters now and a serif display face for names and numbers. The game screen continues the landing page, so the student moves from the landing page into the game without a change of style.

The content the student works with sits on cream cards with dark text. Forms, tables and the adviser stay as easy to read as in a project tool, and the cards keep the posture of serious software: a fixed grid, key figures and consequence tables. The 3D card stays dark, so the photoreal construction site reads as a lit window onto the city.

The game feel comes from three things: the 3D site, which answers every choice at once and looks as real as the hardware allows; the adviser, "Rådgiver", who has a face and talks to the student; and numbers that move the moment a choice is made.

This direction ("Filmisk", variant B: dark frame with cream cards) replaces direction 2 "Prosjektverktøy" (Oskar, 2026-12-07; mockup `.working/directions-filmisk.html`). It is one fixed scheme: the frame is always dark and the cards always cream. There is no light/dark switch and no `prefers-color-scheme` rule.

## Colors

- **Frame.** `{colors.surface-app}` behind everything; the top bar and step rail in `{colors.surface-bar}` / `{colors.surface-nav}` with `{colors.frame-line}` hairlines. Text on the frame is `{colors.ink-frame}`, labels `{colors.ink-frame-secondary}`, upcoming steps and footnotes `{colors.ink-frame-muted}`. Key-figure cards in the top bar are `{colors.frame-raised}`.
- **Gold (`{colors.gold}`)** is the accent on the frame: the current step's number and rule, key-figure meters, the adviser avatar's initial, primary buttons placed on the frame, and the focus ring on the frame. It is never used for status.
- **Cream cards.** `{colors.surface-card}` with a `{colors.border-subtle}` border; text `{colors.ink-primary}`, labels `{colors.ink-secondary}`. Fields and message bubbles use `{colors.surface-sunken}`.
- **Accent on cream (`{colors.accent}`)** is a darker gold: slider fill, selected radio, number-field underline, focus ring on cream, Gantt bars. Gold text on cream uses `{colors.accent-strong}`. The light `{colors.gold}` is never used on cream, because it has too little contrast there.
- **Status colours** carry bands, warnings and limits and nothing else, always with a text label. There are two sets, one per surface:
  - On cream: `good`, `warning` / `warning-text`, `bad` / `bad-text` with their `-subtle` fills.
  - On the frame and in the 3D card: `good-on-frame`, `warning-on-frame`, `bad-on-frame`.
  - `good` means on target (*På mål*), completed step, cost reductions in the budget bridge, met milestones. `warning` means slightly over (*Litt over*), non-blocking warnings, the height limit before it is breached. `bad` means clearly over (*Klart over*), blocking warnings, breached limits, late Gantt portions, cost increases.
- **3D.** The scene's colours come from photo-scanned materials and the sky, not from tokens (see *3D scene*). The `view-*` tokens are only for the card background and the static drawing shown when WebGL is unavailable. Status colours are painted onto the model only to show a problem (the floor above the height limit in `{colors.bad-on-frame}`, the limit line in `{colors.warning-on-frame}`).

Avoid: gradients outside the 3D card and the frame background, decorative use of status colours, light gold on cream, colour as the only carrier of meaning.

## Typography

Two families, as on the landing page:

- **Instrument Serif** (display face, regular and italic) for what has a name or is a headline figure:
  - `{typography.display}` (52 px): only the site-office meeting heading and the debrief result headline.
  - `{typography.title}` (40 px, italic, gold on the frame): the current step or surface name ("Konsept", "Uke 34", "Oppsummering").
  - `{typography.brand}` (22 px italic): the project name in the top bar, the adviser's name, step numbers in the rail.
  - `{typography.key-figure}` (28 px, tabular): values in the key-figure cards.
- **Inter** (falling back to Segoe UI and system-ui) for everything you read or type:
  - `{typography.eyebrow}` (11 px, uppercase, wide tracking): card headers, key-figure labels, table headers.
  - `{typography.card-title}` (14 px semibold): button labels, emphasised rows.
  - `{typography.body}` (14 px): forms and tables.
  - `{typography.adviser-body}` (15 px): adviser messages, one step larger so Rådgiver reads easily (story 3.11).
  - `{typography.caption}` (12 px): units, the adviser's basis line, 3D footer figures. Nothing is smaller than 11 px, and only eyebrows are that small.
  - `{typography.number}` (14 px semibold, tabular): figures in tables and number fields.

All figures use tabular numerals. Norwegian number formatting throughout (decimal comma, space as thousands separator, "MNOK", "uke 67").

Both fonts are served from the app itself (both are under the SIL Open Font License), not from Google Fonts. [ASSUMPTION: the landing page loads them from fonts.googleapis.com today; the game should not depend on a third-party request.]

## Layout & Spacing

Unchanged from direction 2. 4-based scale (`{spacing.1}` to `{spacing.8}`). Card padding 16–18 px; gaps between cards `{spacing.4}`.

The frame is fixed across all stages:

1. **Top bar** (full width, dark): project name and stage on the left, then key-figure cards for the targets, then warning count and decision log on the right. Always visible.
2. **Step rail** (`{spacing.nav-width}`, left, dark): where the student is. Steps are rows between hairlines, with serif numbers. In stage 1 it lists the steps; in stages 2 and 3 its content changes (see EXPERIENCE.md).
3. **Main area** (dark background): the step title in `{typography.title}`, then a two-column grid: a cream form/decision column of `{spacing.form-column}` and a flexible column holding the dark 3D card. The cream consequence card sits under the form.
4. **Adviser window** (cream): the whole width of the right column, under the 3D card (under the Gantt card in Tidsplan). The right column splits about evenly between the 3D card and the adviser; the adviser row is never lower than `{spacing.adviser-min-height}`, so its chips and input stay visible down to 1024 × 600. The message log fills the window between the header and the chips.

The frame fits the window, so the page itself does not scroll: the form column (the form card with the consequence card under it) scrolls on its own. The adviser has its own grid cell, so it never covers the consequence table, a primary button or the targets. Why (Oskar, 2026-12-07): the window in the bottom-right corner was too small and easy to miss, and Rådgiver is there to teach, so it should be large and clearly on screen.

Minimum supported viewport 1024 × 600, so laptops with display scaling work (Oskar, 2026-12-08); content max width 1440 px, centred above that. Between 1024 and 1279 px the same three areas tighten: the rail is 168 px, the form column 360 px, the key-figure cards share the top bar (values 22 px) and paddings shrink. Below 720 px height the adviser row is at least 280 px. At 1280 px and above nothing changes.

## Elevation & Depth

Depth comes from light against dark, not from shadows. Cream cards lie flat on the dark background with only their border. The adviser window is the single floating element and has the only shadow (`0 18px 48px rgba(0,0,0,.55)`). Dialogs (plan approval) use the same shadow over a 60 % black scrim. [ASSUMPTION]

## Shapes

Containers have small corners; things you press are round. `{rounded.sm}` (4 px) for cards, inputs, the 3D card and the adviser window. `{rounded.full}` for buttons, chips, badges, the adviser's face and the slider thumb, as on the landing page.

## Components

- **Key-figure card** (frame): eyebrow label, value in `{typography.key-figure}` with the target in smaller secondary text ("150,4 / 171 MNOK"), a 3 px gold meter, and an outlined band badge when a result exists. The meter fill takes the on-frame band colour when the value is past the target.
- **Step-rail item** (frame): serif number + label + optional caption ("Pågår · ca. 3 min"), between hairlines. Current: ink-frame text, gold rule above, gold italic number. Done: secondary text with a green check. Upcoming: muted text.
- **Form controls** (cream): slider with a thin track and an accent disc thumb, tick labels under it (current tick bold in `{colors.accent-strong}`); number field on `{colors.surface-sunken}` with an accent underline (red in error); radio list with row rules and an optional right-aligned note.
- **Consequence table** (cream): eyebrow header over a dark rule, right-aligned tabular values, an inline outlined band badge after a value compared with a target. An offending row turns `{colors.bad-text}`.
- **Primary action row**: a dark pill primary button ("Neste: Tidsplan") followed by an underlined text link ("Tilbake"). A disabled primary uses `button-disabled` and always has a visible reason next to it.
- **InfoBar** (cream): icon, bold lead ("Over høydegrensen."), one sentence. `infobar-error` for blocking problems, `infobar-warning` for advice the student may override.
- **3D card** (frame): eyebrow header ("Byggeplassen" + a live description such as "7 etasjer · stål · fotavtrykk 329 m²", or a band badge), the canvas, and a footer of 2–3 key measures. The height limit is a dashed line labelled "grense 28 m".
- **Adviser window** (cream): header with face, name "Rådgiver" in `{typography.brand}` and a status caption ("Forslag", "Varsel", "Forberedte svar"); a message list; 3–5 pill chips with suggested questions; a free-text input with a dark pill "Send" button. No minimise or close controls. Warning messages use `adviser-message-warning`. Every message ends in a caption "Grunnlag: …" line. The fallback face is a gold serif "R" on dark.
- **Event card (stage 2)** (cream): what happened (title + 1–2 sentences), then 2–4 option rows. Each option shows "nå", "senere" and a one-line delta ("+2 uker · +1,7 MNOK", tabular). The option Rådgiver recommends carries a small `badge-neutral` "Rådgiver anbefaler". [ASSUMPTION]
- **Path comparison**: two cream `path-card`s side by side, "Din vei" and "AI-veien", each with completion week and final cost against the targets and a band badge.
- **Gantt chart** (cream): six main-part rows; planned bars `{colors.accent-subtle}` with an accent border, actual bars in `{colors.accent}`, the late portion in `{colors.bad}`, the critical path outlined in `{colors.ink-primary}` and labelled "kritisk linje". Target week as a vertical dashed line; milestones as diamonds.
- **Budget bridge** (cream): waterfall from target cost to final cost: four cause bars in the fixed FR-24 order, increases in `{colors.bad}`, decreases in `{colors.good}`, start and end totals in `{colors.ink-secondary}`, each labelled with its MNOK value. The reserve is a separate line below the chart, not a bar.
- **Chip**: 12 px pill, dark text, `{colors.border-control}` outline. Used only for suggested questions.

## 3D scene

The 3D card shows a real-looking construction site in a city block, as realistic as the student's hardware allows (Oskar, 2026-12-07). Open-world city games such as GTA are the reference for *how real* it should feel; no assets, characters or style are taken from any game.

- **The building**: real-resolution facade materials per structural system: brick, render, precast concrete, glass curtain wall and timber cladding. Windows have frames and depth; rooms behind them can be lit or dark.
- **Step by step (story 2.14)**: in Konsept the building is an outline until a structural system is chosen: a thin translucent slab and cream edges per floor, no facade or windows. Choosing a system wipes its facade up the building in under half a second (a cut with reduced motion). Stage 2 continues this with the skeleton of story 4.10.
- **Construction in stage 2 (story 4.10)**: the building follows the run week by week, part by part. In the permit phase there is an empty plot with a faint outline of the approved floors. Groundworks show an excavation pit, then a foundation and ground slab. The frame rises as a bare skeleton floor by floor: columns, beams, slabs and a core in the system's colour, with no facade or windows, and the remaining floors stay as outline. The envelope then closes the skeleton from the bottom with the material facade and windows. In technical and interior work the rooms light up in step with the progress. Once every part is done, the building looks as it did at the end of stage 1. The text description says the same in words, for example "Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist."
- **Neighbourhood**: neighbouring buildings around the plot, streets, pavement, street lights and trees.
- **A working site**: a tower crane that lifts, scaffolding, a site fence, containers and machines that move as the work progresses.
- **People and traffic**: workers on the site, pedestrians and cars in the street.
- **People are CC0 figures (story 4.11, Oskar 2026-12-08)**: the workers on the stage 2 site are Quaternius' CC0 characters with their animation library (`assets/models/quaternius/SOURCES.md`), dressed in code in work clothes, hi-vis vest and hard hat. This changes choice A of story 2.12 for people only; cars and trees are still built in code. Until the figures load, and if they fail, the simple figures built in code show.
- **Quality**: aim for the best possible look; a gaming PC is fine. Slower machines automatically get a simpler scene (fewer people and cars, lower texture resolution, simpler shadows), and without WebGL the static drawing in the `view-*` colours is shown.
- **Assets**: CC0 only (for example ambientCG materials, Poly Haven HDRIs and models), each listed in `assets/textures/SOURCES.md` or its equivalent, as in story 2.4. Never photos from project websites.
- **Time of day**: open question. Story 2.4 uses realistic daylight; the landing page and the mockup show evening sun with lit windows, which fits the dark frame. [ASSUMPTION: the group decides; until then story 2.4's daylight stays.]

## Do's and Don'ts

| Do | Don't |
|---|---|
| Keep the targets visible in the top bar on every screen | Hide targets behind a tab or tooltip |
| Put forms, tables and the adviser on cream cards | Put long text or tables directly on the dark frame |
| Use `{colors.gold}` on the frame and `{colors.accent}` on cream | Use the light gold on cream, or a second accent colour |
| Use status colours only for bands, warnings and limits, always with a text label, from the set for the surface they sit on | Use red or green decoratively or as the only signal |
| Use the serif face for titles, names and key figures | Set forms, tables or adviser messages in the serif |
| Use tabular numerals and Norwegian formatting for every figure | Mix decimal points and commas, or show unformatted raw numbers |
| Keep the 3D view inside its framed card | Lay UI panels over the 3D scene (the v0.5 glass HUD) |
| Use CC0 assets and list their sources | Use game assets or photos from project websites |
| Show a reason next to every disabled primary button | Disable "Neste" silently |
| Keep the adviser window open, large and unobstructed under the 3D card | Add minimise/close controls, shrink it back into a corner, or let it cover figures or buttons |
| Reserve `display` type for the meeting and the debrief headline | Use type larger than `title` for ordinary step titles |
