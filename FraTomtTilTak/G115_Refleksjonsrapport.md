---
title: "Refleksjonsrapport – Programmering med KI (G115)"
created: 2026-12-08
mal: 01. Admin/reflection-report-template.md
---
# Refleksjonsrapport – Programmering med KI

> Gruppe: G115-endregaard-haaseth-sandberg-engelstad

---

## 1. Gruppeinformasjon

**Gruppenavn:** G115 – *Fra tomt til tak*

**Gruppemedlemmer:**

- Trond Engelstad – 261448, trond.engelstad@himolde.no
- Oskar Lia – 251248, oskar.l.haaseth@himolde.no
- Hedda Endregaard – 241579, hedda.r.endregaard@himolde.no
- Elisabeth Sandberg – 231155, elisabeth.sandberg@himolde.no
- **Dato:**  Innleveringsfrist 15.12.2026, kl. 15:00

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet

Gruppen valgte alternativ 3 "AI‑styrt simulering av prosjektledelse (byggeprosjekt)" i fra prosjektforslagene som var tilgjengelig i faget. Vi hadde noen forsøk, og litt forskjellige prosjekter i startfasen (ByggAPP, AI_BYGGplant, FraTomtTilTak), før vi i gruppen landet på at vi ønsket å bygge videre på FraTomtTilTak.

*Fra tomt til tak* er et nettbasert læringsspill i prosjektstyring for byggeprosjekter, i tre stadier: planlegge, gjennomføre og debrief. Vi kjøpte og la til en KI-rådgiver (Claude Sonnet 5.5, Claude Haiku fram til 13. desember) som forklarer og gir råd innenfor godkjente fakta fra regelmotoren.

Hovedmålet er at studenten skal oppleve hvorfor byggeprosjekter går over tid og budsjett, ikke bare lese om det. Derfor lar spillet studenten ta valgene selv og møte følgene av dem, i stedet for å forklare teorien på forhånd. Læringsmålene er fire sammenhenger: tid koster penger, ressurser har grenser, risiko styres, og KI-råd er verdt å veie. Debriefen knytter resultatet til dem.

### 2.2 Arbeidsmetodikk

Gruppen møttes på teams minst en gang i uken og benyttet chatten i teams for å avklare eller informere om hva man jobbet med ved behov.
Noen av oppgavene fordelte vi i arbeidsmøtene, noe avklarte vi chattene, eller så benyttet vi BMAD help for å se hvor vi var i løypen og hvilke oppgaver man kunne fortsette på. Vi benyttet også Gitub for å sjekke status, hva som ble jobbet med og hva som var ferdig (feks logger, pull requests). Per 14. desember: 269 flettede pull requests, 1307 commits på `main`, 94 story-specs og alle 86 stories satt til `done`.

Alle i gruppen kjøpte claude abonnement, som ble benyttet i prosjekt arbeidet. KI agenten ble benyttet til å utføre oppgaven etter BMAD rammeverket, samt var et viktig verktøy for å kunne holde seg oppdatert i hva de andre gruppen hadde gjort og hvor man skulle jobbe videre i prosjektet.

### 2.3 Teknologi og verktøy

Vi valgte en enkel arkitektur med tre lag: en ren regelmotor, et KI-lag og en visning. Motoren kjører i nettleseren, så spillet virker uten server og uten nøkkel. Serveren sender bare spørsmål til Claude og forkaster svar med tall som ikke finnes i fakta fra regelmotoren. Appen har ingen database og lagrer ingen personopplysninger.

**Verktøy:** TypeScript, Three.js, Vercel, Claude Code, BMAD, GitHub og Visual Studio Code.

### 2.4 Utviklingsfaser

**Fase 1: Planlegging (okt.–22. nov.):** Tronds prototype ByggAPP ga oss noe konkret å diskutere, og 29. oktober valgte vi *Fra tomt til tak*. Etter Bårds tilbakemelding om at simuleringsmodellen manglet, skrev vi simuleringsreglene med regneeksempler før koden. KI skrev utkastene med BMAD og stilte spørsmål tilbake, og gruppa tok beslutningene.

*Erfaring:* Mye kom fra KI i starten, fordi vi manglet inngangsverdier og måtte ta valg før vi visste hva de innebar. Mengden dokumenter gjorde det også vanskelig å vite hva vi faktisk godkjente. Etter Bårds tilbakemelding ble linja klarere: reglene og regneeksemplene ble skrevet først, og vi endret store deler av tanken bak spillet.

**Fase 2: Utvikling (22. nov.–14. des.):** Hver story ble bygget med Claude Code: spec, kode og tester, gjennomgang av uavhengige KI-reviewere og en pull request. Vi leste specen før byggingen startet, og PR-en før den ble flettet. Om mulig var det en av de andre gruppemedlemmene som godkjente PR-en, om det ikke var tilgjengelig ressurs godkjente man selv.

Vi stolte ikke på at koden var riktig fordi KI sa det. Regneeksemplene ble tester, og en PR med rød CI ble ikke flettet. Trond spilte gjennom spillet 11. desember og fant tolv punkter som ingen automatisk test hadde fanget. De ble rettet, og testrunde 2 (14. desember) ble bestått. Sluttdato for byggingen er 14.12.2026, og per 14. desember gjenstår bare story 6.6 (README og overlevering).

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer

