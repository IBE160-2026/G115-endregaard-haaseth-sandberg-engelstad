# Story 2.8: Risiko og reserve-steget

## 2026-12-06 kl. 00:03 — Elisabeth-himolde

### Oppgave
Sette 2-7 til `done` i sprintstatus og bygge story 2.8 (Risiko og reserve-steget) med `bmad-build` (FR-10, FR-11, FR-12).

### Plan
- PR #46 for sprintstatus 2-7 `done` (branch `chore/sprint-status-2-7-done`). Den er flettet.
- Branchen `feat/2-8-risiko-og-reserve` ble laget fra den (`0e90faa`).
- Epic-konteksten var eldre enn `EXPERIENCE.md`, som ble endret i 2.7. Linjene om milepæler, og senere risiko og reserve, ble oppdatert for hånd («Edit freely»).
- Spec: [spec-2-8-risiko-og-reserve-step.md](../../FraTomtTilTak/implementering/spec-2-8-risiko-og-reserve-step.md). Elisabeths beslutninger:
  1. Hver risiko får en gruppe radioknapper, ett alternativ per rad med pris nå og effekt.
  2. Reserven fylles inn i to felt man skriver i.
- Implementert i økten, deretter review med tre agenter.

### Resultat
- Commit `2c960db`: `feat: Risiko og reserve step, story 2.8` (lokal, ikke pushet).
- Konseptets fire kjente risikoer vises med sjanse, del og konsekvens. Hvert tilbudte tiltak viser pris nå og hva som skjer hvis risikoen inntreffer. «Overfør» er skjult når c = 0, og ingenting er forhåndsvalgt.
- Reserven fylles inn i uker (0–999) og MNOK (opptil 3 desimaler, komma eller punktum). 0 er lov.
- *Risikoeksponering* vises i tabellen og i toppfeltet fra første gang steget åpnes.
- Når planen er komplett, vises plankostnad og planuke med reserve og bånd.
- «Neste: Legg frem» er sperret så lenge noe mangler, også via stegmenyen.
- Nye formater:
  - MNOK med 1–3 desimaler, slik at små beløp ikke vises som «0,0».
  - Uker med én desimal.
- Review ga 18 funn: 13 rettet, 5 avvist med begrunnelse.
  - Rettet blant annet: «1 5» godtas ikke lenger som 15 MNOK, «,5» godtas, riktig tastatur på mobil og enheten lest av skjermleser.
  - Introteksten nevner nå rigg og drift per uke.
  - Nye tester for toppfeltet etter at steget er forlatt, og for hvert alternativ mot `responseOutcomes`.
- `npm test`: 683 bestått. `npm run build` OK. `biome check` grønn på de endrede filene.
- Sprintstatus: `2-8-risiko-og-reserve-step: review`.

### Åpne punkter
- Pushe `feat/2-8-risiko-og-reserve` og lage PR. CI bekrefter lint.
- Sjekke Risiko og reserve i nettleseren etter radene 1–11 i `app/docs/manual-test-plan.md`.
