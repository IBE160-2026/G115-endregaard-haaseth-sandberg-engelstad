# Rådgiver resonnerer: plan og kvalitetstest

## 2026-12-08 kl. 16:54 — Oskar Lia

### Oppgave
Oskar vil at Rådgiver skal kunne resonnere, snakke fritt og vurdere innenfor tallene og spillets intensjon: «klokere, men ikke villeder ut fra oppgaven». Han valgte 1–4 a, 5 a, 6 a: kalkulator, hele planen som fakta, ca. 15 s ventetid, Haiku 5.5 beholdes, måle først, 20 kall per gjennomspilling beholdes.

### Plan
- Nytt løp i Epic 3, «Rådgiver reasons»: 3.13 kvalitetstest, 3.14 hele planen (+ stadium 2-spørsmål i testen), 3.15 kalkulator, 3.16 intensjon og begreper (F-2), 3.17 retter seg selv én gang.
- Planlagt 3.18 (Rådgiver i stadium 2) ble droppet: PR #114 (stage 2 polish) ga allerede Rådgiver temaet «bygging». Min lokale branch `feat/adviser-in-stage-2` (bare et ukommittert utkast) er slettet.
- 3.13 bygd med bmad-build: [spec](../../FraTomtTilTak/implementering/spec-3-13-radgiver-quality-test.md).

### Resultat
- PR #115 merget (`af63bf5`): stories 3.13–3.17 i `planlegging/epics.md`, sprint-status (3.13 done), og `npm run eval:adviser` i `app/eval/` (kjøres for hånd, aldri i CI). 20 SM-5-spørsmål + 8 feller, rapport i `implementering/adviser-eval/`, dommer `claude-sonnet-5-5` når nøkkel finnes.
- Grunnmåling mot Production (`implementering/adviser-eval/2026-12-08-1633.md`, uten dommer): 24 av 28 besvart, 0 forkastet av guarden, 0 feil «utenfor tema», median 120 ord og 3,5 s; 4 svar (8, 11, 15, 27) fikk 504 fordi serveren ga opp modellen etter 7 s.
- Spørsmål 1, 4 og 5 forkastes ikke lenger etter 3.12.
- Gjennomgang med tre lag: 11 rettet, 4 utsatt i `deferred-work.md`. Vitest 1439 grønne, biome, tsc, build og CI grønne. Én test feilet én gang lokalt og var grønn på to nye kjøringer (ustabil, ikke funnet hvilken).

### Åpne punkter
- Dommeren har aldri kjørt: trenger nøkkelen (Elisabeth) for å måle om svarene motsier faktaene, velger for studenten eller finner på kilder.
- 4 av 28 svar fikk 504 (7 s-grensen på serveren): tas i 3.17, vurder å flytte tidsgrensen tidligere.
- Neste story: 3.14 (hele planen som fakta + stadium 2-spørsmål i testen, mål før endringen).

## 2026-12-08 kl. 17:28 — Oskar Lia

### Oppgave
«kjør»: story 3.14, Rådgiver ser hele planen, med stadium 2-spørsmål i kvalitetstesten (Oskar: «legg til stadium 2-spørsmål i 3.14»).

### Plan
- bmad-build, [spec](../../FraTomtTilTak/implementering/spec-3-14-radgiver-sees-the-whole-plan.md): først fire stadium 2-spørsmål i testen og en «før»-måling mot Production, så endringen.

### Resultat
- PR #120 merget (`3ec49db`). `contextFactsFor` gir modellen og guarden fakta fra alle steg (studentens steg eller byggingen først, så resten, så målene): 59 i stadium 1, 66 i stadium 2, maks 100 testet på verste plan. Ferdigskrevne svar og chips er uendret. Prompten sier at faktaene dekker hele planen.
- «Før»-måling (`implementering/adviser-eval/2026-12-08-1705.md`, 32 spørsmål): 31 besvart, 0 forkastet, 1 tidsavbrudd (25), spørsmål 20 («rigg og drift») feilmerket utenfor tema.
- Gjennomgang: 6 rettet, 3 utsatt. Vitest 1508, biome, tsc, build, Playwright grønne.
- Vercel feilet på PR-en: «Deployment rate limited — retry in 24 hours» (byggekvoten på gratisplanen). Production er derfor ikke oppdatert med 3.14, og «etter»-målingen kan ikke kjøres før neste deploy.

### Åpne punkter
- Vercel-kvoten: Production har ikke 3.14 (eller andre merger i dag etter kvoten) før neste deploy etter at grensen er nullstilt. Sjekk at main deployer, ev. «Redeploy» i Vercel.
- «Etter»-måling for 3.14 mot Production når den er deployet; sammenlign med 2026-12-08-1705.
- Stadium 2 mangler fakta om hendelsen som venter (spørsmål 31), og testen mangler feller i stadium 2 (`deferred-work.md`).
