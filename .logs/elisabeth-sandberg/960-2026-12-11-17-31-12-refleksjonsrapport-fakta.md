# Refleksjonsrapport-fakta

## 2026-12-11 kl. 17:31 — Elisabeth-himolde

### Oppgave
Fylle inn faktadelene i `FraTomtTilTak/G115_Refleksjonsrapport.md`, uten å skrive vurderingene eller de personlige delene.

### Plan
- Hente fakta fra `main` (`1f05d8d`), GitHub, Vercel, `package.json`, `api/_lib/`, `refleksjon-prd.md`, eval-filene og loggene.
- Bare oppdatere *Fakta*-delene, med kilde. Delene merket ✍️ står urørt.

### Resultat
- PR #164 fyller inn:
  - omfanget (160 PR-er, 814 commits, 66 av 70 stories, commits per person med forbehold)
  - arbeidsreglene, versjoner, at appen ikke har database, og editoren (fra Tronds innspill)
  - tidslinjen til 11.12, status per epic, og hvordan KI-arbeidet ble kontrollert
  - nettlesersjekken og PR #163, og 105 greiner
  - fakta om kodekvalitet
  - nøkkel, data, grenser og kostnad for rådgiveren
  - arkitekturregler og versjonen 0.5.0
- Verifisert: Serverfunksjonen logger bare statuskoder, og `architecture.test.ts` sjekker importretningene.

### Åpne punkter
- Hver i gruppa sjekker egne fakta i PR #164 (commits, editor) og skriver sine ✍️-deler
- Fylle inn sluttdato for byggingen i 2.4 når epic 4 og 6 er ferdige
- Ta skjermbilder med ekte GPU til vedlegget
