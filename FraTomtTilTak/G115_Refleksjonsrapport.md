---
title: "Refleksjonsrapport – Programmering med KI (G115)"
status: skjelett
created: 2026-12-08
mal: 01. Admin/reflection-report-template.md
---

# Refleksjonsrapport – Programmering med KI

> **SKJELETT, ikke ferdig tekst.** Claude Code laget dette 2026-12-08 etter malen i `01. Admin/reflection-report-template.md`. Fakta som står her er hentet fra repoet, og kilden står ved siden av. Alt merket **✍️ SKRIV** må gruppa eller den som er nevnt skrive selv. Ikke la KI skrive de personlige refleksjonene (7.4).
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

*Fakta:* *Fra tomt til tak* er et nettbasert læringsspill i prosjektstyring for byggeprosjekter, i tre stadier: planlegge, gjennomføre og debrief. Studenten lager en plan (konsept, tidsplan, milepæler, risiko og reserve), kjører prosjektet gjennom hendelser og beslutninger, og får til slutt en debrief som forklarer hvorfor resultatet ble som det ble. En KI-rådgiver forklarer og gir råd innenfor godkjente fakta. Appen kjører på https://g115-endregaard-haaseth-sandberg-en.vercel.app.
*Kilder:* `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/prd.md` §1, `planlegging/briefs/brief-G115-tre-stadier-2026-10-29/`

✍️ **SKRIV:** Hovedmålet med appen med egne ord. Hva skal studenten sitte igjen med? Tesen i PRD-en er at studenten skal oppleve *hvorfor* byggeprosjekter går over tid og budsjett.

### 2.2 Arbeidsmetodikk

*Fakta:*
- **Oppgavefordeling:** Gruppa møttes ukentlig og tok beslutningene sammen. Oskar gjennomførte planleggingen med Claude Code. Fra 22. november ble arbeidet delt opp i stories fra `epics.md`, og hver person bygde sine egne. Hvem som gjorde hva står i tabellen «Who did what» i `refleksjon-prd.md`.
- **Samarbeid:** GitHub med én gren og én pull request per story (131 merget PR-er per 8. desember), CI på alle PR-er, sprintstatus i `implementering/sprint-status.yaml`, retroer etter epic 1 (30. november) og epic 3 (7. desember). Hver person logget KI-øktene sine i `.logs/<navn>/`.
- **KI i prosessen:** Claude Code med BMAD-rammeverket gjennom hele løpet, fra brief via PRD, UX, arkitektur, epics og sprintplanlegging til bygging, kodegjennomgang og retroer.

✍️ **SKRIV:** Hvordan fungerte dette i praksis? (Teams/møter, tilfeller der arbeidet krysset hverandre, som story 3.3 som ble bygget to ganger, og arbeidsreglene B5/B6 dere innførte etterpå.)

### 2.3 Teknologi og verktøy

*Fakta (fra `app/package.json` og `README.md`):*
- **Frontend:** TypeScript, Vite, Three.js (3D-bygget og byggeplassen), HTML/CSS med egne design-tokens
- **Backend:** serverfunksjoner på Vercel (`app/api/`) som kaller Claude gjennom Anthropic SDK, med en kontroll av tallene i svaret
- **Database:** ✍️ sjekk og skriv (det ser ikke ut til at appen bruker noen database)
- **KI-verktøy:** Claude Code (utvikling), Claude Haiku (rådgiveren i appen)
- **Andre verktøy:** BMAD, GitHub og GitHub Actions (CI), Vercel, Vitest og jsdom (enhetstester), Playwright og axe-core (nettlesertester og tilgjengelighet), Biome (lint og format), ✍️ editor (VS Code?)

### 2.4 Utviklingsfaser

