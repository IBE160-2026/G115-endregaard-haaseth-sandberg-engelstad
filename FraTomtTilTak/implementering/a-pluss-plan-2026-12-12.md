# Plan for å løfte prosjektet mot toppkarakter (skrevet 2026-12-11, til bruk 2026-12-12)

Skrevet av Trond med Claude Code. Ingen kode er endret i denne økten: bare analyse, tester og to prompter.

> **Merknad 2026-12-13: historikk.** Planen viser status 11. desember. Tallene og funnene er ikke oppdatert etterpå. Henvisningene til F7 og F9 er rettet 2026-12-13: de kom inn i `main` via PR #220 (regelrevisjon 15 for F9 og 16 for F7), ikke via #214 og #216 som planen først sa. De ferdige specene er `spec-f7-ai-own-plan.md` og `spec-f9-plan-gap-and-permit-floor.md`, og `spec-r1-ai-own-plan.md` er erstattet av F7-specen. Oskar har tatt opp deler av planen i PR #243 (sporbarhet) og #244 (dekningsmåling).

## Før promptene brukes

1. **Oskars F7 og F9 må inn først:** PR #220 (F7, AI-veien spiller AI-ens egen plan, regelrevisjon 16; F9, minstetid for planfasen og plan mot faktisk i konklusjonen, regelrevisjon 15). Den endrer `prd.md`, `epics.md`, `simulation-rules.md` og `EXPERIENCE.md`. Promptene under forutsetter at den er merget.
2. **PR #220 erstatter designet fra PR #195.** Linjen «Rådgivers egen plan» fjernes, og AI-veien spiller AI-ens egen plan (referanseplanen etter R14) i stedet. `spec-r1-ai-own-plan.md` er derfor erstattet av `spec-f7-ai-own-plan.md`. Endringsforslaget på grenen `docs/r1-correct-course` er også utdatert for F7 og F9, og prompt 2 lager det på nytt.
3. **Gjennomføringsplanen i Canvas kunne ikke leses,** fordi siden krever innlogging (`himolde.instructure.com/courses/4498/pages/gjennomforingsplan`). Lim inn teksten fra siden øverst i prompt 2, så blir kriteriene sjekket mot den. Analysen under bygger på vektingen som står i `G115_Recommendations.md`.

## Testresultater på main (`e3171d0`, 2026-12-11 kl. 21:30)

| Sjekk | Resultat |
|---|---|
| `tsc --noEmit` | Ren |
| Enhetstester (`npm test`) | 1852 av 1852 består, 102 filer, 33 s |
| Lint (`biome check`) | Ren, 249 filer |
| Bygg og `check:bundle` | Rene |
| Nettlesertester (`npm run e2e`) | 22 består, 14 hoppet over, 0 feiler (1,9 min) |
| Testdekning | Ikke målt. Prosjektet har ikke noe dekningsverktøy. |

## Status mot kriteriene