**Utfordring 1: Utfordringer med installasjon av systemer/programmer**

- Problem: Skulle gjerne hatt videoer tilgjengelig som viste installasjonene steg for steg slik det ble forespeilet, så det ble litt midre knot. Når mye av dette er nytt og ukjent, var dette en unødvendig forsinkelse og hindring. Feks var oppsettet av Vercel et lite kapitel for seg.
- Løsning: Ble en del prøving og feiling, forsøkte saktefilm av forelsningene der de var tilgjengelig og brukte KI på det som manglet.
- KI sin rolle: Forsøkte å støtte seg på KI der man stoppet opp, brukte skjermdumper lastet inn i KI for veiledning. Med tanke på Vercel var det KI som hjalp til så det ble satt slik det skulle.

**Utfordring 2: Smart App Control blokkerte Biome**

- Problem: Smart App Control blokkerte Biome lokalt (A7) hos Elisabeth, dette ga feilmeldinger veldig ofte ved tester eller oppdateringer.
- Løsning: KI agenten omgikk problemet og valgte andre løsninger for å få ønsket endring , test etc gjennomført.
- KI sin rolle: Forsøkte å få KI agentene til å løse problemstillingen flere ganger, men fikk i hovedsak bare beskjed om at det windows 11 oppsettet måtte endres, og at 11 måtte installeres på nytt om det var ønskelig å endre tilbake igjen seinere.

**Utfordring 3: Vercel dags grense**

- Problem: Vercels grense for antall bygg per døgn ga røde sjekker, og utfordringer for gruppen mot slutten semesteret da det var mye arbeid, og endringer som skulle inn.
- Løsning: Måtte bare merge uten at Vercel tok i mot oppdateringen, siden det var å utvide abonnementet hos Vercel og betalingsløsning som var løsningen for å utvide grensen. Det ønsket vi ikke å benytte oss av.
- KI sin rolle: Spurte Ki om Vercel grensen ville skape utfordringer, og det fikk vi tilbakemelding om at det ikke skulle gjøre. Men det medførte dat endringer på siden ikke oppdaterte seg eller kom over til Vercel og kunne sjekkes der.

**Utfordring 4: Skjermleseren leser ikke opp Rådgiver i Safari (kjent avvik)**

- Problem: Med VoiceOver i Safari leses ikke Rådgivers meldinger opp av seg selv (hilsenen, Forslaget når et steg åpnes og svaret på fritekst), og tittelen på hendelsen leses ikke opp når byggingen stopper. Teksten står på skjermen og kan leses når man flytter seg dit, men kravet om statusmeldinger (WCAG 4.1.3) er ikke oppfylt i Safari. I Chrome leses svaret på fritekst opp, så feilen gjelder Safari. Hedda fant feilen med ekte VoiceOver 11. og 12. desember (skjermleserrunde 1 og 2, rad 2 og 5 i [`app/docs/manual-test-plan.md`](app/docs/manual-test-plan.md)).
- Løsning: Vi valgte å ikke rette feilen før levering. En retting må testes på nytt i Safari og Chrome på Mac, og det rakk vi ikke. Vi mente en uprøvd retting flettet dagen før levering var verre enn et kjent og dokumentert avvik. Avviket står i README, og et forslag til retting er beskrevet der.
- KI sin rolle: En tidligere testrunde med KI, uten skjermleser installert, sjekket bare attributtene i koden og konkluderte med at rad 2 og 5 var i orden. Først testen med ekte VoiceOver viste at de feiler. Det viser at KI kan bekrefte at koden ser riktig ut, men ikke at den virker for brukeren.

### 3.2 Samarbeidsutfordringer

Arbeidsgruppen består av studenter som jobber fulltid ved siden av studiet, og har arbeidstid til forskjellige tider på døgnet. Dette ga litt utfordringer med å finne tidspunkter som kunne passe for alle. Opplevde samarbeidet i gruppen som greit, hvor alle bidro inn i prosjektet. Det var utfordrende at vi ikke hadde et helt klart mål på hvordan vi ønsket at det skulle se ut til slutt, og at man derfor kanskje "safet" litt i avgjørelser man tok underveis i prosjektet.

Det spiller også inn på samarbeidet at man ikke kjenner hverandre fra start, og det kan være litt utfordringer med å finne gruppedynamikken, få til en god kommunkasjon og samarbeidsform.  Slikt går seg gjerne litt mer til når man blir mer trygg og kjent med de man er på gruppe med.

Vi forsøkte ulike løsninger, men landet på beste metode var å diskutere hva vi ønsker å oppnå frem til neste møte, uten å deligere spesefikke oppgaver -nettopp pga alt bygger på et tidligere steg. Eksempelvis med epics, hvor vi tidlig så at ved å eksempelvis tildele Trond epics i 3 og Oskar med epics i 4 hvor Trond venter til siste dagen før møte. Det resluterer da at Oskar enten må vente til han er ferdig, eller bygge noe som kanskje kolliderer med Trond sine ideer. Løsningen ble som da nevnt å bygge en visjon i møte og frem til møste jobbet man videre fra tidligere manns arbeid.

