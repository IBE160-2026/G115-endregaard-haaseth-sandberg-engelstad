# Story 5.3: hvilke beslutninger betydde mest

## 2026-12-07 kl. 14:01 — Hedda Endregaard

### Oppgave
«lag story 5.3»: rangering av studentens beslutninger etter betydning (R30) og merket «liten betydning» (S43), som motordata for debriefen.

### Plan
- Avhengigheter: 1.5 og 5.1. Gren `feat/5-3-decision-impact` fra `feat/5-2-ai-trust-and-goals` (PR #77, ikke merget), fordi 5.1–5.3 endrer de samme filene; PR-en går mot 5.2-grenen.
- AD-9 og akseptkriteriene sier hva som skjer når et byttet stadium 1-valg endrer hendelsene; ingen åpne spørsmål.
- Spec: [spec-5-3-decision-impact.md](../../FraTomtTilTak/implementering/spec-5-3-decision-impact.md).

### Resultat
- Nytt: `engine/debrief/impact.ts` — én rad per beslutning (etasjer, system, anslag, tiltak, reserve, hendelser) med kostnad og uker, rangert, topp tre merket, «liten betydning» under 0,900 MNOK og 3 uker. Tabellen i eksempel (k) stemmer rad for rad, og anslagsradene summerer til årsak 2 i broen.
- `trust.ts` (5.2) er omstrukturert uten endret oppførsel, så 5.2 og 5.3 deler logikken for å finne studentens valg igjen etter et bytte.
- Gjennomgang: tre lag, 13 funn. 7 rettet (fryste reserveobjektet til den som kalte, delt logikk, tester for systembytte, innleie, tung overtid, reservealternativet og grensene for «liten betydning», hendelsesindeks), 6 avvist med begrunnelse i specens triagelogg.
- Til gruppen (i `deferred-work.md`): reserveraden i R30 blir alltid 0, og fem lesninger av R30 er forslag.
- Verifisert: `npm test` 1073 tester grønne og 13 todo, `npm run build` og `npm run lint` rene.
- Sprintstatus: 5.3 → `review`. Commit `c58d5a1`. Grenen `feat/5-3-decision-impact` er pushet (2026-12-07), og Claude har skrevet tittel og beskrivelse på norsk til PR-en mot `feat/5-2-ai-trust-and-goals`; Hedda oppretter den.

### Åpne punkter
- Opprette PR-en for 5.3 mot `feat/5-2-ai-trust-and-goals` (lenke: https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/compare/feat/5-2-ai-trust-and-goals...feat/5-3-decision-impact?expand=1). Sjekk at base er `feat/5-2-ai-trust-and-goals`.
- Gruppen tar stilling til reserveraden i R30 (alltid 0) og lesningene av R30, før 5.4 viser «det som betydde mest».
- 5.3 merges etter PR #76 (5.1) og PR #77 (5.2).
