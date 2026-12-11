# README: status og nøkkel per miljø

## 2026-12-11 kl. 19:14 — Elisabeth-himolde

### Oppgave
Gjennomgang av hva som gjenstår før ferdigstillelse, deretter: oppdatere README linje 21 og 61 slik at de stemmer, og logge at story 4.14 utgår hvis den har kommet inn.

### Plan
- Sjekke `origin/main`, åpne PR-er, sprint-status og G115-filene for det som gjenstår.
- Rette README-ens status (linje 21) og nøkkelavsnittet (linje 61) i en egen PR fra `origin/main`.
- Lete etter story 4.14 i `epics.md`, sprint-status, greiner, PR-er og commits.

### Resultat
- PR #180 (`docs/readme-status-and-key`, commit `docs: README status and key per environment as they are now`):
  - Linje 21: appen er bygget, epic 0–5 er done, 6.3 og 6.6 pågår, v0.5 er fjernet i story 1.6 og ligger som tag `v0.5`.
  - Linje 61: `FTTT_API_KEY` ligger i Production og Preview, ikke Development (F-3, avgjort 2026-12-11).
  - «Without a key»-avsnittet og motor-setningen («will live» → «lives») rettet så README-en ikke motsier seg selv.
- Retro-punktene B5 og B6 satt til `done` i `sprint-status.yaml` som innført (samme PR, commit `e965158`).
- Story 4.14: finnes ikke noe sted (ikke i `epics.md`, `sprint-status.yaml`, greiner, PR-er eller commits; siste i epic 4 er 4.13). Ingenting å logge som utgått.
- Gjennomgangen fant fortsatt utdatert tekst i `G115_FinalPrompt.md` (linje 165, 284, 287), `G115_Recommendations.md` (punkt 3, 4, 6, «1663 tests») og `G115_Refleksjonsrapport.md` linje 85. Ikke rettet i denne økten.

### Åpne punkter
- Rette utdatert tekst i `G115_FinalPrompt.md`, `G115_Recommendations.md` og `G115_Refleksjonsrapport.md:85` (4.12 i review, F-3 åpen, 1663 tester).
- Lese og godkjenne de endelige svarene i `refleksjon-prd.md` (kolonnen «Read and approved»).
- Skrive egen 7.4 i `G115_Refleksjonsrapport.md`.