*Fakta, tidslinje (fra `G115_Dilemmas.md`, `planlegging/` og git):*
- **7. sep:** repoet opprettet
- **22.–27. okt:** ByggAPP v0.1–v0.5 (Trond) med tre testrunder. AI_BYGGplant som tidligere idé.
- **29. okt:** brief for tre stadier. Prosjektet *Fra tomt til tak* ble valgt.
- **31. okt – 5. nov:** research (referanseprosjekter, brannregel), PRD, simuleringsregler, UX, arkitektur
- **12. nov:** Bårds tilbakemelding på brief og PRD. **18. nov:** PRD revidert og tidligere planer arkivert.
- **22. nov:** sprintplanlegging. Bygging av epic 1–6 fra 22. nov til ✍️.

**Fase 1: Planlegging**
- *Fakta:* BMAD-flyten brief → research → PRD → UX → arkitektur → epics og stories. Simuleringsreglene (R1–R34) med regneeksempler ble skrevet før koden etter Bårds tilbakemelding om at simuleringsmodellen manglet.
- *Prompter:* beslutninger og prompter står i `.memlog.md`-filene i `planlegging/` og i `G115_Dilemmas.md`. Den samlede prompten er i `G115_FinalPrompt.md`.
- ✍️ **SKRIV:** Hvordan brukte dere KI her? Malen krever *alle* stegene, så vis til filene over og oppsummer.

**Fase 2: Utvikling**
- *Fakta:* epic 1 (regler og tester), 2 (plansteget og 3D), 3 (KI-rådgiveren), 4 (gjennomføring), 5 (debrief), 6 (test og overlevering). Hver story ble bygget med `bmad-build` (plan → kode → gjennomgang → PR). Specs ligger i `implementering/spec-*.md`, og loggene i `.logs/`.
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

**Utfordring 1:** ✍️ tittel
- Problem: ✍️
- Løsning: ✍️
- KI sin rolle: ✍️

**Utfordring 2:** ✍️ tittel
- Problem: ✍️
- Løsning: ✍️
- KI sin rolle: ✍️

### 3.2 Samarbeidsutfordringer

*Kandidater:* story 3.3 ble bygget to ganger samtidig (F6, regel B5). Sprintstatus hang etter mergene (F7, regel B6). Gruppebeslutninger kom etter storyene som trengte dem (A8/B2). Det var vanskelig å se hva de andres KI-agenter hadde bestemt (Elisabeths innspill).
✍️ **SKRIV:** Hva skjedde, og hvordan løste dere det?

### 3.3 KI-spesifikke utfordringer

*Kandidater:* KI tok mange valg tidlig fordi gruppa manglet inngangsverdier (Oskar). Mengden dokumenter gjorde det vanskelig å vite hva man godkjente (Elisabeth). Feilmeldingene fra CI var vanskelige å forstå (Elisabeth). Bruksgrensene i Claude-abonnementet (Elisabeth). Tekniske begreper og kommandoer (Hedda).
✍️ **SKRIV:** Hvordan håndterte dere dette?

---

## 4. Kritisk vurdering av KI sin påvirkning

*Råstoff:* innspillene fra Oskar, Hedda og Elisabeth i `refleksjon-prd.md` («Input from the group»).

### 4.1 Fordeler med KI-assistanse
**Effektivitet og produktivitet:** ✍️
**Læring og forståelse:** ✍️
**Kvalitet på koden:** ✍️ (tester, CI, kodegjennomgang i hver story, tilgjengelighetssjekk)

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
✍️ *Fakta:* API-nøkkelen er lagret som Secret i Vercel og når aldri nettleseren. Rådgiveren har et tak på 20 kall per spilløkt, og en forhåndsbetalt kreditt setter grensen for kostnaden. *Kilde:* `README.md`. Hvilke data delte dere med Claude Code?

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
✍️ *Kandidater:* kontrakten var kopiert for hånd mellom `api/` og `src/` (F5), og ett tall ble regnet ut på nytt i stedet for å lese det fra motoren (F4).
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
- ✍️ Skjermbilder (planstegene, 3D-byggeplassen, rådgiveren, debriefen)
- Planlegging: `planlegging/` · Stories og retroer: `implementering/` · Prompter og beslutninger: `G115_Dilemmas.md`, `G115_FinalPrompt.md`, `.logs/`

---

**Ordantall:** ✍️ (mål: 3000–5000)
