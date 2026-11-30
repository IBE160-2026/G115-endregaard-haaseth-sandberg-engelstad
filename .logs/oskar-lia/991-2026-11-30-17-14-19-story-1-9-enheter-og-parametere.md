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

## 2026-11-30 kl. 17:39 — Oskar Lia

### Oppgave
Oskar ba om å pushe 1.9, gå videre til story 1.10 og fikse Windows-oppsettet («fiks nr 2»).

### Plan
- PR for 1.9. Bygge 1.10 med `bmad-build` på `feat/1-10-seeded-table-and-purity`, oppå 1.9. Spec: [spec-1-10](../../FraTomtTilTak/implementering/spec-1-10-seeded-table-and-purity-checks.md).
- Lage Windows-fiksen i en egen worktree fra `main`, så den ikke blander seg med 1.10.

### Resultat
- **PR #22 (1.9)** er åpnet.
- **PR #23 (Windows):**
  - Endringer: `.gitattributes` med `* text=auto eol=lf`, og `src/lint.test.ts` gjør om `\` til `/` i Biome-outputen (`29fb6de`).
  - Testet i en fersk utsjekk på Windows: lint ren, 122/122 tester, build OK.
  - Etter fletting må hvert medlem kjøre `git rm -r --cached -q .` og `git reset --hard` én gang, med alt committet først.
- **PR #24 (1.10):** `a3c413f`, med base `feat/1-9-units-params-references`.
  - `draws.ts`: seed 115 gir eksempel (i).
  - Renhetsskanning og importskanning med felles hjelpefunksjoner i `app/test/scan.ts`.
  - `FallbackReason` er flyttet til `content`.
  - Review: 17 funn, 14 rettet og 3 avvist. Begge skanningene ble røde på ekte filer under mutasjonstest.
  - 208 tester grønne. De 4 røde er de kjente Windows-testene som #23 retter.
- **Uhell:** en mislykket `git stash push` gjorde at `git stash pop` hentet fram Oskars gamle stash fra 29.10. Det ble ryddet opp med Oskars ja. Stashen er intakt, og ingen filer gikk tapt.

### Åpne punkter
- Flett i rekkefølgen #22 → #24 (bytt base til `main`) og #23 uavhengig. Etter #23: ny utsjekk på hver Windows-maskin.
- Story 1.11, regneeksemplene som tester, er neste.

## 2026-11-30 kl. 17:54 — Oskar Lia

### Oppgave
Oskar ba om å flette og pushe, og så starte story 1.11.

### Plan
- Flette #22 → #23 → #24, med basen på #24 byttet til `main` og grønn CI på alle tre.
- Story 1.11 med `bmad-build` på `feat/1-11-worked-examples-as-tests`. Spec: [spec-1-11](../../FraTomtTilTak/implementering/spec-1-11-worked-examples-as-tests.md).

### Resultat
- **Fletting:** #22, #23 og #24 er flettet (`main` = `2fda0a9`).
- **Ny utsjekk med LF på Oskars maskin ble stoppet av sikkerhetssperren** (`git reset --hard`). Oskar kjører den selv.
- **PR #25 (story 1.11), `6f8f604`:**
  - Testdata for regneeksemplene (a)–(k). Hvert MNOK-beløp sjekkes mot teksten i §4.
  - R15 kjører, og de 102 svarene er `it.todo`.
  - Dekningstest der bare tester som faktisk kjører, teller. `pending` har 32 regler og en øvre grense.
  - R1, R3, R5 og R11 er satt tilbake på `pending`.
  - Review: 18 funn. 15 rettet, 1 utsatt og 2 avvist.
  - 229 tester grønne og 102 todo, i en LF-utsjekk. Lint og build er OK.

### Åpne punkter
- Flett PR #25 (1.11) når en i gruppa har godkjent.
- Oskar sjekker ut på nytt med LF: `git rm -r --cached -q .` og `git reset --hard`, med alt committet først.
- Neste i Epic 1: 1.12 (byggeklossmodellen) og 1.13 (risiko, reserve, mål og bånd).

## 2026-11-30 kl. 18:29 — Oskar Lia

### Oppgave
Oskar ba om å ta 1.12, og deretter 1.13 også, i stedet for at Hedda tok den. Han ville også starte subagenter på det som kunne gå samtidig.

### Plan
- 1.12 og 1.13 med `bmad-build`, stablet: `feat/1-12-building-block-model` oppå 1.11, og `feat/1-13-risks-reserve-targets-bands` oppå 1.12.
- En subagent skrev specen for 2.4 (3D-kortet) i en egen worktree (`scratchpad/wt-2-4`, branch `feat/2-4-3d-card`) og stoppet ved godkjenningen. Alt annet er blokkert av rekkefølgen mellom storyene.

### Resultat
- **PR #26 (1.12), `726f989`:**
  - `concept.ts` dekker R1–R9. Alle 20 konseptene i Appendix A stemmer, og R2–R9-svarene i (a), (b) og (c) kjører.
  - Testdataene bruker nå hele uker (`wk`/`tenths`).
  - Review: 14 funn. 12 rettet og 2 avvist.
- **PR #27 (1.13), `1e9b662`:**
  - `risks.ts` dekker R10–R12 og `targets.ts` R14 og R29, og R11-tabellen ligger i `params.ts`.
  - Hele R14-tabellen stemmer, og (a) trinn 5–7 og (j) stemmer.
  - Review: 19 funn. 17 rettet og 2 avvist.
  - `pending` er 19.
- **Tallene er dokumentets nye**, ikke de gamle i epics (Oskar bekreftet).
- **Spec for 2.4** er skrevet, men ikke committet. Den har fem åpne spørsmål og er over tokengrensen.
- **Uhell:** worktree-isoleringen for subagenten feilet på grunn av stien og la igjen en tom, låst worktree. Den er fjernet.

### Åpne punkter
- Flett i rekkefølgen #25 → #26 → #27 (bytt base til `main` underveis). Da er Epic 1 ferdig.
- Story 2.4: Oskar svarer på de fem spørsmålene og om specen skal deles. Specen ligger i `scratchpad/wt-2-4/FraTomtTilTak/implementering/spec-2-4-3d-card-with-a-parametric-building.md`.
- Si fra til Hedda at 1.13 er tatt.

## 2026-11-30 kl. 19:58 — Oskar Lia

### Oppgave
Story 2.4 (3D-kortet). Oskar valgte maks realisme uten for mye arbeid, altså alternativ B: fotoskannede CC0-materialer og en HDRI-himmel. Han ville se en skisse først, og ba så om commit og push.

### Plan
- Avklare valgene: realisme B, ytelse 2a, bare motordelen av testbranchen (3a, min vurdering etter Oskars ønske), felles moduler (4b), tom tomt (5a) og deling av specen.
- Rask prototype med ekte materialer, rendret i Edge uten vindu. Skissen ligger på skrivebordet: `3d-kort-skisse.png`.
- Bygge i worktreen `scratchpad/wt-2-4` på `feat/2-4-3d-card` fra `main`. Review med tre subagenter.

### Resultat
- **PR #30**, med `785a9ea` (story 2.4) og `1fd2bdd` (rettelser fra review).
- **Innhold:**
  - `ui/scene/{sceneState,materials,sky,building,card,view3d}.ts` og `content/scene.ts`.
  - 9 materialer fra ambientCG og en HDRI fra Poly Haven, 5,1 MB, alle CC0 og listet i `SOURCES.md`.
  - DESIGN.md (3D-paletten) og `docs/manual-test-plan.md`.
- **Sjekket i den bygde appen med `?ramme`:** tom tomt med himmel, materialer og grenselinje. `three` ligger i en egen fil som lastes ved behov.
- **Review:** 22 funn. 15 rettet, 2 utsatt og 5 avvist. 241 tester, lint og build er grønne.

### Åpne punkter
- PR #30 må godkjennes og flettes. Den er uavhengig av #25–#27.
- Story 2.5 kobler konseptvalget til 3D-kortet. Da vises bygget, og `building.test.ts` skal skrives.
- Egen story for å rydde opp i og hente fram igjen `world`, `props` og `cast`, også erstatning for `visuals` (står i `deferred-work.md`).
