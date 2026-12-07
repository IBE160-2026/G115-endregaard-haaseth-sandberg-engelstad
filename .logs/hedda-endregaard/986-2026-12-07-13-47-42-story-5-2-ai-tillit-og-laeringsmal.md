# Story 5.2: AI-tillit og læringsmål

## 2026-12-07 kl. 13:47 — Hedda Endregaard

### Oppgave
«lag story 5.2»: hvordan AI-en gjorde det (R27) og hvilke læringsmål studenten bommet på (R28), som motordata for debriefen.

### Plan
- Avhengighet: 5.1 (PR #76, ikke merget). Gren `feat/5-2-ai-trust-and-goals` fra `feat/5-1-budget-bridge`; PR-en går mot 5.1-grenen.
- Svar på Heddas spørsmål: 4.7 trenger ikke være ferdig før 5.1; den trengs før 5.7 og før debriefen viser en ekte gjennomspilling.
- Spec: [spec-5-2-ai-trust-and-learning-goals.md](../../FraTomtTilTak/implementering/spec-5-2-ai-trust-and-learning-goals.md). Ingen åpne spørsmål; studentens valg i stadium 2 sendes inn som valgte alternativer (id og `h`).

### Resultat
- Nytt: `engine/debrief/trust.ts` (R27: anbefalinger, fulgt, riktige, riktige ikke fulgt, én post per anbefaling) og `engine/debrief/goals.ts` (R28: de fire læringsmålene med hvilke valg som bommet).
- Eksempel (d): 9 anbefalinger, 1 fulgt, 7 riktige, 6 riktige ikke fulgt; tid, risiko og AI-råd bommet, ressurser ikke. E5 teller ikke (likt). Eksempel (c) og (f) stemmer. R27 og R28 er av `pending`; bare R31 står igjen.
- Gjennomgang: tre lag, 18 funn. 8 rettet; viktigst at «riktig»-sjekken regnet studentens senere valg feil etter et bytte (tung overtid). 10 avvist med begrunnelse i specens triagelogg.
- Ny lesning (forslag til gruppen): når et senere valg ikke finnes etter byttet, brukes hendelsens første alternativ. Ført i `deferred-work.md`.
- Verifisert: `npm test` 1056 tester grønne og 17 todo, `npm run build` og `npm run lint` rene.
- Sprintstatus: 5.2 → `review`. Commit `368f9de`. Grenen `feat/5-2-ai-trust-and-goals` er pushet (2026-12-07), og Claude har skrevet tittel og beskrivelse på norsk til PR-en mot `feat/5-1-budget-bridge`; Hedda oppretter den.

### Åpne punkter
- Opprette PR-en for 5.2 mot `feat/5-1-budget-bridge` (lenke: https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/compare/feat/5-1-budget-bridge...feat/5-2-ai-trust-and-goals?expand=1). Sjekk at base er `feat/5-1-budget-bridge`.
- Gruppen bekrefter lesningen av R27 når et senere valg ikke finnes etter byttet (`deferred-work.md`), før 5.6 viser tillitstallene.
- 5.2 merges etter PR #76 (5.1).
