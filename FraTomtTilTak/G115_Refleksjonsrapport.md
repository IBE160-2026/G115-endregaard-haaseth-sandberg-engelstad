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

---

## 1. Gruppeinformasjon

**Gruppenavn:** G115 – *Fra tomt til tak*

**Gruppemedlemmer:**

- Trond Engelstad – ✍️ student-ID/e-post
- Oskar Lia – ✍️ 251248, oskar.l.haaseth@himolde.no
- Hedda Endregaard – ✍️ student-ID/e-post
- Elisabeth Sandberg – 231155, elisabeth.sandberg@himolde.no
- **Dato:**  Innleveringsfrist 15.12.2026, kl. 15:00

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet

Gruppen valgte alternativ 3 "AI‑styrt simulering av prosjektledelse (byggeprosjekt)" i fra prosjektforslagene som var tilgjengelig i faget. Vi hadde noen forsøk, og litt forskjellige prosjekter i startfasen (ByggAPP, AI_BYGGplant, FraTomtTilTak), før vi i gruppen landet på at vi ønsket å bygge videre på FraTomtTilTak.

*Fra tomt til tak* er et nettbasert læringsspill i prosjektstyring for byggeprosjekter, i tre stadier: planlegge, gjennomføre og debrief. Studenten lager en plan (konsept, tidsplan, milepæler, risiko og reserve), kjører prosjektet gjennom hendelser og beslutninger, og får til slutt en debrief som forklarer hvorfor resultatet ble som det ble. Vi kjøpte og la til en KI-rådgiver (Claude Haiku) som forklarer og gir råd innenfor godkjente fakta fra regelmotoren. Forslag og varsler regnes ut av regler, ikke av språkmodellen.
Uten nøkkel svarer rådgiveren med forberedte svar, og hele spillet skal fortsatt virke.
Appen kjører på https://g115-endregaard-haaseth-sandberg-en.vercel.app.

Hovedmålet er at studenten skal oppleve hvorfor byggeprosjekter går over tid og budsjett, ikke bare lese om det. Det er tesen i PRD-en. Derfor lar spillet studenten ta valgene selv og møte følgene av dem, i stedet for å forklare teorien på forhånd. Studenten har også mulighet til å få støtte med funksjonene "bruk forslaget" på flere av valgene.

Studenten skal sitte igjen med fire sammenhenger, som er læringsmålene i PRD-en:

- **Tid koster penger:** rigg og drift løper hver byggeuke, så en forsinkelse blir også en kostnad.
- **Ressurser har grenser:** overtid og innleie hjelper, men koster ekstra og gir trengsel på byggeplassen.
- **Risiko styres, den skjer ikke bare:** en reserve og tiltak lagt i planen avgjør hva en hendelse koster.
- **KI-råd er verdt å veie:** rådgiveren forklarer og foreslår, men studenten bestemmer og må selv vurdere rådet.

Debriefen knytter resultatet til de fire målene og gir ett råd til neste gang for hvert mål studenten bommet på.

### 2.2 Arbeidsmetodikk

*Fakta:*

- **Oppgavefordeling:** Gruppa møttes ukentlig og tok beslutningene sammen. Fra 22. november ble arbeidet delt opp i stories fra `epics.md`, og hver person bygde sine egne. Hvem som gjorde hva står i tabellen «Who did what» i `refleksjon-prd.md`.
- **Samarbeid:** GitHub med én gren og én pull request per story, CI på alle PR-er, sprintstatus i `implementering/sprint-status.yaml`, retroer etter epic 1 (30. november) og epic 3 (7. desember). Hver person logget KI-øktene sine i `.logs/<navn>/`.
- **Omfang per 13. desember:** 222 flettede PR-er, 1016 commits på `main`, 87 specs i `implementering/` (71 av dem story-specs) og 68 av 70 stories satt til `done`. Commits uten merge per person: Oskar 307, Elisabeth 205, Trond 102 (4 av dem under brukernavnet Treng4382), Hedda 79. Antallet commits måler ikke innsats, fordi folk committer i ulik størrelse. *Kilder:* `gh pr list`, `git shortlog -sn --no-merges`, `sprint-status.yaml`
- **Arbeidsregler som kom underveis:** B5 (merk en story som din før du bygger den), B6 (sett story til `done` i PR-en som fletter den) og «ikke flett med rød CI», som erstattet A6 (krav om grønn CI i GitHub) 8. desember. *Kilder:* `epic-3-retro-2026-12-07.md`, `sprint-status.yaml` (action_items)
- **KI i prosessen:** Claude Code med BMAD-rammeverket gjennom hele løpet, fra brief via PRD, UX, arkitektur, epics og sprintplanlegging til bygging, kodegjennomgang og retroer.

Gruppen møttes på teams minst en gang i uken og benyttet chatten i teams for å avklare eller informere om hva man jobbet med ved behov.
Noen av oppgavene fordelte vi i arbeidsmøtene, noe avklarte vi chattene, eller så benyttet vi BMAD help for å se hvor vi var i løypen og hvilke oppgaver man kunne fortsette på. Vi benyttet også Gitub for å sjekke status, hva som ble jobbet med og hva som var ferdig (feks logger, pull requests).

Alle i gruppen kjøpte claude abonnement, som ble benyttet i prosjekt arbeidet. KI agenten ble benyttet til å utføre oppgaven etter BMAD rammeverket, samt var et viktig verktøy for å kunne holde seg oppdatert i hva de andre gruppen hadde gjort og hvor man skulle jobbe videre i prosjektet. Det var enkelt å sjekke hva som var blitt gjort, hva som gjensto, og hva som måtte sjekkes, kontrolleres, følges opp etc.



### 2.3 Teknologi og verktøy

Vi valgte en enkel arkitektur med tre lag: en ren regelmotor, et KI-lag og en visning. Motoren og alle beregninger kjører i nettleseren, så spillet virker uten server og uten nøkkel. Serveren har bare én oppgave: å sende spørsmål til Claude og kontrollere svaret. Det gjorde appen billig å drifte og lett å teste, og ingen personopplysninger blir lagret. *Kilder:* `app/package.json`, `README.md`, `ARCHITECTURE-SPINE.md`

