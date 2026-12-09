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

### Åpne punkter
- Implementer 5.6 med `bmad-build` i en ny økt. Specen er `ready-for-dev`, så økten starter rett på koden.
- Gruppa må fortsatt bekrefte R27-lesningen (første alternativ). Punktet står i `deferred-work.md` og i Heddas `issues.md`.
