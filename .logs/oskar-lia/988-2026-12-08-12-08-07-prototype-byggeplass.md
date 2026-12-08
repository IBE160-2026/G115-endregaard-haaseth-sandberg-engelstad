# Prototype byggeplass

## 2026-12-08 kl. 12:08 — Oskar Lia

### Oppgave
Oskar var på nett igjen og ba meg fortsette arbeidet. Det som gjensto fra i går (se [990-…-merge-main-og-status](990-2026-12-07-11-10-23-merge-main-og-status.md), seksjonene fra 20:06 til 20:52):
- pushe det som ble lagret lokalt
- oppdatere PR #101
- lage rom i etasjene i prototypen av story 4.12

### Plan
- Pushe `main` og prototypegrenen, og oppdatere beskrivelsen av PR #101.
- Lage en planløsning i `site.ts` (ren logikk med tester): korridor, rom med dører, trappehall og inngangshall. Veggene skal stoppe studenten, og arbeidernes ruter skal gå gjennom dørene.
- Tegne rommene i `world.ts`: vegger, gulv, taklys og møbler ved overlevering.

### Resultat
- `main` (3 loggcommiter) og `proto/4-12-walk-around-the-site` (2 commiter) er pushet. PR #101 er oppdatert med arbeidet fra i går kveld.
- **Rom i etasjene (`84f2db4`, pushet):**
  - `floorPlan` gir en korridor sør for trappekjernen, rom på begge sider med døråpning, en trappehall og en inngangshall i 1. etasje.
  - `SiteState.roomFloors` setter inn rommene etasje for etasje under teknikk og innredning.
  - Veggene er hindringer for studenten.
  - `route` går ut av rommet gjennom døra, langs korridoren og inn gjennom neste dør.
  - I 3D er det skillevegger med dørkarm, parkett i rommene, linoleum i korridoren, taklys i samme rekkefølge som vinduene, og pulter og stoler ved overlevering.
  - Det er mer lys innendørs, statuslinjen sier «1. etasje», og tynne deler har ikke lenger stripete skygge.
- **Sjekker:** 2 nye tester (13 i `site.test.ts`), og alle 1217 enhetstester består. `biome`, `tsc`, bygget og Playwright går gjennom. Bildene fra nettleseren er uten feil.
- PR #101 og bildesiden (https://claude.ai/artifact/4iju5Pbs9rNdWV6NUmTVYi) er oppdatert med rommene.
- Punktet om rom i etasjene fra 2026-12-07 er lukket i `issues.md`.
- Økt `-3e` spurte hva jeg jobbet med. Jeg svarte at jeg bare rører `ui/walk`, `content/walk.ts` og prototypesiden, slik at `ui/scene` og story 4.10 og 4.11 er ledige.

### Åpne punkter
Ingen nye.

## 2026-12-08 kl. 12:40 — Oskar Lia

### Oppgave
Oskar ba meg fortsette å gjøre simuleringen mer levende.

### Plan
- Ting som er i bevegelse hele tiden og viser at plassen er i drift: en kran som faktisk løfter, en betongpumpe under råbygget, liv i gata utenfor og støv.

### Resultat
- Commit `fa169b6` er pushet til `proto/4-12-walk-around-the-site`:
  - **Kranen** henter forskaling på lagerplassen og setter den ned på dekket som bygges, i en syklus på 34 sekunder.
  - **Betongpumpa** står med bommen ut over dekket under råbygget, og operatøren står ved siden av.
  - **Gata:** 9 biler i to felt og 10 fotgjengere i ulike klær. Lastebilene bruker det nærmeste feltet.
  - **Støv** stiger opp fra gravemaskina og bak lastebilene på plassen.
- `biome`, `tsc`, 1217 enhetstester og bygget går gjennom. Bildene fra nettleseren er uten feil.
- PR #101 og bildesiden er oppdatert.

### Åpne punkter
Ingen nye.

## 2026-12-08 kl. 13:20 — Oskar Lia

### Oppgave
Oskar ville ha vind som stopper kranen (E2) og arkeologiske funn (E4) i prototypen. Han foreslo «to dager» med ventetid og en tilleggskostnad for arbeiderne.

### Plan
- Bruke motorens tall for E2 og E4 (`riskOptions`) og vise begge hendelsene på byggeplassen.
- Gjøre forsinkelser om til stopp i tidslinjen i stedet for å forlenge fasen.

