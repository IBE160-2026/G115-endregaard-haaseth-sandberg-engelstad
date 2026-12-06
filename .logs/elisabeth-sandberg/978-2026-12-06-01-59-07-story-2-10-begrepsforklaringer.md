# Story 2.10: Begrepsforklaringer på vanlig norsk

## 2026-12-06 kl. 01:59 — Elisabeth-himolde

### Oppgave
Sette 2-9 til `done` i sprintstatus og bygge story 2.10, begrepsforklaringer på vanlig norsk (NFR-9, UX-DR17), med `bmad-build`.

### Plan
- PR #50 setter 2-9 til `done` (branch `chore/sprint-status-2-9-done`).
- Branchen `feat/2-10-term-explanations` ble laget fra `f52f4dc`.
- Spec: [spec-2-10-term-explanations-in-plain-norwegian.md](../../FraTomtTilTak/implementering/spec-2-10-term-explanations-in-plain-norwegian.md). Elisabeths beslutninger:
  1. Markeringen skjer automatisk etter hver oppdatering av skjermen.
  2. Hvert kort regnes som en egen flate.
- Jeg implementerte i økten, og tre agenter gjorde review.

### Resultat
- Commit `44a513d`: `feat: term explanations in plain Norwegian, story 2.10`. Den er lokal og ikke pushet.
- `src/content/terms.ts` har korte forklaringer på vanlig norsk for BTA, BRA, %BYA, kritisk linje, CLT, reserve, rigg og drift og MNOK.
- **Markering:** Første forekomst av hvert begrep på hvert kort får stiplet understrek. Kortene er toppfeltet, skjemaet, konsekvenstabellen, Gantt-kortet og dialogen.
- **Forklaringsboksen:**
  - Den åpnes når musepekeren er over begrepet eller begrepet har fokus.
  - Den blir stående mens musepekeren er over den, og Esc lukker den.
  - Skjermleseren får forklaringen som beskrivelse av begrepet.
- **Begrep inne i en valgknapp** (for eksempel «Massivtre (CLT)»):
  - Begrepet kan ikke få fokus, og et klikk på det endrer ikke valget.
  - Valgknappen får beskrivelsen og åpner boksen når den får fokus.
- **Kritisk linje:** «Alle hoveddelene ligger på kritisk linje …» står nå synlig under Gantt-diagrammet, både på Tidsplan og Legg frem.
- **Review:** 25 funn. 18 er rettet, 6 avvist med begrunnelse og 1 utsatt.
  - Et klikk på CLT valgte bæresystemet. Det er rettet.
  - Begrepene i dialogen kunne ikke nås med tastatur. Det er rettet.
  - «Kritisk linje» var bare markert i en lukket tabell. Det er rettet.
  - Boksen forsvant når musepekeren ble flyttet over den. Det er rettet.
  - Testene sjekker nå med mutasjon at radene i tabellen ikke skrives om unødvendig.
- **Sjekket:** `npm test` ga 715 beståtte tester, og `npm run build` er OK.
- **Ikke sjekket:** Biome er fortsatt blokkert lokalt, så lint og formatering er ikke kjørt.
- Sprintstatus er `2-10-term-explanations-in-plain-norwegian: review`.

### Åpne punkter
- Pushe `feat/2-10-term-explanations` og lage PR. CI bekrefter lint.
- Sjekke begrepsforklaringene i nettleseren etter radene 1–11 i `app/docs/manual-test-plan.md`, også med skjermleser.
- Når 2.10 er flettet, er alle storyene i Epic 2 ferdige. Retrospektiv er valgfritt.
