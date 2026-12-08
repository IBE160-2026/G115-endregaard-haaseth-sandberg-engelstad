---
title: 'Story 5.7: Decision log view and download'
type: 'feature'
created: '2026-12-08'
status: 'in-progress'
baseline_commit: '905cdced7964790a4f8e9d14e17f389f8fa833ef'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The top bar has a "Beslutningslogg" button, but it does nothing. The student cannot read back their choices or hand them in (FR-29).

**Approach:** The button opens a read-only dialog listing every log entry with its time, the choice, what Rådgiver recommended and any warning. In stage 3 the dialog, and the finished panel, offer "Last ned", which saves the same rows as one CSV file. The rows and the CSV come from pure functions over `state.log`.

**Decision (Oskar, 2026-12-08):** 5.7 is taken by this session, not Trond's. Trond is told, and takes 5.6.

## Boundaries & Constraints

**Always:**
- `logRows(log)` in the new `content/decisionLog.ts` is pure and gives one row per entry, in log order. Each row has five texts: *Tid*, *Hva*, *Valg*, *Rådgiver anbefalte*, *Varsel*.
- **Tid:** the clock time of `at`, "kl. 14:32:05", formatted in Europe/Oslo so tests are deterministic.
- **Rows per entry kind:**
  - **`stepLeft`:** "Forlot <step>". The choice is the step's state:
    - konsept: "7 etasjer, stål"
    - tidsplan: each part's estimate, or "–"
    - risiko: each response, then the reserve
    - oppdrag and leggFrem: "–"
  - **`suggestionFollowed`:** "Brukte Rådgivers forslag". The recommendation column holds the R12 weeks per part.
  - **`planApproved`:** "Godkjente planen". The warning column holds the open warnings.
  - **`eventDecided`:** the event title from `eventText`, and the option name from `OPTION_NAME`, plus "(h arbeidere)" for a hire. The recommendation is the name of `recommendation.values.option`. A cap warning shows `CARD.heavyLead`.
- **Warning column:** each `WarningKey` gets a short label without figures, joined with "; " ("Råbygg er langt fra referansen", "Over høydegrensen", …). It is empty when there are none.
- **`logCsv(rows)`:** pure. It gives a BOM, a header row, and one line per row, with `;` as the separator and CRLF line ends. A field containing `;`, `"` or a line break is quoted, with `"` doubled. The row count equals the log length.
- **The dialog:**
  - It reuses the approval dialog's layer, scrim, `inert` frame and Esc/Tab handling. Its title is "Beslutningslogg".
  - It shows a table with the five columns, or the empty state "Ingen beslutninger ennå. Valgene dine lagres her mens du spiller."
  - It has "Lukk", plus "Last ned" in stage 3.
  - Esc and "Lukk" return focus to the top-bar button.
  - The button is enabled in every stage.
- **The download:** it goes through a new optional `AppDeps.save(filename, text)`. The default uses a Blob and `a[download]` with the name `beslutningslogg.csv`. Nothing is sent over the network.

**Never:**
- no editing or filtering of the log
- no new log fields or engine change
- no debrief sections (5.4–5.6)
- no server call

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Empty log | new playthrough | dialog shows the empty state, CSV has header only | N/A |
| Stage 1 entries | konsept left with 7 floors steel | "Forlot Konsept", "7 etasjer, stål" | N/A |
| Approval with warnings | R9:frame open | "Godkjente planen", "Råbygg er langt fra referansen" | N/A |
| Hire decided | `hire`, h=12, AI recommended overtime | "Leie inn arbeidere (12 arbeidere)", "Overtid" | N/A |
| Heavy overtime | cap warning | Varsel "Over grensen for overtid." | N/A |
| CSV quoting | a field with `;` or `"` | quoted, `"` doubled | N/A |
| Download outside stage 3 | stage 1 or 2 | no "Last ned" | N/A |

</frozen-after-approval>

## Code Map

- **New `content/decisionLog.ts`:** `LOG_TEXT`, `warningLabel(key)`, `logRows(log)` and `logCsv(rows)`. Reuse `STEPS` and `DECISION_LOG` (`content/frame.ts`), `PART_NAME` (`content/schedule.ts`), `SYSTEM_LABEL` (`content/concept.ts`), `RISK_NAME`/`RESPONSE_NAME` (`content/risk.ts`), `OPTION_NAME`/`CARD`/`eventText` (`content/events.ts`) and `formatWeeks`/`formatNokAsMnokFine` (`content/format.ts`).
- **Engine types:** `LogEntry` and `EventDecided` in `engine/playthrough.ts` (`state.log`), and `WarningKey` in `engine/adviser/warn.ts`, which is `<ruleId>:<subject>` with ruleIds R4, R9, FR-13 and FR-36.
- **New `ui/surfaces/decisionLog.ts`:** `logDialogHtml(rows, canDownload)`, reusing the `.dialog` and `.scrim` markup from `ui/surfaces/present.ts` `approvalDialogHtml`.
- `ui/frame.ts:132`: the `log-button` loses `aria-disabled`.
- **`ui/app.ts`:**
  - `openDialog` and `closeDialog` (around line 805) become general: html, first focus, and the element to return focus to.
  - New handlers: `log`, `closeLog` and `downloadLog`.
  - `AppDeps.save`, with a default implementation.
- `ui/surfaces/execution.ts` `finishedHtml`: add a "Last ned beslutningsloggen" button (`data-action="downloadLog"`).
- `styles.css`: a scrollable table in the dialog (new rules at the end).
- **Tests:**
  - `content/decisionLog.test.ts`: the matrix, the CSV, and row count = log length
  - `ui/app.decisionLog.test.ts`: dialog, focus, empty state, stage 3 download through a `save` spy, and no `fetch`

## Tasks & Acceptance

**Execution:**
- [ ] `content/decisionLog.ts` + test
- [ ] `ui/surfaces/decisionLog.ts`, `ui/frame.ts`, `ui/surfaces/execution.ts`, `styles.css`
- [ ] `ui/app.ts` + `ui/app.decisionLog.test.ts`
- [ ] `implementering/sprint-status.yaml`: 5-7 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given any stage, when "Beslutningslogg" is pressed, then the dialog lists every entry read-only, or the empty state, and Esc returns focus to the button.
- Given stage 3, when "Last ned" is pressed, then `save` gets `beslutningslogg.csv` starting with a BOM, with one line per entry after the header.
- Given the app, when the log is opened or downloaded, then no network call is made.

## Implementation Notes

## Review Triage Log

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src`. All four should be clean.

**Manual checks:**
- Screenshot the dialog in stage 1 and in stage 3. Open the downloaded CSV in Excel: the Norwegian letters should show, and the text should be split into columns.