| Kriterium (vekt) | Der vi står | Det som mangler |
|---|---|---|
| 1 Prosess og KI-styring (30 %) | Sterkt spor fra brief til test, med retroer, `G115_Dilemmas.md` og logger | R1-ombyggingen har ingen stories i `epics.md` eller `sprint-status.yaml`. `G115_Changelog.md` stopper 30. november. Ni PR-er ble merget 11. desember uten godkjenning fra et annet medlem. Refleksjonsrapporten har 2282 ord og 58 tomme felt. To av fire har ikke godkjent svarene i `refleksjon-prd.md`. |
| 2 Funksjonalitet (20 %) | Hele løpet kan spilles, med og uten nøkkel | Det nye fra R1 er ikke sett i nettleser med grafikkort. Rådgiver ved hendelser er ikke testet med nøkkel. |
| 3 Kvalitetssikring (15 %) | 1852 enhetstester og 22 nettlesertester, alle grønne | Testrunde 1 feilet, og runde 2 er ikke kjørt. Bildefrekvensen er ikke målt (runde 1 i `performance-and-timing.md`). De fem eksterne testerne er ikke gjennomført (SM-1, SM-2). Testplanen på main har ingen førte resultater. Dekning er ikke målt. |
| 4 Design og brukeropplevelse (10 %) | Funnene fra R1 er bygget inn | UX-dokumentene beskriver ikke de nye kontrollene. Kjent avvik ved 200 % zoom. |
| 5 Arkitektur (10 %) | Ren motor, arkitekturbeslutninger med tester | Arkitekturdokumentet nevner ikke `outcome`, `orbit` og `goals`. To byggtegnere (`scene/building.ts` og `walk/world.ts`) dupliserer materialer og konstanter. |
| 6 README og kjørbarhet (10 %) | README sier nå at appen er bygget, og forklarer kjøring med og uten nøkkel | Mangler et kart over sporbarheten med ett gjennomgående eksempel. Story 6.6 er fortsatt et utkast (PR #146). |
| 7 Ryddig repo (5 %) | 136 grener slettet 11. desember | Seks åpne PR-er. `package.json` sier versjon 0.5.0. 73 åpne punkter i `issues.md` til sammen, og 16 punkter i `deferred-work.md` uten status. |
| Del 2: refleksjonsrapporten | Mye råstoff med kilder | Skal være 3000–5000 ord. Ingen seksjon har en ansvarlig. §7.4 mangler for alle. |

## Funn i koden

| Funn | Hvor | Hvorfor det betyr noe |
|---|---|---|
| Hele kjøringen regnes ut på nytt flere ganger per bilde | `deriveRun` i `engine/derive.ts` kjører `replay` to ganger per kall. `ui/app.ts` kaller `runFigures()` fire steder og `deriveCard` tre steder, uten mellomlager. | Unødvendig arbeid hver uke i stadium 2. Motoren er ren, så resultatet kan trygt lagres per tilstand, uke og innleie. |
| Gåmodus tegner hver boks som et eget objekt | `ui/walk/world.ts` (1967 linjer) har 126 kall til `block()` og bruker verken `InstancedMesh` eller sammenslått geometri. | Mange tegnekall per bilde. Dette er den mest sannsynlige årsaken hvis bildefrekvensen er lav i gåmodus. Antall tegnekall måles ikke i dag. |
| To tegnere for samme bygg | `ui/scene/building.ts` og `ui/walk/world.ts` | Glassmaterialet måtte endres to steder da vinduene ble rettet 11. desember. Felles materialer og mål bør ligge ett sted. |
| Store filer | `styles.css` 2971 linjer (47 kB), `ui/app.ts` 1282 linjer, `ui/scene/view3d.ts` 951 linjer | Vanskelig å gjennomgå. Epic 3-retroen (B3) delte opp `app.ts` én gang, og den har vokst igjen. |
| Tunge ressurser | `assets/` er 17 MB. `animations.glb` er 4,3 MB, og normal-kartene i 2k er opptil 1,1 MB hver. | Lang første lasting av 3D. 2k-teksturene lastes bare på høy kvalitet, men animasjonsfila lastes alltid i gåmodus. |
| Three.js-pakken er 597 kB (149 kB komprimert) | Alle 12 filer bruker `import * as THREE` | Pakken lastes sent, så dette er lav prioritet. Mål før noe endres. |
| Tre kjente småfeil fra PR #204 | `spec-r1-adviser-events.md` | Innleievalget kan bruke forrige hendelses verdi i 1,5 s. «Reserven er brukt opp» står under alle alternativer når planen ble godkjent uten reserve. En milepæl som allerede er bommet, nevnes under alle alternativer. |
| En åpen dialog stopper ikke byggingen | `openDialog` i `ui/app.ts` | Ukene går videre bak «Læringsmål» og «Beslutningslogg». Står i `deferred-work.md`. |
| Ingen måling av testdekning | `package.json` | Vi kan ikke vise sensor et tall for hvor mye av motoren testene dekker. |

Kodekvaliteten er ellers god: én `any` i hele kildekoden, ingen `TODO`, ingen `console`-kall, og arkitekturtester som håndhever reglene.

---

## Prompt 1: kode, ytelse og kvalitetssikring

Lim inn i en ny Claude Code-økt i repoet. Den tar én til to arbeidsøkter.

```text
Du skal heve kodekvaliteten og kvalitetssikringen i «Fra tomt til tak» (FraTomtTilTak/app) før innlevering. Les først FraTomtTilTak/implementering/a-pluss-plan-2026-12-12.md (tabellen «Funn i koden» og testresultatene), CLAUDE.md og de siste loggene i .logs/trond-engelstad/. Sjekk med `gh pr view 220` at PR #220 (F7 og F9) er merget. Hvis ikke, stopp og si fra.

REGLER FOR HELE ØKTEN
- Følg CLAUDE.md: egen gren fra oppdatert main per del, PR mot main, og et annet gruppemedlem godkjenner før merge. Du merger ingenting selv.
- Bruk bmad-build for hver del (spec i FraTomtTilTak/implementering/, implementasjon, review med uavhengige reviewer-agenter). Du har lov til å bruke underagenter. Ved kontrollpunkter spør du meg.
- Ingen endring i simulation-rules.md, prd.md eller tallene i regneeksemplene. Alle eksisterende tester skal bestå uendret, med mindre jeg godkjenner noe annet.
- Mål før og etter hver ytelsesendring, og skriv tallene i PR-en. En optimalisering som ikke kan måles, skal ikke merges.
- Kjør før hver PR: npx tsc --noEmit, npm test, npm run lint, npm run build, npm run check:bundle og npm run e2e. Rapporter ærlig hva som består og feiler.
- Skriv sesjonslogg med sesjonslogg-skillen til slutt.

DEL A: REVIEW AV DET SOM BLE MERGET UTEN REVIEW (gjør denne først)
Kjør bmad-code-review på diffene fra PR #203 (3D i stadium 2), #204 (Rådgiver ved hendelser), #205 (debriefen), #213 (vindusglass) og #215 (gå rundt-knapp). Rapporter funnene etter alvorlighet. Rett alt som er en reell feil i én PR, med en test som feiler før rettelsen. Ta også med de tre kjente småfeilene fra spec-r1-adviser-events.md:
1) innleievalget bruker forrige hendelses verdi i ca. 1,5 s etter at en hendelse starter;
2) «reserven er brukt opp» står under alle alternativer når planen ble godkjent med null reserve;
3) en milepæl som allerede er bommet, nevnes under alle alternativer.

DEL B: YTELSE I MOTOREN OG UI
1) deriveRun (src/engine/derive.ts) kjører replay to ganger per kall, og ui/app.ts kaller runFigures() fire steder og deriveCard tre steder per oppdatering, uten mellomlager. Legg et lite mellomlager i UI-laget (ikke i motoren, som skal forbli ren, AD-1), nøklet på tilstandsobjektet, uka og innleien. Tilstanden er uforanderlig (AD-7), så objektidentitet holder som nøkkel. Skriv en test som viser at resultatet er identisk med og uten mellomlager over mange seed, og en som teller at replay kjøres færre ganger per uke. Mål tiden for en hel gjennomspilling i app.flow.test.ts før og etter.
2) En åpen dialog («Læringsmål», «Beslutningslogg») stopper ikke byggingen. Rett det slik deferred-work.md beskriver, og lukk punktet.

DEL C: YTELSE I 3D
1) Legg til antall tegnekall og trekanter (renderer.info.render) i målepanelet ?maaling fra story 6.5, for både oversikten og gåmodus. Mål på middels kvalitet og skriv tallene i app/docs/performance-and-timing.md.
2) src/ui/walk/world.ts har 126 kall til block() som hver lager et eget Mesh. Slå sammen statisk geometri per materiale (BufferGeometryUtils.mergeGeometries) eller bruk InstancedMesh der formen gjentas (vinduer, gjerder, stillas). Det som beveger seg (kran, maskiner, folk) skal ikke slås sammen. Mål: minst halvert antall tegnekall i gåmodus, uten synlig endring. Ta skjermbilder før og etter med npm run shot og legg dem ved PR-en.
3) Finn objekter som opprettes i hvert bilde (new THREE.Vector3 og lignende inne i oppdateringsløkkene i walk/run.ts, walk/people.ts og scene/view3d.ts) og bytt dem med gjenbrukte objekter.
4) scene/building.ts og walk/world.ts dupliserer glass, rammer og vindusmål. Flytt felles materialer og konstanter til én modul som begge bruker, uten å endre utseendet.
5) Ressurser: assets/ er 17 MB. Sjekk om animations.glb (4,3 MB) inneholder animasjoner som ikke brukes, og om normal-kartene kan komprimeres uten synlig tap. Foreslå tiltak med målt gevinst før du gjør noe, og spør meg.
6) Vurder om import * as THREE kan byttes med navngitte importer. Gjør det bare hvis three-pakken (597 kB) krymper med mer enn 10 % i målt bygg.

DEL D: KVALITETSSIKRING SOM KAN VISES TIL SENSOR
1) Legg til dekningsmåling (@vitest/coverage-v8) med et eget skript, npm run coverage. Sett terskler for src/engine som ligger litt under dagens nivå, og kjør det i CI. Skriv tallene i README.
2) Lukk det som gjenstår av funnene fra gjennomgangen av story 4.12 (.logs/elisabeth-sandberg/956-…): fokus ved overgangen til stadium 3, og «Legg frem → Risiko» som ikke er testet. Sjekk først hva e2e/walk.spec.ts allerede dekker.
3) 14 nettlesertester hoppes over. List dem med årsak. Slå på dem som kan kjøres, og skriv årsaken i testen for resten.
4) Sett versjonen i package.json til 1.0.0 i den siste PR-en, med en linje i G115_Changelog.md.

LEVERANSE
Én PR per del (A, B, C, D), hver med målinger før og etter, testresultater og en liste over hva et menneske må se på med ekte grafikkort. Avslutt med en tabell over hva som er gjort, hva som ble valgt bort og hvorfor.
```

---

## Prompt 2: sporbarhet, bevis, overlevering og refleksjon

Lim inn i en ny Claude Code-økt i repoet. Den kan kjøres parallelt med prompt 1, fordi den bare endrer dokumenter.

```text
Du skal gjøre «Fra tomt til tak» klart for sensor: sporbarheten fra plan til kode, bevisene for at det virker, overleveringen og refleksjonsrapporten. Les først FraTomtTilTak/implementering/a-pluss-plan-2026-12-12.md, CLAUDE.md, 01. Admin/tilbakemelding-product-brief.md, FraTomtTilTak/planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/tilbakemelding-prd.md, FraTomtTilTak/G115_Recommendations.md og 01. Admin/reflection-report-template.md. Sjekk med `gh pr view 220` at PR #220 (F7 og F9) er merget. Hvis ikke, stopp og si fra.

GJENNOMFØRINGSPLANEN FRA CANVAS
[Trond limer inn teksten fra https://himolde.instructure.com/courses/4498/pages/gjennomforingsplan her.]
Hvis teksten over mangler, spør meg etter den før du begynner på del 5. Når du har den: sett opp hvert krav og vurderingskriterium i en tabell mot det repoet faktisk inneholder, med fil og linje som bevis, og marker det som mangler.

REGLER FOR HELE ØKTEN
- Følg CLAUDE.md: egen gren per del, PR mot main, og et annet medlem godkjenner. Du merger ingenting selv.
- Du endrer bare dokumenter, ikke kode og ikke simulation-rules.md.
- Alt du skriver om hva som er gjort, skal ha en kilde i repoet: spec, PR-nummer, logg, testfil eller commit. Finn ikke opp resultater, sitater eller testere. Det som ikke er gjort, skal stå som ikke gjort.
- Skriv ikke §7.4 Personlig refleksjon for noen, og kryss ikke av «Read and approved» for noen.
- Dokumenter skrives på engelsk, slik resten av planleggingen er. Refleksjonsrapporten og loggene er på norsk.
- Skriv sesjonslogg med sesjonslogg-skillen til slutt.

DEL 1: SPORBARHET ETTER R1-OMBYGGINGEN (bmad-correct-course)
Appen fikk tolv endringer etter brukertest runde 1 den 2026-12-11 (F1–F12 i app/docs/manual-test-plan.md, PR #192, #194, #195, #202, #203, #204, #205, senere #213, #215 og #220). Sjekk hva #220 allerede har ført inn i prd.md, epics.md og EXPERIENCE.md, og dekk bare resten. Det gamle forslaget på grenen docs/r1-correct-course er utdatert for F7 og F9, men kan brukes som utgangspunkt for de andre. Lag ett endringsforslag og én PR som:
1) legger inn Epic 7 «Rebuild after test round 1» i epics.md med én story per spec i implementering/spec-r1-*.md (unntatt spec-r1-ai-own-plan.md, som er erstattet), spec-f7-*.md og spec-f9-*.md, med Traces, akseptansekriterier i Given/When/Then hentet fra specen, PR-nummer og status done, og oppdaterer dekningstabellen;
2) legger de samme nøklene inn i sprint-status.yaml;
3) gir prd.md testbare konsekvenser for det som fortsatt mangler: FR-2 (læringsmålene ved start, F11), FR-13 (linjen om urealistisk tidsplan, F1), FR-17 og FR-20 (Rådgiver kjenner hendelsen, innhold og konsekvenslinje per alternativ, F5 og F8), FR-18 (mellomrom, tekst og ramme for aktiv del, kamerastyring, snakkeboble og den store gå rundt-knappen, F2, F3, F4 og F6), FR-23 og FR-38 (resultat mot egen plan, farger med tekst eller symbol, brakka som viser utfallet, F9, F10 og F12), med revisjonsnotat i §0 og en linje i .memlog.md;
4) oppdaterer ARCHITECTURE-SPINE.md (strukturen og kartet over funksjoner) med de nye modulene, og sier uttrykkelig at ingen arkitekturbeslutning er endret;
5) oppdaterer EXPERIENCE.md og DESIGN.md med de nye kontrollene og tekstene;
6) skriver G115_Changelog.md à jour fra 30. november til i dag, én oppføring per story eller PR, og oppdaterer G115_FinalPrompt.md;
7) lukker de punktene i deferred-work.md som dette løser, og gir de 16 punktene uten status enten eier og mål eller en begrunnet lukking.

DEL 2: TESTBEVIS
1) Oppdater app/docs/manual-test-plan.md (se PR #136 og #183 og samordne med Oskar, som eier story 6.3): rader for hver av F1–F12, for FR-17-linjen og for dialogfokuset, og en tom rad for runde 2.
2) Lag et testmanus på norsk for runde 2 som jeg kan følge steg for steg i Production, med hva jeg skal se etter i hver av de sju delene fra R1, og hvor fokuset står når jeg trykker mellomrom.
3) Lag et sett for de fem eksterne testerne (SM-1, SM-2) ut fra app/docs/performance-and-timing.md: en invitasjon på norsk, et manus for den som observerer, de fire spørsmålene om læringsmålene, og et skjema for tid og resultat. Ingen personopplysninger utover et testernummer.
4) Før ikke inn resultater som ikke er målt. Tabellene skal stå tomme til rundene er kjørt.

DEL 3: README OG OVERLEVERING (story 6.6, PR #146, samordne med Oskar)
README.md skal la en sensor kjøre og forstå prosjektet på ti minutter:
1) hva spillet er, på tre linjer, og lenken til Production;
2) kjøring lokalt uten nøkkel, og hva man skal se når det virker;
3) hvordan testene kjøres, hva tallene er i dag, og hva de beviser (regneeksemplene i simulation-rules.md §4 er fasiten);
4) et kart over sporbarheten: brief → PRD (FR) → simuleringsregler (R) → epic og story → spec → kode → test, med ett gjennomgående eksempel der hver lenke peker på en fil, for eksempel FR-32 → R31 → story 2.7 → spec-2-7 → src/engine/derive.ts (milestoneState) → testen;
5) hvordan KI er brukt og styrt: Rådgiverens to lag, tallkontrollen, at spillet virker uten nøkkel, BMAD-flyten, reviewer-agentene og G115_Dilemmas.md;
6) kjente begrensninger, ærlig skrevet: 200 % zoom, det som ikke er testet med grafikkort, og at ni PR-er ble merget 11. desember uten godkjenning fra et annet medlem.
Sjekk PRD §13 mot bygget (FR-37), og rett tabellen der den ikke stemmer.

DEL 4: PROSESS OG RYDDING
1) Kjør bmad-retrospective for epic 4, 5 og 6 samlet, og for Epic 7, bygget på bevisene i repoet. Ta med det som gikk galt 11. desember: sju agenter parallelt uten at issues.md ble lest først, merge uten review, og at Oskar og Trond bygde F7 to ganger med ulikt design.
2) Skriv en ny vurdering øverst i G115_Recommendations.md mot de sju kriteriene, med et ærlig anslag i prosent per kriterium og hva som gjenstår.
3) List de 73 åpne punktene i .logs/*/issues.md. For mine egne (trond-engelstad) lukker du det som er løst, med begrunnelse. For de andres foreslår du bare, i en egen liste jeg kan sende dem.
4) Foreslå hvilke av de åpne PR-ene som bør merges, lukkes eller slås sammen, og om «Automatically delete head branches» bør slås på.

DEL 5: REFLEKSJONSRAPPORTEN
FraTomtTilTak/G115_Refleksjonsrapport.md har 2282 ord og 58 tomme felt, og skal være 3000–5000 ord etter malen.
1) Fyll ut §2 til §6 og §7.1 til §7.3 som utkast, med en kilde i repoet for hver påstand. Bruk innspillene i refleksjon-prd.md fra alle fire, også Tronds fra de tidligere appene ByggAPP og AI_BYGGplant.
2) Vær kritisk og konkret. Vis hvor KI tok feil eller tok valg for oss, og hvordan vi oppdaget det: motoren fra v0.5 som ikke kunne gjenbrukes, brannregelen, hytta som ble et leilighetsbygg på 12 etasjer, de tidlige valgene i briefen, tallkontrollen som forkastet gode svar, merge uten review, og F7 som ble bygget to ganger.
3) Skriv om arbeidsfordelingen slik den var: beslutningene ble tatt i ukentlige møter, mens commits telles på den som pushet.
4) Marker tydelig hva som er utkast fra KI og må skrives om av gruppa med egne ord. Fordel seksjonene i tabellen «Hvem skriver hva» som et forslag.
5) For §7.4 lager du bare et notat per person med sitater fra refleksjon-prd.md som de kan bygge på.
6) Lag en sjekkliste for hva som må til før refleksjon-prd.md kan settes til final.

LEVERANSE
Én PR per del. Avslutt med en tabell over de sju kriteriene: hva som nå er dekket, med fil som bevis, og hva som bare mennesker kan gjøre (kjøre testrundene, skrive §7.4, godkjenne svarene).
```