### 3.3 KI-spesifikke utfordringer    

Den største utfordingen med bruken av KI er å forstå hva den gjør, hvordan den jobber og hvordan man tildeler jobber. Det ga oss en enorm læringskurve, nettopp fordi vi fikk erfare hvordan KI jobber best og kanskje dårligst.
Vi opplevde at KI er veldig god på å argumentere sin nåværende sak, men at det nødvendigvis ikke var riktig for det store bildet. Det gjorde at vi i starten, med en vag tanke om prosjektrammene ikke klarte å styre KI-en i riktig retning, nettopp fordi alt den sa virket fornuftig. Det erfarte vi etterhvert, som gjorde at vi ble mer konsekvent på å beskrive oppgaven tydelig, og spørre ut svarene.
En annen utfordring vi ofte møtte er feilmeldinger, eller konflikter som krevde en dypere forståelse. Her ble vi til tider stolene blindt på anbefalingene til agenten. Vi brukte gamle planer og koder vi allerede hadde bygd fra et gammelt prosjekt inn i det nye, nettopp fordi vi ikke hadde tydelige nok linjer. For å unngå det burde vi skrotet alt, og startet med blanke ark og en klar plan med mål.

## 4. Kritisk vurdering av KI sin påvirkning 

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:** Med KI bygde vi uten programmeringsbakgrunn, et spill i et omfang vi ikke hadde klart alene. Den gjorde også att den ""ikke-verdiskapende" jobben med koding. Det gjorde at vi kunne jobbe mot hva prosjektet skulle inneholde og bygges, ikke å faktisk bruke tid på hver kodelinje.

**Læring og forståelse:** KI fungerte som en veileder underveis. Ved å kunne spørre opp feks hva begreper betyr, hvorfor man gjør xx valg gir det oss enorm læring innen faget.
Vi lærte eksempelvis BMAD som profesjonnelle jobber etter, nettopp gjennom KI. KI bidro nettopp her med forståelse for hva som krevdes i hvert steg, og hjalp oss med valgene i hvert steg.

**Kvalitet på koden:** Våres opplevelse ga inntrykk at KI gjorde en idè om til en kode. Noe annet svært viktig som vi la merke til er at den holder god styr på regler vi har etablert tidligere i prosessen som kan kollidere med nye tanker.
KI kjører uttallige tester for oss. Den gjør det mulig å enkelt lokalisere hvor feilen ligger.

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:** KI tar feil med stor selvsikkerhet, og den sier sjelden i fra når den er usikker. Det kodet og skrev ble pålitelig på grunn av kontrollene vi la rundt KI, ikke fordi KI var pålitelig. Eksempler:

- **Hull i fagkunnskapen.** KI la 2 MNOK ekstra på massivtre for brannkrav, men glemte at stål også trenger brannbeskyttelse. Feilen ble rettet først da Oskar spurte: «Er ikke massivt tre bedre enn stål ifht bærende evne ved brannkrav?»
- **Tester som bare sjekker det KI selv har forstått.** Alle enhetstestene var grønne, men nettlesersjekken 11. desember fant to feil på smale skjermer.

**Avhengighet og forståelse:** I starte var vi alt for avhengige av KI: vi fulgte den helt ut, nettopp fordi vi ikke forstod hverken prosjektoppgaven, hvordan man programerte eller KI sin rolle. Når vi fikk dypere forståelse torr jeg vi klarte å se forbi KI sin isloerte alternativ og fokusere på hvordan hver enkel ting påvirket det store bildet. Vi forstod at alt er byggsteiner, så legger man inn godt grunnlag vil den til større grad ta riktige vurderinger. Tilbake til spørsmålet var vi likevell alltid avhengig av KI, vi ville aldri kunne løst en sånnn oppgave på noen måneder uten KI. Jeg tror ikke KI på noe som helst måte hindret læring, heller at den skapte læring om man interesserte seg.

**Kreativitet og problemløsning:** Jeg tror faktisk KI ikke hindret kvalitet, heller skapt det. Den lot de kreative tankene jeg normalt ville forkastet pga gjennomføringsmulighet til faktisk mulig, ved å bruke dens verktøy.

### 4.3 Sammenligning: med og uten KI

KI ga oss veldig mye hjelp og gjorde at vi kunne lage et prosjekt uten å ha så mye forkunnskaper i programmering eller i byggeprosjekt. Vi hadde ikke klart å lage dette prosjektet uten KI innenfor denne tidsfristen og med nåværende kunnskap innenfor programmering.

### 4.4 Samlet vurdering

Samlet sett mener vi at KI har hatt en positiv påvirkning på sluttresultatet.

Den viktigste lærdommen er at KI ikke nødvendigvis erstatter behovet for egen kunnskap og kritisk tenkning. Vi har derfor erfart at KI fungerer best som et hjelpemiddel, der vi selv beholder kontrollen og tar ansvar for beslutningene og sluttresultatet.

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap

