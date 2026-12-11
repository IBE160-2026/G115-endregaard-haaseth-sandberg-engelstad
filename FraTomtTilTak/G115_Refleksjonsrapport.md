---
title: "Refleksjonsrapport – Programmering med KI (G115)"
status: skjelett
created: 2026-12-08
mal: 01. Admin/reflection-report-template.md
---

# Refleksjonsrapport – Programmering med KI

> **SKJELETT, ikke ferdig tekst.** Claude Code laget dette 2026-12-08 etter malen i `01. Admin/reflection-report-template.md`, og oppdaterte faktadelene 2026-12-11 fra `main` (commit `1f05d8d`), GitHub og Vercel. Fakta som står her er hentet fra repoet, og kilden står ved siden av. Alt merket **✍️ SKRIV** må gruppa eller den som er nevnt skrive selv. Ikke la KI skrive de personlige refleksjonene (7.4).
>
> Forventet lengde: 3000–5000 ord. Råstoff finnes i `refleksjon-prd.md` (svar på Bårds PRD-spørsmål og innspill fra Oskar, Hedda og Elisabeth), `G115_Dilemmas.md`, `G115_Changelog.md`, retroene i `implementering/` og `.logs/<navn>/`.

## Hvem skriver hva

| Del | Ansvarlig | Ferdig |
|---|---|---|
| 1 Gruppeinformasjon | ✍️ avklar | [ ] |
| 2 Utviklingsprosessen | ✍️ avklar | [ ] |
| 3 Utfordringer og løsninger | ✍️ avklar | [ ] |
| 4 Kritisk vurdering av KI | ✍️ avklar | [ ] |
| 5 Etiske implikasjoner | ✍️ avklar | [ ] |
| 6 Teknologiske implikasjoner | ✍️ avklar | [ ] |
| 7.1–7.3 Konklusjon og læring | ✍️ avklar | [ ] |
| 7.4 Personlig refleksjon | hver enkelt | Trond [ ] · Oskar [ ] · Hedda [ ] · Elisabeth [ ] |

---

## 1. Gruppeinformasjon

**Gruppenavn:** G115 – *Fra tomt til tak*

**Gruppemedlemmer:**
- Trond Engelstad – ✍️ student-ID/e-post
- Oskar Lia – ✍️ student-ID/e-post
- Hedda Endregaard – ✍️ student-ID/e-post
- Elisabeth Sandberg – ✍️ student-ID/e-post

**Dato:** ✍️ DD.MM.ÅÅÅÅ (innleveringsdato)

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet

*Fakta:* *Fra tomt til tak* er et nettbasert læringsspill i prosjektstyring for byggeprosjekter, i tre stadier: planlegge, gjennomføre og debrief. Studenten lager en plan (konsept, tidsplan, milepæler, risiko og reserve), kjører prosjektet gjennom hendelser og beslutninger, og får til slutt en debrief som forklarer hvorfor resultatet ble som det ble. En KI-rådgiver (Claude Haiku, `claude-haiku-5-5`) forklarer og gir råd innenfor godkjente fakta fra regelmotoren. Forslag og varsler regnes ut av regler, ikke av språkmodellen. Uten nøkkel svarer rådgiveren med forberedte svar, og hele spillet virker. Appen kjører på https://g115-endregaard-haaseth-sandberg-en.vercel.app.
*Kilder:* `README.md` («Architecture at a glance»), `app/api/_lib/adviser.js`
*Kilder (prosjektet):* `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md` §1, `planlegging/briefs/brief-G115-tre-stadier-2026-10-29/`

✍️ **SKRIV:** Hovedmålet med appen med egne ord. Hva skal studenten sitte igjen med? Tesen i PRD-en er at studenten skal oppleve *hvorfor* byggeprosjekter går over tid og budsjett.

### 2.2 Arbeidsmetodikk

