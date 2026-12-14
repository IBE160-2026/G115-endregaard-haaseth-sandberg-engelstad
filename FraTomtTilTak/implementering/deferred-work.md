# Deferred work

- source_spec: `FraTomtTilTak/implementering/spec-1-1-rule-gap-milestones.md`
  status: resolved 2026-12-11 by PR #169 (retro A1): FR-32 points at R31 as written, and Ikke nådd stays when the part finishes later
  summary: Update PRD FR-32 to point at R31 as written (not "proposed in epics story 1.1") and add the "part finishes later" case to its Ikke nådd consequence.
  evidence: prd.md line 208 still says "Rule R31 (proposed in epics story 1.1)"; the PRD is a spec, so the edit belongs in a PRD pull request (CLAUDE.md, refleksjon-prd.md routing).
  owner: Trond (retro A1)
  target: the A1 PRD pull request before submission, which also updates FR-34 and FR-35 (same out-of-date wording)
- source_spec: `FraTomtTilTak/implementering/spec-1-1-rule-gap-milestones.md`
  summary: Update EXPERIENCE.md milestone status (line 129) to the four R31 states, adding Planlagt and removing the [ASSUMPTION] on I fare.
  evidence: R31 notes Planlagt is an addition to EXPERIENCE.md; the UX contract was not in story 1.1's acceptance criteria. Fits story 2.7 or 4.9.
  status: resolved: EXPERIENCE.md "Milestone status" has the four R31 states with Planlagt and no [ASSUMPTION] (retro A9, 2026-12-11)
- source_spec: `FraTomtTilTak/implementering/spec-1-1-rule-gap-milestones.md`
  summary: Add a .memlog.md entry for simulation rules revision 5 (R31) in the PRD folder.
  evidence: Earlier revisions are logged there via _bmad/scripts/memlog.py; not part of story 1.1's acceptance criteria.
  status: closed, not needed: `simulation-rules.md` records revision 5 in its own revision list ("Revision 5 (R31 confirmed by the group …)") (retro A9, 2026-12-11)
- source_spec: `FraTomtTilTak/implementering/spec-1-2-rule-gap-site-capacity-and-the-crew-stepper.md`
  summary: R27 and R28 do not say whether the student "followed" an AI hire recommendation when they hire with a different h than the AI's h = 12.
  evidence: R25 ranks hiring at h = 12 while R27/R28/R30 use the student's h (simulation-rules R21, revision 6); the follow rule needs a group decision before Epic 4/5 implement R27.
  status: resolved 2026-12-07 (rules revision 11: any hire counts as following an AI hire recommendation; retro A8)