Selv om KI har bidratt til å generere store deler av koden i prosjektet, er det fortsatt vi som gruppe som har ansvaret for koden og sluttresultatet. Det er vi som godkjenner forslagene fra KI, og vi har derfor også ansvar for eventuelle feil eller mangler som oppstår.

For å sikre kvaliteten på koden har vi benyttet pull requests, automatiske kontroller (CI) og manuell testing. Samtidig kan det være vanskelig å vite om KI-generert kode bygger på eksisterende kode som er beskyttet av opphavsrett.

### 5.2 Transparens

Vi mener det bør være åpenhet om bruk av KI i utviklingsprosessen, slik at det er forståelig for hvordan prosjektet og sluttresultatet ble produsert. Ved at alt logges og dokumenteres underveis i prosessen i prosjektet vårt, får vi denne åpenheten.

### 5.3 Påvirkning på læring og kompetanse

Gjennom prosjeketet har vi opplevd at KI kan gi gode forklaringer og bidra til økt forståelse, men også at det er lett å godkjenne forslag uten å forstå hva som faktisk blir gjort. Dette kan føre til utfordringer i fremtiden dersom man skal løse lignende oppgaver uten tilgang til KI.

Det er derfor viktig å finne en balanse mellom effektivitet og læring.

### 5.4 Arbeidsmarkedet

Økt bruk av KI kan redusere behovet for enkelte programmeringsoppgaver, samtidig som roller innen kvalitetssikring, sikkerhet og problemløsning kan bli viktigere. Vi tror derfor at evnen til å kommunisere med KI, stille gode spørsmål og vurdere resultatene kritisk vil bli viktig i fremtidens arbeidsmarked.

### 5.5 Datasikkerhet og personvern

*Fakta:* API-nøkkelen ligger som Secret i Vercel og når aldri nettleseren. Til Claude sendes bare studentens spørsmål og godkjente fakta for steget, og kostnaden har et tak på 5 USD.

Når man benytter KI agent er det viktig å huske på at dataene sendes eksternt, og at man mister kontrollene over hvor datene blir av.
Elisabeth valgt også å sette opp en egen pc kun til dette faget for å unngå en sammenblanding/tilgang til private data siden agenten er installert på roten.
API-nøkkelen til prosjektet vil bli avsluttet etter semesteret/sensuren, men ble uansett satt med utgang  den 01. mars 2027 ved oppsett.

---

## 6. Teknologiske implikasjoner   

### 6.1 Kodekvalitet og vedlikehold   

Som en gruppe har dette vært utfordenere. vi startet med å la AIen ta mange valg, også de store. Dette la retning for hele priosjektet.

**Kodekvalitet:** AIen har en enorm kapasitet og skriver mer i sekundet, enn vi klarer om dagen. AIen tar sjeldent feil, men ofte så utfører den oppgaver anderledes enn det vi ser for oss. Vi har hatt utfordringer med at AIen har jobbet i forskjellige brancehes. Dette resulterte at vi jobbet på hver vår bit som avtalt, uten å vite at en jobbet lokalt og en annen jobbet i prosjektet. Vi hadde ca. 8500 linjer med fullgod kode, uten utfordringer å nevne. Vi hadde et "spill" men vi synes ikke vi traff oppgaven godt nok.

Da valgte vi å legge hele koden til side, bruke AI til å endre mappe- og filstruktur på vegne av oss. Dette ga oss en komplisert struktur i GH og kode. Da koden vår nå har tippet 50.000 linjer så er det utenfor vår rekkevidde og lese og kvalitetssikre alle linjene. For kode vi trenger mer dybde i, bruker vi igjen AI for å hjelpe oss med å tolke og forklare koden.

**Vedlikehold:** Dette har gått bra. Dette fordi vi konsekvent bruker AI, og alle har valgt å bruke Claude. Vi har hatt god kontroll på produktet, så når vi får feil har en av oss satt i gang Claude og rettet fortløpende.

**Vercel:** Denne har Elisabeth hatt ansvar for, og dette har vært den delen av prosjektet vi 3 andre har hatt minst innsikt i. Da har vi delt skjerm oss imellom, delt bilder eller diskutert slik at alle har fått noe innsikt i bruken.

På generell basis synes vi at vi har god kvalitet og har vedlikeholdt prosjektet på en god måte.

### 6.2 Standarder og beste praksis 

vi synes vi har fulgt gode standarder og beste praksis. Et konkret eksempel at vi har lagt inn referanser til kulturminneloven. Dette som en finte for spillerene, men også fordi det er korrekt ihht. beste praksis om man finner noe i grunnen ved konstruksjonen av en byggegrop.

1. **Følger KI alltid beste praksis?** Nei. KIen gjør ikke alltid det. Det er vårt ansvar og sikre at KIen ikke lager hallusinasjoner. Om vårt prosjekt hadde vært å lage en håndbok for selvhjelp ved blodpropp ville vi hatt et mye større ansvar for at innholdet faktisk er kvalittessikret av oss som utviklere. Det er selvfølgelig ønsket at vår applikasjon også følger alle de beste byggestandarder, men skal det være noe underholdningsverdi så må vi akseptere noen snarveier.
2. **Dårlige løsninger fra KI:** en av vår første inputer var at vi ønsket et skjema til å se ut som det var windows generert. Det fikk vi, bare med windows 3.1 grafikk. Dette handler om vår context som ikke var klar nok, nettopp fordi vi regnet med mer moderne grafikk.
3. **Å validere forslagene:** Det er helt klart noe av det viktigte vi som utviklere må gjøre. Uten en helt konkret retning har det vært utfordrende og validere forslagene.

