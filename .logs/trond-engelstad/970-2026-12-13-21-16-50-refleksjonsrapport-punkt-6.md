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
- Trond skrev også 6.2 og 6.3 i chatten. Begge er lagt inn ordrett og erstatter KI-utkastene, så hele punkt 6 er nå Tronds egen tekst (ca. 1500 ord; rapporten er 7580 ord). Åtte skrivefeil i 6.1 ble rettet etter Tronds liste. Grenen ble pushet etter 6.1; 6.2 og 6.3 er bare committet lokalt.
- Sjekket for 6.2 og 6.3: hendelse E4 viser til kulturminneloven (`app/src/content/events.ts`), og SSB skriver at 9 av 10 unge (16–24 år) har brukt generativ KI i 2026 («Kunstig intelligens i nesten alle hjem», 25. sep 2026).
- Trond ba om språkvask av punkt 6 med all tekst beholdt, og en merknad om det helt til slutt i rapporten. Gjort: rettskriving, tegnsetting og setningsbygning i 6.1–6.3, «AI/AIen» er skrevet «KI/KI-en» som i resten av rapporten, og merknaden «Språkvask» står sist i fila. Tre steder er en tolkning og ikke ren språkvask: «white coding» → «vibe coding», «ikke inneholde uønsket innhold» → «og at den kan inneholde uønsket innhold», og «all kode ikke er» → «ikke all kode er».
- 7.3: Trond ba først om et utkast på 300–400 ord fra notatene sine i `refleksjon-prd.md`, og skrev deretter innspillet sitt selv. Teksten hans er lagt inn språkvasket og erstatter utkastet (ca. 330 ord). Merknaden om språkvask til slutt i rapporten nevner nå også 7.3. Grenen er pushet.
- Retting etter beskjed fra Trond: teksten han limte inn, var den personlige refleksjonen hans (7.4), ikke innspillet til 7.3. Den er flyttet til 7.4 under navnet hans (372 ord, språkvasket), og «Grunnlag, ikke ferdig tekst»-blokken med sitatene hans (662 ord) er tatt ut der. I 7.3 står igjen forslaget på 386 ord som Claude Code satte sammen av notatene hans; malen i `01. Admin` har ikke noe krav om egenskrevet tekst der, og Trond godkjente det. Rapporten er 7282 ord.
- Grenen er oppdatert med `origin/main`, pushet, og det er åpnet pull request mot `main` (#247).
- Ingen tester er kjørt; bare et dokument er endret.

### Åpne punkter
- Trond bekrefter de tre tolkningene i språkvasken (se Resultat).
- 6.2: «49 000 + 8000 linjer» bør si hva de 8000 gjelder, og «ikke inneholde uønsket innhold» sier trolig det motsatte av det som er ment.
- 6.3: SSB-tallet bør få kilde i teksten.
- 6.1 sier at alle bruker Visual Studio Code; rapportens 2.3 har bare Trond bekreftet. De andre bør bekrefte.
- Rapporten er 7282 ord mot 3000–5000 i malen. Seksjon 6 er ca. 1500 ord og bør trolig kortes når gruppa ser helheten.
- 6.1 og 6.2 viser til `a-pluss-plan-2026-12-12.md` (PR #217) og oppføringen i `G115_Dilemmas.md` fra PR #208. Begge PR-ene må flettes, ellers peker kildene på filer som ikke finnes på `main`.
- Til gruppa: 2.1 og 2.3 sier at rådgiveren er Claude Haiku, men `app/api/_lib/adviser.js` bruker `claude-sonnet-5-5` etter PR #237.
- 7.3: Elisabeths innspill mangler (Tronds er ferdig).
- Punkt 1: Trond oppga «Treng4382» som student-ID. De tre andre har sekssifret studentnummer, så Trond bør sjekke om det er studentnummeret som skal stå.
