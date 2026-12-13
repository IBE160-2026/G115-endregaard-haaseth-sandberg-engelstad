# Refleksjonsrapport punkt 6

## 2026-12-13 kl. 21:16 — Trond Engelstad

### Oppgave
Gruppa satte Trond på punkt 6 (Teknologiske implikasjoner) i `FraTomtTilTak/G115_Refleksjonsrapport.md`, med ønske om at det tas i løpet av kvelden. Trond ba om å begynne med en gang.

### Plan
- Oppdatere `main` (79 commits bak) og lage grenen `docs/refleksjonsrapport-trond-punkt-6`.
- Lese malen (`01. Admin/reflection-report-template.md`, §6) for hva 6.1–6.3 skal svare på.
- Hente fakta fra repoet: retroen etter epic 3 (F3–F5), `deferred-work.md`, `a-pluss-plan-2026-12-12.md` (PR #217), `G115_Dilemmas.md` i PR #208, og Tronds egne ord i `refleksjon-prd.md`.
- Skrive utkast til 6.1, 6.2 og 6.3, merket som KI-utkast.

### Resultat
- Utkast til 6.1 Kodekvalitet og vedlikehold, 6.2 Standarder og beste praksis og 6.3 Fremtidig utvikling er skrevet i rapporten, ca. 1070 ord. Øverst står en merknad om at Trond må lese, rette og skrive om med egne ord, og at meningene i 6.3 er hentet fra sitatene hans.
- Tall som er talt på `main` (`116d7aa`) 13. desember: 113 kodefiler med ca. 20 500 linjer og 109 testfiler med ca. 19 700 linjer i `app/src`, `app/api` og `app/e2e`; én `any`, ingen `TODO`, ingen `biome-ignore`; `ui/app.ts` 1248 linjer, `ui/walk/world.ts` 1892, `styles.css` 2601.
- Påstandene om ytelse (hele kjøringen regnes på nytt, 126 `block()`-kall) er datert til gjennomgangen 11. desember og er ikke sjekket på nytt mot dagens kode.
- Hele rapporten er nå 6971 ord, medregnet vedlegg, sitater og skjelettmerknader.
- Etter at Trond limte inn avtalen fra gruppemøtet (Trond har hele punkt 6, innspill til 7.3, egen del i punkt 1 og 7.4): utkast til «Innspill fra Trond» i 7.3 er lagt inn, med plass til Elisabeths innspill. Punkt 1 og 7.4 er ikke rørt.
- Trond ba om at 6.1 ble oppsummert fra hans tidligere notater: 6.1 er skrevet om til et sammendrag på ca. 330 ord (var ca. 480), bygget på kodegjennomgangen i `a-pluss-plan-2026-12-12.md`, innspillene i `refleksjon-prd.md`, testrunde 1 og loggen om vindusflimmer. Seksjon 6 er da ca. 920 ord.
- Trond opplyste at det er et krav at han skriver hele punkt 6 selv, og skrev 6.1 i chatten. Teksten hans er lagt inn ordrett i 6.1 og erstatter KI-sammendraget. 6.2 og 6.3 er merket som foreløpig KI-utkast som skal erstattes av hans egen tekst.
- Sjekk av to tall i Tronds 6.1: appen har 49 293 linjer kode medregnet blanke linjer (45 203 uten) i 245 filer; arkivet `02. Arkiv/AI_BYGGplant` har ca. 8700 linjer.
- Ingen tester er kjørt; bare et dokument er endret.

### Åpne punkter
- Trond skriver 6.2 og 6.3 selv (krav); KI-utkastene der skal erstattes. 6.1 er hans egen tekst, uten språkvask.
- 6.1 sier at alle bruker Visual Studio Code; rapportens 2.3 har bare Trond bekreftet. De andre bør bekrefte.
- Rapporten er 6971 ord mot 3000–5000 i malen. Seksjon 6 er ca. 1070 ord og bør trolig kortes når gruppa ser helheten.
- 6.1 og 6.2 viser til `a-pluss-plan-2026-12-12.md` (PR #217) og oppføringen i `G115_Dilemmas.md` fra PR #208. Begge PR-ene må flettes, ellers peker kildene på filer som ikke finnes på `main`.
- Til gruppa: 2.1 og 2.3 sier at rådgiveren er Claude Haiku, men `app/api/_lib/adviser.js` bruker `claude-sonnet-5-5` etter PR #237.
- Trond leser og bekrefter utkastet til sitt innspill i 7.3. Elisabeths innspill mangler.
- Punkt 1: Tronds student-ID og e-post mangler.
- 7.4: Trond skriver sin personlige refleksjon selv. KI skal ikke skrive den.