### 6.3 Fremtidig utvikling 

1. **KI og programvareutvikling:** Dette er fremtiden. Hastigheten, kvaliteten, mulighetene er så enorme at unge voksne har et så utrolig kraftig verktøy til å utvilke hva som helst fremover. Grunnen til at jeg sier unge voksene er at SSB sier at 9 av 10 mellom 16-24 bruker KI aktivt. vi driver med white coding. Det betyr at gjennom et studie som IBE160 kan vi få nok innsikt til å forstå hvordan vi skal strukturere en kode, hvordan vi skal evaulere den og hvordan vi kan arbeide på den.
2. **Ferdigheter:** IT ferdigheter er forstsatt viktig. Vi vil også trekke frem personlige ferdigheter som å være nyrsjerrige, tørre å prøve og tilegne seg kunnskap.
3. **Anbefalinger:** Struktur er noe av det vi må trekke frem. Sette seg inn i rammeverk. Til vårt bruk har Bmad fungert godt. KI. Det viktigste er å finne en man selv liker å jobbe med.

Har man disse 3 så kan man utvikle nesten hva som helst. Det er utrolig kraftig, innoativt og moro å holde på med. Anbefales.

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer

1. For å få et best mulig resultat bør man ha en god plan for hva man ser for seg og målet man ønsker å nå. Vi synes at vi startet kanskje litt for tidlig med product briefen, det burde vært satt av litt mer tid med forelesninger og støtte for å kunne komme opp med en god plan/mål for product briefen.
2. En viktig lærdom er at man ikke bør godkjenne alle forslag fra KI uten å vurdere dem selv. Det er derfor viktig å stille spørsmål, forstå endringene og kontrollere at løsningene fungerer som ønsket.
3. God kommunikasjon og organisering innad i gruppen er spesielt viktig når alle jobber med hver sin KI-agent. Vi har lært betydningen av å dokumentere arbeidet, holde hverandre oppdatert og ha en felles forståelse av hvordan man kan samarbeide om utviklingen av en felles løsning.

### 7.2 Hva ville dere gjort annerledes?  

- **Tekniske valg:** Vi ville brukt svært mye tid på å skape et godt grunnlag. Eksempelvis bestemte vi oss for forhåndsgenererte svar fra rådgivere, vi så siden at det ikke ga mening, og forkastet tidsbruken på å danne 20 svar.
- **Bruk av KI:** Turt å utfordret KI, med andre ideer enn den selv foreslår. Ikke fulgt den til så sterk grad. Dens oppgave er å utføre ideen og konseptet, og gjøre dine tanker om til koding.
- **Samarbeid og organisering:** Vi skulle prioritert godt samarbeid i startfasen, hvor vi virkelig ble enige om målet, og hvordan vi ønsker å komme dit.

### 7.3 Anbefalinger

**Råd om effektiv bruk av KI**

- **Vent med å bygge til dere vet hva dere vil ha.**
- **Bruk et rammeverk og agenter**, og et verktøy der dere ser hva KI gjør.

**Fallgruver å unngå**

- **Ikke la KI ta de første valgene for dere, og ikke gi KI frie tøyler.**
- **Ikke godta et produkt som bare er tekst.** Første versjon av spillet var altfor kjedelig: masse tekst og ingen visualisering av hva som skjedde. KI lager gjerne tekst og tall, og dere må selv be om det som gjør produktet verdt å bruke.
- **Ikke mål bidrag i antall commits.** Vi tok beslutningene sammen i ukentlige møter, men det var stort sett én som skrev inn i prosjektet. Filer som KI lager etter felles beslutninger, telles på den som pusher.

**Beste praksis vi oppdaget**

- **Test som bruker.** Én gjennomspilling ga tolv forbedringspunkter som ingen automatisk test hadde funnet. Sett av god tid til testing og kvalitetsikring,
- **Møt hverandre fast.** Ha en god dialog underveis i prosjektet, slik at man er enig om at man er på rett/samme vei.
- **Reduser tidstyver**. Unngå å lage ekstra jobb med at andre skal sjekke jobben du har gjort. Det stjeler mye tid.

### 7.4 Personlig refleksjon (individuelt)

**Trond Engelstad:**
Skulle jeg startet på dette prosjektet igjen så ville jeg brukt mer tid i starten på å finne ut hva vi faktisk ønsket å lage. Vi startet rett og slett å bygge for tidlig. Vi hadde en Product Brief som vi synes var bra, og denne fikk vi på plass relativt tidlig i prosjektet. Utfordringen med denne var at den i stor grad var skrevet av KIen. Det betyr jo at en del av valgene som la grunnlaget for hele prosjektet vårt allerede var tatt av KIen. Med en klarere plan fra oss som gruppe tror jeg vi hadde fått et bedre produkt.