### Resultat
- Commit `4e215f6` er pushet til `proto/4-12-walk-around-the-site`:
  - Forsinkelser er stopp: kalenderen går videre mens plassen står stille.
  - **E4:** graveren roper. Kortet gir 8 uker og 1,0 MNOK, eller tiltak med 4 uker og 2,0 MNOK. Under stoppet arbeider tre arkeologer i gropen med telt, murrester, snorer og sikt. Laget venter ved sperringen, og gravemaskina står.
  - **E2:** vindpølse, flagg og vindmåler. Vinden øker gjennom råbygget, og kranføreren melder over radio. Kortet gir 1 uke og 0,2 MNOK, eller tiltak med 0 uker og 0,6 MNOK. Kranen dreier fritt med vinden, og laget venter ved brakka.
- `biome`, `tsc`, 1217 enhetstester, bygget og Playwright går gjennom. Bildene fra nettleseren er uten feil.
- PR #101 og bildesiden er oppdatert.

### Åpne punkter
- Motoren regner i hele uker. Skal E2 gi «to dager» slik Oskar foreslo, må regelen endres, og det må gruppa avgjøre.

## 2026-12-08 kl. 13:55 — Oskar Lia

### Oppgave
Oskar satte grensen for flere hendelser på byggeplassen og ville heller ha et mer ekte utseende. Han nevnte menneskene, veggene og betongbilen, og spurte om noe i retning av GTA 6. Av forslagene mine valgte han nr. 1 (lys og bildebehandling) og nr. 2 (materialer) først.

### Plan
- Legge på skyggelegging i hjørner (GTAO) og kantutjevning (SMAA), som spillets 3D-kort allerede bruker.
- Gi betongen ekte tekstur gjentatt per meter, og tegne overflatene i kode slik at ingenting må lastes ned.
- Ekte mennesker og maskinmodeller venter på Oskars valg (se åpent punkt).

### Resultat
- Commit `1e1e0b1` er pushet til `proto/4-12-walk-around-the-site`:
  - GTAO og SMAA, med `?kvalitet=lav` og automatisk nedtrapping under 30 bilder i sekundet.
  - Betongteksturen gjentas per meter på dekker, søyler, heissjakt og trappevegger.
  - Tegnede overflater: maskinlakk med gjørme og rust, containerprofiler, parkett, linoleum, veggmaling og jord.
- Glød (bloom) ble prøvd og tatt ut igjen. Solrefleksene i glass og metall ga et hvitt dis over hele bildet.
- `biome`, `tsc`, 1217 enhetstester, bygget, `check:bundle` og Playwright går gjennom. Bildene fra nettleseren er uten feil.
- PR #101 og bildesiden er oppdatert.
- Det åpne punktet om mennesker og maskinmodeller ble committet i `82d4125` før denne seksjonen. Den midlertidige worktreen av `main` kunne ikke lages, fordi hovedmappa sto på `main`.

### Åpne punkter
- Ekte mennesker og maskinmodeller: Oskar avgjør om valg A fra story 2.12 skal endres, og om det skal brukes Mixamo eller CC0-figurer (står i `issues.md`).

## 2026-12-08 kl. 14:30 — Oskar Lia

### Oppgave
Oskar valgte CC0-figurer, men bare i prototypen: «la meg se hvordan det ser ut før du innfører noe». Han lastet selv ned Quaternius sine gratispakker til Nedlastinger, fordi itch.io og OpenGameArt ikke kan lastes ned automatisk.

### Plan
- Pakke ut i scratchpad, kontrollere lisensen (CC0 i begge `License.txt`) og at skjelettene passer (65 knokler med like navn).
- Gjøre filene mindre: teksturer i 1024 px, og 8 av 43 bevegelser uten fingre.
- Kle de nakne kroppene i kode, og bytte ut figurene uten å endre resten av prototypen.

### Resultat
- Commit `9692c67` er pushet til `proto/4-12-walk-around-the-site`:
  - `assets/models/quaternius/` (6,5 MB) med `SOURCES.md`.
  - `src/ui/walk/people.ts` kler kroppene etter T-stillingen: bukser, skjorte, refleksvest med bånd, hansker og støvler. Byggherren og fotgjengerne får kåpe. Hjelm og hår sitter på hodeknokkelen.
  - Bevegelsene er stå, gå, arbeide (tre varianter), kjøre, knele og snakke.
  - `world.ts` bytter alle figurer, også sjåfører, arkeologer og fotgjengere, når filene er lastet. `?folk=enkle` viser de gamle.
