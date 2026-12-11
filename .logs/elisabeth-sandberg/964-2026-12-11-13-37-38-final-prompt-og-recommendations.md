# Final prompt og recommendations

## 2026-12-11 kl. 13:37 — Elisabeth-himolde

### Oppgave
- Gå gjennom prosjektet: hva bør utbedres, og hva bør sjekkes eller avklares før innlevering.
- Oppdatere `G115_FinalPrompt.md` og `G115_Recommendations.md`, så de beskriver *Fra tomt til tak* og ikke v0.5.

### Plan
- Gjennomgangen bygde på `sprint-status.yaml`, `deferred-work.md`, `issues.md`, refleksjonsfilene og de åpne PR-ene, og på `npm test`, `build`, `check:bundle` og `lint` kjørt på `main`.
- FinalPrompt ble skrevet om med de samme ti delene som før:
  - tallene fra `simulation-rules.md` og `prd.md`;
  - tekstene i grensesnittet fra `app/src/content/`;
  - strukturen fra `app/src/` og `app/api/`.
- Recommendations fikk en ny seksjon øverst. De eldre seksjonene står uendret.
- Hver fil fikk sin egen branch og PR mot `main`.

### Resultat
- **Gjennomgangen:**
  - `main` er grønn: 1663 tester bestått, bygget går, `check:bundle` er ren og CI er grønn.
  - Største hull:
    - Refleksjonsrapporten er bare et skjelett.
    - README sier at appen ikke er bygd.
    - Brukertestene (6.3 og 6.5) er ikke kjørt.
    - Gruppebeslutningene A8/B2, F-3 og A1 står åpne.
- **Lint lokalt:** fem filer i `app/api/` og `app/assets/icons/` har CRLF i arbeidskopien, mens indeksen har LF. Det er ikke en kodefeil.
- **PR #152** (`docs/final-prompt-fra-tomt-til-tak`, `e50c8c1`): `G115_FinalPrompt.md` beskriver nå *Fra tomt til tak* slik appen er bygd per 2026-12-11, med en liste over det som står åpent.
- **PR #153** (`docs/recommendations-2026-12-11`, `4ffdb9a`): ny seksjon «Fra tomt til tak – 2026-12-11» med åtte anbefalinger knyttet til kriteriene i sensorveiledningen. Det er bare lagt til tekst; ingenting som sto der, er endret.
- **Funnet underveis:**
  - Story 3.10 er `done` i specen, men mangler i `sprint-status.yaml`.
  - Epic 2 og 3 står som `in-progress` selv om alle storyene er ferdige.
- Ingen tester ble kjørt etter endringene, fordi de bare gjelder tekst.

### Åpne punkter
- Få PR #152 og #153 gjennomgått og flettet. Gruppa bør se over formuleringen om arbeidsfordelingen i punkt 7 i #153.
- Rette sprint-status: legge inn 3-10, og sette epic 2 og 3 til `done`.
- Rette CRLF i arbeidskopien: slett de fem filene og kjør `git checkout -- .` i `FraTomtTilTak/app`.