Som nevnt tidligere så vil jeg anbefale å sette seg inn i et rammeverk. Jeg ble imponert over hva som ble generert og hvor bra agentene fungerte. BMAD og skills er definitivt en styrke ved Claude. Jeg valgte også å gå over til Visual Studio Code da jeg synes det var lettere å ha kontroll på hva KIen gjorde når jeg kunne ha filene oppe og se i selve koden.

En av fallgruvene jeg selv har gått i er å gi KIen frie tøyler. I en av de tidligere versjonene av appen ønsket jeg at inputen skulle være KI-generert uten at jeg la noen regler for dette. Jeg skulle bygge en liten hytte og fikk et leilighetsbygg på 12 etasjer. Det er jo en viss forskjell på disse to byggene.

Videre så vil jeg anbefale å bruke produktet man selv har laget. Da jeg spilte gjennom spillet vårt ba jeg om et bygg som skulle stå ferdig på 5 uker. Bygget sto ferdig etter 67 uker og jeg fikk OK på dette. Vi hadde da kjørt tester på koden og alle var grønne. Ved en gjennomspilling av spillet satt jeg igjen med 12 forbedringspunkter som ingen av testene hadde fanget opp.

Med tanke på gruppearbeidet så har vi hatt faste ukentlige møter i over 2 måneder. Dette synes jeg har fungert godt. Det jeg derimot ville gjort annerledes var å bruke de øktene jeg satt alene til å ta tak i litt tyngre oppgaver. Det ble stort sett til at jeg jobbet med issues, refleksjoner og feilretting. På denne måten kunne vi også fått fordelt bruken av KIen og bruksgrensene bedre oss imellom.

**Oskar Lia:**

Da vi startet, visste jeg lite om faget og om hvordan man jobber med en KI-agent. Vi måtte ta mange valg før vi visste hva de gikk ut på, og derfor sto KI for mange av valgene i starten. Det er der jeg har lært mest. KI er god til å argumentere for det den foreslår, og når man selv mangler en klar plan, virker alt den sier fornuftig. Etter hvert lærte jeg å beskrive oppgaven tydeligere, be KI forklare valgene og gi meg flere alternativer, og stille spørsmål ved svarene før jeg godkjente dem. Da fikk jeg en faktisk forståelse for valgene, og KI ble et verktøy for mine tanker i stedet for omvendt.

Beslutningene tok vi sammen i møtene, og hver av oss jobbet med sin egen KI-agent. Det har lært meg hvor viktig det er at alle i gruppa har oversikt: hva KI har endret, hvorfor, og hva som påvirker det de andre har gjort. Logger, pull requests og at en annen så over før merge var nødvendig, men det tok også mye tid.

Jeg har også lært å ikke stole på at noe virker bare fordi KI sier det. Mot slutten testet jeg selv, med manuelle sjekker på min egen maskin og målinger av rådgiveren mot den ferdige appen. Det var der vi fant feil som de automatiske testene ikke fanget. Det var også tallene fra målingene som gjorde at vi byttet til en sterkere modell og ga rådgiveren mer tid.

Personlig trives jeg best med å sette av en lang økt og jobbe med én oppgave. Som heltidsstudent med fulltidsjobb ved siden av har jeg ofte bare kvelder og helger, og grensene i abonnementet stoppet meg flere ganger midt i arbeidet. Jeg har lært å dele opp arbeidet, men det er en reell begrensning.

Spillet treffer ikke helt det jeg så for meg. Min tanke var en universell side som kan brukes i ekte prosjekter: hente inn priser på materialer, sette opp forslag, la KI fortelle om kjente fallgruver og hjelpe til med løsninger når problemer oppstår. Oppgaven var å lage et spill, og det forstår jeg.

Det jeg har lært i faget, har jeg likevel tatt i bruk i langt større grad i jobb og privat. Eksempelvis i firmaet jobber vi med å bygge en ny plattform for Planday og Arkon til vakter under den mest hektiske perioden under sommeren, som har nærmere 1000 ansatte.

For meg er det den viktigste læringen i faget. Jeg har sett hvor langt man kommer med KI på kort tid, og jeg bruker det allerede i hverdagen.

**Hedda Endregaard:**
Da vi startet prosjektet, var jeg usikker på hvordan vi skulle gå frem for å utvikle et spill ved hjelp av KI. Jeg hadde begrenset erfaring med denne typen arbeid, og mye av det vi skulle gjøre var nytt for meg. Etter hvert oppdaget jeg hvor nyttig KI kunne være, ikke bare til å løse oppgaver, men også til å veilede meg gjennom de ulike stegene i utviklingsprosessen.

Noe jeg har lært underveis, er betydningen av hvordan man formulerer spørsmål og instrukser til KI. Jeg har ofte måttet stille oppfølgingsspørsmål eller be om enklere forklaringer for å forstå de tekniske prosessene. Etter hvert ble jeg mer bevisst på hva jeg ønsket at KI skulle gjøre, og når jeg ønsket å stoppe opp og vurdere forslagene selv. Dette har hjulpet meg med å få bedre kontroll over mitt eget arbeid.

