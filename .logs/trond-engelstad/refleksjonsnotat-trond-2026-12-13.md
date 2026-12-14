# Refleksjonsnotat – Trond Engelstad

**Gruppe:** G115 – *Fra tomt til tak*
**Studentnummer:** 261448
**E-post:** trond.engelstad@himolde.no
**Dato:** 13. desember 2026

Dette er mine deler av gruppas refleksjonsrapport (`FraTomtTilTak/G115_Refleksjonsrapport.md`), hentet ut ordrett.

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
Som en gruppe har dette vært utfordenere. vi startet med å la AIen ta mange valg, også de store. Dette la retning for hele priosjektet.

**Kodekvalitet:** AIen har en enorm kapasitet og skriver mer i sekundet, enn vi klarer om dagen. AIen tar sjeldent feil, men ofte så utfører den oppgaver anderledes enn det vi ser for oss. Selve koden har vært grei å ha oversikten over i Visual Code, som alle gruppemedlemene bruker. Knytninga mot GH gir også en viss oversikt. Vi har hatt utfordringer med at AIen har jobbet i forskjellige brancehes. Dette resulterte at vi jobbet på hver vår bit som avtalt, uten å vite at en jobbet lokalt og en annen jobbet i prosjektet. Dette skjedde selvfølgelig etter vår største revisjon der vi valgte og bytte retning. Vi hadde ca. 8500 linjer med fullgod kode, uten utfordringer å nevne. Vi hadde et "spill" men vi synes ikke vi traff oppgaven godt nok. Vi kjørte tester på koden opp mot Procuct briefen og oppgavetekst, og AIen mente vi var på rett spor, men vi ønsket oss mer interaktiv bruk av AIen i prosjektet.

Da valgte vi å legge hele koden til side, bruke AI til å endre mappe- og filstruktur på vegne av oss. Det var også mye av det vi hadde i første utkast vi likte, så vi valgte å bruke opp en del av dette igjen. Dette ga oss en komplisert struktur i GH og kode. Vi har etter flere runder stadig snevret inn det som har hengt igjen fra første utkast og er fornøyd med det. Med tanke på selve kodekvaliteten så er denne av god kvalitet. Vi følger stadig med på hva den skriver , hva den erstatter og hva som blir brukt. Da koden vår nå har tippet 50.000 linjer så er det utenfor vår rekkevidde og lese og kvalitetssikre alle linjene. Dog, får vi god visualisering av koden vi isolert sett jobber på. Dette håndterer vi fint. For kode vi trenger mer dybde i, bruker vi igjen AI for å hjelpe oss med å tolke og forklare koden.

**Vedlikehold:** Dette har gått bra. Dette fordi vi konsekvent bruker AI, og alle har valgt å bruke Claude. Det gir en god sammenkjøring av vedlikeholdet - Både på kode og i repoet. Som nevt så startet vi rett og slett for tidlig, noe som ga oss en del kode og filer i repoet da vi startet på "nytt". Vi synes vi har ryddet godt opp i dette, og har kjørt flere iterasjoner hvor vi flytter og sletter filer som ikke er relevante. Vi har også ryddet opp filer manuelt. Det er jo det som gir raskest progresjon, men koden er bygget opp over flere filer, noe som har gjort at vi har opplevd 404, rett og slett fordi deler av koden har blitt flyttet vekk og/eller slettet. Vi har hatt god kontroll på produktet, så når vi får feil har en av oss satt i gang Claude og rettet fortløpende.

**Vercel:** Denne har Elisabeth hatt ansvar for, og dette har vært den delen av prosjektet vi 3 andre har hatt minst innsikt i. Dette fordi det er laget en privat innlogging som vi ikke har delt oss imellom. Det vi derimot har gjort er at vi fra oktober har hatt faste ukentlige møter, hvor vi har sittet sammen på Teams. Da har vi delt skjerm oss imellom, delt bilder eller diskutert slik at alle har fått noe innsikt i bruken. Det praktiske med å opprette brukere etc. er vi alle innforstått med.