*Fakta:*
- **Oppgavefordeling:** Gruppa møttes ukentlig og tok beslutningene sammen. Oskar gjennomførte planleggingen med Claude Code. Fra 22. november ble arbeidet delt opp i stories fra `epics.md`, og hver person bygde sine egne. Hvem som gjorde hva står i tabellen «Who did what» i `refleksjon-prd.md`.
- **Samarbeid:** GitHub med én gren og én pull request per story, CI på alle PR-er, sprintstatus i `implementering/sprint-status.yaml`, retroer etter epic 1 (30. november) og epic 3 (7. desember). Hver person logget KI-øktene sine i `.logs/<navn>/`.
- **Omfang per 11. desember:** 160 flettede PR-er, 814 commits på `main`, 75 story-specs i `implementering/` og 66 av 70 stories satt til `done`. Commits uten merge per person: Oskar 266, Elisabeth 154, Trond 77, Hedda 73. Antallet commits måler ikke innsats, fordi folk committer i ulik størrelse. *Kilder:* `gh pr list`, `git shortlog -sn --no-merges`, `sprint-status.yaml`
- **Arbeidsregler som kom underveis:** B5 (merk en story som din før du bygger den), B6 (sett story til `done` i PR-en som fletter den) og «ikke flett med rød CI», som erstattet A6 (krav om grønn CI i GitHub) 8. desember. *Kilder:* `epic-3-retro-2026-12-07.md`, `sprint-status.yaml` (action_items)
- **KI i prosessen:** Claude Code med BMAD-rammeverket gjennom hele løpet, fra brief via PRD, UX, arkitektur, epics og sprintplanlegging til bygging, kodegjennomgang og retroer.

✍️ **SKRIV:** Hvordan fungerte dette i praksis? (Teams/møter, tilfeller der arbeidet krysset hverandre, som story 3.3 som ble bygget to ganger, og arbeidsreglene B5/B6 dere innførte etterpå.)

### 2.3 Teknologi og verktøy

*Fakta (fra `app/package.json` og `README.md`):*
- **Frontend:** TypeScript, Vite, Three.js 0.186 (3D-bygget og byggeplassen), HTML/CSS med egne design-tokens fra `DESIGN.md`, og fontene Instrument Serif og Inter, som leveres fra appen selv (`@fontsource`)
- **Backend:** serverfunksjoner på Vercel (`app/api/`) som kaller Claude gjennom Anthropic SDK (`@anthropic-ai/sdk` 1.14). Hvert tall i svaret kontrolleres mot fakta fra regelmotoren, og et svar med tall som ikke finnes der, blir forkastet. Motoren og alle beregninger kjører i nettleseren.
- **Database:** ingen. Én gjennomspilling ligger i nettleserens minne og forsvinner når siden lukkes (appen ber om bekreftelse først). Beslutningsloggen lastes ned som CSV. Kallgrensene i serverfunksjonen holdes i minnet. *Kilder:* `app/package.json` (ingen database-pakke), `app/src` (ingen bruk av `localStorage`), `app/api/_lib/ratelimit.js`
- **KI-verktøy:** Claude Code (utvikling), Claude Haiku (rådgiveren i appen)
- **Andre verktøy:** BMAD, GitHub og GitHub Actions (CI), Vercel, Vitest og jsdom (enhetstester), Playwright og axe-core (nettlesertester og tilgjengelighet), Biome (lint og format), Node.js 22. Editor: Trond bruker Visual Studio Code (`refleksjon-prd.md`); ✍️ de andre fyller inn sin

### 2.4 Utviklingsfaser