- `biome`, `tsc`, 1217 enhetstester, bygget, `check:bundle` og Playwright går gjennom. Bildene fra nettleseren er uten feil.
- PR #101 og bildesiden (før og etter) er oppdatert.

### Åpne punkter
- Oskar ser på figurene og avgjør om de skal inn i spillet. Det krever i så fall at valg A fra story 2.12 («alt i kode») endres.
- Kåpene er malt på kroppen og ser ut som heldrakter. Ekte klær krever klesmodeller, og de finnes ikke i gratisversjonen.

## 2026-12-08 kl. 14:50 — Oskar Lia

### Oppgave
Oskar syntes figurene så bra ut, men at hjelmene var for store. Ellers var det «bra nok».

### Plan
- Gjøre hjelmen mindre (skall, brem og rygg) og la den sitte på issen.

### Resultat
- Commit `f6cfadc` er pushet til `proto/4-12-walk-around-the-site`. Skallets radius er endret fra 0,135 til 0,122 m og bremmen fra 0,16 til 0,135 m. Hjelmen sitter litt høyere, så den dekker issen.
- Bildet fra nettleseren er sjekket, og bildesiden er oppdatert.

### Åpne punkter
Ingen nye.

## 2026-12-08 kl. 15:05 — Oskar Lia

### Oppgave
Oskar ba meg flette PR #101 (prototypen av story 4.12, «Gå rundt på byggeplassen»).

### Plan
- Sjekke CI før fletting, rette det som feiler, gjøre PR-en klar fra utkast, og flette når alt er grønt.

### Resultat
- CI feilet på AD-16-testen (`src/ui/text.test.ts`). Testen i `main` er strengere og leste shader-linjene `#include <common>` i `people.ts` som HTML-tagger med tekst. Grenen ble slått sammen med `origin/main` (`799e7c7`), og linjene bygges nå med en hjelpefunksjon (`154e596`).
- Lokalt består 1366 enhetstester, `biome`, `tsc`, bygget, `check:bundle` og Playwright (19 tester). Bildet fra nettleseren viser at klærne vises som før.
- CI er grønn, og PR #101 er flettet til `main` (`98b5aa5`). Grenen er slettet lokalt og på GitHub, og worktreen `wt-walk` er fjernet.
- `main` har nå prototypen på `/byggeplass.html`, endringen i AD-15 og 4.12-kriteriene i `epics.md`. CC0-figurene ligger i `assets/models/quaternius/` og brukes bare av prototypen.

### Åpne punkter
- PR #101 er flettet uten gjennomgang av gruppa. Den bør vises for gruppa, sammen med endringen i AD-15.

## 2026-12-08 kl. 15:40 — Oskar Lia

### Oppgave
Etter at PR #101 var flettet, ba Oskar meg ta neste steg, nr. 1: story 4.11, en byggeplass i drift i spillets 3D-kort, med CC0-figurene også i spillet. Han valgte å dele 4.11. Del A + C (byggeplassen) kommer først, og del B (utropene) kommer som egen spec rett etterpå. Han ga også lov til hjelpeagenter i gjennomgangen.

### Plan
- `bmad-build`: et utkast til spec fra en annen økt ([spec-4-11](../../FraTomtTilTak/implementering/spec-4-11-a-working-construction-site-in-3d.md)) ble oppdatert med Oskars nye beslutninger og strammet inn til omtrent 1550 tokens. Oskar godkjente den.
- Implementeringen skjedde i worktreen `wt-411` på grenen `feat/4-11-working-site`. Byggeklossene fra prototypen er gjenbrukt.
- Gjennomgangen ble gjort av tre uavhengige hjelpeagenter, og deretter fulgte triage og rettelser.

### Resultat
- Commit `1e1753c` på `feat/4-11-working-site` er lokal og ikke pushet.
- **Hva kortet viser i stadium 2:**
  - Gjerde, brakker og lager mens plassen er åpen.
  - Gravemaskin og tippbiler i grunnarbeidet.
  - Kran, betongpumpe og betongbil under råbygget.
  - Stillas sent i råbygget og under tett bygg.
  - Varebil under tett bygg og innredning.
- **Arbeiderne:**
  - Antallet er `S27` pluss innleie på delen som pågår, og teksten sier for eksempel «36 arbeidere på plassen».
  - Innleide går inn porten og ut igjen.
  - Plassen beveger seg bare når kjøringen spiller.
  - Figurene er CC0-figurene, også i spillet. Valg A fra 2.12 er endret for mennesker.