På generell basis synes vi at vi har god kvalitet og har vedlikeholdt prosjektet på en god måte.

### 6.2 Standarder og beste praksis
vi synes vi har fulgt gode standarder og beste praksis. Et konkret eksempel at vi har lagt inn referanser til kulturminneloven. Dette som en finte for spillerene, men også fordi det er korrekt ihht. beste praksis om man finner noe i grunnen ved konstruksjonen av en byggegrop. Det fine med en slik referanse, er at vi ikke trenger å finlese i lovdata om loven er korrekt. Vi refererer til en lov som er kvalitetssikret og åpen for publikum.

Vi har ved flere andlednigner funnet kode som vi ikke selv  ønsker å bruke. Dette har vi revidert fortløpende. Da vi har 49 000 + 8000 linjer med kode så er vi inneforstått med at all kode ikke er perfekt optimalisert, ikke inneholde uønsket innhold, men vi har god kontroll på det ferdige produktet. Det er sluttproduktet som teller, å ved dette prosjektet har vi en akseptert risiko. Kode som har laget utfordringer i byggingen av appen er allerede slettet.

1. Nei. KIen gjør ikke alltid det. Det er vårt ansvar og sikre at KIen ikke lager hallusinasjoner. KIen er programert til å lage et svar. Om vårt prosjekt hadde vært å lage en håndbok for selvhjelp ved blodpropp ville vi hatt et mye større ansvar for at innholdet faktisk er kvalittessikret av oss som utviklere. Da vi har en simulator som utfordrer spilleren til å slå KI basert på valg og hjelp fra en rådgiver så har produktet 2 forskjellige funksjoner. Det er selvfølgelig ønsket at vår applikasjon også følger alle de beste byggestandarder, men skal det være noe underholdningsverdi så må vi akseptere noen snarveier.

2. en av vår første inputer var at vi ønsket et skjema til å se ut som det var windows generert. Det fikk vi, bare med windows 3.1 grafikk. Dette handler om vår context som ikke var klar nok, nettopp fordi vi regnet med mer moderne grafikk.

   Videre så har vi hatt løsninger som vi har ønsket å forbedre. Det handler i stor grad om oss som gir prompt som kan tolkes. Vi har prøvd å vært kort og presis med konkrete oppgaver. Her har vi ofte sett at KIen selv foreslår ganske godt. Hver ord som kommer opp har en verdi. Det er utfordrende for oss å hele tiden gi så konkrete prompts. Dessuten, sjansen for at det ikke blir helt som tenkt er uansett til stede, derfor har vi prioritert å gi god input på ramma for oppgaven vi skal løse, og deretter kjørt iterasjoner av koden for å oppnå ønsket resultat. Dette har fungert godt.

3. Det er helt klart noe av det viktigte vi som utviklere må gjøre. KIen produserer svar. Den største utfordringen vi har sett ved dette er hvor vi rett og slett ikke har helt vist hvilken retning vi skal bruke videre. Uten en helt konkret retning har det vært utfordrende og validere forslagene.

### 6.3 Fremtidig utvikling
1. Dette er fremtiden. KI er så vannvittig sterkt at det er vansklig å egentlig forstå hvor komplekst de store LLM egentlig er. Hastigheten, kvaliteten, mulighetene er så enorme at unge voksne har et så utrolig kraftig verktøy til å utvilke hva som helst fremover. Grunnen til at jeg sier unge voksene er at SSB sier at 9 av 10 mellom 16-24 bruker KI aktivt. Dette er generasjonen som skal ut i arbeidslivet og jobbe som programvare utviklere. Med dette fantastiske verktøyet så er det fantasien som er den største utfordringen for de fleste. For 10 år siden så er utenkelig at så mange kunne utvikle komplekse programvare med kodeing - slik vi har gjort i prosjektet - uten og faktisk kunne koding. vi driver med white coding. Det betyr at gjennom et studie som IBE160 kan vi få nok innsikt til å forstå hvordan vi skal strukturere en kode, hvordan vi skal evaulere den og hvordan vi kan arbeide på den. Dette er et eksempel på hvorfor KI vil være med å forme programutvikling fremover.