- **Frontend:** TypeScript, Vite, Three.js 0.186 (3D-bygget og byggeplassen), HTML/CSS med egne design-tokens fra `DESIGN.md`, og fontene Instrument Serif og Inter, som leveres fra appen selv (`@fontsource`)
- **Backend:** serverfunksjoner på Vercel (`app/api/`) som kaller Claude gjennom Anthropic SDK (`@anthropic-ai/sdk` 1.14). Hvert tall i svaret kontrolleres mot fakta fra regelmotoren, og et svar med tall som ikke finnes der, blir forkastet. Motoren og alle beregninger kjører i nettleseren.
- **Database:** ingen. Én gjennomspilling ligger i nettleserens minne og forsvinner når siden lukkes (appen ber om bekreftelse først). Beslutningsloggen lastes ned som CSV. Kallgrensene i serverfunksjonen holdes i minnet. *Kilder:* `app/package.json` (ingen database-pakke), `app/src` (ingen bruk av `localStorage`), `app/api/_lib/ratelimit.js`
- **KI-verktøy:** Claude Code (utvikling), Claude Haiku (rådgiveren i appen)
- **Andre verktøy:** BMAD, GitHub og GitHub Actions (CI), Vercel, Vitest og jsdom (enhetstester), Playwright og axe-core (nettlesertester og tilgjengelighet), Biome (lint og format), Node.js 22. Editor: Trond bruker Visual Studio Code (`refleksjon-prd.md`); ✍️ de andre fyller inn sin
- **CI på hver PR** (`.github/workflows/ci.yml`): lint, enhetstester, bygg og `check:bundle` (at nøkkelen ikke havner i appen), og i en egen jobb nettlesertestene i Playwright.


### 2.4 Utviklingsfaser

*Fakta, tidslinje (fra `G115_Dilemmas.md`, `planlegging/` og git):*