Jeg har også opplevd at det kan være vanskelig å vite hvor mye man kan stole på KI. Selv om KI sier at en oppgave er løst, betyr det ikke nødvendigvis at alt fungerer som det skal. Dette erfarte jeg blant annet gjennom testingen av skjermleseren. Jeg har derfor lært hvor viktig det er å kontrollere og teste løsningene selv, fremfor å bare godkjenne det KI foreslår.

Jeg synes også at prosjektet har vært mer tidkrevende enn jeg først hadde forventet, til tross for at KI har gjort store deler av det tekniske arbeidet. Når man tar faget ved siden av jobb, kan det være utfordrende å sette av nok tid til å gjennomføre oppgavene og forstå arbeidet som blir gjort.

Jeg sitter igjen med mye ny kunnskap om bruk av KI og hvordan man kan samarbeide om utviklingen av en digital løsning. Jeg har blitt tryggere på å bruke KI, men samtidig mer bevisst på begrensningene ved teknologien. Jeg mener at KI er et godt hjelpemiddel, men at det er viktig å ikke bli så avhengig av det man mister forståelsen og kontrollen over eget arbeid.

**Elisabeth Sandberg:**
Jeg synes det har vært veldig interessant og lærerrikt å jobbe med KI faget og i prosjektet. KI har bidratt til at man kan jobbe med et prosjekt som man i utgangspunktet mangler kunnskap til å kunne gjøre på egenhånd. Det har gått mye raskere enn om man skal lære seg alle programmer og fagfelt selv. KI er et svært godt verktøy til å kunne håndtere de store mengdene som må til for et slikt prosjekt, og det har spart oss for veldig mye tid. Jeg opplevde at KI ga støtte underveis med forklaringer, og at BMAD-rammeverket var til uvurderlig hjelp. Var det noe jeg lurte på underveis, var det bare å spørre KI, og man fikk god forklaring.

Samtidig opplevde jeg at det var vanskelig å få full oversikt over prosjektet. KI tok mange avgjørelser underveis, og mengden informasjon og data som ble produsert var stor: dokumenter, regler, tester, logger etc. Det gjorde at jeg noen ganger var usikker på om jeg kunne stole på beslutninger og vurderinger, siden de ikke var direkte valgt selv og de ble litt "borte i mengden". Det var dessverre også ikke alltid like lett å forstå hva man egentlig skulle godkjenne eller vurdere underveis. Det var også litt utfordrende å holde oversikt over hva de andre i gruppen hadde gjort, eller hva "deres KI" hadde avgjort. Når flere i gruppen jobber med hver sin KI-agent, kan arbeidet og beslutninger gå i "flere retninger" uten at alle vet om det. Det kan også være utfordrende å enes helt om hvilken vei man skal gå, siden det er så mange avgjørelser som skal tas på veien, og man kanskje ikke har helt bilde av hvordan målet skal se ut, eller kanskje ikke ser for seg helt det samme målet heller.

Feilmeldingene fra de automatiske kontrollene / CI var en annen utfordring. Det var vanskelig å forstå hvorfor de oppsto. De gikk greit å rette med KI, men det gjorde at jeg ble litt skeptisk til om jeg kunne stole på resultatene. Jeg liker også best å forsøke og forstå hvorfor ting/feil skjer, slik at man kan ta lærdom av det videre og evt unngå at slikt oppstår igjen.  Det synes jeg var utfordrende med KI, siden så mye gikk "over mitt hodet".

Brukergrensen i Claude-abonnementet, med tokens og f.eks. 5-timersgrensen, kunne tidvis være utfordrende. Når man tar faget ved siden av jobb, må det gjerne jobbes litt i bolker, og man kan ikke sitte med det hver dag. Det var litt uheldig når slikt legger begrensninger på tiden man har til rådighet.
Jeg opplevde at selve faget og prosjektoppgaven krevde mye tid og ressurser, selvom KI gjorde det aller meste av prosjektoppgaven.

---

## 8. Vedlegg

**A. Lenker**

- GitHub: https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad
- Appen: https://g115-endregaard-haaseth-sandberg-en.vercel.app

**B. Skjermbilder** Tatt 13. desember i Edge med laptopens eget skjermkort, så 3D vises. Bildene fra Elisabeths sjekk ligger med forklaring i [`app/docs/skjermbilder/2026-12-13/`](app/docs/skjermbilder/2026-12-13/README.md), og bildene fra Oskars sjekk ligger i [`app/docs/skjermbilder/2026-12-13-oskar/`](app/docs/skjermbilder/2026-12-13-oskar/README.md). Skjermbildene fra nettlesersjekken 11. desember er tatt uten GPU og viser derfor ikke 3D. Bildene fra 14. desember viser rettingene etter testrunde 3 og ligger i [`app/docs/skjermbilder/2026-12-14/`](app/docs/skjermbilder/2026-12-14/README.md).