2. IT ferdigheter er forstsatt viktig. Det er så mange programvarer, integrering mot forkjellige løsninger, forkjellige måter å bruke KI på at dette kommer man ikke utenom. Man må kunne bruke disse verktøyene. Vi vil også trekke frem personlige ferdigheter som å være nyrsjerrige, tørre å prøve og tilegne seg kunnskap. I dette feltet så tenker vi at KI er et fantastisk verktøy. Det norske skolevesene har andre bekymringer, uten at vi går nærmere inn på dette nå.

3. Struktur er noe av det vi må trekke frem. Vi har fått innføring i GitHub. Dette er en av flere løsninger, men en slik løsning tillater flere brukere å jobbe på samme kode samtidig.

   Sette seg inn i rammeverk. Det er et utprøvd verktøy som hjelper brukerene og holde seg innenfor visse rammer. Til vårt bruk har Bmad fungert godt.

   KI. Det er flere. Vi har valgt å bruke Claude code. Under semesteret har ChatGPT Codex sluppet en ny modell som har mange nye styrker. GROK og en haug andre er gode store LLM. vi har hatt litt nytte av å støtte oss på chatGPT, men i prosjektet og utvilkingen av prosjektet så har Claude fungert utmerket. Det viktigste er å finne en man selv liker å jobbe med.

Har man disse 3 så kan man utvikle nesten hva som helst. Det er utrolig kraftig, innoativt og moro å holde på med. Anbefales.

---

## 7.3 Anbefalinger – mitt innspill

*Satt sammen av Claude Code fra mine egne notater i `refleksjon-prd.md`, lest og godkjent av meg 13. desember.*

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

---

## 7.4 Personlig refleksjon

Skulle jeg startet på dette prosjektet igjen så ville jeg brukt mer tid i starten på å finne ut hva vi faktisk ønsket å lage. Vi startet rett og slett å bygge for tidlig. Vi hadde en Product Brief som vi synes var bra, og denne fikk vi på plass relativt tidlig i prosjektet. Utfordringen med denne var at den i stor grad var skrevet av KIen. Det betyr jo at en del av valgene som la grunnlaget for hele prosjektet vårt allerede var tatt av KIen. Med en klarere plan fra oss som gruppe tror jeg vi hadde fått et bedre produkt.

Som nevnt tidligere så vil jeg anbefale å sette seg inn i et rammeverk. Jeg ble imponert over hva som ble generert og hvor bra agentene fungerte. BMAD og skills er definitivt en styrke ved Claude. Jeg valgte også å gå over til Visual Studio Code da jeg synes det var lettere å ha kontroll på hva KIen gjorde når jeg kunne ha filene oppe og se i selve koden.

En av fallgruvene jeg selv har gått i er å gi KIen frie tøyler. I en av de tidligere versjonene av appen ønsket jeg at inputen skulle være KI-generert uten at jeg la noen regler for dette. Jeg skulle bygge en liten hytte og fikk et leilighetsbygg på 12 etasjer. Det er jo en viss forskjell på disse to byggene.

Videre så vil jeg anbefale å bruke produktet man selv har laget. Da jeg spilte gjennom spillet vårt ba jeg om et bygg som skulle stå ferdig på 5 uker. Bygget sto ferdig etter 67 uker og jeg fikk OK på dette. Vi hadde da kjørt tester på koden og alle var grønne. Ved en gjennomspilling av spillet satt jeg igjen med 12 forbedringspunkter som ingen av testene hadde fanget opp.

Med tanke på gruppearbeidet så har vi hatt faste ukentlige møter i over 2 måneder. Dette synes jeg har fungert godt. Det jeg derimot ville gjort annerledes var å bruke de øktene jeg satt alene til å ta tak i litt tyngre oppgaver. Det ble stort sett til at jeg jobbet med issues, refleksjoner og feilretting. På denne måten kunne vi også fått fordelt bruken av KIen og bruksgrensene bedre oss imellom.