- **7. sep:** repoet opprettet
- **22.–27. okt:** ByggAPP v0.1–v0.5 (Trond) med tre testrunder. AI_BYGGplant som tidligere idé.
- **29. okt:** brief for tre stadier. Prosjektet *Fra tomt til tak* ble valgt.
- **31. okt – 5. nov:** research (referanseprosjekter, brannregel), PRD, simuleringsregler, UX, arkitektur
- **12. nov:** Bårds tilbakemelding på brief og PRD. **18. nov:** PRD revidert og tidligere planer arkivert.
- **22. nov:** sprintplanlegging. Første story-PR flettet 25. nov (#7, story 1.1).
- **30. nov:** retro etter epic 1. **7. des:** retro etter epic 3, og første live-runde med rådgiveren i produksjon (SM-5).
- **8. des:** kvalitetstest av rådgiveren mot produksjon: 32 spørsmål, 0 svar forkastet av tallkontrollen, median 3,8 s (`implementering/adviser-eval/2026-12-08-1705.md`).
- **11. des:** nettlesersjekk av de manuelle testradene med Playwright. To feil ble funnet og rettet (PR #163).
- **11. des, ettermiddag:** retrotiltakene A1 (FR-32–FR-35 i PRD-en, PR #169), A8/B2 (R30-nærhetsparet, PR #166) og B1 (kilden for R9-advarselen, PR #172) ble lukket. *Kilde:* `sprint-status.yaml` (action_items)
- **11. des, kveld:** Trond kjørte manuell testrunde 1 som spiller (PR #183) og fikk tolv oppfølgingspunkter (F1–F12). Claude Code bygde dem om med sju agenter i parallell (PR #192–#205), og alt ble flettet samme kveld. Oskar flettet de siste rettingene før overleveringen (PR #176, #186–#188).
- **13. des:** manuell sjekk med ekte skjermkort og 125 % skalering, med skjermbilder (PR #225, #228). Rådgiveren uten nøkkel ble sjekket for story 3.8 og 3.9 (PR #223), og de forberedte svarene ble rettet (PR #227).
- **Status 13. des:** epic 0–5 er `done`, og 68 av 70 stories er `done`. I epic 6 gjenstår fortsatt 6.3 (manuell test, runde 1) og 6.6 (README og overlevering), med draft-PR #136 og #146. På `main` er 222 PR-er flettet. *Kilder:* `sprint-status.yaml` på `main` (sist endret 11. des, commit `e965158`), GitHub. ✍️ Sluttdato for byggingen.

**Fase 1: Planlegging**   Oskar skrive 

- *Fakta:* BMAD-flyten brief → research → PRD → UX → arkitektur → epics og stories. Simuleringsreglene (R1–R34) med regneeksempler ble skrevet før koden etter Bårds tilbakemelding om at simuleringsmodellen manglet.
- *Prompter:* beslutninger og prompter står i `.memlog.md`-filene i `planlegging/` og i `G115_Dilemmas.md`. Den samlede prompten er i `G115_FinalPrompt.md`.
- ✍️ **SKRIV:** Hvordan brukte dere KI her? Malen krever *alle* stegene, så vis til filene over og oppsummer.

**Fase 2: Utvikling**

- *Fakta:* epic 1 (regler og tester), 2 (plansteget og 3D), 3 (KI-rådgiveren), 4 (gjennomføring), 5 (debrief), 6 (test og overlevering). Hver story ble bygget med `bmad-build` (plan → kode → gjennomgang → PR). Specs ligger i `implementering/spec-*.md`, og loggene i `.logs/`.
- *Kontroll av det KI laget:*

  - 1868 enhetstester i 102 filer (Vitest), blant dem regneeksemplene fra simuleringsreglene og en axe-sjekk av 13 skjermer
  - 6 nettleserfiler i Playwright, som spiller gjennom hele spillet
  - lint med Biome
  - CI på alle PR-er
  - KI-reviewere med egen kontekst i hver story, med funn ført i specens «Review Triage Log» og utsatte punkter i `implementering/deferred-work.md`
  - en manuell testplan, `app/docs/manual-test-plan.md`

  *Kilder:* `npm test` 13. des, `app/e2e/`, `app/src/ui/a11y.test.ts`
- **Slik brukte vi KI:** Hver story ble bygget med Claude Code i samme løp. KI leste storyen i `epics.md` og skrev en spec med akseptkriterier og en plan. Så skrev den koden og testene. Til slutt gikk uavhengige KI-reviewere gjennom endringen, og KI åpnet en pull request. Vi leste specen før byggingen startet, og PR-en før den ble flettet. Om mulig var det en av de andre gruppemedlemmene som godkjente PR-en, om det ikke var tilgjengelig ressurs godkjente man selv.
- **Slik kontrollerte vi det KI laget:** Vi stolte ikke på at koden var riktig fordi KI sa det. Kontrollen skjedde i flere lag:

  1. **Regneeksemplene som fasit.** Simuleringsreglene (R1–R34) ble skrevet med regneeksempler før koden. Eksemplene ble tester, så motoren må gi de samme tallene som reglene på papiret.
  2. **Reviewere med egen kontekst.** Reviewerne så bare endringen, ikke samtalen som laget den. Hvert funn ble rettet, utsatt eller avvist med begrunnelse i specens «Review Triage Log» (85 av 87 specs har en slik logg). Trond fikk for eksempel 18 funn på story 5.4 og rettet 9.
  3. **CI på hver PR.** En PR med rød CI ble ikke flettet.
  4. **Retroer mot historikken.** Etter epic 1 og epic 3 sammenlignet KI git-historikken med specene. Retroen etter epic 3 fant ni avvik (F1–F9), blant dem at en varselregel manglet kilde selv om storyen var satt til done. Hvert avvik ble et tiltak med eier.
  5. **Test i ekte nettleser og mot produksjon.** Kvalitetstesten av rådgiveren stilte 32 spørsmål til appen i produksjon. Nettlesersjekken 11. desember fant to feil som alle enhetstestene hadde latt passere (se 3.1).

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer   Elisabeth 

**Utfordringer med installasjon av systemer/programmer,**  her det var spesielt i starten at man møtte disse på utfordringene. Det å få oversikt over hva man faktisk trengte, skulle laste ned og bruke. Installasjonen av Vercel senere i semesteret var også utfordrende.

*Andre kandidater med kilde. Velg 2–3:*

- **Tallkontrollen forkastet gode svar** (F-6/F-7): rådgiveren nevnte tall fra andre steg, som «uke 67» og «171 000 000 kr». Løst i story 3.12, og kvalitetstesten i 3.13 viste 0 forkastede svar. *Kilder:* `implementering/b7-sm5-live-round-2026-12-07.md`, `spec-3-12-…`, `implementering/adviser-eval/`
- **Brannregelen:** KI la 2 MNOK på tre for brannkrav, men glemte brannbeskyttelse for stål, helt til Oskar spurte. *Kilder:* `planlegging/research/research-brannregel-2026-11-05/`, `refleksjon-prd.md`
- **Store filer:** `ui/app.ts` og `ui/app.test.ts` vokste i nesten hver commit (F3) og ble delt opp (B3). *Kilde:* `implementering/epic-3-retro-2026-12-07.md`
- **Verktøy:** Smart App Control blokkerte Biome lokalt (A7), og Vercels grense for antall bygg per døgn ga røde sjekker.
- **Feil som enhetstestene ikke fant:**

  - Under 1024 px la godkjenningsdialogen seg over skrivebordsvarselet. Årsaken var rekkefølgen av CSS-regler.
  - Begrepsboksen lukket seg når pekeren krysset mellomrommet på 6 px opp til den (WCAG 1.4.13).

  Begge ble funnet i nettlesersjekken 11. desember og rettet i PR #163. En uavhengig KI-reviewer fant deretter 9 punkter: 4 ble rettet, 2 utsatt og 3 avvist med begrunnelse. *Kilder:* `implementering/spec-fix-narrow-dialog-and-term-popover-gap.md`, `.logs/elisabeth-sandberg/961-…-status-og-nettlesersjekk.md`


**Utfordring 1:** **Utfordringer med installasjon av systemer/programmer**

- Problem: Alle systemer/programmer som ble lagt frem i forelesningene og som vi beskjed om å benytte, installerte vi. Skulle gjerne hatt videoer tilgjengelig som viste installasjonene steg for steg slik det ble forespeilet, så det ble litt midre knot. Når mye av dette er nytt og ukjent, var dette en unødvendig forsinkelse og hindring. Feks var oppsettet av Vercel et lite kapitel for seg. Der var det ingen video fra forelesning tilgjengelig.
- Løsning: Ble en del prøving og feiling, forsøkte saktefilm av forelsningene der de var tilgjengelig og brukte KI på det som manglet.
- KI sin rolle: Forsøkte å støtte seg på KI der man stoppet opp, brukte skjermdumper lastet inn i KI for veiledning. Med tanke på Vercel var det KI som hjalp til så det ble satt slik det skulle.

**Utfordring 2:** ✍️ tittel

- Problem: ✍️
- Løsning: ✍️
- KI sin rolle: ✍️

### 3.2 Samarbeidsutfordringer

Arbeidsgruppen består av studenter som jobber fulltid ved siden av studiet, og har arbeidstid til forskjellige tider på døgnet. Dette ga litt utfordringer med å finne tidspunkter som kunne passe for alle. Opplevde samarbeidet i gruppen som greit, hvor alle bidro inn i prosjektet. Det var utfordrende at vi ikke hadde et helt klart mål på hvordan vi ønsket at det skulle se ut til slutt, og at man derfor kanskje "safet" litt i avgjørelser man tok underveis i prosjektet.

Det spiller også inn på samarbeidet at man ikke kjenner hverandre fra start, og det kan være litt utfordringer med å finne gruppedynamikken, få til en god kommunkasjon og samarbeidsform.  Slikt går seg gjerne litt mer til når man blir mer trygg og kjent med de man er på gruppe med.

(Kan utfylles)


### 3.3 KI-spesifikke utfordringer    Oskar 

1. KI tok mange valg tidlig fordi gruppa manglet inngangsverdier.
1. Mengden dokumenter og informasjon gjorde det vanskelig å vite hva man faktisk godkjente til tider.
1. Feilmeldingene fra CI var vanskelige å forstå.
1. Bruksgrensene i Claude-abonnementet la en demper.
1. Tekniske begreper og kommandoer var utfordrende.


Hvordan håndterte dere dette?

For punktene 2 og 3 ble dette løst med at man tilslutt bare måtte stole på KI og hva agenten avgjorde. Man kunne jo korrigere på avgjørelsene senere om man så at det burde vært valgt anderledes. CI meldingen var det uansett agenten som rettet opp i.

Brukergrensene (4) måtte man bare tilpasse seg, selvom det ikke alltid var like enkelt med tanke på jobb og annen fritid. En av gruppedeltakerne valgt å kjøpe et større abonnement for å kunne få dekket sitt behov.

## 4. Kritisk vurdering av KI sin påvirkning   Oskar 

Innspillene fra Oskar, Hedda og Elisabeth i `refleksjon-prd.md`

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:** Med KI bygde fire deltidsstudenter, de fleste uten programmeringsbakgrunn, et spill i et omfang vi ikke hadde klart alene. Eksempler:

- **Planleggingen tok under fire uker.** Brief, research, PRD, UX, arkitektur og epics ble laget fra 29. oktober til 22. november, sammen med 34 simuleringsregler med regneeksempler.
- **Byggingen har tatt 19 dager.** Fra første story-PR 25. november til 13. desember ble 222 PR-er flettet, og 68 av 70 stories er ferdige.
- **KI tok de tunge jobbene.** Den skrev spec, kode, tester og kodegjennomgang innen én story. Den oppsummerte også store mengder tekst, som git-historikken bak retroene.
- Elisabeth: «Det har gått mye raskere enn om man skal lære seg alle programmer og fagfelt selv.» Hedda trakk fram at KI hjalp med å «strukturere arbeidet, utarbeide dokumentasjon og effektivisere arbeidsprosessen».

**Læring og forståelse:** KI fungerte som en lærer vi kunne spørre når som helst. Eksempler:

- **Begreper og kommandoer.** Hedda spurte underveis om det hun ikke forsto, «for å forstå hva KI-en gjør, og for å beholde kontrollen over endringene». Elisabeth: «Var det noe jeg lurte på underveis, var det bare å spørre KI, og man fikk god forklaring.»
- **Arbeidsgangen i et programvareprosjekt.** BMAD førte oss gjennom de samme stegene som et utviklingsteam bruker: brief, krav, arkitektur, stories, kodegjennomgang og retro. Elisabeth kalte rammeverket «til uvurderlig hjelp».
- **Valg med begrunnelse.** KI la fram alternativer med fordeler og ulemper før vi bestemte. Oskar: den «utdyper valg og vurdering, som gjør at man får en forståelse og kan ta valg sammen». Valgene og svarene våre står i `G115_Dilemmas.md`.
- **Byggfaget.** Da vi utfordret KI på brannkravene for massivtre og stål, lærte vi hvordan brannbeskyttelse påvirker kostnaden for hvert bæresystem (`research-brannregel-2026-11-05/`).

**Kvalitet på koden:** KI skrev testene sammen med koden, og regneeksemplene fra simuleringsreglene ble tester. Da måtte motoren gi de samme tallene som reglene på papiret. Uavhengige KI-reviewere fant feil som den som skrev koden, ikke så. Etter nettlesersjekken 11. desember fant en reviewer for eksempel 9 punkter i rettingen: 4 ble rettet, 2 utsatt og 3 avvist med begrunnelse. En arkitekturtest (`src/architecture.test.ts`) passer på at lagene ikke blandes. *Fakta å bygge på:*

- 1868 enhetstester og 6 Playwright-filer; enhetstestene er alle grønne 13. desember
- lint uten feil eller advarsler
- kodegjennomgang med KI i hver story
- axe-core uten alvorlige funn på 13 skjermer
- to kjente moderate avvik, ført i `manual-test-plan.md`
- et kjent avvik ved 200 % zoom (WCAG 1.4.4/1.4.10), siden spillet er laget for skrivebord

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:** KI tar feil med stor selvsikkerhet, og den sier sjelden i fra når den er usikker. Det kodet og skrev ble pålitelig på grunn av kontrollene vi la rundt KI, ikke fordi KI var pålitelig. Eksempler:

- **Feil påstander om egen kode.** KI hevdet at motoren fra v0.5 kunne gjenbrukes. Kodegjennomgangen viste at den måtte skrives om.
- **Hull i fagkunnskapen.** KI la 2 MNOK ekstra på massivtre for brannkrav, men glemte at stål også trenger brannbeskyttelse. Feilen ble rettet først da Oskar spurte: «Er ikke massivt tre bedre enn stål ifht bærende evne ved brannkrav?»
- **Fri KI uten rammer.** I Trond sin tidligere idé, AI_BYGGplant, tegnet KI en boligblokk på 12 etasjer da den ble bedt om en liten hytte. Derfor svarer rådgiveren i *Fra tomt til tak* bare innenfor godkjente fakta.
- **Snarveier som ingen test fanget.** Retroen etter epic 3 fant kode der KI hadde valgt den enkle løsningen:
  - Andelen til reserven ble regnet ut på nytt i stedet for å bli lest fra motoren (F4).
  - Kontrakten mellom app og server var kopiert for hånd, uten en test som sjekket at de var like (F5).
  - En varselregel manglet kilde, selv om storyen var satt til `done` (F1).
- **Tester som bare sjekker det KI selv har forstått.** Alle 1675 enhetstestene var grønne. Likevel fant nettlesersjekken 11. desember to feil: en dialog som la seg over et varsel på smale skjermer, og en begrepsboks som lukket seg for tidlig.
- **Språkmodellen i appen.** Tallkontrollen forkastet først gode svar fordi rådgiveren nevnte riktige tall fra andre steg, som «uke 67» (F-6/F-7). I kvalitetstesten 8. desember ble 0 av 32 svar forkastet. Ett spørsmål fikk likevel ikke svar fordi kallet tok for lang tid, og «Hva er rigg og drift?» ble feilaktig merket som utenfor temaet. Om svarene er *nyttige*, må vi vurdere selv.

*Kilder:* `refleksjon-prd.md`, `epic-3-retro-2026-12-07.md`, `b7-sm5-live-round-2026-12-07.md`, `implementering/adviser-eval/2026-12-08-1705.md`, PR #163
**Avhengighet og forståelse:** ✍️
**Kreativitet og problemløsning:** ✍️

### 4.3 Sammenligning: med og uten KI

KI ga oss veldig mye hjelp og gjorde at vi kunne lage et prosjekt uten å ha så mye forkunnskaper i programmering eller i byggeprosjekt. Vi hadde ikke klart å lage dette prosjektet uten KI, iallefall ikke innenfor denne tidsfristen og med nåværende kunnskap innenfor feks programmering.


### 4.4 Samlet vurdering    Hedda  

✍️ **SKRIV:** Netto positiv eller negativ? Viktigste lærdom?

---

## 5. Etiske implikasjoner 

### 5.1 Ansvar og eierskap  hedda 

✍️ *Vinkel:* gruppa godkjente hver PR. Hvem eier regler KI har foreslått?

### 5.2 Transparens   elisabeth 

✍️ *Vinkel:* KI-bruken er dokumentert i `.logs/`, `.memlog.md`, `G115_Dilemmas.md` og i commit-meldingene (Co-Authored-By).

### 5.3 Påvirkning på læring og kompetanse   hedda 

✍️

### 5.4 Arbeidsmarkedet     hedda 

✍️

### 5.5 Datasikkerhet og personvern    elisabeth 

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

Forsøkte å være bevist på hva som ble delt med Claude under utviklingen i semesteret. Elisabeth valgt å sette opp en egen pc kun til dette faget for å unngå en sammenblanding/tilgang til private data siden agenten er installert på roten. Nøkkelen vil bli avsluttet etter semesteret/sensuren, og har uansett satt med utgang 01. mars 2027.

---

## 6. Teknologiske implikasjoner    TROND 

### 6.1 Kodekvalitet og vedlikehold   TROND 

> **Hele punkt 6 er skrevet av Trond 13. desember.** Teksten er språkvasket med Claude Code, se merknaden helt til slutt i rapporten.

Som gruppe har dette vært utfordrende. Vi startet med å la KI-en ta mange valg, også de store. Dette la retningen for hele prosjektet.

**Kodekvalitet:** KI-en har en enorm kapasitet og skriver mer i sekundet enn vi klarer om dagen. KI-en tar sjelden feil, men ofte utfører den oppgaver annerledes enn det vi ser for oss. Selve koden har vært grei å ha oversikt over i Visual Studio Code, som alle gruppemedlemmene bruker. Koblingen mot GitHub gir også en viss oversikt. Vi har hatt utfordringer med at KI-en har jobbet i forskjellige branches. Dette resulterte i at vi jobbet på hver vår bit som avtalt, uten å vite at én jobbet lokalt og en annen jobbet i prosjektet. Dette skjedde selvfølgelig etter vår største revisjon, der vi valgte å bytte retning. Vi hadde ca. 8500 linjer med fullgod kode, uten utfordringer å nevne. Vi hadde et «spill», men vi syntes ikke vi traff oppgaven godt nok. Vi kjørte tester på koden opp mot product briefen og oppgaveteksten, og KI-en mente vi var på rett spor, men vi ønsket oss mer interaktiv bruk av KI i prosjektet.

Da valgte vi å legge hele koden til side og bruke KI til å endre mappe- og filstrukturen på vegne av oss. Det var også mye i første utkast som vi likte, så vi valgte å bruke en del av dette på nytt. Dette ga oss en komplisert struktur i GitHub og i koden. Vi har etter flere runder stadig snevret inn det som har hengt igjen fra første utkast, og er fornøyd med det. Når det gjelder selve kodekvaliteten, er den god. Vi følger stadig med på hva KI-en skriver, hva den erstatter og hva som blir brukt. Siden koden vår nå har tippet 50 000 linjer, er det utenfor vår rekkevidde å lese og kvalitetssikre alle linjene. Vi får likevel god visualisering av koden vi isolert sett jobber på. Dette håndterer vi fint. For kode vi trenger mer dybde i, bruker vi igjen KI til å hjelpe oss med å tolke og forklare koden.

**Vedlikehold:** Dette har gått bra, fordi vi konsekvent bruker KI, og alle har valgt å bruke Claude. Det gir en god samkjøring av vedlikeholdet, både av koden og av repoet. Som nevnt startet vi rett og slett for tidlig, noe som ga oss en del kode og filer i repoet da vi startet på «nytt». Vi synes vi har ryddet godt opp i dette, og har kjørt flere iterasjoner hvor vi flytter og sletter filer som ikke er relevante. Vi har også ryddet opp i filer manuelt. Det er jo det som gir raskest progresjon, men koden er bygget opp over flere filer, noe som har gjort at vi har opplevd 404-feil, rett og slett fordi deler av koden har blitt flyttet vekk og/eller slettet. Vi har hatt god kontroll på produktet, så når vi har fått feil, har en av oss satt i gang Claude og rettet fortløpende.

**Vercel:** Denne har Elisabeth hatt ansvar for, og dette har vært den delen av prosjektet vi tre andre har hatt minst innsikt i. Det er fordi det er laget en privat innlogging som vi ikke har delt oss imellom. Det vi derimot har gjort, er at vi fra oktober har hatt faste ukentlige møter, hvor vi har sittet sammen på Teams. Da har vi delt skjerm oss imellom, delt bilder eller diskutert, slik at alle har fått noe innsikt i bruken. Det praktiske med å opprette brukere osv. er vi alle innforstått med.

På generell basis synes vi at vi har god kvalitet og har vedlikeholdt prosjektet på en god måte.

### 6.2 Standarder og beste praksis    TROND 

Vi synes vi har fulgt gode standarder og beste praksis. Et konkret eksempel er at vi har lagt inn referanser til kulturminneloven. Dette er en finte for spillerne, men det er også korrekt i henhold til beste praksis om man finner noe i grunnen ved konstruksjonen av en byggegrop. Det fine med en slik referanse er at vi ikke trenger å finlese på Lovdata om loven er korrekt. Vi refererer til en lov som er kvalitetssikret og åpen for publikum.

Vi har ved flere anledninger funnet kode som vi ikke selv ønsker å bruke. Dette har vi revidert fortløpende. Siden vi har 49 000 + 8000 linjer med kode, er vi innforstått med at ikke all kode er perfekt optimalisert, og at den kan inneholde uønsket innhold, men vi har god kontroll på det ferdige produktet. Det er sluttproduktet som teller, og i dette prosjektet har vi en akseptert risiko. Kode som har skapt utfordringer i byggingen av appen, er allerede slettet.

1. Nei, KI-en gjør ikke alltid det. Det er vårt ansvar å sikre at KI-en ikke lager hallusinasjoner. KI-en er programmert til å lage et svar. Om prosjektet vårt hadde vært å lage en håndbok for selvhjelp ved blodpropp, ville vi hatt et mye større ansvar for at innholdet faktisk var kvalitetssikret av oss som utviklere. Siden vi har en simulator som utfordrer spilleren til å slå KI, basert på valg og hjelp fra en rådgiver, har produktet to forskjellige funksjoner. Det er selvfølgelig ønskelig at applikasjonen vår også følger alle de beste byggestandardene, men skal den ha noe underholdningsverdi, må vi akseptere noen snarveier.

2. En av våre første inputer var at vi ønsket at et skjema skulle se ut som om det var generert av Windows. Det fikk vi, bare med Windows 3.1-grafikk. Dette handler om at konteksten vår ikke var klar nok, nettopp fordi vi regnet med mer moderne grafikk.

   Videre har vi hatt løsninger som vi har ønsket å forbedre. Det handler i stor grad om at vi gir prompter som kan tolkes. Vi har prøvd å være korte og presise, med konkrete oppgaver. Her har vi ofte sett at KI-en selv foreslår ganske godt. Hvert ord som kommer opp, har en verdi. Det er utfordrende for oss å hele tiden gi så konkrete prompter. Dessuten er sjansen for at det ikke blir helt som tenkt, uansett til stede. Derfor har vi prioritert å gi god input på rammen for oppgaven vi skal løse, og deretter kjørt iterasjoner av koden for å oppnå ønsket resultat. Dette har fungert godt.

3. Det er helt klart noe av det viktigste vi som utviklere må gjøre. KI-en produserer svar. Den største utfordringen vi har sett med dette, er der vi rett og slett ikke helt har visst hvilken retning vi skulle gå videre. Uten en helt konkret retning har det vært utfordrende å validere forslagene.

### 6.3 Fremtidig utvikling TROND 

1. Dette er fremtiden. KI er så vanvittig sterkt at det er vanskelig å egentlig forstå hvor komplekse de store LLM-ene er. Hastigheten, kvaliteten og mulighetene er så enorme at unge voksne har et utrolig kraftig verktøy til å utvikle hva som helst fremover. Grunnen til at jeg sier unge voksne, er at SSB sier at 9 av 10 mellom 16 og 24 år bruker KI aktivt. Dette er generasjonen som skal ut i arbeidslivet og jobbe som programvareutviklere. Med dette fantastiske verktøyet er det fantasien som er den største utfordringen for de fleste. For ti år siden var det utenkelig at så mange kunne utvikle kompleks programvare med koding, slik vi har gjort i prosjektet, uten faktisk å kunne kode. Vi driver med vibe coding. Det betyr at vi gjennom et studium som IBE160 kan få nok innsikt til å forstå hvordan vi skal strukturere en kode, hvordan vi skal evaluere den, og hvordan vi kan arbeide med den. Dette er et eksempel på hvorfor KI vil være med på å forme programvareutvikling fremover.

2. IT-ferdigheter er fortsatt viktige. Det er så mange programvarer, integrasjoner mot forskjellige løsninger og forskjellige måter å bruke KI på, at dette kommer man ikke utenom. Man må kunne bruke disse verktøyene. Vi vil også trekke frem personlige ferdigheter som å være nysgjerrig, tørre å prøve og tilegne seg kunnskap. På dette feltet tenker vi at KI er et fantastisk verktøy. Det norske skolevesenet har andre bekymringer, uten at vi går nærmere inn på det nå.

3. Struktur er noe av det vi må trekke frem. Vi har fått innføring i GitHub. Dette er én av flere løsninger, men en slik løsning lar flere brukere jobbe på samme kode samtidig.

   Sette seg inn i rammeverk. Det er et utprøvd verktøy som hjelper brukerne å holde seg innenfor visse rammer. Til vår bruk har BMAD fungert godt.

   KI. Det finnes flere. Vi har valgt å bruke Claude Code. I løpet av semesteret har ChatGPT Codex sluppet en ny modell som har mange nye styrker. Grok og en haug andre er gode, store LLM-er. Vi har hatt litt nytte av å støtte oss på ChatGPT, men i prosjektet og utviklingen av det har Claude fungert utmerket. Det viktigste er å finne en man selv liker å jobbe med.

Har man disse tre, kan man utvikle nesten hva som helst. Det er utrolig kraftig, innovativt og moro å holde på med. Anbefales.

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer   HEDDA 

1. For å få et best mulig resultat bør man ha en god plan på hva man ser for seg og målet man ønsker å nå. Det vil gi en ryddigere, og raskere vei til målet. Det bør derfor legges mer tid på en god plan i starten. Syntes vi startet kanskje litt for tidlig med product briefen, det burde vært satt av litt mer tid med forelesninger og støtte for å kunne komme opp med en god plan/mål for product briefen. Det burde kanskje vært en annen obligatorisk innlevering for å luke ut de som ikke tenkte å ta faget videre.
2. 
3. 

*Forslag fra utkastet i `refleksjon-prd.md`:* «KI er god til å finne hull mot en sjekkliste, men gruppa må spørre om hvert tillegg tjener tesen før det godkjennes, ikke etterpå.»

### 7.2 Hva ville dere gjort annerledes?  OSKAR 

- Tekniske valg: ✍️
- Bruk av KI: ✍️
- Samarbeid og organisering: Brukt mer tid i startfasen med å sette et klart mål tidlig, hva ønsker vi at resultatet skal bli.  ✍️

### 7.3 Anbefalinger  trond /elisabeth 

**Innspill fra Trond** *(utkast fra Claude Code 13. desember, satt sammen av Tronds egne notater i `refleksjon-prd.md` fra første versjon og fram til 11. desember; Trond retter og bekrefter)*:

**Råd om effektiv bruk av KI**

- **Vent med å bygge til dere vet hva dere vil ha.** Vi startet å bygge for tidlig og hadde ikke grunnlag for å gjøre gode valg i starten. Det preget hele perioden. Med en klarere plan fra gruppa tror jeg vi hadde fått et bedre produkt.
- **Bruk et rammeverk og agenter.** Jeg ble imponert over hva som ble generert, og hvor bra agentene fungerte. BMAD og skills er definitivt en styrke ved Claude.
- **Bruk et verktøy der dere ser hva KI gjør.** Jeg gikk over til Visual Studio Code, fordi det ga meg lettere og bedre kontroll når jeg kunne se i koden og ha filene oppe.

**Fallgruver å unngå**

- **Ikke la KI ta de første valgene for dere.** Product briefen vår kom tidlig og var bra, men den var i stor grad skrevet av KI. Da ble grunnlaget for hele prosjektet bygget på valg KI hadde tatt.
- **Ikke gi KI frie tøyler.** I en tidligere app ba jeg om at inputen skulle være KI-generert uten regler. Jeg skulle bygge en liten hytte og fikk et leilighetsbygg på 12 etasjer. KI skal lage det som blir bedt om, ikke mer.
- **Ikke godta et produkt som bare er tekst.** Første versjon av spillet var altfor kjedelig: masse tekst og ingen visualisering av hva som skjedde. Det samme kom tilbake da jeg testet den ferdige appen i desember. KI lager gjerne tekst og tall, og dere må selv be om det som gjør produktet verdt å bruke.
- **Ikke mål bidrag i antall commits.** Vi tok beslutningene sammen i ukentlige møter, men det var stort sett én som skrev inn i prosjektet. Filer som KI lager etter felles beslutninger, telles på den som pusher.

**Beste praksis vi oppdaget**

- **Test som bruker.** Jeg ba spillet om et bygg på 5 uker. Det ble bygget på 67 uker, og resultatet sto likevel som OK. Alle testene var grønne. Én gjennomspilling ga tolv forbedringspunkter som ingen automatisk test hadde funnet.
- **Fordel de tunge oppgavene.** Øktene jeg hadde alene, gikk nesten alltid til små ting som issues, refleksjoner og feilretting. De burde vært brukt til tyngre oppgaver, slik at arbeidet og bruksgrensene ble bedre fordelt.
- **Møt hverandre fast.** Ukentlige møter i over to måneder gjorde at vi tok beslutningene i fellesskap, også når KI gjorde selve skrivingen.

**Innspill fra Elisabeth:** ✍️

### 7.4 Personlig refleksjon (individuelt)

**Trond Engelstad:**
✍️ *(skrives av Trond)*

> **Grunnlag, ikke ferdig tekst.** Under står Tronds egne ord ordrett fra «Input from the group» i `refleksjon-prd.md` (gitt i Claude Code-økter 22. nov, 8. des og 11. des). Punktene fra 11. des ligger i PR #208, som ikke er flettet ennå. Overskriftene er lagt til.

- **KI sin rolle (22. nov):** «foreløpig mye avklaringer å lite bruk i selve utviklingen. men i utviklingen av "regjeringskvartelet" ble jeg imponert over hva som ble generert og hvor bra agentene fungerte. Bmad og skills er definitivft en claude styrke.»
- **Kontroll over KI:** «venner meg til å bruke visual studio code, som jeg syntes gir meg lettere og bedre kontroll over hva AIen gjør ved å se i koder, ha filtrer oppe etc.»
- **Tilbakeblikk på hele perioden (11. des):**

  > «Vi startet og bygge for tidlig. Vi hadde ikke grunnlag til å gjøre gode valg i starten. Det var "oppfordret" i forelesnignene og begynne så fort GIT var åpnet. Dette gjorde at vi kom til dels litt skeivt ut, og preget hele perioden. Det er dog en læringskurve så etter endt stuide så kan vi mer, og ser tidligere feil selv.
  >
  > Det burde vært laget en klar storymode fra gruppa. Vi fikk oppgaver å velge i, og valgte uten å ha særlig godt grunnlag for det så veien ble til mens vi fulgte forelesninger. Hadde vi hatt en klarere plan så tror jeg vi hadde hatt et bedre produkt. Vi hadde product brief tidlig. denne biten var bra, men skrevet i stor grad av AI, så basen var basert på Ai genererte valg. Jeg tror vi hadde endt opp med et annet produkt om vi hadde startet senere, med bedre grunnlag.
  >
  > gruppearbeidet har fungert bra. Vi har hatt ukenltige møter i over 2 måneder. Vi har gjort mange beslutninger i fellesskap, men det er en som stort sett har skrevet i prosjektet. Dette gjør at noen kommer "høyt" ut på bidragelse og noen "lavere". det er litt dumt for vurderingene og bidrag er ganske likt i gruppa, men AI genererte filer i GH er gjort i fellesskap men telt av den som pushet.»
  >
- **Gruppearbeid og egne økter (11. des):** «jeg synes gruppearbeidet var godt, men hadde  utfordringer med å gjøre større ting da dette var et felles prosjekt. det gjorde at økter jeg hadde alene gikk nesten alltid til små ting som issues, refleksjoner og rette bugs, mens de burde vært brukt til tyngre oppgaver for å fordele tokens bedre»
- **Fra de tidligere appene (okt–nov):**

  - ByggAPP v0.4, 27. okt: «spillet er alt for kjedelig. Det er bare masse masse tekst, ingen visualisering av hva som skjer. Bygg 3d modellen sammen med spillet, og ikke som et lite vindu.»
  - ByggAPP v0.5, første testrunde: «1. Vis bedre hvem som snakker. zoom gjerne litt inn på personen. 2.Mindre tekst. det blir veldig repetativt med alle tall og uker hele tiden.»
  - AI_BYGGplant v0.1, 29. okt: «Inputen skal være AI generert uten regler.»
  - AI_BYGGplant v0.5, 9. nov: «appen fungerer ikke som tenkt.Jeg skulle bygge en liten hytte, og det ble valgt  12 etasjers lelighetsbygg. den skal generere det som blir forespurt. ikke mer.»
- **Testrunde 1 som spiller (11. des):**

  - «resultatet gikk. Det er ikke OK fordi det er bygget innen 67 uker. Jeg ba den bygge på 5 uker.»
  - «Når jeg velger så ser jeg AIens vei. Den er helt lik som min fordi jeg bruker "som anbefalt" og AI tar også utgangspunktet i min håpløse plan. Det burde den ikke gjort.»
  - «Rådgiver virker litt "dum"» og «Ai burde i tillegg vært klarere på hva som skjer ved valgene til spilleren, uten å nødvendigvis stoppe spilleren.»
  - «Savner og kunne gjøre noe med 3D vinduet. Det flytter litt på seg i passe fart, men er "kjedelig" å bare se på»
  - «ikke noe visuelle tilbakemeldinger om at det ikke gikk. kun tekst.»
- **Ombyggingen med agenter (11. des):** «ta alle forbedringsforslag og sett i gang med skills og agenter og bygg om. Avklart med oskar.», og senere «merg alt og push».

**Oskar Lia:**

> **Grunnlag, ikke ferdig tekst.** Under står Oskars egne ord ordrett fra «Input from the group» i `refleksjon-prd.md` (gitt i Claude Code-økter 22. nov og 7. des). Overskriftene er lagt til.

- **Om arbeidsfordelingen:** «Nei vi gjorde det gjennom møter og jeg utførte bare.»
- **Hvem som tok beslutningene:** «ja alle er med i øktene ukentlig og tar beslutninger sammen.»
- **KI sin rolle:** «Fordeler og ulemper, i starten visste vi ikke noen ting om faget eller hvordan det skulle gjøres før vi bestemte oppgave og startet arbeidet. Det skapte derfor mye kløning for oss og kommunikasjon med KI. Det positive med ki-rns rolle er at den utypder valg og vurdering, som gjør at man får en fortåelse og kan ta valg sammen.»
- **Hvorfor fritekst til KI ble et må-krav:** «For å ha klar linje, hele hensikten med KI er jo å bruke det, derfor er det et must å kunne bruke det i spillet. Grunnen til vi rotet med dette i starten, var for det var dårlig beskrevet i oppgaven og vi trodde det var negativt, fremofor positivt.»
- **Hva som kom fra KI (7. des):** «ja mye kom fra Ki, enkelt på grunn av at vi ikke hadde inngangsverdier til prosjektet. Jeg følte at vi måtte gjøre en hel masse valg, lenge før vi visste hva det gikk ut på. Det gjorde at KI sto for mange valg i starten. Senere fikk vi en klar linje hva vi tenker, og hvordan det skal gjøres. Derav endret vi store deler av tanken bak spillet, men måtte likevell holde oss til noen av rammene vi satt fra start.»
- **Hvordan vi vurderte KI-forslagene mot tesen:** «Vi vurderte de ut fra hvilke læring vi ønsker at man sitter igjen med, hva som er tanken at "spillet" skal gjøre tydeligere. Likevel har vi nok ikke truffet 100% av hva jeg kanskje så for meg, men det har med at vi måtte lage et spill, kontra min tanke på å lage en universell side som kan brukes til å holde i ulike prosjekter. Feks hente inn priser på materialer, sette opp forslag,at ai forteller om kjente fallgruver, ai kan hjelpe oss til løsninger, når problemer skjer osv.»
- **Prisen på innleid arbeidskraft (7. des, da KI foreslo å endre den):** «behold det som idg, i refleksjonen begrunner vi det med hoteller og overnattinger, verktøy og utstyr osv, du ser tegningen»

**Hedda Endregaard:**
✍️ *(skrives av Hedda, gjerne med utgangspunkt i innspillet i `refleksjon-prd.md`)*

> **Grunnlag, ikke ferdig tekst.** Under står Heddas egne ord ordrett fra «Input from the group» i `refleksjon-prd.md` (gitt i en Claude Code-økt 24. nov). Overskriftene er lagt til.

- **KI sin rolle:** «Jeg synes KI har vært et nyttig verktøy i prosjektet, spesielt til å strukturere arbeidet, utarbeide dokumentasjon og effektivisere arbeidsprosessen. Samtidig har det vært utfordrende å forstå enkelte tekniske begreper og kommandoer. Derfor har jeg stilt spørsmål underveis for å forstå hva KI-en gjør, og for å beholde kontrollen over endringene.»
- **Kontroll over KI (instruksjoner hun ga):** «sjekk git status før du kjører git pull, slik at ingen lokale endringer går tapt», og «ja, commit lokat, men ikke push».
- **Om utkastene til svar på Bårds spørsmål:** «Jeg synes begge utkastene er rimelige. Jeg er enig i at KI bør brukes som et hjelpemiddel, men at gruppen må kontrollere og vurdere forslagene før de godkjennes. Jeg synes også det er viktig å presisere at R31–R34 kun dekker FR-32 til FR-35.»

**Elisabeth Sandberg:**
Jeg synes det har vært interessant og lærerrikt å jobbe med KI i faget og i prosjektet. KI har bidratt til at man kan jobbe med et prosjekt som man i utgangspunktet mangler kunnskap til å kunne gjøre på egenhånd. Det har gått mye raskere enn om man skal lære seg alle programmer og fagfelt selv. KI er et svært godt verktøy til å kunne håndtere de store mengdene som må til for et slikt prosjekt, og det har spart oss for veldig mye tid. Jeg opplevde at KI ga støtte underveis med forklaringer, og at BMAD-rammeverket var til uvurderlig hjelp. Var det noe jeg lurte på underveis, var det bare å spørre KI, og man fikk god forklaring.

Samtidig opplevde jeg at det var vanskelig å få full oversikt over prosjektet. KI tok mange avgjørelser underveis, og mengden informasjon og data som ble produsert var stor: dokumenter, regler, tester, logger etc. Det gjorde at jeg noen ganger var usikker på om jeg kunne stole på beslutninger og vurderinger, siden de ikke var direkte valgt selv og de ble litt "borte i mengden". Det var dessverre også ikke alltid like lett å forstå hva man egentlig skulle godkjenne eller vurdere underveis. Det var også litt utfordrende å holde oversikt over hva de andre i gruppen hadde gjort, eller hva "deres KI" hadde avgjort. Når flere i gruppen jobber med hver sin KI-agent, kan arbeidet og beslutninger gå i "flere retninger" uten at alle vet om det. Det kan også være utfordrende å enes helt om hvilken vei man skal gå, siden det er så mange avgjørelser som skal tas på veien, og man kanskje ikke har helt bilde av hvordan målet skal se ut, eller kanskje ikke ser for seg helt det samme målet heller.

Feilmeldingene fra de automatiske kontrollene / CI var en annen utfordring. Det var vanskelig å forstå hvorfor de oppsto. De gikk greit å rette med KI, men det gjorde at jeg ble litt skeptisk til om jeg kunne stole på resultatene. Jeg liker også best å forsøke og forstå hvorfor ting/feil skjer, slik at man kan ta lærdom av det videre og evt unngå at slikt oppstår igjen.  Det synes jeg var utfordrende med KI, siden så mye gikk "over mitt hodet".

Brukergrensen i Claude-abonnementet, med tokens og f.eks. 5-timersgrensen, kunne tidvis være utfordrende. Når man tar faget ved siden av jobb, må det gjerne jobbes litt i bolker, og man kan ikke sitte med det hver dag. Det var litt uheldig når slikt legger begrensninger på tiden man har til rådighet.
Jeg opplevde at selve faget og prosjektoppgaven krevde mye tid og ressurser, selvom KI gjorde det aller meste av prosjektoppgaven.

---

## 8. Vedlegg   elisabeth har gjort mye 

**A. Lenker**

- GitHub: https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad
- Appen: https://g115-endregaard-haaseth-sandberg-en.vercel.app

**B. Skjermbilder** Tatt 13. desember i Edge med laptopens eget skjermkort, så 3D vises. Alle bildene, med forklaring, ligger i [`app/docs/skjermbilder/2026-12-13/`](app/docs/skjermbilder/2026-12-13/README.md). Skjermbildene fra nettlesersjekken 11. desember er tatt uten GPU og viser derfor ikke 3D.

1. Startskjermen: `1440-start.png`
2. Stadium 1: konsept, tidsplan med Gantt-diagram og legg frem: `1440-konsept.png`, `1440-tidsplan.png`, `1440-leggfrem.png`, og de samme stegene ved 125 % skalering (`skalering-125-*.png`). ✍️ Risiko og reserve mangler.
3. 3D-byggeplassen: `gpu-3d-godkjent-plan.png`, `gpu-3d-uke39.png`, `gpu-3d-uke52.png`, og byggegropen og lysene mens man går (`4-13-*.png`)
4. Rådgiveren med et varsel og grunnlaget for det: `skalering-125-tidsplan.png`
5. Stadium 2: `skalering-125-stadium2.png` viser prognosen. ✍️ En hendelse med valg mangler.
6. Debriefen: `1440-resultat.png` viser resultatet og starten på budsjettbroen. ✍️ Beslutningene som betydde mest mangler.

**C. Testresultater**

| Vedlegg | Hva det viser | Fil |
| --- | --- | --- |
| Manuell testplan | Testradene og kjente avvik | `app/docs/manual-test-plan.md` |
| Kvalitetstest av rådgiveren | 32 spørsmål mot produksjon, 8. desember | `implementering/adviser-eval/2026-12-08-1705.md` |
| Live-runde SM-5 | Første runde med rådgiveren i produksjon, 7. desember | `implementering/b7-sm5-live-round-2026-12-07.md` |
| Ytelse og tidsbruk | Protokoll og resultatark for hastighet og lengden på en gjennomspilling | `app/docs/performance-and-timing.md` |
| Automatiske tester | Enhetstester, nettlesertester og tilgjengelighet | `app/src/**/*.test.ts`, `app/e2e/` |

**D. Planlegging og prosess**

| Vedlegg | Fil |
| --- | --- |
| Brief, research, PRD, UX og arkitektur | `planlegging/` |
| Epics og stories | `planlegging/epics.md` |
| Story-specs med Review Triage Log | `implementering/spec-*.md` |
| Sprintstatus | `implementering/sprint-status.yaml` |
| Retroer | `implementering/epic-1-retro-2026-11-30.md`, `implementering/epic-3-retro-2026-12-07.md` |
| Utsatte forbedringer | `implementering/deferred-work.md` |
| Endringslogg | `G115_Changelog.md` |

**E. Dokumentasjon av KI-bruken**

| Vedlegg | Fil |
| --- | --- |
| Valg KI la fram, og svarene våre | `G115_Dilemmas.md` |
| Den samlede prompten | `G115_FinalPrompt.md` |
| Beslutninger per planleggingsdokument | `.memlog.md`-filene i `planlegging/` |
| Sesjonslogger per person | `.logs/<navn>/` i roten av repoet |
| Svar på Bårds PRD-spørsmål og innspillene fra gruppa | `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/refleksjon-prd.md` |

---

**Ordantall:** ✍️ (mål: 3000–5000)

---

> **Språkvask.** Tekst som gruppemedlemmene har skrevet selv, er språkvasket med Claude Code: rettskriving, tegnsetting og setningsbygning. All tekst er beholdt, og innholdet og meningene er forfatterens egne. Per 13. desember gjelder dette punkt 6 (Trond).