1. Stadium 1: konsept, tidsplan med Gantt-diagram og legg frem: `1440-konsept.png`, `1440-tidsplan.png`, `1440-leggfrem.png`, og de samme stegene ved 125 % skalering (`skalering-125-*.png`). Risiko og reserve: `1440-risiko.png`.
2. 3D-byggeplassen: `gpu-3d-godkjent-plan.png`, `gpu-3d-uke39.png`, `gpu-3d-uke52.png`, og byggegropen, lysene og de innredede rommene mens man går (`4-13-*.png`)
3. Rådgiveren med et varsel og grunnlaget for det: `skalering-125-tidsplan.png`. Uten nøkkel gir rådgiveren forberedte svar: `oppdrag-forberedte-svar.png`.
4. Stadium 2: `skalering-125-stadium2.png` viser prognosen, og `1440-hendelse.png` viser en hendelse med valg.
5. Debriefen: `1440-resultat.png` viser resultatet og starten på budsjettbroen, og `1440-viktigst.png` viser beslutningene som betydde mest.
6. Skalering 150 % og rettingene etter den manuelle sjekken: `skalering-150-*.png` (før) og `skalering-*-hendelse-etter-fiks.png` (etter). Etter rettingen ligger gå-knappen over snakkeboblen, og ingenting på 3D-kortet kappes.
7. Fra Oskars sjekk: AI-veien og plan mot faktisk (`f7f9-*.png`), byblokken (`byblokk-*.png`), bygget steg for steg (`2-14-*.png`), inn og ut inngangsdøra (`4-13-*.png`), tastaturet (`6-4-hopp-til-radgiver.png`) og ytelsesmålingen (`ytelse-maaling.png`).
8. Fra 14. desember: «Plan så langt» blir stående synlig i Risiko og reserve (`f14-plan-sa-langt-*.png`), og gå-knappene vises deaktivert, med forklaring, på laveste kvalitetstrinn (`f15-ga-knapp-lav-kvalitet.png`).

**C. Testresultater**

| Vedlegg                      | Hva det viser                                                            | Fil                                                |
| ---------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| Manuell testplan             | Testradene og kjente avvik                                               | `app/docs/manual-test-plan.md`                   |
| Manuelle testrunder R1–R5    | Fem runder 11.–14. desember: R1 ikke bestått (F1–F12), R2 bestått med F1–F12 rettet, R3 bestått med tre oppfølgingspunkter (F13–F15), R4 bestått med F13–F15 rettet, R5 bestått med en uavhengig tester utenfor gruppa | `app/docs/manual-test-plan.md` («Test rounds») |
| Kvalitetstest av rådgiveren | 32 spørsmål mot produksjon, 8. desember                                | `implementering/adviser-eval/2026-12-08-1705.md` |
| Kvalitetstest, 13. desember  | De samme 32 spørsmålene: 30 besvart, 2 uten svar                         | `implementering/adviser-eval/2026-12-13-2026.md` |
| Kvalitetstest, siste kjøring | De samme 32 spørsmålene, 14. desember: 32 besvart, ingen forkastet av tallsjekken, median 6,4 s | `implementering/adviser-eval/2026-12-14-1757.md` |
| Live-runde SM-5              | Første runde med rådgiveren i produksjon, 7. desember                  | `implementering/b7-sm5-live-round-2026-12-07.md` |
| Ytelse og tidsbruk           | Protokoll og resultatark for hastighet og lengden på en gjennomspilling | `app/docs/performance-and-timing.md`             |
| Automatiske tester           | Enhetstester, nettlesertester og tilgjengelighet                         | `app/src/**/*.test.ts`, `app/e2e/`             |

**D. Planlegging og prosess**

| Vedlegg                                | Fil                                                                                          |
| -------------------------------------- | -------------------------------------------------------------------------------------------- |
| Brief, research, PRD, UX og arkitektur | `planlegging/`                                                                             |
| Epics og stories                       | `planlegging/epics.md`                                                                     |
| Story-specs med Review Triage Log      | `implementering/spec-*.md`                                                                 |
| Sprintstatus                           | `implementering/sprint-status.yaml`                                                        |
| Retroer                                | `implementering/epic-1-retro-2026-11-30.md`, `implementering/epic-3-retro-2026-12-07.md` |
| Utsatte forbedringer                   | `implementering/deferred-work.md`                                                          |
| Endringslogg                           | `G115_Changelog.md`                                                                        |
| Vurdering mot målene og anbefalinger   | `G115_Recommendations.md`                                                                  |

**E. Dokumentasjon av KI-bruken**

| Vedlegg                                                  | Fil                                                                    |
| -------------------------------------------------------- | ---------------------------------------------------------------------- |
| Valg KI la fram, og svarene våre                        | `G115_Dilemmas.md`                                                   |
| Den samlede prompten                                     | `G115_FinalPrompt.md`                                                |
| Beslutninger per planleggingsdokument                    | `.memlog.md`-filene i `planlegging/`                               |
| Sesjonslogger per person                                 | `.logs/<navn>/` i roten av repoet                                    |
| Svar på Bårds PRD-spørsmål og innspillene fra gruppa | `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/refleksjon-prd.md` |

---

**Ordantall:** ca. 4960 i punkt 2–7 (intro, overskrifter, tabeller og vedlegg teller ikke; mål: 3000–5000)