*Fakta, tidslinje (fra `G115_Dilemmas.md`, `planlegging/` og git):*
- **7. sep:** repoet opprettet
- **22.–27. okt:** ByggAPP v0.1–v0.5 (Trond) med tre testrunder. AI_BYGGplant som tidligere idé.
- **29. okt – 9. nov:** AI_BYGGplant v0.1–v0.5 (Trond): en app der KI skulle generere bygget «uten regler». Da Trond ba om en liten hytte, tegnet den et leilighetsbygg på 12 etasjer. Det ble grunnen til at rådgiveren i *Fra tomt til tak* bare svarer innenfor godkjente fakta. *Kilde:* `02. Arkiv/AI_BYGGplant/G115_Dilemmas.md`
- **29. okt:** brief for tre stadier. Prosjektet *Fra tomt til tak* ble valgt.
- **31. okt – 5. nov:** research (referanseprosjekter, brannregel), PRD, simuleringsregler, UX, arkitektur
- **12. nov:** Bårds tilbakemelding på brief og PRD. **18. nov:** PRD revidert og tidligere planer arkivert.
- **22. nov:** sprintplanlegging. Første story-PR flettet 25. nov (#7, story 1.1).
- **30. nov:** retro etter epic 1. **7. des:** retro etter epic 3, og første live-runde med rådgiveren i produksjon (SM-5).
- **8. des:** kvalitetstest av rådgiveren mot produksjon: 32 spørsmål, 0 svar forkastet av tallkontrollen, median 3,8 s (`implementering/adviser-eval/2026-12-08-1705.md`).
- **11. des:** nettlesersjekk av de manuelle testradene med Playwright. To feil ble funnet og rettet (PR #163).
- **11. des, ettermiddag:** retrotiltakene A1 (FR-32–FR-35 i PRD-en, PR #169), A8/B2 (R30-nærhetsparet, PR #166) og B1 (kilden for R9-advarselen, PR #172) ble lukket. *Kilde:* `sprint-status.yaml` (action_items)
- **Status 11. des kl. 18:40:** epic 1–5 er `done`, og 68 av 70 stories er `done`. I epic 6 gjenstår 6.3 (manuell test, runde 1) og 6.6 (README og overlevering), med draft-PR #136 og #146. *Kilde:* `sprint-status.yaml` på `main` (commit `0965361`). ✍️ Sluttdato for byggingen.

**Fase 1: Planlegging**
- *Fakta:* BMAD-flyten brief → research → PRD → UX → arkitektur → epics og stories. Simuleringsreglene (R1–R34) med regneeksempler ble skrevet før koden etter Bårds tilbakemelding om at simuleringsmodellen manglet.
- *Prompter:* beslutninger og prompter står i `.memlog.md`-filene i `planlegging/` og i `G115_Dilemmas.md`. Den samlede prompten er i `G115_FinalPrompt.md`.
- ✍️ **SKRIV:** Hvordan brukte dere KI her? Malen krever *alle* stegene, så vis til filene over og oppsummer.

**Fase 2: Utvikling**
- *Fakta:* epic 1 (regler og tester), 2 (plansteget og 3D), 3 (KI-rådgiveren), 4 (gjennomføring), 5 (debrief), 6 (test og overlevering). Hver story ble bygget med `bmad-build` (plan → kode → gjennomgang → PR). Specs ligger i `implementering/spec-*.md`, og loggene i `.logs/`.
- *Kontroll av det KI laget:*
  - 1675 enhetstester i 96 filer (Vitest), blant dem regneeksemplene fra simuleringsreglene og en axe-sjekk av 13 skjermer
  - 5 nettleserfiler i Playwright, som spiller gjennom hele spillet
  - lint med Biome
  - CI på alle PR-er
  - KI-reviewere med egen kontekst i hver story, med funn ført i specens «Review Triage Log» og utsatte punkter i `implementering/deferred-work.md`
  - en manuell testplan, `app/docs/manual-test-plan.md`

  *Kilder:* `npm test` 11. des, `app/e2e/`, `app/src/ui/a11y.test.ts`
- ✍️ **SKRIV:** Hvordan brukte dere KI her, og hvordan kontrollerte dere det den laget?

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer

*Kandidater med kilde. Velg 2–3:*
- **Tallkontrollen forkastet gode svar** (F-6/F-7): rådgiveren nevnte tall fra andre steg, som «uke 67» og «171 000 000 kr». Løst i story 3.12, og kvalitetstesten i 3.13 viste 0 forkastede svar. *Kilder:* `implementering/b7-sm5-live-round-2026-12-07.md`, `spec-3-12-…`, `implementering/adviser-eval/`
- **KI-motoren fra v0.5 kunne ikke gjenbrukes,** selv om KI hevdet det. Kodegjennomgangen viste at den måtte skrives om. *Kilde:* `refleksjon-prd.md`, utkast til svar 1
- **Brannregelen:** KI la 2 MNOK på tre for brannkrav, men glemte brannbeskyttelse for stål, helt til Oskar spurte. *Kilder:* `planlegging/research/research-brannregel-2026-11-05/`, `refleksjon-prd.md`
- **Store filer:** `ui/app.ts` og `ui/app.test.ts` vokste i nesten hver commit (F3) og ble delt opp (B3). *Kilde:* `implementering/epic-3-retro-2026-12-07.md`
- **Verktøy:** Smart App Control blokkerte Biome lokalt (A7), og Vercels grense for antall bygg per døgn ga røde sjekker.
- **Feil som enhetstestene ikke fant:**
  - Under 1024 px la godkjenningsdialogen seg over skrivebordsvarselet. Årsaken var rekkefølgen av CSS-regler.
  - Begrepsboksen lukket seg når pekeren krysset mellomrommet på 6 px opp til den (WCAG 1.4.13).

  Begge ble funnet i nettlesersjekken 11. desember og rettet i PR #163. En uavhengig KI-reviewer fant deretter 9 punkter: 4 ble rettet, 2 utsatt og 3 avvist med begrunnelse. *Kilder:* `implementering/spec-fix-narrow-dialog-and-term-popover-gap.md`, `.logs/elisabeth-sandberg/961-…-status-og-nettlesersjekk.md`

**Utfordring 1:** ✍️ tittel
- Problem: ✍️
- Løsning: ✍️
- KI sin rolle: ✍️

**Utfordring 2:** ✍️ tittel
- Problem: ✍️
- Løsning: ✍️
- KI sin rolle: ✍️

### 3.2 Samarbeidsutfordringer

*Kandidater:* Gruppa har hatt ukentlige møter i over to måneder og tatt mange beslutninger i fellesskap, men én person har stort sett skrevet inn i prosjektet. Filer som KI genererte etter felles beslutninger, telles på den som pushet. Derfor kommer noen «høyt» og noen «lavere» ut på bidrag, selv om bidraget er ganske likt (Trond, `refleksjon-prd.md`). story 3.3 ble bygget to ganger samtidig (F6, regel B5). Sprintstatus hang etter mergene (F7, regel B6). Gruppebeslutninger kom etter storyene som trengte dem (A8/B2). Det var vanskelig å se hva de andres KI-agenter hadde bestemt (Elisabeths innspill). Sprintstatus og `issues.md` måtte ryddes for hånd flere ganger (for eksempel PR #155 og #161–#162, 11. desember), og per 11. desember har repoet 105 greiner som skal ryddes før overleveringen. *Kilder:* `epic-3-retro-2026-12-07.md`, `sprint-status.yaml`, GitHub
✍️ **SKRIV:** Hva skjedde, og hvordan løste dere det?

### 3.3 KI-spesifikke utfordringer

*Kandidater:* KI uten regler genererte mer enn det ble bedt om: en hytte ble et leilighetsbygg på 12 etasjer (Trond, AI_BYGGplant v0.5; `02. Arkiv/AI_BYGGplant/G115_Dilemmas.md`). Spillet ble «alt for kjedelig … bare masse masse tekst» (Trond, ByggAPP v0.4), og det samme kom tilbake i testrunde 1 den 11. desember (`app/docs/manual-test-plan.md`, R1 follow-ups). KI tok mange valg tidlig fordi gruppa manglet inngangsverdier (Oskar). Mengden dokumenter gjorde det vanskelig å vite hva man godkjente (Elisabeth). Feilmeldingene fra CI var vanskelige å forstå (Elisabeth). Bruksgrensene i Claude-abonnementet (Elisabeth). Tekniske begreper og kommandoer (Hedda).
✍️ **SKRIV:** Hvordan håndterte dere dette?

---

## 4. Kritisk vurdering av KI sin påvirkning

*Råstoff:* innspillene fra Oskar, Hedda og Elisabeth i `refleksjon-prd.md` («Input from the group»), og Tronds innspill samme sted, også fra de tidligere appene ByggAPP og AI_BYGGplant.

### 4.1 Fordeler med KI-assistanse
**Effektivitet og produktivitet:** ✍️
**Læring og forståelse:** ✍️
**Kvalitet på koden:** ✍️ *Fakta å bygge på:*
- 1675 enhetstester og 5 Playwright-filer, alle grønne 11. desember
- lint uten feil eller advarsler
- kodegjennomgang med KI i hver story
- axe-core uten alvorlige funn på 13 skjermer
- to kjente moderate avvik, ført i `manual-test-plan.md`
- et kjent avvik ved 200 % zoom (WCAG 1.4.4/1.4.10), siden spillet er laget for skrivebord

### 4.2 Begrensninger og ulemper
**Kvalitet og pålitelighet:** ✍️ (eksemplene i 3.1)
**Avhengighet og forståelse:** ✍️
**Kreativitet og problemløsning:** ✍️

### 4.3 Sammenligning: med og uten KI
✍️ **SKRIV:** Hva ville vært annerledes? Ville dere klart et spill av dette omfanget?

### 4.4 Samlet vurdering
✍️ **SKRIV:** Netto positiv eller negativ? Viktigste lærdom?

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap
✍️ *Vinkel:* gruppa godkjente hver PR. Hvem eier regler KI har foreslått?
### 5.2 Transparens
✍️ *Vinkel:* KI-bruken er dokumentert i `.logs/`, `.memlog.md`, `G115_Dilemmas.md` og i commit-meldingene (Co-Authored-By).
### 5.3 Påvirkning på læring og kompetanse
✍️
### 5.4 Arbeidsmarkedet
✍️
### 5.5 Datasikkerhet og personvern
*Fakta:*
- **Nøkkelen:**
  - API-nøkkelen (`FTTT_API_KEY`) er lagret som Secret i Vercel, for Production og Preview (avgjort 11. desember, F-3).
  - Den leses bare i `app/api/_lib/adviser.js` og når aldri nettleseren eller repoet. `npm run check:bundle` stopper bygget hvis nøkkelnavnet, SDK-et eller `process.env` havner i `dist/`.
- **Hva som sendes til Claude:** Bare studentens spørsmål (høyst 500 tegn), de 6 siste replikkene og de godkjente fakta for steget. Det finnes ingen kontoer, ingen innlogging og ingen database, og appen samler ingen personopplysninger. Feil i serverfunksjonen logges bare med statuskode.
- **Grenser:**
  - 20 kall per gjennomspilling og 60 per IP-adresse i timen
  - 7 s per modellkall uten nye forsøk, og høyst 32 kB per forespørsel
  - Tekst fra studenten behandles som spørsmål, aldri som instruksjoner (`app/api/_lib/prompt.js`).
- **Kostnad:**
  - Taket er en forhåndsbetalt kreditt på 5 USD, med automatisk påfyll slått av. Elisabeth eier nøkkelen.
  - Målt kostnad var 0,0017 USD per gjennomspilling (7. desember).

*Kilder:* `README.md`, `app/api/_lib/contract.js`, `app/api/_lib/adviser.js`, `implementering/b7-sm5-live-round-2026-12-07.md`, `.logs/elisabeth-sandberg/issues.md`

✍️ **SKRIV:** Hvilke data delte dere med Claude Code under utviklingen (kode, dokumenter, ingen personopplysninger?), og hva gjør dere med nøkkelen etter sensuren?

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
✍️ *Kandidater:* kontrakten var kopiert for hånd mellom `api/` og `src/` (F5), og ett tall ble regnet ut på nytt i stedet for å lese det fra motoren (F4).
*Fakta:*
- Arkitekturreglene AD-1 til AD-20 skiller motoren (ren og deterministisk, uten UI-kode) fra visningen. `src/architecture.test.ts` sjekker at importene bare går i de tillatte retningene mellom lagene (motor, innhold, KI, visning, `api`).
- Utsatte forbedringer fra kodegjennomgangene står i `implementering/deferred-work.md`.
- Versjonen i `app/package.json` er fortsatt 0.5.0. Story 6.6 skal løfte den.

*Kilder:* `planlegging/architecture/architecture-fra-tomt-til-tak-2026-11-05/ARCHITECTURE-SPINE.md`, `app/package.json`
### 6.2 Standarder og beste praksis
✍️
### 6.3 Fremtidig utvikling
✍️

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer
1. ✍️
2. ✍️
3. ✍️

*Forslag fra utkastet i `refleksjon-prd.md`:* «KI er god til å finne hull mot en sjekkliste, men gruppa må spørre om hvert tillegg tjener tesen før det godkjennes, ikke etterpå.»

### 7.2 Hva ville dere gjort annerledes?

*Kandidat (Trond, `refleksjon-prd.md`):* Vi startet å bygge for tidlig, uten grunnlag for gode valg, fordi forelesningene oppfordret til å begynne så snart Git var åpnet. Det preget hele perioden. En klar plan fra gruppa på forhånd hadde trolig gitt et bedre produkt. Product brief kom tidlig og var bra, men den var i stor grad skrevet av KI, så grunnlaget bygde på valg KI hadde gjort. Med en senere start og bedre grunnlag hadde vi trolig endt opp med et annet produkt.
- Tekniske valg: ✍️
- Bruk av KI: ✍️
- Samarbeid og organisering: ✍️

### 7.3 Anbefalinger
✍️

### 7.4 Personlig refleksjon (individuelt)

**Trond Engelstad:**
✍️ *(skrives av Trond)*

**Oskar Lia:**
✍️ *(skrives av Oskar, gjerne med utgangspunkt i innspillet i `refleksjon-prd.md`)*

**Hedda Endregaard:**
✍️ *(skrives av Hedda, gjerne med utgangspunkt i innspillet i `refleksjon-prd.md`)*

**Elisabeth Sandberg:**
✍️ *(skrives av Elisabeth, gjerne med utgangspunkt i innspillet i `refleksjon-prd.md`)*

---

## 8. Vedlegg

- GitHub: https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad
- Appen: https://g115-endregaard-haaseth-sandberg-en.vercel.app
- ✍️ Skjermbilder (planstegene, 3D-byggeplassen, rådgiveren, debriefen). Skjermbildene fra nettlesersjekken 11. desember er tatt uten GPU og viser derfor ikke 3D. Ta nye i en vanlig nettleser.
- Testresultater: `app/docs/manual-test-plan.md`, `implementering/adviser-eval/`, `implementering/b7-sm5-live-round-2026-12-07.md`
- Planlegging: `planlegging/` · Stories og retroer: `implementering/` · Prompter og beslutninger: `G115_Dilemmas.md`, `G115_FinalPrompt.md`, `.logs/`

---

**Ordantall:** ✍️ (mål: 3000–5000)