- source_spec: `FraTomtTilTak/implementering/spec-1-2-rule-gap-site-capacity-and-the-crew-stepper.md`
  summary: Decide whether the forecast shown for the hire option on the event card (R24) follows the crew stepper's h or always shows h = 12.
  evidence: R25 ranks at h = 12 and the stepper changes h (R21, EXPERIENCE crew stepper row); neither the rules nor UX say what the card shows. Needed by stories 4.3 and 4.7.
  status: resolved 2026-12-07 (rules revision 11: the card follows the stepper's h, the AI ranks at 12; retro A8)
- source_spec: `FraTomtTilTak/implementering/spec-1-2-rule-gap-site-capacity-and-the-crew-stepper.md`
  status: resolved 2026-12-11 by PR #169 (retro A1): FR-33 points at R32 as written; epics.md line 28 says the ids do not exist "until the Epic 1 rule-gap stories are merged", and they are merged, so that line stays
  summary: PRD FR-33 still says R32 and S36 are "proposed in epics story 1.2", and epics.md says the new ids do not exist in the rules yet.
  evidence: prd.md FR-33 and epics.md line 28; the wording is out of date once this PR merges. Kept out of story 1.2's scope; PRD edits go through their own PR.
  owner: Trond (retro A1)
  target: the same A1 PRD pull request as the FR-32 item above
- source_spec: `FraTomtTilTak/implementering/spec-1-2-rule-gap-site-capacity-and-the-crew-stepper.md`
  summary: R32's adviser capacity record (once per event) has no worked example to become a test.
  evidence: FR-31 asks for an example per rule; example (f) only covers the cap on h. Add it with the adviser rules (story 3.2) or the hiring story (4.3).
  status: resolved: example (f) now covers the capacity record, tested in `engine/options.test.ts` ("R32 example (f)") (retro A9, 2026-12-11)
- source_spec: `spec-1-6-remove-the-v0-5-code.md`
  summary: Add a lasting test that no non-parked file imports a parked or removed v0.5 module (tsc pulls an imported parked file back in and fails).
  evidence: Only a one-time grep checks it today; the import-direction scan planned in story 1.10 should cover parked paths too.
  status: resolved: `src/architecture.test.ts` fails on any import of a parked file; story 4.11 deleted the last parked files (retro A9, 2026-12-11)
- source_spec: `FraTomtTilTak/implementering/spec-1-5-rule-gap-worked-examples-for-r15-r29-and-r30.md`
  summary: R20, R22 and R23 are worked in examples (c) and (d) but never named by id there, and R11 appears only inside the range "R10–R12", so the story 1.11 coverage test (test titles start with the R id) needs an explicit mapping for them.
  evidence: A grep of §4 finds no "R20", "R22" or "R23"; overtime, the E5 alternative and the E8 change request appear in examples (c) and (d). §5 item 20 now says so.
  status: resolved: no mapping needed; R11, R20, R22 and R23 each have tests titled by their id, and `pending` in `rule-coverage.test.ts` is empty (retro A9, 2026-12-11)
- source_spec: `FraTomtTilTak/implementering/spec-1-5-rule-gap-worked-examples-for-r15-r29-and-r30.md`
  summary: R30 does not say which two options the stage 1 closeness check compares, and the closeness table in example (k) may pick the wrong pair (unverified, medium).
  evidence: At 5 floors precast 196.545 (week 67) and steel 199.079 (week 65) differ by 2.534 < S42 3.420 in the same week band, yet the table compares precast with CLT (3.515) and says "recommends precast firmly". At 4 and 6 floors cast-in-place pairs within 3.420 are left out. A group decision on the compared pair (cheapest two, closest pair in a band, or the student's choice against the best) settles it before story 3.2 implements the rule.
  status: resolved 2026-12-08 (Oskar: the current choice stands, option A is kept; retro A8 and B2, as the 3.1 entry below)
- source_spec: `FraTomtTilTak/implementering/spec-1-9-units-parameter-file-and-references.md`
  summary: On Windows, `npm run lint` reports about 47 format errors and `src/lint.test.ts` fails 4 tests, because git checks files out with CRLF (core.autocrlf=true) while Biome expects LF.
  evidence: Found on 2026-11-30 on `main` (fdc5021) without story 1.9's changes; an LF checkout of the same commit lints clean. A root `.gitattributes` with `* text=auto eol=lf` would fix it for every Windows member. CI on Linux is not affected.
  status: resolved 2026-11-30 (PR #23: root `.gitattributes` with `* text=auto eol=lf`; checked again 2026-12-07, retro A9)
- source_spec: `FraTomtTilTak/implementering/spec-1-9-units-parameter-file-and-references.md`
  summary: `src/lint.test.ts` expects `src/quotes.ts` and `src/indent.ts` in Biome's output, but on Windows Biome prints `src\quotes.ts`, so two tests fail there even with LF files.
  evidence: Seen in an LF checkout on Windows on 2026-11-30; normalising `\` to `/` in the test's output check would make it pass on both systems.
  status: resolved 2026-11-30 (PR #23: `lint.test.ts` turns `\` into `/` in the output; retro A9)
- source_spec: `FraTomtTilTak/implementering/spec-1-9-units-parameter-file-and-references.md`
  summary: Free-text S-values in rules §2.1 (e.g. S20, S23, S28) are not compared with `params.ts` by value; only R10 is.
  evidence: Review of story 1.9 showed a wrong unit conversion would pass; the §2.1 Value column is prose, so story 1.11's worked-example tests should pin each value they use.
  owner: Oskar (retro A9)
  target: story 6.3, or an own PR before it: a value check in `params.test.ts` for each free-text S-value
  status: resolved 2026-12-13 (spec-fix-final-code-points.md): `params.test.ts` pins each S-value's text in §2.1 to its value in `params.ts`, S1–S44
- source_spec: `FraTomtTilTak/implementering/spec-1-9-units-parameter-file-and-references.md`
  summary: `references.ts` lacks citation metadata the adviser needs: the floor size behind Elvebredden's 3 weeks per floor (~1,400 m²), and whether `areaM2` is BRA or gross.
  evidence: Research [R2] §D rule 3 says per-floor figures must be scaled when sizes differ; settle it in the adviser citation story.
  status: resolved 2026-12-11: `areaM2` says BRA for Statens hus and gross for the rest, and Elvebredden's `frame` figure has its ~1,400 m² floor. The B1 Varsel now cites Elvebredden's frame time beside the student's floor size, so the target is met (`spec-b1-r9-warning-cites-its-source.md`).
  owner: Oskar (retro A9)
  target: the first story whose adviser text cites Elvebredden's frame time; none does today
- source_spec: `FraTomtTilTak/implementering/spec-1-9-units-parameter-file-and-references.md`
  summary: Story 1.10's purity and import scan over `src/engine` must skip `*.test.ts`, because the data tests import `simulation-rules.md` and the addendum with `?raw`.
  evidence: `src/engine/data/params.test.ts` and `references.test.ts` import `../../../../planlegging/...md?raw` by design.
  status: resolved 2026-11-30 (story 1.10: `engine/purity.test.ts` skips `*.test.*`; retro A9)
- source_spec: `FraTomtTilTak/implementering/spec-1-11-worked-examples-as-tests.md`
  summary: When a story turns the `it.todo` answers in `worked-examples.test.ts` into tests, it must give each rule a literal title (`it('R3 example (a): …')`); a template title like `${a.rule} …` is not seen by `rule-coverage.test.ts`.
  evidence: The coverage scan reads test source text, and a title starting with `${` cannot be matched to a rule id.
  status: resolved: every rule has a literally titled test and `pending` is empty, so the remaining `it.todo` rows no longer decide coverage (retro A9, 2026-12-11)
- source_spec: `FraTomtTilTak/implementering/spec-3-1-suggestion-rules.md`
  summary: Confirm or change the R30 stage 1 closeness pair (retro action A8). Story 3.1 builds option A as a proposal (Hedda, 2026-12-01): at the student's floors, the best system by suggested plan against the second best.
  evidence: `app/src/engine/adviser/suggest.ts` ranks the four systems by week band, plan cost, plan week and R10 order, and compares the first two. The code comment marks it as a proposal; `simulation-rules.md` and example (k) are unchanged.
  owner: the group (decide, retro A8)
  target: the next group meeting; the Konsept advice in stage 1 shows option A until then (epic 3 retro B2)
  status: resolved 2026-12-08 (Oskar: the current choice stands, option A is kept; retro A8 and B2)
- source_spec: `FraTomtTilTak/implementering/spec-3-1-suggestion-rules.md`
  summary: The AC in `epics.md` story 3.1, "7 floors, steel and CLT → recommends one firmly", contradicts example (k) (0.981 → both work).
  evidence: The rules win (epic 1 context); `suggest.test.ts` and `worked-examples.test.ts` follow example (k). The AC needs an edit in `epics.md` through its own change.
  status: resolved 2026-12-07 (epic 3 retro: the AC now says both work at 7 floors, and a 5-floor precast vs CLT AC recommends firmly, as in example (k))
- source_spec: `FraTomtTilTak/implementering/spec-3-1-suggestion-rules.md`
  summary: S42 = 2 % (3.420 MNOK) is larger than the gap between the two best systems at every allowed height, so under option A the Konsept adviser never recommends a system firmly.
  evidence: Option A gives 3 floors cast vs precast 2.228, 4 cast vs precast 1.928, 5 precast vs steel 2.534, 6 steel vs CLT 0.981, 7 steel vs CLT 0.981, all in the same week band (`suggest.test.ts`). Figures before revision 12 (height premium, story 2.13); after it they are 2.135, 1.856, 2.510, 0.962 and 0.981, still all close. Lower S42, a different pair, or accepting "both work" everywhere are the group's options.
  owner: the group (decide with A8 above)
  target: the same decision as A8
  status: resolved 2026-12-08 (Oskar: S42 = 2 % stands, and "both work" at every allowed height is accepted; retro A8 and B2)
- source_spec: `FraTomtTilTak/implementering/spec-3-2-warning-rules.md`
  summary: Citations for the R9 schedule warning are split out of story 3.2 (Hedda, 2026-12-01). The group must decide which project and figure each main part cites per system, including precast (not named in the rules), add TU 2015 to `references.ts` as the generic cast-in-place source, and give Elvebredden its floor size (~1,400 m²) and whether `areaM2` is BRA or gross.
  evidence: `app/src/engine/adviser/warn.ts` returns R9 records with `estimate` and `reference` only, no citation field. The two epic AC "steel or CLT cites a project" and "cast-in-place: generic reference with its source" are not met until this follow-up adds a `citation` to the shared record in `adviser/record.ts`.
  owner: the group (decide which project each part cites), Hedda (build)
  target: before story 5.5 resurfaces past warnings in the debrief (epic 3 retro B1)
  status: resolved 2026-12-11 (`spec-b1-r9-warning-cites-its-source.md`, Oskar's option A: the same sources as story 3.10). Instead of a `citation` field in `adviser/record.ts`, `warn.ts` puts a source id in the R9 record's `values.source`; the Varsel, the Tidsplan InfoBar, the Legg frem dialog and Plan mot faktisk name it.
- source_spec: `FraTomtTilTak/implementering/spec-2-4-3d-card-with-a-parametric-building.md`
  summary: Clean up and un-park the v0.5 scene files `src/ui/scene/world.ts`, `props.ts` and `cast.ts` (remove imports from removed v0.5 modules) as their own story, before 2.3 (meeting people) and 4.10 (site props) need them.
  evidence: Split from story 2.4 on 2026-11-30 (Oskar chose to split; the spec was about 2,800 tokens against the 1,600 limit). 2.4 builds its own plot and ground and imports none of them.
  owner: Oskar (retro A9)
  target: story 4.11 (a working construction site in 3D); story 2.3 was built without them
  status: resolved 2026-12-08: story 4.11 deleted `world.ts`, `props.ts` and `cast.ts` instead of un-parking them (`vite.config.ts`, `parked` is empty)
- source_spec: `FraTomtTilTak/implementering/spec-2-4-3d-card-with-a-parametric-building.md`
  summary: The un-park story for `world.ts` and `props.ts` must also replace `./visuals`, which story 2.4 deleted: they import `PIT`, `SPOTS`, `FLOOR_H`, `FLOORS`, `TOWER` and the v0.5 `SceneState` from it.
  evidence: Review of story 2.4. The constants can be restored from git tag `v0.5` (`ByggAPP/src/ui/scene/visuals.ts`), but the v0.5 `SceneState` has a different shape from `ui/scene/sceneState.ts`; map to the new one rather than bring the old one back.
  owner: Oskar (retro A9)
  target: the same un-park story as the item above
  status: resolved 2026-12-08 with the item above: the files are gone, so nothing imports `./visuals`
- source_spec: `FraTomtTilTak/implementering/spec-2-4-3d-card-with-a-parametric-building.md`
  summary: Add `src/ui/scene/building.test.ts` for the 3D rules once story 2.5 feeds a concept: the red tint of height floorsOverLimit × floor height, the limit line's colour (bad vs warning), and the window counts.
  evidence: Review of story 2.4; today they are checked only by the manual test plan, because `buildScene` needs the texture loader (a DOM) for its materials.
  owner: Oskar (retro A9)
  target: story 4.11 (a working construction site in 3D), whose acceptance criteria include it
  status: mostly resolved: `ui/scene/building.test.ts` tests the lit windows (2.12), the red tint over the limit (2.14) and the building in progress (4.10). The limit line's colour (bad vs warning) is still checked by hand only (retro A9, 2026-12-11)
- source_spec: `FraTomtTilTak/implementering/spec-3-3-adviser-window.md`
  summary: Story 3.3 part 2: make `warn()` the one source for the top-bar warning count, yellow InfoBars (R9 in Tidsplan, FR-36 in Risiko og reserve), the approval dialog and the decision log (`warnings`/`openWarnings` as `warn()` keys, logged once), and post a *Varsel* for R9 and FR-36.
  evidence: Split from story 3.3 by Hedda (2026-12-06) because the full spec was about 2,400 tokens. Today the count, dialog and log use `derive().warnings` (four codes), so R9 and FR-36 warnings from story 3.2 are neither shown, counted nor logged; `app.test.ts:1623` and `:1683` and the playthrough log tests change with it. Epic AC left for this part: "non-blocking warning: yellow InfoBar, count rises, Neste enabled, logged once" and "the dialog lists every open warning".
  status: resolved 2026-12-06 (story 3.3 part 2, PR #54)

- source_spec: `FraTomtTilTak/implementering/spec-3-8-vercel-services-and-local-proxy.md`
  summary: Check that `npx vercel link` and `npx vercel dev` work when run from `FraTomtTilTak/app` while the Vercel project's Root Directory is `FraTomtTilTak/app`, and fix the README's "Kjøre lokalt" folder if not.
  evidence: Review finding (maybe-false): the CLI may append the Root Directory to the current path and fail with "path does not exist". Settled by the manual 3.8 row for `vercel dev`.
  owner: Elisabeth (holds the key)
  target: story 6.3, first manual test round (epic 3 retro B7)
  status: resolved 2026-12-07 (B7): the finding is false. `vercel link` and `vercel dev` both work from `FraTomtTilTak/app` (Root Directory `FraTomtTilTak/app`), so the README folder stays. On Windows `vercel dev` needs Developer Mode (symlink EPERM without it). Live `vercel dev` is blocked by the key being Production-only (F-3, F-4 in `b7-sm5-live-round-2026-12-07.md`).

- source_spec: `FraTomtTilTak/implementering/spec-3-5-suggested-questions-and-prepared-answers.md`
  summary: Read the reserve share in `ai/facts.ts` (`reserveShare`) from an engine export instead of recomputing the average of S24, so the prepared answer follows `suggestedReserve` if the rule changes.
  evidence: Review finding: `facts.ts` repeats `suggestedReserve`'s average in `engine/risks.ts`; a rule change would leave the answer on the old share, and guard cannot see it.
  status: resolved 2026-12-07 (epic 3 retro: `facts.ts` reads `reserveSharePercent()` from `engine/risks.ts`)

- source_spec: `FraTomtTilTak/implementering/epic-1-retro-2026-11-30.md`
  summary: When an Epic 4 story removes the `?ramme` switch, delete `app/assets/spill/` and the three `spill/` links in `app/src/landing.ts` in the same change.
  evidence: Retro A5 (decided by Oskar 2026-12-07): keep the /spill prototype, labelled not authoritative, only while the real game is behind `?ramme`. The comment at the top of `assets/spill/index.html` and in `src/ui/app.ts` says the same.
  owner: whoever builds the story that removes `?ramme` (retro A9)
  status: resolved 2026-12-09 (`spec-a5-play-from-the-landing-page.md`: the landing page opens the game at `?spill`, `?ramme` stays as an alias, `assets/spill/` and its links are gone)
  target: story 4.6 (execution surface and playback)
- source_spec: `FraTomtTilTak/implementering/spec-5-1-budget-bridge-calculation.md`
  summary: Worked examples (d) and (g) in `simulation-rules.md` give run 3 as 173.800 / 172.900, but R26 as written ("each event as the AI recommended in that run") gives 173.690 / 172.790, because in the AI's own run E5's overtime option is heavy overtime (R20, story 4.4); causes 3 and 4 move by 0.110 MNOK. Group point (Hedda's proposal, 2026-12-07): correct the examples in a document PR.
  evidence: `engine/adviser/aiPath.ts` and `engine/debrief/bridge.ts` follow R26; at E5 in the AI's run heavy overtime forecasts 171.090/week 65 against the alternative 171.200/week 65. The (d) table ranks E5 from the student's state. Causes 1, 2 and the total match the document; the document's run 3 and cause 3/4 values stay uncomputed fixture rows in `worked-examples.test.ts` and `it.todo` in `bridge.test.ts`/`aiPath.test.ts`; the R26 reading is pinned by its own test. Owner: the group (decide), Hedda (document PR). Target: before story 5.4 shows the bridge.
  status: resolved 2026-12-11 (simulation-rules.md revision 14, decided by Oskar: the rules now say what the code builds)
- source_spec: `FraTomtTilTak/implementering/spec-5-2-ai-trust-and-learning-goals.md`
  summary: R27's "right" test swaps one decision and keeps the student's other decisions, but does not say what happens when the swapped state no longer offers a later choice (e.g. overtime on a part the AI's swapped option hired). Story 5.2 uses the event's first option (the delay or the impact) then. Group point (proposal, Hedda 2026-12-07).
  evidence: `engine/debrief/trust.ts` `studentSteps(..., swap)` re-resolves later choices by option id; overtime and heavy overtime are treated as one choice. Owner: the group. Target: before story 5.6 shows the trust figures.
  status: resolved 2026-12-11 (simulation-rules.md revision 14, decided by Oskar: the rules now say what the code builds)
- source_spec: `FraTomtTilTak/implementering/spec-5-3-decision-impact.md`
  summary: R30 lists the reserve as a decision to rank, but its impact is always 0, because unused reserve is not spent (R13) and the replay never reads the reserve. The group may drop the reserve row from R30, or measure it another way (e.g. against the reserve line of the bridge).
  evidence: `engine/debrief/impact.ts` follows R30 as written; example (k) already says "the reserve is also 0". Owner: the group. Target: before story 5.4 shows "what mattered most".
  status: resolved 2026-12-11 (simulation-rules.md revision 14, decided by Oskar: the rules now say what the code builds)
- source_spec: `FraTomtTilTak/implementering/spec-5-3-decision-impact.md`
  summary: Story 5.3's readings of R30 are proposals for the group — ties: a response sorts with its risk's part, decisions without a part first; responses and reserve are compared with the R12 suggestion for the student's own concept; a floors/system swap keeps the student's estimates and carries responses (R12 for a new risk); an event survives a stage 1 swap only with the same id and part.
  evidence: Listed in the spec's Implementation Notes and the PR. Owner: the group. Target: before story 5.4.
  status: resolved 2026-12-11 (simulation-rules.md revision 14, decided by Oskar: the rules now say what the code builds)

- source_spec: `FraTomtTilTak/implementering/spec-2-12-a-real-looking-building-and-city-block-in-the-3d-card.md`
  summary: Replace `THREE.PCFSoftShadowMap` in `ui/scene/view3d.ts` (deprecated in three 0.186, which falls back to `PCFShadowMap` with a console warning).
  evidence: Seen in the e2e web-server log during story 2.12; the setting dates from story 2.4. Check the soft shadows still look right after the change.
  owner: Oskar
  target: an own PR before hand-over (story 6.6); `landing3d.ts` and `ui/walk/run.ts` use the same setting
  status: resolved 2026-12-11 (spec-fix-pre-handover-code-fixes.md)
- source_spec: `implementering/spec-3-11-radgiver-teaches-in-a-larger-window.md`
  summary: The system prompt now lets the model name a law, practice or reference project in words, and the guard checks only digits, so a wrong source named in words is not caught.
  evidence: Unverified (maybe-false, medium if true). To settle it, check the 20 questions in the live round (B7) for sources not in the facts or not real. If any turn up, add a fixed list of allowed source names to the facts.
  owner: Elisabeth (holds the key)
  target: story 6.3: a judged `npm run eval:adviser` run; the judge's "Unbacked source" flag settles it (the 2026-12-08 runs had no judge)
- source_spec: none
  summary: Story 4.11 part B, the event call-outs: the person an event concerns calls it out in a speech bubble before the card opens (1.5 s, at once under reduced motion), read out in the live region, with one line and speaker per event (E1–E10, O1, O2) tested against the content rules.
  evidence: Split from 4.11 on 2026-12-08 at Oskar's choice («Del: A+C nå, B etterpå»). It ships on its own and builds on the workers from 4.11 A. The prototype in PR #101 has three lines written (E5, E1, E8).
  status: resolved 2026-12-08 (story 4.11 part B, `spec-4-11b-event-call-outs.md`)
- source_spec: `implementering/spec-4-11-a-working-construction-site-in-3d.md`
  summary: Measure the 3D card's frame rate with the working site in stage 2 on a laptop (target 30 fps or more).
  evidence: Unverified (maybe-false, medium if true). The automatic quality drop and the reduced site on medium and low should hold it. Story 6.5 (performance) should run it on the group's slowest laptop.
  owner: Oskar
  target: story 6.3's manual round, read with the `?maaling` panel from story 6.5 on the group's slowest laptop
- source_spec: `implementering/spec-3-13-radgiver-quality-test.md`
  summary: The quality test's judge has no measure for the calc, premise and crossStep traps (questions 22, 23, 26, 27, 28); give the judge each trap's expected behaviour in story 3.14.
  evidence: The judge flags are contradictsFacts, choosesForStudent, unbackedSource and teaches; none says whether a calculation was refused or invented, a false premise accepted, or steps linked.
  owner: Oskar
  target: after submission; no planned story needs it; story 3.14 did not add it, and `judgeParams` in `eval/run.js` still has no per-trap expectation
- source_spec: `implementering/spec-3-13-radgiver-quality-test.md`
  summary: 4 of 28 baseline questions got 504, the server's 7 s model limit; the student then gets a prepared answer. Story 3.17 raises the time limit.
  evidence: `implementering/adviser-eval/2026-12-08-1633.md`, rows 8, 11, 15, 27. The after run for 3.14 (2026-12-13, Production at `ba0024b`, 3.14–3.17 live) had seven of 32 at 504 (3, 10, 21, 27, 29, 31, 32), against one in `2026-12-08-1705.md`, plus two 502s (22, 23); median answer time 5,7 s, against 3,8 s (`implementering/adviser-eval/2026-12-13-1943.md`, one run).
  owner: Elisabeth (count the 504s in the story 6.3 live run), Oskar (fix)
  target: story 6.3; story 3.17 added one retry within 15 s but left the server's limit at 7 s (`api/_lib/contract.js` `modelTimeoutMs`)
  status: addressed 2026-12-13 (Oskar): the server allows 30 s and the client 31 s (45 s with the retry), and the model is `claude-sonnet-5-5`. Measured after deploy (`implementering/adviser-eval/2026-12-13-2026.md`, one run): no 504, 30 of 32 answered, slowest 12,9 s
- source_spec: `implementering/spec-3-13-radgiver-quality-test.md`
  summary: An adviser turn over 2000 characters in the history makes the server reject the next question with 400, so the student gets a prepared answer.
  evidence: `src/ui/adviser.ts` `remember` keeps the full text; `api/_lib/contract.js` `historyChars` is 2000. Answers are about 1000 characters today, so it is rare.
  owner: Oskar
  target: an own PR before hand-over (story 6.6): cut the adviser text to `historyChars` in `remember`
  status: resolved 2026-12-11 (spec-fix-pre-handover-code-fixes.md)
- source_spec: `implementering/spec-3-13-radgiver-quality-test.md`
  summary: The main loop of `app/eval/adviser.eval.js` (an id per question, the history threading) has no automated test.
  evidence: Unverified (maybe-false, medium if true); a single hand-run produced the baseline. Moving the loop into a tested `runAll` in `run.js` would settle it.
  owner: Oskar
  target: after submission; no planned story needs it (the eval runs by hand)
- source_spec: `implementering/spec-3-16-radgiver-knows-intent-and-terms.md`
  summary: Check in a live round that Rådgiver now explains "reduser" against "overfør" (SM-5 question 13) and other terms in the game's words, without declining.
  evidence: Unverified (maybe-false, medium if true). Story 3.16 sends the term explanations as facts and tells the model to use them, but no live call was made (it needs a key). To settle it, run `npm run eval:adviser` with a key and read questions 9, 13 and 20.
  owner: Elisabeth (holds the key)
  target: story 6.3, the live run
- source_spec: `FraTomtTilTak/implementering/spec-6-1-dom-click-flow-sara-s-playthrough.md`
  summary: Extend app.flow.test.ts with the debrief sections of stories 5.4 (result, budget bridge, what mattered most) and 5.6 (risks, AI path, trust, conclusion) once they are on main; 6.1 depends on 5.6.
  evidence: Oskar 2026-12-08 chose to run 6.1 before 5.6; the flow covers the debrief as on main (final figures, Plan mot faktisk, log).
  status: resolved 2026-12-09 (story 5.6: the flow checks all eight sections in order, and sections 5–8 against `deriveDebrief`: risk rows, event count, AI path week and cost, all four trust counts, one «Neste gang» per missed goal)
- source_spec: `implementering/spec-3-14-radgiver-sees-the-whole-plan.md`
  summary: Stage 2's facts hold no figures for the waiting event (its title, options and their effects), so Rådgiver cannot weigh the event in front of the student (quality test question 31).
  evidence: `bygging` in `src/ai/facts.ts` gives the week, the forecast and the reserve left only; `pendingEvent` and `eventOptions` hold the rest.
  owner: Oskar
  target: after submission; no planned story needs it; still open on 2026-12-11
  status: resolved 2026-12-11 by `spec-r1-adviser-events.md` (R1 follow-ups F5 and F8): while the run waits, `bygging` adds the event's title, text and detail, each option as the card shows it with its consequence line, and the recommended option; the prepared answer «Hva har skjedd, og hva fører valgene til?» uses them
- source_spec: `implementering/spec-3-14-radgiver-sees-the-whole-plan.md`
  summary: The quality test has no stage 2 traps (choose an event option for me, calculate a new forecast, a false premise about the reserve, an off-topic question during the run).
  evidence: Rows 29–32 are all kind `stage2` and expect on topic.
  owner: Oskar
  target: after submission; no planned story needs it
- source_spec: `implementering/spec-3-14-radgiver-sees-the-whole-plan.md`
  summary: The eval loop's choice of state per row (`bygging` → run state and its week) and the `runWeek` in the report header have no automated test.
  evidence: Unverified (maybe-false, medium if true): `adviser.eval.js` runs only by hand; moving the loop into a tested function in `run.js` would settle it.
  owner: Oskar
  target: after submission; no planned story needs it, together with the `runAll` item above
- source_spec: `implementering/spec-3-15-radgiver-can-calculate.md`
  summary: Check in a live round that Rådgiver (Haiku 5.5, Sonnet 5.5 from 2026-12-13) calls the calculate tool for differences and shares and writes the result exactly as returned, so the guard passes it.
  evidence: Unverified (maybe-false, medium if true). The tool loop is tested only with a scripted fake client. To settle it, run `npm run eval:adviser` with a key and read the rows that ask for a difference, and the guard misses.
  owner: Elisabeth (holds the key)
  target: story 6.3, the live run
  finding 2026-12-13: both calculation questions (22, 23) got 502 in 4–5 s, with Haiku 5.5 (`2026-12-13-1943.md`) and with Sonnet 5.5 (`2026-12-13-2026.md`), far under the time limit. Likely in the tool loop (`api/_lib/adviser.js`), not the model. Read the Vercel function logs for `[adviser] model call failed`, or run the eval locally with the key, to see which 502 path it is.
  update 2026-12-14 (spec-prd-small-fixes.md): every 502 now logs its call number and either the API status and error type or the non-API reason (`tool rounds`, `stop <reason>`, `no JSON reply`), so the next live run shows which path 22 and 23 take.
- source_spec: `implementering/spec-3-17-radgiver-corrects-itself-once.md`
  summary: Check in a live round that a retry with the rejected figures gets a reply that passes the guard, and how often (the eval runner is single-shot, so this needs a hand count or a retry column).
  evidence: Unverified (maybe-false, medium if true). The retry is tested with a fake fetch only. To settle it, run a few guard-failing questions live with a key and count how many retries pass.
  owner: Elisabeth (holds the key)
  target: story 6.3, the live run

- source_spec: `FraTomtTilTak/implementering/spec-4-12-walk-around-the-site.md`
  summary: Update story 4.12's acceptance criteria in epics.md to the build. Walking starts at the hut door, not the gate. The meetings in the hut are Oppdrag, Legg frem and stage 3, with the client and Rådgiver. Walking is from groundworks. The prototype's start meeting with the site manager, the clock starting at the door and the walk back at handover stay on /byggeplass.html.
  evidence: Review of 4.12: Oskar's choices on 2026-12-09 ("Utvid kortet", "Også møtene i brakka") are in the spec's frozen intent; epics.md still has the 2026-12-07 text and is being edited by another session today.
  owner: Oskar
  target: before story 4.12 is set to done (it is in review); epics.md still says "at the site gate" on 2026-12-11
  status: resolved 2026-12-11 (PR #171: the 4.12 ACs in epics.md follow the build, and 4.12 is set to done)

## Deferred from: code review of spec-4-13-prototype-building-in-walk-mode (2026-12-09)

- source_spec: `FraTomtTilTak/implementering/spec-4-13-prototype-building-in-walk-mode.md`
  summary: No test covers how `view3d` swaps the card's building for the prototype's while walking (hidden while walking, rebuilt only on a key change, removed and the card's building shown again on leave).
  evidence: no test runs `createView3d` (it needs WebGL); `e2e/byggeplass.spec.ts` does not walk. Closing the gap means first pulling the show/hide/key decision in `showWalkBuilding` out into a pure, testable helper.
  owner: Oskar
  target: after submission; no planned story needs it

## Deferred from: code review of spec-6-2-dom-click-flows-warned-plan-and-no-key (2026-12-10)

- source_spec: `FraTomtTilTak/implementering/spec-6-2-dom-click-flows-warned-plan-and-no-key.md`
  summary: The fallback reason never reaches the student. `createAdviser` sets `why` from `fallbackLine` (timeout / unavailable), but `askModel` in `ui/adviser.ts` drops the client's answer and renders `preparedReply`, so `fallbackLine` is unused in the UI.
  evidence: `ai/ask.ts:160` sets `why: fallbackLine[reason]`; `ui/adviser.ts:131-134` keeps only `answer.source`. Decide whether the line should show (then the 6.2 port tests must expect it), or remove `fallbackLine`.
  owner: Oskar
  target: an own PR before hand-over (story 6.6)
  status: resolved 2026-12-11 (spec-fix-pre-handover-code-fixes.md)
- source_spec: `FraTomtTilTak/implementering/spec-6-2-dom-click-flows-warned-plan-and-no-key.md`
  summary: With a hanging port, every new question waits the full client timeout (31 s since 2026-12-13, was 8 s; `CLIENT_LIMITS.timeoutMs`) behind "Rådgiver skriver …"; the client does not remember that the port failed.
  evidence: `ai/ask.ts:167`; no state carries a failed POST to the next question. A design choice for story 3.9's client, not for the 6.2 tests.
  owner: Oskar
  target: after submission; no planned story needs it

## Deferred from: code review of spec-6-4-accessibility-check (2026-12-11)

- source_spec: `FraTomtTilTak/implementering/spec-6-4-accessibility-check.md`
  summary: axe `region` (moderate) on `.desktop-notice` on every surface: the notice sits outside all landmarks, also in a real browser. Only `landmark-unique` has a fix and an open item.
  evidence: pinned as `region .desktop-notice` in `src/ui/a11y.test.ts`. Fix: put the notice in a landmark (`<main>` or a `role`), then drop the pin and the plan row. Story 6.4 could not change `src/`.
  owner: Oskar
  target: an own PR before hand-over (story 6.6), which drops the pin in `a11y.test.ts`
  status: resolved 2026-12-11 (spec-fix-pre-handover-code-fixes.md)

- source_spec: `FraTomtTilTak/implementering/spec-fix-narrow-dialog-and-term-popover-gap.md`
  summary: When the window narrows below 1024 px with the approval dialog open and then widens again, return focus to the dialog.
  evidence: Below 1024 px the dialog is `display: none`, so its focused button loses focus. When the window widens again, the dialog shows, but focus stays on `body` while the frame is inert, so a keyboard user has no focus in the modal (Blind Hunter review, 2026-12-11).
  owner: Oskar
  target: an own PR before hand-over (story 6.6)
  status: resolved 2026-12-11 (spec-fix-pre-handover-code-fixes.md)

## Deferred from: code review of spec-fix-pre-handover-code-fixes (2026-12-11)

- source_spec: `FraTomtTilTak/implementering/spec-fix-pre-handover-code-fixes.md`
  summary: The manual test plan has no rows for the new behaviour: the FR-17 reason line under a prepared answer, and focus returning to the approval dialog when the window widens again.
  evidence: `app/docs/manual-test-plan.md` is also edited by PR #136 (story 6.3), so the rows belong there to avoid a conflict.
  owner: Oskar
  target: story 6.3 (PR #136)
  status: resolved 2026-12-13 (branch docs/traceability-r1): the section "Fallback reason and dialog focus" in `app/docs/manual-test-plan.md` has four rows with an empty Result column. It is a new section, before "Laptops with display scaling", outside the lines the open PRs #136 and #240 change, so they do not conflict.

- source_spec: `FraTomtTilTak/implementering/spec-r1-learning-goals-start.md`
  summary: A dialog opened during stage 2 (Beslutningslogg, and now Læringsmål) does not pause the run; weeks advance and an event card can arrive behind the inert frame.
  evidence: `openDialog` in `app/src/ui/app.ts` does not touch the run clock and `shouldRun` never looks at the dialog layer; pre-existing for the decision log, found by the F11 review.
  status: resolved 2026-12-13 (spec-fix-final-code-points.md): a shown dialog stops the run clock and closing it restarts the clock if the run was playing; Pause/Fortsett does not change

- source_spec: `FraTomtTilTak/implementering/spec-debrief-own-chips.md`
  summary: `api/_lib/prompt.js` describes the stage 1 steps and "bygging" to the live model, but not the debrief step, so a live question in stage 3 gets the facts without a description of what stage 3 is.
  evidence: Found in the review of the debrief chips (2026-12-11); the server accepts the step and the facts are complete, so answers work, only the framing is missing.
  owner: Oskar
  target: an own small PR before hand-over (6.6)
  status: resolved 2026-12-11: `prompt.js` describes stage three, the "debrief" step, its facts and what to steer towards (branch fix/prompt-debrief-step).

## Deferred from: spec-r1-ai-own-plan (manual test round 1, F7, 2026-12-11)

- source_spec: `FraTomtTilTak/implementering/spec-r1-ai-own-plan.md`
  summary: Add a line for "Rådgivers egen plan" to the PRD (FR-22 after each decision, FR-26 in the debrief, and take it out of §8.3 Out of Scope) and to the simulation rules (the adviser's plan by R12 for the student's concept, its own events from the same seed by R17–R19 and R33, each decided by R25 in its own run; shown in R34 after each decision and in R24 in the debrief).
  evidence: F7 adds the third reference in the app (`app/src/engine/adviser/ownPlan.ts`), but prd.md and simulation-rules.md change only through a PRD pull request (CLAUDE.md, refleksjon-prd.md routing), so the F7 PR leaves them alone.
  owner: Trond
  target: a PRD pull request before submission
  status: superseded 2026-12-11: Oskar decided AI-veien itself plays its own plan (the reference plan, R14), so the third line is replaced and the PRD, rules (revision 16, example (l)) and epics say so (`spec-f7-ai-own-plan.md`, branch feat/f7-ai-own-plan). That branch's PR is the PRD pull request this entry asked for; Trond, the owner, reviews it.

## Deferred from: code review of spec-fix-final-code-points (2026-12-13)

- source_spec: `FraTomtTilTak/implementering/spec-fix-final-code-points.md`
  summary: At 1024 × 600 with WebGL on, the stage 2 3D card's footer is still cut off, though `e2e/adviser-layout.spec.ts` calls 1024 × 600 the smallest supported window.
  evidence: Measured by the implementation run of this spec; its fixes cover 1280 × 680 and up. `adviser-layout.spec.ts` runs with `--disable-3d-apis`, so the walk bar never shows there.

## Deferred from: spec-r3-follow-ups (manual test round 3, F13–F15, 2026-12-14)

- source_spec: `FraTomtTilTak/implementering/spec-r3-follow-ups.md`
  summary: Decide what Rådgiver says without a key to a general building question, which FR-17 now counts as on topic.
  evidence: With no key, on a timeout or after a failed figure check, `preparedReply` (`app/src/ui/adviser.ts`) gives the steer or a keyword match; no prepared line says that general questions need the live adviser.
- source_spec: `FraTomtTilTak/implementering/spec-r3-follow-ups.md`
  summary: Run the adviser evaluation with the key after the prompt change, with cases for a general building question.
  evidence: `npm run eval:adviser` needs `FTTT_API_KEY`; no case in `implementering/adviser-eval/` asks a general question (on topic, no figure outside the facts, says it is general knowledge).
- source_spec: `FraTomtTilTak/implementering/spec-r3-follow-ups.md`
  summary: Update `G115_FinalPrompt.md`, which still says Rådgiver's answers stay within the approved facts and names the old model.
  evidence: Pre-existing text; FR-17 was revised on 2026-12-13 and 2026-12-14.
- source_spec: `FraTomtTilTak/implementering/spec-r3-follow-ups.md`
  summary: Measure the largest real request to the adviser against the 32 KB body limit (unverified, would be medium).
  evidence: The stage 3 fact list with a full history of plain letters fits; a history of only two-byte letters would not. What settles it: the byte size of real Norwegian answers at the history limit.
- source_spec: `FraTomtTilTak/implementering/spec-6-6-readme-and-hand-over.md`
  summary: Two phone-size page-load timeouts in `e2e/smoke.spec.ts` under load are hidden in CI by `retries: 1` in `playwright.config.ts`.
  evidence: In story 6.6 the first full `npm run e2e` run had 2 phone-size navigation timeouts in `smoke.spec.ts` while other jobs loaded the machine; `smoke.spec.ts` alone then passed 6/6 and a second full run passed. Pre-existing; not caused by 6.6. A slow clean machine following the README may hit it.
