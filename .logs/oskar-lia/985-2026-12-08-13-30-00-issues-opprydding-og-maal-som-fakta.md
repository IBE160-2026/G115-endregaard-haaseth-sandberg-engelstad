# Issues-opprydding og mål som fakta

## 2026-12-08 kl. 13:30 — Oskar Lia

### Oppgave
Oskar: «la oss rydde i issues. Å starte på epics 6 er ikke hensiktsmessig. Hvilke issues har oppstått og hva er valgene vi må ta for å løse de». Deretter valgte han å gi hvert steg målene fra Oppdrag som fakta, slik at guarden ikke forkaster gode live-svar.

### Plan
- Sjekke hvert åpne punkt i `issues.md` mot repoet, GitHub (PR-er, CI, sprint-status) og live-runden i `FraTomtTilTak/implementering/b7-sm5-live-round-2026-12-07.md`.
- Lukke de punktene som har bevis, og legge fram valgene for resten.
- Bygge den valgte løsningen som en egen story (`bmad-build`), i en egen worktree.

### Resultat
- En annen økt hadde allerede lukket presentasjonspunktene samme dag («gruppas valg er gjeldende»).
- Lukket fem punkter med bevis:
  - B3 er `done` i sprint-status.
  - `deploy.test.js` har vært grønn i 15 CI-kjøringer.
  - Chips i stadium 2 er slått sammen med punktet om skjermbildene.
  - «4.10/4.11 venter» er utdatert, siden 4.10 er i gang i PR #104.
  - Oppdiktede kilder: runde B viser ingen.
- Nytt funn fra runde B: etter 3.11 forkaster guarden 3–4 av 20 svar. Modellen bruker målene fra Oppdrag (uke 67, 171,0 MNOK), men guarden sjekker bare mot faktaene i steget spørsmålet stilles i.
- Andre valg som ble lagt fram uten svar: chips og småfeil i stadium 2, små skjermer, `world`/`props`/`cast` og Bårds `technology.md`.

- Story 3.12 (`feat/targets-as-facts-every-step`): hvert steg får målet for budsjett (MNOK og kroner), målet for ferdigstillelse og grensen for «Litt over» som fakta i `ai/facts.ts`. F-1 er rettet: høydefaktaen heter «Høyde med én etasje over høydegrensen». Linja i `prompt.js` om faktaene er oppdatert. Blind review: 11 funn, 7 rettet, 2 avvist som feil, 2 avvist som ubetydelige (se specen `spec-3-12-targets-as-facts-on-every-step.md`). 1335 tester grønne; lint, tsc og build er rene.
- Avveiningen: guarden sjekker tall, ikke enheter, så målenes tall (67, 171, 5) godtas nå i alle steg.

### Åpne punkter
- Neste live-runde: sjekk at spørsmål 1, 4 og 5 ikke forkastes lenger; spørsmål 11 forkastes fortsatt med vilje.
