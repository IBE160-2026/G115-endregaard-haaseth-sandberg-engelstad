# Status og nettlesersjekk

## 2026-12-11 kl. 15:15 — Elisabeth-himolde

### Oppgave
Finne ut hva som mangler, må sjekkes eller rettes før innlevering, rette sprint-status og `issues.md`, og kjøre de manuelle nettlesersjekkene som kan kjøres uten menneske.

### Plan
- Gå gjennom sprint-status, specene, åpne PR-er, `refleksjon-prd.md` og `issues.md`.
- To PR-er: sprint-status (#161) og opprydding i `issues.md` (#162).
- Kjøre radene i `FraTomtTilTak/app/docs/manual-test-plan.md` som ikke var kjørt, med Playwright (headless Chromium, `--disable-3d-apis`, 1440 × 900, `npm run dev`, build `4510a7a`). Skriptene lå i scratchpad, ikke i repoet.

### Resultat
- PR #161: `epic-5` → done, 6-3 og 6-6 → in-progress. 4-12 og 6-5 står fortsatt i `review` (ingen code review er ført).
- PR #162: lukket F-1, F-2, 6-4, 3-10/epic 2–3, PR #152/#153/#159 og «auto-delete head branches» i `issues.md`.
- Nettlesersjekk, runde 1 (Claude for Elisabeth, uten nøkkel, ingen sidefeil i noen runde):
  - **Består:** Konsept 2.5 rad 1–6 og 8; Tidsplan 2.6 rad 1–7 og 11–13; milepæler 2.7 rad 1–8; Risiko 2.8 rad 1–8, 10 og 11; Legg frem 2.9 rad 1, 3, 5–11; begreper 2.10 rad 1, 3–6 og 8–11; stadium 2-polish rad 1–6; debrief 5.4 rad 1–8; tastatur 6.4 rad 1, 7, 9 og 10.
  - **Feil, 2.9 rad 12:** Godkjenningsdialogen legger seg over skrivebordsvarselet under 1024 px. Årsak: `.dialog-layer { display: grid }` i `styles.css:1682` står etter media-regelen som skjuler den (`styles.css:607`), med samme spesifisitet.
  - **Feil, 2.10 rad 2 (WCAG 1.4.13):** Begrepsboksen lukkes når pekeren beveges sakte fra begrepet til boksen. Det er et mellomrom på 6 px (`GAP` i `ui/terms.ts:225`), og `mouseout` til noe annet enn boksen lukker den. Et hopp rett inn i boksen holder den åpen.
  - **Testplanen er utdatert:**
    - 2.9 rad 4: begreper i dialogen («MNOK») tar fokus. Fokus holder seg likevel i dialogen.
    - 3.8 rad 5: Vite leverer `api/adviser/status.js` som `text/javascript`, ikke HTML. Spillet svarer likevel med forberedt svar uten feil.
    - 6.4 rad 2: lenken heter «Gå til Rådgiver». Den nås med Shift+Tab, fordi fokus står på stegets overskrift, ikke med første Tab. Enter flytter fokus til Rådgiver.
  - **Observasjoner:**
    - Klikk på scrimen lukker ikke dialogen. Esc gjør det, og testplanen krever bare Esc.
    - «Planen er godkjent» får fokus, men ligger ikke i en live-region.
    - Spørsmålet «Hva betyr målet for kostnad?» på Oppdrag fikk forklaringen av MNOK som forberedt svar.
    - Mål under 24 px (6.4 rad 11): radioknapper 13 × 13, glidebryteren 16 høy og «Vis som tabell» 21 høy. Om avstandsunntaket gjelder, må vurderes for hånd. Begreper i løpende tekst er unntatt.
    - Fokusringen: gull på mørk ramme og mørk gull på kremkort. Alle målte par er over 3:1.

### Åpne punkter
- Rette dialogen over skrivebordsvarselet under 1024 px (2.9 rad 12, `styles.css`)
- Rette at begrepsboksen lukkes i mellomrommet på 6 px (2.10 rad 2, WCAG 1.4.13, `ui/terms.ts`)
- Føre runde 1 og de utdaterte forventningene (2.9 rad 4, 3.8 rad 5, 6.4 rad 2) i `manual-test-plan.md`, i PR #136 eller etter at den er flettet
- Sjekke for hånd det headless ikke kan: skjermleser (2.5 rad 7, 2.6 rad 9, 2.7 rad 9, 2.8 rad 9, 2.10 rad 7, 6.4 skjermleser 1–7), ekte GPU og 3D (2.4, 2.12, 2.14), Windows-skalering 125/150 % og målstørrelsen i 6.4 rad 11
- Vurdere de forberedte svarene på Oppdrag («Hva betyr målet for kostnad?» ga MNOK-forklaringen)

## 2026-12-11 kl. 15:23 — Elisabeth-himolde

### Oppgave
Rette begge feilene fra nettlesersjekken i én PR.

### Plan
- bmad-build, kort vei (oneshot). Spec: `FraTomtTilTak/implementering/spec-fix-narrow-dialog-and-term-popover-gap.md`.

### Resultat
- PR #163, commit `896d9d4ccc521dd73918988c097061804946bd8d`:
  - `styles.css`: media-regelen gjelder nå `.dialog-layer:not([hidden])`, så dialogen skjules under 1024 px.
  - `ui/terms.ts`: boksen lukkes først etter 300 ms (`LEAVE_DELAY`) når pekeren forlater begrepet eller boksen. Esc, scroll, resize og fokus avbryter en ventende lukking.
- Nye enhetstester. `npm test` består (1671), og lint og bygg er grønne.
- Verifisert i headless Chromium: Boksen holder seg åpen når pekeren beveges 1 px om gangen, og ved 1000 px med åpen dialog vises bare varselet.
- Reviewlaget Blind Hunter (subagent) ble ikke kjørt.

### Åpne punkter
- Få PR #163 gjennomgått og flettet

## 2026-12-11 kl. 15:30 — Elisabeth-himolde

### Oppgave
Kjøre reviewlaget Blind Hunter for PR #163 i en egen subagent.

### Plan
- Subagenten fikk bare diffen og ingen annen kontekst. Hvert funn ble sjekket mot koden og vurdert.

### Resultat
- 9 funn: 4 rettet, 2 utsatt og 3 avvist. Begrunnelsene står i triageloggen i specen.
- Commit `bf6f4d4a07320ba5c9a6a88de417c6d92a6ba4fb` på PR #163:
  - En gjennomsiktig bro dekker mellomrommet. Verifisert med en peker som bruker rundt 0,8 s over mellomrommet.
  - Ingen scrollås under 1024 px.
  - Flere tester, og falske timere kan ikke lekke videre.
- `npm test` består (1675), og lint og bygg er grønne.

### Åpne punkter
- Gi fokus tilbake til dialogen når vinduet går under 1024 px og blir bredt igjen (står i `deferred-work.md`)
