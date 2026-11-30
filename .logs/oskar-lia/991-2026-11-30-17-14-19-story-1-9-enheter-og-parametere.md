# Story 1.9: enheter, parameterfil og referanser

## 2026-11-30 kl. 17:14 — Oskar Lia

### Oppgave
Oskar ba om `git pull` og ville deretter bygge story 1.9–1.11 selv, med 1.9 først. Trond var ikke tilgjengelig.

### Plan
- Hente siste versjon og se hva Elisabeth og Hedda hadde gjort (PR #13–#21: 1.5, rådgiver med Claude Haiku, 1.7 Biome, 1.8 CI, 2.2 app-skall).
- Kjøre story 1.9 med `bmad-build` på branchen `feat/1-9-units-params-references`. Spec: [spec-1-9](../../FraTomtTilTak/implementering/spec-1-9-units-parameter-file-and-references.md).
- Review med tre subagenter (Blind Hunter, Edge Case Hunter, Verification Gap), som Oskar valgte.

### Resultat
- Commit `d409f69` på `feat/1-9-units-params-references`, ikke pushet.
  - `src/engine/units.ts`: `roundDiv` og `floorDiv`, halv bort fra null, bare trygge heltall.
  - `src/engine/data/params.ts`: S1–S43 og R10 i heltallsenheter, med kilde og flagg.
  - `src/engine/data/references.ts`: de seks prosjektene i addendum §2.
- Testene leser `simulation-rules.md` og addendumet. En ny S-id, et nytt prosjekt eller et endret tall i R10 gir rød test (sjekket med mutasjon av E5-kostnaden).
- Review: 16 funn. 11 er rettet, 3 er utsatt til `deferred-work.md` (S-verdier i §2.1 pinnes i 1.11, siteringsdata for rådgiveren, testunntak i 1.10s renhetsskanning), og 2 er avvist. Verification Gap sjekket alle verdier for hånd, og de stemte.
- Verifisert: 33 nye tester og build er grønne. I en LF-utsjekk er lint ren.
- Funnet på Windows: CRLF gir 47 lint-feil, og `lint.test.ts` feiler på bakoverskråstrek i filstier. Problemet finnes også på `main`, men ikke i CI. Begge er notert i `deferred-work.md`.
- Sprintstatus: 1.9 er `review`.

### Åpne punkter
- Push branchen og opprett PR for story 1.9. Et annet medlem må godkjenne, og CI må være grønn.
- Windows-oppsett: `.gitattributes` med `* text=auto eol=lf`, og skråstrek-normalisering i `src/lint.test.ts`, slik at lint og tester går på Windows.
- Story 1.10 og 1.11 er neste. Renhetsskanningen i 1.10 må hoppe over `*.test.ts`.
