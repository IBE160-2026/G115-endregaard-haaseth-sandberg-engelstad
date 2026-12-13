# Refleksjonsrapport: hent endringer fra main

## 2026-12-13 kl. 22:19 — Elisabeth-himolde

### Oppgave
Hente endringene fra GitHub inn i refleksjonsrapporten (`FraTomtTilTak/G115_Refleksjonsrapport.md`), uten å miste de lokale endringene som ikke var committet.

### Plan
- `git fetch`, og sammenlign branchen med `origin/main`.
- Legg de lokale endringene i rapporten til side (stash), merge `origin/main`, legg endringene tilbake.
- Løs eventuelle konflikter.

### Resultat
- `origin/main` (til og med PR #241, `69bfe64`: Heddas tekst i 4.4, 5.1, 5.3, 5.4, 7.1 og 7.4, rettede skrivefeil og studentnummer) er merget inn i `chore/issues-elisabeth-refleksjon` som fast-forward.
- De lokale endringene ble lagt tilbake. Fem konflikter oppsto i rapporten (overskriftene 4.4, 5.1, 5.3 og 7.1 og ett avsnitt i 5.3). Alle gjaldt gamle navnemerker («Hedda») i overskriftene, og alle ble løst med main sin versjon. Heddas avsnitt i 5.3 er beholdt.
- De lokale endringene i rapporten (blant annet 5.5 og navnemerker som er fjernet) er fortsatt ikke committet.
- `origin/docs/refleksjonsrapport-trond-punkt-6` er ikke merget i main ennå, og derfor ikke tatt med.

### Åpne punkter
Ingen.
