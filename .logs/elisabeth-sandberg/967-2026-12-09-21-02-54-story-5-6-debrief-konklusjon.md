# Story 5.6: debrief om risikoer, AI-sti, tillit og konklusjon

## 2026-12-09 kl. 21:02 — Elisabeth-himolde

### Oppgave
Ta story 5.6 og bygge den med `bmad-build`. Den ble avtalt til Trond 8. desember, men Elisabeth tar den etter avtale med ham.

### Plan
- Sjekket at ingen gren eller PR fantes for 5-6. Satte storyen til `in-progress` på grenen `feat/5-6-debrief-risks-ai-path-trust-and-conclusion` og åpnet draft-PR #142 (B5).
- `bmad-build` steg 1–2: bygget `epic-5-context.md` på nytt (den var eldre enn filene i `planlegging/`), undersøkte koden med en underagent og skrev specen.
- Spec: [spec-5-6-debrief-risks-ai-path-trust-and-conclusion.md](../../FraTomtTilTak/implementering/spec-5-6-debrief-risks-ai-path-trust-and-conclusion.md).

### Resultat
- Specen er godkjent og står som `ready-for-dev`. Commit c8a50b4 har med seg den nye epic 5-konteksten. Den er ikke pushet.
- Elisabeths beslutninger:
  - Specen beholdes hel, selv om den er rundt 2000 tokens.
  - *AI-tillit* viser tallene fra `trust()` slik koden er nå, med Heddas forslag til R27 (første alternativ når et bytte fjerner et senere valg).
- Fire nye seksjoner: *Risikoer*, *Din vei mot AI-veien*, *AI-tillit* og *Konklusjon*. Motoren endres ikke. Navn på læringsmålene og råd til «Neste gang» er hentet fra UX-mockupen (`demo-fra-tomt-til-tak.html:246`).
- Funn: AI-veien viser 173,690 fra motoren, ikke 173,800 fra regneeksempel (d), på samme måte som budsjettbroen.

- **Implementering** (samme økt): commit 3fe3acd.
  - En underagent implementerte etter specen. Tre reviewere (blind, edge-case, verification-gap) ga 19 funn. 7 ble rettet (blant annet test for andre tiltak enn «aksepter», grammatikk i AI-tillit, skjult hendelsestabell når ingen hendelser inntraff, og tilgjengelige navn på tabellene), og 12 ble avvist med begrunnelse i specens Review Triage Log.
  - Verifisering: 95 testfiler / 1661 tester grønne, build og check:bundle OK, e2e `stage2.spec.ts` (åtte seksjoner og axe) grønn. Specen er `done`, og 5-6 står som `done` i sprintstatus (B6).

### Åpne punkter
- Ta en manuell runde: spill til stadium 3 og les de fire nye seksjonene. Bare e2e og axe har sjekket dem.
- Avvist i reviewen, men verdt å ta opp med gruppa: læringsmålet heter «KI-råd bør veies» (fra mockupen), mens seksjonene heter «AI-…».
- Gruppa må fortsatt bekrefte R27-lesningen (første alternativ). Punktet står i `deferred-work.md` og i Heddas `issues.md`.

## 2026-12-09 kl. 22:23 — Elisabeth-himolde

### Oppgave
Sjekke om alt i story 5.6 er krysset av, kjøre `bmad-code-review` på 3fe3acd og rydde opp i det som trengs.

### Plan
- Kjørte verifiseringen fra specen: alle testene, build, check:bundle og e2e.
- `bmad-code-review` med fire reviewere (blind, edge-case, verification-gap, acceptance auditor) på `a6dbca9..3fe3acd`. Funnene ble verifisert mot koden og sortert under *Review Findings* i specen.

### Resultat
- Commit 8d4d7ad. Ingen brudd på akseptansekriteriene. Én beslutning og fire rettelser, alle gjort:
  - Elisabeths beslutning: fargen på «Inntraff» følger tiltaket. Gul (`badge-warn`) bare når risikoen var akseptert, nøytral (`badge-neutral`) når den var håndtert, og grønn når den ikke inntraff. Den nye fargen dekkes av en test.
  - Tester: nedlastingen av loggen kommer etter *Konklusjon* (AC1), S25-merknaden sjekkes slik den vises på siden (den gamle testen kunne aldri feile), og et regex-ledd som aldri kunne slå til, er fjernet.
  - `deferred-work.md` beskriver flow-testen riktig. Specen: notatet om import-syklus er rettet, `review_loop_iteration: 2`, og runde 1 er ført som utført.
- 7 funn er avvist med begrunnelse i specen.
- Verifisering: 95 testfiler / 1662 tester grønne, build og check:bundle OK, e2e 20 grønne og 12 hoppet over. Røyktesten for landingssiden på mobil feilet én gang under last før rettelsene, og besto når den ble kjørt alene.

### Åpne punkter
- Den manuelle runden i stadium 3 gjenstår fortsatt (står allerede i `issues.md`).