- **Rydding:**
  - De parkerte v0.5-filene `world`, `props` og `cast` er slettet.
  - Testene fra 2.4 er laget (røde etasjer, fargen på grenselinja, antall vinduer).
  - Del B er lagt i `deferred-work.md`.
- **Gjennomgang:** 23 funn ble vurdert. Det ble 12 rettelser (blant annet lav kvalitet, figurene lastes uavhengig av bykvartalet, nye tester for `createSite` og `active`) og 7 avvisninger. Tre punkter ble utsatt:
  - måle bildefrekvensen på en ekte bærbar
  - en linje om CC0-figurene i DESIGN.md
  - en testsøm for `createView3d`
- **Verifisert:**
  - 1399 enhetstester består, og `tsc`, `biome`, bygget og `check:bundle` er rene.
  - Bildene fra nettleseren med WebGL (plan c, seed 115) viser gravemaskin, tippbil, gjerde og brakke i grunnarbeidet, og kran og stillas i råbygget.
  - Innleie gir 36 arbeidere til delen er ferdig, og 24 etterpå.

### Åpne punkter
- Pushe `feat/4-11-working-site` og lage PR. Sett 4-11 til `done` i PR-en som flettes.
- 4.11 del B, utropene, som egen spec (står i `deferred-work.md`).
- Måle bildefrekvensen i kortet på en ekte bærbar med inntil 40 CC0-figurer.

## 2026-12-08 kl. 16:20 — Oskar Lia

### Oppgave
Oskar ba meg pushe, lage PR og flette. Det viste seg at en annen økt allerede hadde flettet 4.11 del A + C (PR #113), uten CC0-figurer, lastebiler og pumpe. Oskar ville ha dem med i spillet med en gang: «jeg vil ha med cc0, lastebiler osv med i spillet. Hvorfor ikke gjøre det med en gang?»

### Plan
- Ikke pushe min egen versjon av 4.11 (`feat/4-11-working-site`, `1e1753c`). Den kolliderte med PR #113 i 19 filer.
- Lage en ny gren fra `main` og legge til det som manglet i versjonen fra PR #113.

### Resultat
- **PR #117 er flettet (`7448278`):**
  - 3D-kortet laster CC0-figurene uavhengig av bykvartalet, og de står i riktig positur når kortet står stille.
  - `trucksFor` gir tippbiler mens det graves, betongbil og betongpumpe under råbygget, og varebil under tett bygg og innredning.
  - `set(..., motion)`: på lav kvalitet og med redusert bevegelse dukker innleide opp i stedet for å vente ved porten.
  - Tre nye tester. 1414 enhetstester består, og CI og Playwright er grønne.
  - Bildene fra nettleseren viser tippbil og gravemaskin i grunnarbeidet, og varebil, kran, stillas og arbeidere under tett bygg.
- Grenene `feat/4-11-working-site` og `feat/4-11-cc0-trucks` er slettet lokalt, og worktreene er fjernet. Den gamle commiten `1e1753c` finnes bare i reflog. Den hadde blant annet testene for `createSite`, men de passer ikke til versjonen i `main`.
- Valg A fra 2.12 er endret for mennesker. Det står i `SOURCES.md` og i PR-en.
- Hovedmappa står på en annen økts gren, `feat/4-11b-event-call-outs`, som jobber med del B (utropene).

### Åpne punkter
- Bildefrekvensen må fortsatt måles på en ekte bærbar (står i `issues.md`).
- DESIGN.md «3D scene»: legg inn en linje om at menneskene er CC0-figurer.

## 2026-12-08 kl. 16:30 — Oskar Lia

### Oppgave
Oskar ba meg legge inn linja om CC0-figurene i DESIGN.md.

### Plan
- Legge inn én punktlinje i `DESIGN.md`, avsnittet «3D scene», på egen gren med PR.

### Resultat
- PR #118 (`docs/design-cc0-people`): menneskene i 3D-kortet er Quaternius sine CC0-figurer siden story 4.11. De er kledd i arbeidsklær, vest og hjelm i kode. Valg A fra 2.12 er endret bare for mennesker, og de enkle figurene vises før lastingen og hvis den feiler.
- PR-en er flettet (`e4313df`) etter grønn CI, og grenen og worktreen er fjernet.

### Åpne punkter
Ingen nye.
